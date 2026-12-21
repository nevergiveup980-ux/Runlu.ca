// Candidate handler only; no deployment entrypoint or database credentials.
import { credentialHash, issueCredential, messageBody, nickname, uuid } from "./validation.ts";
type HistoryRow = {id:string; nickname:string|null; body:string|null; reply_to:string|null; created_at:string; deleted:boolean};
export interface ChatStore {
  // Must atomically enforce issuance quota using a trusted server-derived abuse key.
  issue(hash:string, name:string, abuseKey:string):Promise<void>;
  history(room:string, before:{time:string;id:string}|null):Promise<HistoryRow[]>;
  publish(hash:string, room:string, body:string, reply:string|null):Promise<string>;
  remove(hash:string, message:string):Promise<boolean>;
  messageState?(hash:string,ids:string[]):Promise<{message_id:string;owned:boolean;reacted:boolean}[]>;
  ownerStatus?(hash:string):Promise<{nickname:string;blocked:boolean}|null>;
  status?(hash:string):Promise<string|null>;
  revoke?(hash:string):Promise<boolean>;
  react?(hash:string,message:string,active:boolean):Promise<boolean>;
  report?(hash:string,message:string,reason:string):Promise<boolean>;
}
export function makeHandler(store:ChatStore, origins:ReadonlySet<string>, abuseKey:(req:Request)=>Promise<string>) {
 return async (req:Request):Promise<Response> => {
  const origin=req.headers.get("origin") || "";
  const headers=new Headers({"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"});
  const respond=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers});
  if (!origins.has(origin)) return respond(403,{error:"origin_denied"});
  headers.set("Access-Control-Allow-Origin",origin);
  headers.set("Access-Control-Allow-Methods","POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers","Content-Type, Authorization");
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers});
  if(req.method!=="POST") return respond(405,{error:"method_not_allowed"});
  if(!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||"")) return respond(415,{error:"unsupported_media"});
  try {
   const reader=req.body?.getReader();
   if(!reader) return respond(400,{error:"invalid_request"});
   const decoder=new TextDecoder("utf-8",{fatal:true}); let raw="",size=0;
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return respond(413,{error:"too_large"});}raw+=decoder.decode(value,{stream:true});}
   raw+=decoder.decode();
   let b;try{b=JSON.parse(raw);}catch{return respond(400,{error:"invalid_json"});}
   if(!b||typeof b!=="object"||Array.isArray(b))return respond(400,{error:"invalid_request"});
   if(b.action==="history"){
    const room=uuid(b.room);let cursor=null;
    if(b.before!=null){if(typeof b.before.time!=="string"||!Number.isFinite(Date.parse(b.before.time)))throw new Error("invalid_cursor");cursor={time:b.before.time,id:uuid(b.before.id)};}
    const rows=await store.history(room,cursor);
    return respond(200,{messages:rows.slice(0,30).map(r=>({id:r.id,nickname:r.nickname,body:r.body,reply_to:r.reply_to,created_at:r.created_at,deleted:r.deleted}))});
   }
   if(b.action==="issue"){
    const name=nickname(b.nickname),token=issueCredential();
    await store.issue(await credentialHash(token),name,await abuseKey(req));
    return respond(201,{token});
   }
   if(!["publish","delete","react","report","status","revoke","message_state"].includes(b.action))return respond(400,{error:"invalid_action"});
   const auth=req.headers.get("authorization")||"";
   if(!/^Bearer [a-f0-9]{64}$/.test(auth))return respond(401,{error:"invalid_credential"});
   const hash=await credentialHash(auth.slice(7));
   if(b.action==="message_state"){
    if(!Array.isArray(b.ids)||b.ids.length>30)return respond(400,{error:"invalid_request"});
    const ids=[...new Set<string>(b.ids.map((id:unknown)=>uuid(id)))];
    if(!store.messageState)return respond(503,{error:"unavailable"});
    const rows=await store.messageState(hash,ids);
    return respond(200,{states:rows.filter(r=>ids.includes(r.message_id)).slice(0,30).map(r=>({message_id:r.message_id,owned:r.owned===true,reacted:r.reacted===true}))});
   }
   if(b.action==="status"){
    if(store.ownerStatus){
     const owner=await store.ownerStatus(hash);
     return respond(200,{valid:owner!==null,nickname:owner?.nickname??null,blocked:owner?.blocked===true});
    }
    if(!store.status)return respond(503,{error:"unavailable"});
    const name=await store.status(hash);
    return respond(200,{valid:name!==null,nickname:name});
   }
   if(b.action==="revoke"){
    if(!store.revoke)return respond(503,{error:"unavailable"});
    await store.revoke(hash);
    return respond(200,{revoked:true});
   }
   if(b.action==="publish")return respond(201,{id:await store.publish(hash,uuid(b.room),messageBody(b.body),b.reply_to==null?null:uuid(b.reply_to))});
   if(b.action==="react"){
    if(typeof b.active!=="boolean")return respond(400,{error:"invalid_reaction"});
    if(!store.react)return respond(503,{error:"unavailable"});
    return respond(200,{active:await store.react(hash,uuid(b.message),b.active)});
   }
   if(b.action==="report"){
    if(!["spam","harassment","privacy","unsafe","other"].includes(b.reason))return respond(400,{error:"invalid_reason"});
    if(!store.report)return respond(503,{error:"unavailable"});
    return respond(200,{reported:await store.report(hash,uuid(b.message),b.reason)});
   }
   return (await store.remove(hash,uuid(b.message)))?respond(200,{deleted:true}):respond(404,{error:"not_found"});
  }catch(e){
   const code=e instanceof Error?e.message:"";
   if(code==="not_found")return respond(404,{error:code});
   if(code==="rate_limited")return respond(429,{error:code});
   if(code==="invalid_credential")return respond(401,{error:code});
   if(["invalid_request","invalid_id","invalid_message","invalid_nickname","invalid_cursor","invalid_reply","room_unavailable"].includes(code))return respond(400,{error:code});
   return respond(500,{error:"internal_error"});
  }
 };
}
