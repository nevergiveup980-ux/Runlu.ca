// Server-only access to approved generation infrastructure. No provider calls.
import {prepareCreation} from '../creation-contract.mjs';
import {isUUID} from './supabase-backend.mjs';
export const GENERATION_QUOTE_REVISION='lyria-3.5-usd-0.08-2026-11-30';
const PUBLIC_ERRORS=new Set(['CONFIRMATION_REQUIRED','PAID_GENERATION_DISABLED','GENERATION_DAILY_LIMIT','IDEMPOTENCY_CONFLICT','INVALID_JOB_REQUEST']);
export function createGenerationStore({url,publishableKey,serverKey,fetchImpl=fetch}){
 const origin=new URL(url).origin;
 if(!origin.startsWith('https://'))throw Error('INVALID_BACKEND');
 function ids(owner,id){if(!isUUID(owner)||(id!==undefined&&!isUUID(id)))throw Error('INVALID_JOB_REQUEST');}
 async function rpc(name,body){
  if(!serverKey)throw Error('PAID_GENERATION_DISABLED');
  const headers={apikey:serverKey,'Content-Type':'application/json'};
  if(!serverKey.startsWith('sb_secret_'))headers.Authorization='Bearer '+serverKey;
  try{
   const r=await fetchImpl(origin+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
   const data=await r.json();
   if(!r.ok)throw Error(PUBLIC_ERRORS.has(data?.message)?data.message:'BACKEND_UNAVAILABLE');
   return data;
  }catch(e){throw Error(PUBLIC_ERRORS.has(e.message)?e.message:'BACKEND_UNAVAILABLE');}
 }
 async function finish(owner,id,version,error){
  ids(owner,id);const rows=await rpc('runlu_music_generation_finish',{p_owner:owner,p_id:id,p_version:version,p_error:error});
  if(!Array.isArray(rows)||rows.length!==1||rows[0].owner_id!==owner||rows[0].id!==id)throw Error('BACKEND_UNAVAILABLE');
  return rows[0];
 }
 return Object.freeze({
  async submit({owner,key,project,quoteRevision,confirmed,newComposition}){
   ids(owner);if(!/^[A-Za-z0-9_-]{16,128}$/.test(key||''))throw Error('INVALID_JOB_REQUEST');
   if(confirmed!==true||newComposition!==true||quoteRevision!==GENERATION_QUOTE_REVISION)throw Error('CONFIRMATION_REQUIRED');
   const snapshot=prepareCreation(project).project;
   const row=await rpc('runlu_music_generation_submit',{p_owner:owner,p_key:key,p_snapshot:snapshot,p_quote:quoteRevision,p_confirm:true,p_new_composition:true});
   if(!row||row.owner_id!==owner||!isUUID(row.id))throw Error('BACKEND_UNAVAILABLE');return row;
  },
  async claimAuthorized(owner,id){
   ids(owner,id);const rows=await rpc('runlu_music_generation_claim',{p_owner:owner,p_id:id});
   if(!Array.isArray(rows)||rows.length>1)throw Error('BACKEND_UNAVAILABLE');
   if(!rows.length)return null;
   const row=rows[0];if(row.owner_id!==owner||row.id!==id||row.status!=='running'||row.attempt_count!==1||row.authorization_consumed!==true)throw Error('BACKEND_UNAVAILABLE');return row;
  },
  async complete(owner,id,version){if(!isUUID(version))throw Error('INVALID_JOB_REQUEST');return finish(owner,id,version,null);},
  needsReview:(owner,id,error)=>finish(owner,id,null,['GENERATION_OR_PUBLISH_UNCERTAIN','WORKER_INTERRUPTED'].includes(error)?error:'GENERATION_OR_PUBLISH_UNCERTAIN'),
  async read(owner,id,token){
   ids(owner,id);if(typeof token!=='string'||!token||/\s/.test(token))throw Error('UNAUTHENTICATED');
   const query=new URLSearchParams({select:'id,owner_id,status,created_at,started_at,finished_at,version_id,error_code',owner_id:'eq.'+owner,id:'eq.'+id,limit:'1'});
   try{
    const r=await fetchImpl(origin+'/rest/v1/runlu_music_generation_jobs?'+query,{headers:{apikey:publishableKey,Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw Error('BACKEND_UNAVAILABLE');const rows=await r.json();
    if(!Array.isArray(rows)||rows.length>1)throw Error('BACKEND_UNAVAILABLE');
    const row=rows[0];if(row&&(row.owner_id!==owner||row.id!==id))throw Error('BACKEND_UNAVAILABLE');return row||null;
   }catch{throw Error('BACKEND_UNAVAILABLE');}
  }
 });
}
