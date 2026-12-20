import {makeGateway} from "../../../core/rcg-session-gateway.js";
import * as sessionCookies from "../../../core/rcg-session-cookie.js";
import postgres from "npm:postgres@3.4.7";
import {makeHandler} from "./handler.ts";
import {createStore} from "./store.ts";
Deno.test("disposable PostgreSQL chat lifecycle",async()=>{
 const url=Deno.env.get("RCG_CI_DATABASE_URL");
 if(!url)throw Error("missing disposable database URL");
 const parsed=new URL(url);
 if(parsed.hostname!=="127.0.0.1"||parsed.pathname!=="/rcg_test"||parsed.username!=="rcg_ci_runtime")throw Error("unsafe test target");
 const sql=postgres(url,{max:1,prepare:false,ssl:false});
 const check=(v:unknown,label:string)=>{if(!v)throw Error(label);};
 const origin="https://preview.example.com",room="c1000000-0000-4000-8000-000000000005";
 try{
  const identity=await sql`select current_database() as db,current_user as role`;
  check(identity[0].db==="rcg_test"&&identity[0].role==="rcg_runtime","wrong database role");
  const store=createStore({async query<T>(statement:string,params:unknown[]):Promise<T[]>{return await sql.unsafe(statement,params as never[]) as unknown as T[];}});
  const handler=makeHandler(store,new Set([origin]),async()=> "d".repeat(64));
  async function send(data:Record<string,unknown>,token?:string,status=200){
   const r=await handler(new Request(origin,{method:"POST",headers:{origin,"content-type":"application/json",...(token?{authorization:"Bearer "+token}:{})},body:JSON.stringify(data)}));
   const result=await r.json();check(r.status===status,"unexpected status "+r.status+" "+JSON.stringify(result));return result;
  }
  const a=(await send({action:"issue",nickname:"Integration A"},undefined,201)).token;
  const b=(await send({action:"issue",nickname:"Integration B"},undefined,201)).token;
  const m=(await send({action:"publish",room,body:"Persistent test message"},a,201)).id;
  const history=await send({action:"history",room});
  check(history.messages.some((x:{id:string;body:string})=>x.id===m&&x.body==="Persistent test message"),"history missing");
  const reply=(await send({action:"publish",room,body:"Reply from B",reply_to:m},b,201)).id;
  check((await send({action:"history",room})).messages.some((x:{id:string;reply_to:string})=>x.id===reply&&x.reply_to===m),"reply missing");
  check((await send({action:"status"},a)).valid,"session invalid");
  check((await send({action:"message_state",ids:[m,reply]},b)).states.some((x:{message_id:string;owned:boolean})=>x.message_id===m&&!x.owned),"ownership mismatch");
  await send({action:"delete",message:m},b,404);
  await send({action:"delete",message:m},a);
  check((await send({action:"history",room})).messages.some((x:{id:string;body:null;deleted:boolean})=>x.id===m&&x.body===null&&x.deleted),"redaction failed");
  const gateway=makeGateway({origin,upstream:"https://backend.example.com/chat",ingressSecret:"ci-only",clientKey:async()=> "trusted-ci",sessionCookies,enableWrites:true,fetcher:async(target:URL|RequestInfo,init?:RequestInit)=>handler(new Request(target,init))});
  async function via(data:Record<string,unknown>,cookie?:string,status=200){
   const r=await gateway(new Request(origin+"/api/rcg-chat",{method:"POST",headers:{origin,"content-type":"application/json",...(cookie?{cookie}:{})},body:JSON.stringify(data)}));
   check(r.status===status,"gateway status "+r.status);return r;
  }
  const issued=await via({action:"issue",nickname:"Gateway C"},undefined,201);
  const cookieHeader=issued.headers.get("set-cookie")??"";
  check(cookieHeader.includes("HttpOnly")&&cookieHeader.includes("Secure")&&cookieHeader.includes("SameSite=Strict"),"cookie flags missing");
  check(JSON.stringify(await issued.json())==='{"created":true}',"token exposed");
  const cookie=cookieHeader.split(";")[0];
  const posted=await via({action:"publish",room,body:"Gateway persistent message"},cookie,201);
  const gatewayId=(await posted.json()).id;
  check((await (await via({action:"history",room})).json()).messages.some((x:{id:string})=>x.id===gatewayId),"gateway history missing");
  check((await (await via({action:"status"},cookie)).json()).valid,"gateway session missing");
  await via({action:"publish",room,body:"Unauthorized"},undefined,401);
  const revoked=await via({action:"revoke"},cookie);
  check(revoked.headers.get("set-cookie")?.includes("Max-Age=0"),"cookie not cleared");
  await via({action:"publish",room,body:"Revoked"},cookie,401);
  // Actual loopback network transport; TLS and browser cookie handling are separate gates.
  const server=Deno.serve({hostname:"127.0.0.1",port:0,onListen:()=>{}},req=>{
   if(req.headers.get("x-rcg-ingress")!=="ci-only")return new Response(null,{status:403});
   return handler(req);
  });
  try{
   const addr=server.addr as Deno.NetAddr;
   const local="http://127.0.0.1:"+addr.port+"/chat";
   const denied=await fetch(local,{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action:"history",room})});
   check(denied.status===403,"direct ingress accepted");
   await denied.text();
   const allowed=await fetch(local,{method:"POST",headers:{origin,"content-type":"application/json","x-rcg-ingress":"ci-only"},body:JSON.stringify({action:"history",room})});
   check(allowed.status===200,"network history failed");
   check((await allowed.json()).messages.some((x:{id:string})=>x.id===gatewayId),"network persistence missing");
  }finally{await server.shutdown();}
  const cert=await Deno.readTextFile(".rcg-ci-tls/cert.pem");
  const key=await Deno.readTextFile(".rcg-ci-tls/key.pem");
  const tlsServer=Deno.serve({hostname:"127.0.0.1",port:0,cert,key,onListen:()=>{}},req=>{
   if(req.headers.get("x-rcg-ingress")!=="ci-only")return new Response(null,{status:403});
   return handler(req);
  });
  const client=Deno.createHttpClient({caCerts:[await Deno.readTextFile(".rcg-ci-tls/ca.pem")]});
  try{
   const target="https://127.0.0.1:"+(tlsServer.addr as Deno.NetAddr).port+"/chat";
   const secureGateway=makeGateway({origin,upstream:target,ingressSecret:"ci-only",clientKey:async()=> "trusted-ci",sessionCookies,enableWrites:true,fetcher:(input:URL|RequestInfo,init?:RequestInit)=>fetch(input,{...init,client}).catch(error=>{console.error("CI TLS transport:",String(error));throw error;})});
   const response=await secureGateway(new Request(origin+"/api/rcg-chat",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({action:"history",room})}));
   check(response.status===200,"TLS gateway history failed");
   check((await response.json()).messages.some((x:{id:string})=>x.id===gatewayId),"TLS history missing");
   let rejected=false;
   try{const untrusted=await fetch(target);await untrusted.text();}catch{rejected=true;}
   check(rejected,"untrusted certificate accepted");
  }finally{client.close();await tlsServer.shutdown();}
  await send({action:"revoke"},a);
  check(!(await send({action:"status"},a)).valid,"revocation failed");
 }finally{await sql.end();}
});
