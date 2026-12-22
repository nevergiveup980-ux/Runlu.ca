// Preview-only fail-closed UTC window; neither client time nor request parameters authorize writes.
export const MAX_WINDOW_MS=30*60*1000;
export const COMMIT_MARGIN_MS=60*1000;
// An immutable release identity embedded in the audited build; not a self-referential Git commit SHA.
// A future write-capable release MUST use a new identity and an independently reviewed grant.
// No environment value can substitute for this build constant.
export const RELEASE_ID="7a9c2644af38c0a49dae0316efde87968fe4c059fdaf8b05c6503569fab63f49";
const parseUtc=value=>{
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))return null;
 const n=Date.parse(value);
 return Number.isSafeInteger(n)&&n>=0&&new Date(n).toISOString()===value?n:null;
};
export function configuredWindow(env,now=Date.now()){
 const from=parseUtc(env?.RCG_WRITE_FROM_UTC),until=parseUtc(env?.RCG_WRITE_UNTIL_UTC);
 if(from===null||until===null||!Number.isSafeInteger(now)||now<0||until-from>MAX_WINDOW_MS||until-from<=COMMIT_MARGIN_MS)return null;
 const cutoff=until-COMMIT_MARGIN_MS;
 if(now<from||now>=cutoff)return null;
 return {from,until,cutoff};
}
export function grantWindow(env,now=Date.now()){
 const window=configuredWindow(env,now),grantId=env?.RCG_WRITE_GRANT_ID;
 if(!window||typeof grantId!=="string"||!/^([0-9a-f]{32})$/.test(grantId)||env?.RCG_WRITE_RELEASE_ID!==RELEASE_ID)return null;
 return {...window,grantId,releaseId:RELEASE_ID};
}
// A backwards wall clock or observed closure latches an individual grant shut within this isolate.
// Persistent closure is independently enforced by D1. An isolate restart cannot preserve this memory.
export function createWindowClock(){
 const observations=new Map();
 return (env,now=Date.now())=>{
  // Trusted deployment configuration selects the grant. Time changes cannot reset its latch.
  const id=env?.RCG_WRITE_GRANT_ID;
  const key=typeof id==="string"&&/^[0-9a-f]{32}$/.test(id)?id:JSON.stringify([env?.RCG_WRITE_FROM_UTC,env?.RCG_WRITE_UNTIL_UTC]);
  const state=observations.get(key)||{last:-1,closed:false};
  observations.set(key,state);
  if(!Number.isSafeInteger(now)||now<state.last){state.closed=true;return null;}
  state.last=now;
  const window=configuredWindow(env,now);
  if(!window){state.closed=true;return null;}
  return state.closed?null:window;
 };
}
export function sameGrant(a,b){
 return !!a&&!!b&&a.grantId===b.grantId&&a.releaseId===b.releaseId&&a.from===b.from&&a.until===b.until&&a.cutoff===b.cutoff;
}
export const DB_TIME_MS="CAST(ROUND(unixepoch('subsec')*1000) AS INTEGER)";
const grantPredicate=`EXISTS(SELECT 1 FROM rcg_write_grants
 WHERE grant_id=? AND release_id=? AND from_ms=? AND until_ms=? AND closed_ms IS NULL
 AND seq=(SELECT MAX(seq) FROM rcg_write_grants)
 AND ${DB_TIME_MS}>=from_ms AND ${DB_TIME_MS}<until_ms-${COMMIT_MARGIN_MS})`;
const args=w=>[w.grantId,w.releaseId,w.from,w.until];
export async function grantEligible(db,window){
 try{
  if(!window||window.releaseId!==RELEASE_ID)return false;
  return (await db.prepare(`SELECT CASE WHEN ${grantPredicate} THEN 1 ELSE 0 END AS allowed`).bind(...args(window)).first())?.allowed===1;
 }catch{return false;}
}
// Ordered D1 batch; each SQL guard checks the same latest immutable grant and database statement time.
// An overflow raises an error, rolling back the entire batch. This is not physical commit-time proof.
export function fenceStatement(db,window){
 if(!window||window.releaseId!==RELEASE_ID)throw Error("preview_read_only");
 return db.prepare(`SELECT CASE WHEN ${grantPredicate} THEN 1 ELSE abs(-9223372036854775808) END AS rcg_write_fence`).bind(...args(window));
}
export function createWriteFence(db,window,recheck){
 async function many(statements){
  if(!window||!recheck())throw Error("preview_read_only");
  try{
   const result=await db.batch([fenceStatement(db,window),...statements,fenceStatement(db,window)]);
   return result.slice(1,-1);
  }catch(e){
   // Fail closed for any storage or authorization failure; never mask success as guaranteed rollback.
   if(!recheck()||/integer overflow|rcg_write_grants/i.test(String(e?.message)))throw Error("preview_read_only");
   throw e;
  }
 }
 return Object.freeze({many,one:async statement=>(await many([statement]))[0]});
}
