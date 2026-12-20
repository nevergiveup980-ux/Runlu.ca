// Explicit server-only mount. verifyModerator must validate the actual session and role.
export function makeModerationHandler({origin,verifyModerator,store}){
 if(typeof verifyModerator!=="function"||!store||new URL(origin).protocol!=="https:")throw new Error("invalid_config");
 const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
 const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 return async req=>{
  if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
  if(req.headers.get("origin")!==origin)return reply({error:"forbidden"},403);
  if(req.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return reply({error:"invalid_request"},400);
  try{
   const actor=await verifyModerator(req);
   if(!actor||actor.role!=="rcg_moderator"||!uuid(actor.id))return reply({error:"forbidden"},403);
   const reader=req.body?.getReader();if(!reader)return reply({error:"invalid_request"},400);
   let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return reply({error:"too_large"},413);}parts.push(value);}
   let data;try{data=JSON.parse(await new Blob(parts).text());}catch{return reply({error:"invalid_request"},400);}
   if(!data||typeof data!=="object"||Array.isArray(data))return reply({error:"invalid_request"},400);
   if(data.action==="queue"){
    const c=data.before??null;if(c&&(!uuid(c.id)||typeof c.time!=="string"||!Number.isFinite(Date.parse(c.time))))return reply({error:"invalid_cursor"},400);
    const rows=await store.queue(c);return reply({rows:rows.slice(0,30).map(r=>({report_id:r.report_id,message_id:r.message_id,reason:r.reason,reported_at:r.reported_at,body:r.deleted?null:r.body,deleted:r.deleted===true}))});
   }
   const reason=typeof data.reason==="string"?data.reason.trim():"";
   if(!reason||Array.from(reason).length>500)return reply({error:"invalid_reason"},400);
   if(data.action==="resolve"&&uuid(data.report)&&["dismiss","remove"].includes(data.decision))return reply({changed:await store.resolve(actor.id,data.report,data.decision,reason)===true});
   if(data.action==="block"&&uuid(data.message)&&typeof data.blocked==="boolean")return reply({changed:await store.block(actor.id,data.message,data.blocked,reason)===true});
   return reply({error:"invalid_request"},400);
  }catch{return reply({error:"service_unavailable"},503);}
 };
}
