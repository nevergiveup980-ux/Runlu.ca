import {asrSrt} from './segments.mjs';
const $=id=>document.getElementById(id);
let worker=null,ready=false,running=false,selected=null,source=null,epoch=0,offset=0,duration=0;
function say(s){$('status').textContent=s;}
function controls(){
 $('init').disabled=!!worker;$('cancel').disabled=!worker;
 $('file').disabled=!ready||running;$('recognize').disabled=!ready||running||!selected;
 $('start').disabled=running;$('lang').disabled=running;
 $('export').disabled=running||!$('result').value;
}
function stop(){
 epoch++;worker?.terminate();worker=null;ready=false;running=false;
 $('progress').hidden=true;say('已停止 · 未生成新结果 / Stopped');controls();
}
$('cancel').onclick=stop;
$('init').onclick=()=>{
 if(worker)return;
 if(!window.Worker||!window.WebAssembly){say('此浏览器不支持本机运行 / Browser unsupported');return;}
 const attempt=++epoch;
 try{
  worker=new Worker('./worker.mjs',{type:'module'});
  worker.onerror=()=>{if(attempt!==epoch)return;stop();say('模型运行失败 / Runtime could not initialize');};
  worker.onmessage=({data})=>{
   if(attempt!==epoch)return;
   if(data.type==='progress'){
    $('progress').hidden=false;if(data.progress===null)$('progress').removeAttribute('value');else $('progress').value=data.progress;
    say('正在下载 / Loading '+(data.file||data.phase)+(data.progress!==null?' '+data.progress+'%':''));
   }else if(data.type==='ready'){ready=true;$('progress').hidden=true;say('模型就绪 · 请选择歌曲 / Model ready');controls();}
   else if(data.type==='result'){
    try{$('result').value=asrSrt(data.chunks,offset,duration);say('识别初稿已生成，请试听校对 / Review draft');}
    catch(e){$('result').value='';say('未取得可靠时间戳 / '+e.message);}
    running=false;controls();
   }else if(data.type==='error'){
    const msg=data.message;if(data.stage==='init')stop();else{running=false;controls();}
    $('progress').hidden=true;say('实验失败 / '+msg);
   }
  };
  say('正在初始化 / Initializing');worker.postMessage({type:'init'});controls();
 }catch(e){stop();say('无法初始化 / '+e.message);}
};
$('file').onchange=()=>{
 const f=$('file').files[0];selected=null;$('result').value='';
 if(source)URL.revokeObjectURL(source);source=null;$('audio').pause();$('audio').removeAttribute('src');$('audio').hidden=true;
 if(f&&f.size>0&&f.size<=12*1024*1024){
  selected=f;source=URL.createObjectURL(f);$('audio').src=source;$('audio').hidden=false;say('已选择歌曲 / Audio selected');
 }else say('请选择不超过 12 MiB 的音频 / Choose audio up to 12 MiB');
 $('file').value='';controls();
};
$('recognize').onclick=async()=>{
 if(!worker||!ready||running||!selected)return;
 const current=epoch,begin=$('start').valueAsNumber,language=$('lang').value,file=selected;
 if(!Number.isFinite(begin)||begin<0||begin>600){say('起点无效 / Invalid start');return;}
 running=true;$('result').value='';say('解码本地音频 / Decoding locally');controls();
 let ctx;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');
  ctx=new Audio({sampleRate:16000});const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
  if(current!==epoch)return;
  if(decoded.duration>600||begin>=decoded.duration)throw Error('Audio exceeds ten minutes or invalid start');
  const n=Math.min(320000,Math.floor((decoded.duration-begin)*16000));if(n<1600)throw Error('Fragment too short');
  const pcm=new Float32Array(n),rate=decoded.sampleRate;
  for(let ch=0;ch<decoded.numberOfChannels;ch++){
   const src=decoded.getChannelData(ch);
   for(let i=0;i<n;i++){const p=(begin+i/16000)*rate,a=Math.min(src.length-1,Math.floor(p)),b=Math.min(src.length-1,a+1);pcm[i]+=(src[a]+(src[b]-src[a])*(p-a))/decoded.numberOfChannels;}
  }
  offset=begin;duration=n/16000;
  if(current!==epoch||!worker)return;
  say('本机识别中 · 请保持页面打开 / Transcribing locally');worker.postMessage({type:'transcribe',audio:pcm,language},[pcm.buffer]);
 }catch(e){if(current===epoch){running=false;say('无法识别 / '+e.message);controls();}}
 finally{if(ctx)await ctx.close().catch(()=>{});}
};
$('export').onclick=()=>{
 if(!$('result').value)return;
 const u=URL.createObjectURL(new Blob([$('result').value],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='RUNLU-ASR-draft.srt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
};
controls();
