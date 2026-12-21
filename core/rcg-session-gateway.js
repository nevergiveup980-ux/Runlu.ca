// Candidate only. Not wired to any production route.
// Session support is opt-in; production route remains unconfigured.
/**
 * @param {{origin:string,upstream:string,ingressSecret:string,clientKey:(req:Request)=>Promise<string>|string,fetcher?:typeof fetch,sessionCookies?:typeof import("./rcg-session-cookie.js")|null,enableWrites?:boolean}} config
 */
export function makeGateway({origin,upstream,ingressSecret,clientKey,fetcher=fetch,sessionCookies=null,enableWrites=false}){
 const target=new URL(upstream);
 if(target.protocol!=="https:"||target.username||target.password||target.search||target.hash)throw Error("invalid_upstream");
 if(new URL(origin).origin!==origin||!origin.startsWith("https://")||!ingressSecret)throw Error("invalid_config");
 return async function gateway(req){
  const headers={"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
  const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers});
  if(req.method!=="POST")return reply(405,{error:"method_not_allowed"});
  if(req.headers.get("origin")!==origin||new URL(req.url).origin!==origin)return reply(403,{error:"origin_denied"});
  if(!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||""))return reply(415,{error:"unsupported_media"});
  try{
   const reader=req.body?.getReader();if(!reader)return reply(400,{error:"invalid_request"});
   let size=0;const decoder=new TextDecoder("utf-8",{fatal:true});let raw="";
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();return reply(413,{error:"too_large"});}raw+=decoder.decode(value,{stream:true});}
   raw+=decoder.decode();let body;try{body=JSON.parse(raw);}catch{return reply(400,{error:"invalid_json"});}
   if(!body||typeof body!=="object"||Array.isArray(body))return reply(400,{error:"invalid_request"});
   const action=body.action;
   const writes=["publish","delete","react","report"];
   const isWrite=writes.includes(action);
   if(action!=="history"&&(!sessionCookies||(!["issue","status","revoke","message_state"].includes(action)&&!(enableWrites&&isWrite))))return reply(503,{error:"session_not_enabled"});
   const token=sessionCookies?.readSessionCookie(req.headers.get("cookie"))??null;
   if((isWrite||action==="message_state")&&!token)return reply(401,{error:"invalid_credential"});
   if(action==="issue"&&token)return reply(409,{error:"session_exists"});
   if(action==="status"&&!token)return reply(200,{valid:false,nickname:null});
   if(action==="revoke"&&!token){headers["Set-Cookie"]=sessionCookies.clearSessionCookie();return reply(200,{revoked:true});}
   const key=await clientKey(req);
   if(typeof key!=="string"||!key||key.length>256)return reply(403,{error:"invalid_ingress"});
   const upstreamHeaders={"Content-Type":"application/json","Origin":origin,"x-rcg-ingress":ingressSecret,"x-rcg-client-key":key};
   if(token&&(["status","revoke","message_state"].includes(action)||isWrite))upstreamHeaders.Authorization="Bearer "+token;
   if(action==="message_state"&&(!Array.isArray(body.ids)||body.ids.length>30||body.ids.some(id=>typeof id!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))))return reply(400,{error:"invalid_request"});
   const payload=action==="message_state"?{action,ids:[...new Set(body.ids)]}:action==="history"?{action,room:body.room,before:body.before??null}:action==="issue"?{action,nickname:body.nickname}:action==="publish"?{action,room:body.room,body:body.body,reply_to:body.reply_to??null}:action==="react"?{action,message:body.message,active:body.active}:action==="report"?{action,message:body.message,reason:body.reason}:action==="delete"?{action,message:body.message}:{action};
   const result=await fetcher(target,{method:"POST",redirect:"error",headers:upstreamHeaders,body:JSON.stringify(payload)});
   if(action==="message_state"){
    if(!result.ok)return reply([400,401,429].includes(result.status)?result.status:503,{error:result.status===401?"invalid_credential":"request_failed"});
    const data=await result.json();if(!Array.isArray(data.states))return reply(502,{error:"invalid_response"});
    return reply(200,{states:data.states.filter(r=>r&&payload.ids.includes(r.message_id)&&typeof r.owned==="boolean"&&typeof r.reacted==="boolean").slice(0,30).map(r=>({message_id:r.message_id,owned:r.owned,reacted:r.reacted}))});
   }
   if(isWrite){
    if(!result.ok){
     const status=[400,401,404,429].includes(result.status)?result.status:503;
     const data=await result.json().catch(()=>({}));
     const allowed=["invalid_credential","invalid_id","invalid_message","invalid_reply","room_unavailable","invalid_reaction","invalid_reason","not_found","rate_limited"];
     return reply(status,{error:allowed.includes(data.error)?data.error:"request_failed"});
    }
    const data=await result.json();
    if(action==="publish"&&typeof data.id==="string"&&/^[a-f0-9-]{36}$/i.test(data.id))return reply(201,{id:data.id});
    if(action==="react"&&typeof data.active==="boolean")return reply(200,{active:data.active});
    if(action==="report"&&data.reported===true)return reply(200,{reported:true});
    if(action==="delete"&&data.deleted===true)return reply(200,{deleted:true});
    return reply(502,{error:"invalid_response"});
   }
   if(action!=="history"){
    if(!result.ok)return reply(result.status===429?429:result.status>=500?503:400,{error:"session_unavailable"});
    const data=await result.json();
    if(action==="issue"){
     if(typeof data.token!=="string"||!/^[a-f0-9]{64}$/.test(data.token))return reply(502,{error:"invalid_response"});
     // Browser lifetime is conservative; database remains authoritative.
     headers["Set-Cookie"]=sessionCookies.issueSessionCookie(data.token,89*86400);
     return reply(201,{created:true});
    }
    if(action==="status"){
     if(data.valid===false){headers["Set-Cookie"]=sessionCookies.clearSessionCookie();return reply(200,{valid:false,nickname:null});}
     if(data.valid!==true||typeof data.nickname!=="string")return reply(502,{error:"invalid_response"});
     return reply(200,{valid:true,nickname:data.nickname,blocked:data.blocked===true});
    }
    if(data.revoked!==true)return reply(502,{error:"invalid_response"});
    headers["Set-Cookie"]=sessionCookies.clearSessionCookie();
    return reply(200,{revoked:true});
   }
   if(!result.ok)return reply(result.status>=500?503:400,{error:"history_unavailable"});
   const data=await result.json();
   if(!Array.isArray(data.messages))return reply(502,{error:"invalid_response"});
   return reply(200,{messages:data.messages.slice(0,30).map(r=>({id:r.id,nickname:r.deleted?null:r.nickname,body:r.deleted?null:r.body,reply_to:r.reply_to,created_at:r.created_at,deleted:r.deleted===true}))});
  }catch{return reply(503,{error:"gateway_unavailable"});}
 };
}
