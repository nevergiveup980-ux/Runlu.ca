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
