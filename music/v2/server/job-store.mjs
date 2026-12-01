// Privileged credentials stay in the deployment environment. Never sent to browsers.
export function createJobStore({url,publishableKey,serverKey,fetchImpl=fetch}){
 const origin=new URL(url).origin;
 async function rpc(name,body){
  if(!serverKey)throw Error('FREE_JOBS_NOT_CONFIGURED');
  const headers={apikey:serverKey,'Content-Type':'application/json'};
  if(!serverKey.startsWith('sb_secret_'))headers.Authorization='Bearer '+serverKey;
  const response=await fetchImpl(origin+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(['IDEMPOTENCY_CONFLICT','FREE_JOB_LIMIT'].includes(data.message)?data.message:'BACKEND_UNAVAILABLE');}
  const data=await response.json();return Array.isArray(data)?data[0]:data;
 }
 return {
  async health(){
   if(!serverKey)return false;
   const headers={apikey:serverKey};if(!serverKey.startsWith('sb_secret_'))headers.Authorization='Bearer '+serverKey;
   try{const response=await fetchImpl(origin+'/rest/v1/runlu_music_jobs?select=id&limit=0',{headers,redirect:'error',signal:AbortSignal.timeout(5000)});if(!response.ok)return false;const rows=await response.json();return Array.isArray(rows)&&rows.length===0;}catch{return false;}
  },
  submit:(owner,key,project)=>rpc('runlu_music_job_submit',{p_owner:owner,p_key:key,p_snapshot:project}),
  claim:(owner,id)=>rpc('runlu_music_job_claim',{p_owner:owner,p_id:id}),
  finish:(owner,id,status,error)=>rpc('runlu_music_job_finish',{p_owner:owner,p_id:id,p_status:status,p_error:error}),
  async read(owner,id,token){const query=new URLSearchParams({select:'id,owner_id,status,mode,created_at,started_at,error_code',owner_id:'eq.'+owner,id:'eq.'+id,limit:'1'});
   const r=await fetchImpl(origin+'/rest/v1/runlu_music_jobs?'+query,{headers:{apikey:publishableKey,Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status===401?'UNAUTHENTICATED':'BACKEND_UNAVAILABLE');return (await r.json())[0]||null;}
 };
}
