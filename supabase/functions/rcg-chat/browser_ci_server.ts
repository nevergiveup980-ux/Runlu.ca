// CI only; never deploy this fixture.
import postgres from "npm:postgres@3.4.7";
import {makeHandler} from "./handler.ts";
import {createStore} from "./store.ts";
import {makeGateway} from "../../../core/rcg-session-gateway.js";
import * as sessionCookies from "../../../core/rcg-session-cookie.js";
const url=new URL(Deno.env.get("RCG_CI_DATABASE_URL")??"");
if(url.hostname!=="127.0.0.1"||url.pathname!=="/rcg_test"||url.username!=="rcg_ci_runtime")throw Error("unsafe test target");
const sql=postgres(url.href,{max:2,prepare:false,ssl:false});
const identity=await sql`select current_database() as db,current_user as role`;
if(identity[0].db!=="rcg_test"||identity[0].role!=="rcg_runtime")throw Error("unsafe role");
const cert=await Deno.readTextFile(".rcg-ci-tls/cert.pem"),key=await Deno.readTextFile(".rcg-ci-tls/key.pem");
const origin="https://127.0.0.1:8443";
const store=createStore({async query<T>(statement:string,params:unknown[]):Promise<T[]>{return await sql.unsafe(statement,params as never[]) as unknown as T[];}});
const handler=makeHandler(store,new Set([origin]),async(req)=>req.headers.get("x-rcg-client-key")==="browser-ui-ci"?"f".repeat(64):"e".repeat(64));
const backend=Deno.serve({hostname:"127.0.0.1",port:8444,cert,key},req=>req.headers.get("x-rcg-ingress")==="browser-ci-only"?handler(req):new Response(null,{status:403}));
const client=Deno.createHttpClient({caCerts:[await Deno.readTextFile(".rcg-ci-tls/ca.pem")]});
const gateway=makeGateway({origin,upstream:"https://127.0.0.1:8444/chat",ingressSecret:"browser-ci-only",clientKey:req=>req.headers.get("referer")?.endsWith("/chat.html")?"browser-ui-ci":"browser-ci",sessionCookies,enableWrites:true,fetcher:(input:URL|RequestInfo,init?:RequestInit)=>fetch(input,{...init,client})});
const assets=new Set(["chat.html","chat.css","chat-i18n.js","chat-history.js","chat-api.js","chat-rooms.js","chat-controller.js","chat.js","chat-runtime.js","chat-refresh.js"]);
const frontend=Deno.serve({hostname:"127.0.0.1",port:8443,cert,key},async req=>{
 const path=new URL(req.url).pathname;
 if(path==="/api/rcg-chat")return gateway(req);
 if(path==="/"&&req.method==="GET")return new Response("<!doctype html><title>RCG disposable browser fixture</title>",{headers:{"content-type":"text/html","cache-control":"no-store"}});
 if(req.method==="GET"&&assets.has(path.slice(1))){
  const name=path.slice(1);
  let body=await Deno.readTextFile(name);
  if(name==="chat.html")body=body.replace("</body>",'<script src="/chat-refresh.js" defer></script><script src="/ci-mount.js" defer></script></body>');
  return new Response(body,{headers:{"content-type":name.endsWith(".html")?"text/html; charset=utf-8":name.endsWith(".css")?"text/css":"text/javascript","cache-control":"no-store"}});
 }
 if(req.method==="GET"&&path==="/ci-mount.js")return new Response('window.RunluChatRuntime.mount(window.RunluChatAPI.create({cookieSession:true}),{autoRefresh:true,refreshInterval:1000});',{headers:{"content-type":"text/javascript","cache-control":"no-store"}});
 return new Response(null,{status:404});
});
try{await frontend.finished;}finally{await backend.shutdown();client.close();await sql.end();}
