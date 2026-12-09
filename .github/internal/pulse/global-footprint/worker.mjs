import {createAccessAuthorizer} from './access.mjs';
import {createCloudflareReader} from './provider.mjs';
import {pulseWithFootprint} from './integration.mjs';
import {captureWindows} from './server.mjs';
// Build with historic legacy Worker source plus private runtime bindings; not a standalone deployment.
export function makePulseWorker({legacy,assets,logger=console}){
 if(typeof legacy?.fetch!=='function'||!assets?.['index.html'])throw Error('Missing legacy Worker or assets');
 let authKey,authorizer;
 function authorization(env){
   const config={issuer:env.GF_ACCESS_ISSUER,audience:env.GF_ACCESS_AUD,ownerEmail:env.GF_OWNER_EMAIL};
   const key=JSON.stringify(config);
   if(key!==authKey){
     try{authorizer=createAccessAuthorizer(config);}catch{authorizer=()=>false;}
     authKey=key;
   }
   return authorizer??(()=>false);
 }
 return {
   fetch(request,env,ctx){
     const authorize=async request=>{
       const identityContext=ctx?.access;
       if(identityContext&&identityContext.aud===env.GF_ACCESS_AUD&&typeof identityContext.getIdentity==='function'){
         try{
           const identity=await identityContext.getIdentity();
           if(typeof identity?.email==='string'){
             return typeof env.GF_OWNER_EMAIL==='string'&&identity.email.toLowerCase()===env.GF_OWNER_EMAIL.toLowerCase();
           }
         }catch{/* Verify the original signed app assertion instead. */}
       }
       return authorization(env)(request);
     };
     return pulseWithFootprint(request,env,ctx,{
       legacyFetch:(...args)=>legacy.fetch(...args),authorize,assets,db:env.GF_DB,
       host:env.RUNLU_HOST,deliveryHost:env.GF_DELIVERY_HOST
     });
   },
   async scheduled(controller,env,ctx){
     if(typeof legacy.scheduled==='function')await legacy.scheduled(controller,env,ctx);
     if(env.GF_CAPTURE_ENABLED!=='true'||!env.GF_DB||!env.RUNLU_HOST)return;
     let readWindow;
     try{readWindow=createCloudflareReader({account:env.CF_ACCOUNT_ID,token:env.CF_ANALYTICS_TOKEN,expectedHost:env.RUNLU_HOST});}
     catch{logger.warn('GF-001 capture configuration unavailable');return;}
     const result=await captureWindows({db:env.GF_DB,host:env.RUNLU_HOST,readWindow,now:new Date(controller.scheduledTime)});
     // Operational statuses only: no token, raw data, country numbers or provider error bodies.
     logger.info('GF-001 capture status',result.map(x=>x.status==='rejected'?'rejected':x.value.status??(x.value.inserted?'stored':'existing')));
   }
 };
}
