// Only for normalized rows from a trusted server-side provider adapter.
// No live provider mapping is implemented here. Never expose as a public endpoint.
// Provider identity and risk are independent axes; a block alone is not a risk verdict.
import {classifyTraffic} from './traffic-classifier.mjs';
const kinds=new Set(['browser','curl','automation']);
const actions=new Set(['none','block','challenge','other']);
export function assessProviderRow(row, {expectedHost}={}) {
  if(typeof expectedHost!=='string'||!expectedHost||!row||row.host!==expectedHost||
     row.source!=='HTTP_REQUEST'||!Number.isSafeInteger(row.count)||row.count<0)
    return {status:'unavailable',count:null,category:'UNKNOWN',risk:'unknown'};
  // Until a documented provider verifier is connected, never promote identity,
  // internal traffic, human interaction or suspicious behavior from raw fields.
  const evidence={source:'HTTP_REQUEST',clientKind:kinds.has(row.clientKind)?row.clientKind:undefined,
    securityAction:actions.has(row.securityAction)?row.securityAction:undefined};
  return {status:'observed',count:row.count,...classifyTraffic(evidence),
    risk:'unknown',securityAction:evidence.securityAction??'unknown'};
}
