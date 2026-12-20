// Server-only candidate. verifyAccess must validate the real private PULSE session.
export function makeCapacityHandler({origin,verifyAccess,store}){
 if(new URL(origin).protocol!=="https:"||typeof verifyAccess!=="function"||typeof store?.history!=="function")throw Error("invalid_config");
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const integer=v=>{if(typeof v==="string"&&/^\d+$/.test(v))v=Number(v);if(!Number.isSafeInteger(v)||v<0)throw Error("invalid_metric");return v;};
 return async req=>{
  if(req.method!=="POST")return reply({error:"method_not_allowed"},405);
  if(req.headers.get("origin")!==origin)return reply({error:"forbidden"},403);
  if(req.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return reply({error:"invalid_request"},400);
  try{
   const actor=await verifyAccess(req);
   if(actor?.privatePulse!==true||actor?.capacity!==true)return reply({error:"forbidden"},403);
   const reader=req.body?.getReader();if(!reader)return reply({error:"invalid_request"},400);
   let size=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();return reply({error:"too_large"},413);}parts.push(value);}
   let data;try{data=JSON.parse(await new Blob(parts).text());}catch{return reply({error:"invalid_request"},400);}
   if(data?.action!=="history"||![7,30,90].includes(data.days))return reply({error:"invalid_request"},400);
   const rows=await store.history(data.days);
   if(!Array.isArray(rows)||rows.length>data.days)throw Error("invalid_history");
   const history=rows.map(r=>{
    const measured=new Date(r.measured_at),day=String(r.day).slice(0,10);
    if(!Number.isFinite(measured.getTime())||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error("invalid_date");
    const row={day,measured_at:measured.toISOString(),database_bytes:integer(r.database_bytes),garden_bytes:integer(r.garden_bytes),messages_total:integer(r.messages_total),messages_24h:integer(r.messages_24h)};
    if(row.database_bytes===0||row.garden_bytes>row.database_bytes||row.messages_24h>row.messages_total)throw Error("invalid_metric");
    return row;
   }).sort((a,b)=>a.day.localeCompare(b.day));
   return reply({history,snapshot:history.at(-1)??null,previous:history.at(-2)??null});
  }catch{return reply({error:"service_unavailable"},503);}
 };
}
