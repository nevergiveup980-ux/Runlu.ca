// Candidate only: do not deploy until trusted ingress and dedicated login are verified.
import postgres from "npm:postgres@3.4.7";
import {makeHandler} from "./handler.ts";
import {createStore,type QueryExecutor} from "./store.ts";
function required(name:string):string {
 const value=Deno.env.get(name);
 if(!value)throw new Error("missing runtime configuration: "+name);
 return value;
}
const url=required("RCG_DATABASE_URL");
const origins=new Set(required("RCG_ALLOWED_ORIGINS").split(",").map(x=>x.trim()));
const ingress=required("RCG_INGRESS_SECRET");
const secret=required("RCG_ABUSE_HMAC_SECRET");
if(ingress.length<32||secret.length<32)throw new Error("weak runtime configuration");
const sql=postgres(url,{max:1,prepare:false,ssl:"require",connect_timeout:5,idle_timeout:20});
const db:QueryExecutor={
 async query<T>(statement:string,params:unknown[]):Promise<T[]>{
  return await sql.unsafe(statement,params as never[]) as unknown as T[];
 }
};
const encoder=new TextEncoder();
const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
const handler=makeHandler(createStore(db),origins,async req=>{
 const source=req.headers.get("x-rcg-client-key");
 if(!source||source.length>128)throw new Error("invalid_credential");
 const digest=await crypto.subtle.sign("HMAC",key,encoder.encode(source));
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");
});
Deno.serve(async req=>{
 // Only a trusted reverse proxy may supply the client key and ingress secret.
 // The proxy must strip client-supplied versions of both headers.
 if(req.headers.get("x-rcg-ingress")!==ingress)return new Response(null,{status:403});
 return await handler(req);
});
