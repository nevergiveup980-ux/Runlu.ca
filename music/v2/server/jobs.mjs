import {prepareCreation} from '../creation-contract.mjs';
import {isUUID} from './supabase-backend.mjs';
export function publicJob(row){return {id:row.id,status:row.status,mode:'validation_only',created_at:row.created_at,error_code:row.error_code||null,audio_available:false,provider_requests:0};}
// No provider dependency exists in this worker. Atomic DB claim prevents duplicate work.
export async function runFreeJob(store,owner,id){
 const claimed=await store.claim(owner,id);if(!claimed)return;
 try{prepareCreation(claimed.request_snapshot);}catch{await store.finish(owner,id,'failed','VALIDATION_FAILED');return;}
 await store.finish(owner,id,'validated',null);
}
export function createJobHandler({backend,store,enabled=false,allowedOrigins=[]}){
 return async request=>{
  const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'}});
  try{
   if(request.headers.get('origin')&&!allowedOrigins.includes(request.headers.get('origin')))return json({error_code:'ORIGIN_BLOCKED'},403);
   const url=new URL(request.url),path=url.pathname.replace(/^\/api\/music\//,'');
   if(path==='jobs/capabilities'&&request.method==='GET'){const ready=enabled&&(typeof store.health!=='function'||await store.health());return json({free_jobs_enabled:ready,backend_ready:ready,paid_generation_enabled:false,mode:'validation_only'});}
   if(!/^jobs(?:\/[0-9a-f-]+)?$/i.test(path))return json({error_code:'NOT_FOUND'},404);
   const auth=request.headers.get('authorization');if(!/^Bearer [^\s]+$/.test(auth||''))return json({error_code:'UNAUTHENTICATED'},401);
   const token=auth.slice(7),user=await backend.verify(token);if(!isUUID(user?.id)||user.is_anonymous)return json({error_code:'UNAUTHENTICATED'},401);
   if(request.method==='GET'&&path!=='jobs'){
    const id=path.slice(5);if(!isUUID(id))return json({error_code:'NOT_FOUND'},404);
    let job=await store.read(user.id,id,token);if(job?.owner_id===user.id&&enabled&&job.status==='running'&&Date.now()-Date.parse(job.started_at)>300000){await store.finish(user.id,id,'needs_review','WORKER_INTERRUPTED');job=await store.read(user.id,id,token);}
    if(!job||job.owner_id!==user.id)return json({error_code:'NOT_FOUND'},404);
    return json({job:publicJob(job)});
   }
   if(request.method!=='POST'||path!=='jobs')return json({error_code:'METHOD_NOT_ALLOWED'},405);
   if(!enabled)return json({error_code:'FREE_JOBS_NOT_CONFIGURED'},503);
   const key=request.headers.get('idempotency-key');if(!/^[A-Za-z0-9_-]{16,128}$/.test(key||''))return json({error_code:'INVALID_IDEMPOTENCY_KEY'},400);
   const text=await request.text();if(new TextEncoder().encode(text).length>65536)return json({error_code:'REQUEST_TOO_LARGE'},413);
   let input;try{input=JSON.parse(text);}catch{return json({error_code:'INVALID_REQUEST'},400);}
   if(input.mode!=='validation_only')return json({error_code:'PAID_GENERATION_DISABLED'},403);
   let project;try{project=prepareCreation(input.project).project;}catch{return json({error_code:'INVALID_REQUEST'},400);}
   const job=await store.submit(user.id,key,project);if(job.owner_id!==user.id)throw Error('BACKEND_UNAVAILABLE');
   await runFreeJob(store,user.id,job.id);
   const latest=await store.read(user.id,job.id,token);if(!latest||latest.owner_id!==user.id)throw Error('BACKEND_UNAVAILABLE');
   return json({job:publicJob(latest)},202);
  }catch(error){const code=['UNAUTHENTICATED','IDEMPOTENCY_CONFLICT','FREE_JOB_LIMIT'].includes(error.message)?error.message:'BACKEND_UNAVAILABLE';return json({error_code:code},code==='UNAUTHENTICATED'?401:code==='IDEMPOTENCY_CONFLICT'?409:code==='FREE_JOB_LIMIT'?429:503);}
 };
}
