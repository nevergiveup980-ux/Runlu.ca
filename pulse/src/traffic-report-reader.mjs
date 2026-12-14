// TI-E07-B: isolated candidate adapter; not a route or an authenticator.
// Caller must supply an already-authorized server-side reader.
// No network, secrets, request headers, raw pages, IPs or provider error strings in output.
import {auditTraffic} from './traffic-integrity-audit.mjs';
const unavailable=reason=>({status:'unavailable',reason,source:'RUM',audit:null,http:null,security:null,humanVisitors:null});
export async function readTrafficReport({readAnalytics,days=7}={}){
 if(typeof readAnalytics!=='function'||![1,7,30].includes(days))return unavailable('INVALID_READER_OR_RANGE');
 try{
  const data=await readAnalytics(days);
  if(data?.meta?.days!==days||data?.meta?.timeZone!=='America/Edmonton'||data?.meta?.readOnly!==true)
   return unavailable('UNVERIFIED_SCOPE');
  const audit=auditTraffic(data,'runlu.ca');
  if(audit.status==='unavailable')return unavailable('AUDIT_UNAVAILABLE');
  return {status:'observed',source:'RUM',host:'runlu.ca',days,start:data.meta.start,end:data.meta.end,
    audit,http:null,security:null,humanVisitors:null};
 }catch{return unavailable('READER_UNAVAILABLE');}
}
