// Preview-only fail-closed UTC window. Both clocks are server-side; never accept a client deadline.
export const MAX_WINDOW_MS=30*60*1000;
export const COMMIT_MARGIN_MS=5000;
const parseUtc=value=>{
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return null;
 const n=Date.parse(value);
 return Number.isSafeInteger(n)&&new Date(n).toISOString()===value?n:null;
};
export function configuredWindow(env,now=Date.now()){
 const from=parseUtc(env?.RCG_WRITE_FROM_UTC),until=parseUtc(env?.RCG_WRITE_UNTIL_UTC);
 if(from===null||until===null||!Number.isSafeInteger(now)||now<0||until-from>MAX_WINDOW_MS||until-from<=COMMIT_MARGIN_MS)return null;
 const cutoff=until-COMMIT_MARGIN_MS;
 if(now<from||now>=cutoff)return null;
 return {from,until,cutoff};
}
// Within one Worker instance a backwards wall clock or observed closure latches the same window shut.
// Restarts cannot preserve this in-memory latch; the absolute database clock fence is independent.
export function createWindowClock(){
 let key=null,last=-1,closed=false;
 return (env,now=Date.now())=>{
  const next=JSON.stringify([env?.RCG_WRITE_FROM_UTC,env?.RCG_WRITE_UNTIL_UTC]);
  if(next!==key){key=next;last=-1;closed=false;}
  if(!Number.isSafeInteger(now)||now<last){closed=true;return null;}
  last=now;
  const window=configuredWindow(env,now);
  if(!window){closed=true;return null;}
  return closed?null:window;
 };
}
// D1 batch is transactional. An intentionally overflowing integer expression is a SQLite error,
// so both the pre- and post-mutation database-time checks abort the entire batch on expiry.
// SQL now is the database statement clock, not a guarantee of the physical commit timestamp.
export function fenceStatement(db,window){
 // unixepoch('subsec') is validated in real local D1; NULL/unsupported clock fails the CASE.
 const ms="CAST(unixepoch('subsec')*1000 AS INTEGER)";
 return db.prepare("SELECT CASE WHEN "+ms+">=? AND "+ms+"<? THEN 1 ELSE abs(-9223372036854775808) END AS rcg_write_fence").bind(window.from,window.cutoff);
}
export function createWriteFence(db,window,recheck){
 async function many(statements){
  if(!window||!recheck())throw Error("preview_read_only");
  try{
   const result=await db.batch([fenceStatement(db,window),...statements,fenceStatement(db,window)]);
   return result.slice(1,-1);
  }catch(e){
   if(!recheck()||/integer overflow/i.test(String(e?.message)))throw Error("preview_read_only");
   throw e;
  }
 }
 return Object.freeze({many,one:async statement=>(await many([statement]))[0]});
}
