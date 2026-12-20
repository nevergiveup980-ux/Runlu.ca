// Candidate only. Not wired to any production route.
// Persistent cookies deliberately disabled until server expiry/revocation exists.
export function makeGateway({origin,upstream,ingressSecret,clientKey,fetcher=fetch}){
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
   // Read-only until credential lifecycle and CSRF integration are verified.
   if(!body||body.action!=="history")return reply(503,{error:"session_not_enabled"});
   const key=await clientKey(req);
   if(typeof key!=="string"||!key||key.length>256)return reply(403,{error:"invalid_ingress"});
   const result=await fetcher(target,{method:"POST",redirect:"error",headers:{"Content-Type":"application/json","Origin":origin,"x-rcg-ingress":ingressSecret,"x-rcg-client-key":key},body:JSON.stringify({action:"history",room:body.room,before:body.before??null})});
   if(!result.ok)return reply(result.status>=500?503:400,{error:"history_unavailable"});
   const data=await result.json();
   if(!Array.isArray(data.messages))return reply(502,{error:"invalid_response"});
   return reply(200,{messages:data.messages.slice(0,30).map(r=>({id:r.id,nickname:r.deleted?null:r.nickname,body:r.deleted?null:r.body,reply_to:r.reply_to,created_at:r.created_at,deleted:r.deleted===true}))});
  }catch{return reply(503,{error:"gateway_unavailable"});}
 };
}
