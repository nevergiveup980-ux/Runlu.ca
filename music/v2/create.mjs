import {requestMusicJob} from './cloud.mjs';
import {prepareCreation} from './creation-contract.mjs';
const $=id=>document.getElementById(id),keys=['title','prompt','voice','style','language','lyrics'],storageKey='runlu_music_creation_v1';
let checked=null;const urls=new Set();
const read=()=>Object.fromEntries(keys.map(key=>[key,$('create-'+key).value]));
const message=text=>{$('create-status').textContent=text;};
function invalidate(){checked=null;$('create-review').hidden=true;message('草稿已更改，请重新检查。');}
for(const key of keys)$('create-'+key).addEventListener('input',invalidate);
$('create-form').onsubmit=event=>{event.preventDefault();try{checked=prepareCreation(read());$('create-review-text').textContent=JSON.stringify(checked.project,null,2);$('create-review').hidden=false;message('创作内容检查完成。尚未提交生成任务，也没有生成音频。');}catch(error){message(error.message);}};
$('create-save').onclick=()=>{try{const result=prepareCreation(read());localStorage.setItem(storageKey,JSON.stringify(result.project));message('创作草稿已保存在此浏览器。');}catch(error){message(error.name==='QuotaExceededError'?'草稿保存失败，请导出备份。':error.message);}};
$('create-export').onclick=()=>{try{const result=prepareCreation(read());const url=URL.createObjectURL(new Blob([JSON.stringify(result.project,null,2)],{type:'application/json'}));urls.add(url);const a=document.createElement('a');a.href=url;a.download='RUNLU-creation-draft.json';a.click();message('已导出创作草稿，没有提交生成任务。');}catch(error){message(error.message);}};
$('create-template').onclick=async()=>{
 try{const response=await fetch('/music-studio-tools/when-the-lights-go-down-v2.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('配置文件暂不可用，请稍后重试。');const p=await response.json();const values={title:p.title,prompt:p.notes,voice:p.voice,style:p.style,language:p.language,lyrics:p.lyrics};prepareCreation(values);for(const key of keys)$('create-'+key).value=values[key];invalidate();message('已填入 V2 示例，可修改后检查；尚未生成歌曲。');}catch(error){message(error.message);}
};
try{const raw=localStorage.getItem(storageKey);if(raw){const draft=prepareCreation(JSON.parse(raw)).project;for(const key of keys)$('create-'+key).value=draft[key];message('已恢复此浏览器中的创作草稿。');}}catch{message('旧草稿无法读取，请重新填写或使用导出的备份。');}
window.addEventListener('pagehide',()=>{for(const url of urls)URL.revokeObjectURL(url);});

// Explicit, authenticated, free-only task submission. Never automatic retries.
const pendingKey='runlu_music_free_job_pending',lastKey='runlu_music_last_free_job';
let currentJob=null;
function jobMessage(text){$('create-job-status').textContent=text;}
function showJob(job){
 if(!job||!/^[0-9a-f-]{36}$/i.test(job.id)||job.mode!=='validation_only'||job.audio_available!==false)throw Error('任务服务响应异常，请手动刷新。');
 currentJob=job.id;$('create-job-id').textContent=job.id;$('create-job-detail').hidden=false;
 const states={queued:'免费任务已排队，尚未生成歌曲。',running:'正在执行免费参数检查，未调用音乐模型。',validated:'免费任务验证完成，没有生成音频，也没有扣费。',failed:'免费任务检查失败，请修改创作内容后重试。',needs_review:'任务中断，需要人工核查；不会自动重新执行。'};
 jobMessage(states[job.status]||'任务状态无法识别，请手动刷新。');
 try{localStorage.setItem(lastKey,job.id);}catch{/* Status stays in page memory. */}
}
$('create-test-job').onclick=async()=>{
 $('create-test-job').disabled=true;
 try{
  const project=prepareCreation(read()).project;
  const response=await fetch('/api/music/jobs/capabilities',{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('任务服务暂不可用，请稍后手动重试。');const capability=await response.json();
  if(capability.free_jobs_enabled!==true||capability.paid_generation_enabled!==false)throw Error('免费任务服务尚待配置，请联系管理员。');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(project))))).map(b=>b.toString(16).padStart(2,'0')).join('');
  let pending;try{pending=JSON.parse(localStorage.getItem(pendingKey)||'null');}catch{/* New explicit request. */}
  if(pending?.hash!==hash||!pending?.key)pending={hash,key:crypto.randomUUID()};
  localStorage.setItem(pendingKey,JSON.stringify(pending));
  jobMessage('正在提交免费联调任务，不会生成音频或扣费。');
  const result=await requestMusicJob('jobs',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':pending.key},body:JSON.stringify({mode:'validation_only',project})});showJob(result.job);
 }catch(error){jobMessage(error.message);}finally{$('create-test-job').disabled=false;}
};
$('create-job-refresh').onclick=async()=>{
 $('create-job-refresh').disabled=true;
 try{const id=currentJob||localStorage.getItem(lastKey);if(!id||!/^[0-9a-f-]{36}$/i.test(id))throw Error('尚无可恢复的任务，请先提交免费任务。');const result=await requestMusicJob('jobs/'+id);showJob(result.job);}catch(error){$('create-job-detail').hidden=true;jobMessage(error.message);}finally{$('create-job-refresh').disabled=false;}
};
window.addEventListener('runlu:music-session-ended',()=>{currentJob=null;$('create-job-id').textContent='';$('create-job-detail').hidden=true;jobMessage('登录后可提交或恢复本人的免费任务。');});
