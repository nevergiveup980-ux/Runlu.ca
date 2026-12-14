// TI-001 E05: offline summary of normalized security event samples.
// Event counts are not request counts. No automatic blocking or identity inference.
const actions=new Set(['block','challenge','managed_challenge','log','skip','other']);
const sources=new Set(['custom_rule','managed_rule','rate_limit','other']);
export function summarizeSecurityEvents(rows,{host,start,end,coverage}={}){
 const unavailable=reason=>({status:'unavailable',reason,eventCount:null,observedDistinctRequestIds:null});
 const a=Date.parse(start),b=Date.parse(end);
 if(typeof host!=='string'||!host||typeof start!=='string'||typeof end!=='string'||!Number.isFinite(a)||!Number.isFinite(b)||a>=b||!['sampled','complete','unknown'].includes(coverage)||!Array.isArray(rows))return unavailable('INVALID_SCOPE');
 const ids=new Map(),requests=new Set(),byAction={},bySource={};
 let missing=0,duplicates=0;
 for(const r of rows){
  if(!r||r.host!==host||typeof r.time!=='string'||!Number.isFinite(Date.parse(r.time))||Date.parse(r.time)<a||Date.parse(r.time)>=b||typeof r.eventId!=='string'||!r.eventId||!actions.has(r.action)||!sources.has(r.source))return unavailable('INVALID_EVENT');
  const requestId=r.requestId??null;
  if(requestId!==null&&(typeof requestId!=='string'||!requestId))return unavailable('INVALID_REQUEST_ID');
  const signature=JSON.stringify([r.time,r.action,r.source,requestId]);
  if(ids.has(r.eventId)){if(ids.get(r.eventId)!==signature)return unavailable('CONFLICTING_EVENT_ID');duplicates++;continue;}
  ids.set(r.eventId,signature);
  if(requestId===null)missing++;else requests.add(requestId);
  byAction[r.action]=(byAction[r.action]??0)+1;
  bySource[r.source]=(bySource[r.source]??0)+1;
 }
 return {status:'observed',coverage,eventCount:ids.size,observedDistinctRequestIds:requests.size,eventsWithoutRequestId:missing,duplicateRows:duplicates,byAction,bySource,
  totalUniqueRequests:coverage==='complete'&&missing===0?requests.size:null,attackConfirmed:null,breachConfirmed:null,
  reason:'SECURITY_ACTION_NOT_PROOF_OF_ATTACK_OR_BREACH'};
}
