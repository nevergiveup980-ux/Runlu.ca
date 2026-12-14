// TI-E07-E: independent Worker entrypoint candidate. No production registration.
// The legacy analytics handler is invoked in-process, never via a public URL.
import {createTrafficPreview} from './traffic-private-preview.mjs';
import legacy from './index-canonical.js';
export function createWorkerHandler(env,{analyticsHandler=legacy}={}){
 if(env?.TI_PREVIEW_HOST!=='ti-preview.runlu.ca'||!env.TI_ACCESS_ISSUER||!env.TI_ACCESS_AUDIENCE||!env.TI_OWNER_EMAIL)throw Error('Preview configuration unavailable');
 return createTrafficPreview({hostname:env.TI_PREVIEW_HOST,access:{issuer:env.TI_ACCESS_ISSUER,audience:env.TI_ACCESS_AUDIENCE,ownerEmail:env.TI_OWNER_EMAIL},readAnalytics:async days=>{
  if(!env.CF_ANALYTICS_TOKEN||!env.CF_ACCOUNT_ID)throw Error('Analytics configuration unavailable');
  const response=await analyticsHandler.fetch(new Request('https://ti-preview.runlu.ca/api/analytics?days='+days),{...env,RUNLU_HOST:'runlu.ca',RUNLU_TIME_ZONE:'America/Edmonton',RUNLU_HOME_COUNTRY:'CA'});
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('Analytics unavailable');
  return response.json();
 }});
}
export default {async fetch(request,env){
 try{return await createWorkerHandler(env)(request)}catch{return new Response('Preview unavailable',{status:503,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive'}})}
}};
