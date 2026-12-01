// Trusted worker contract, deliberately not mounted on an HTTP route.
// Store must atomically claim a persisted, authorized single-attempt job belonging
// to owner, consuming its one-shot authorization before returning the snapshot.
// Never implement claimAuthorized as a read followed by a separate write.
import {prepareCreation} from '../creation-contract.mjs';
export function createGenerationWorker({store,provider,publisher}){
 return async function run({owner,id}){
  const job=await store.claimAuthorized(owner,id);
  if(!job)return {processed:false};
  try{
   if(job.owner_id!==owner||job.id!==id||job.status!=='running'||job.authorization_consumed!==true)throw Error('INVALID_CLAIM');
   const {project}=prepareCreation(job.request_snapshot);
   const audio=await provider.generate(project);
   // Must decode full MP3, upload without upsert, read back/hash, then atomically
   // publish owner-bound song/version metadata. No raw audio URL returned.
   const version=await publisher.publishVerified({owner,jobId:id,project,...audio});
   if(!version||typeof version.version_id!=='string'||!version.version_id)throw Error('PUBLISH_FAILED');
   await store.complete(owner,id,version.version_id);
   return {processed:true,status:'completed',version_id:version.version_id};
  }catch{
   // Uncertain billing/storage must never cause another generation attempt.
   await store.needsReview(owner,id,'GENERATION_OR_PUBLISH_UNCERTAIN');
   return {processed:true,status:'needs_review'};
  }
 };
}
