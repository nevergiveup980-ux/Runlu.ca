import {asrSrt,asrCues,cuesSrt,planWindows,parseSrt,missingWindows,repairWindows,mergeRepairCues} from './segments.mjs';
const $=id=>document.getElementById(id);
let worker=null,ready=false,running=false,selected=null,source=null,epoch=0,offset=0,duration=0,job=null,gaps=[],repairEligible=false,repairImported=false,pendingDraft=null,draftReadId=0;
const rows={"notReady": ["Not initialized", "等待主动初始化", "等待主動初始化", "Non initialisé", "Sin inicializar"], "stop": ["Stopped", "已停止", "已停止", "Arrêté", "Detenido"], "unsupported": ["Browser unsupported", "此浏览器不支持本机运行", "此瀏覽器不支援本機執行", "Navigateur non compatible", "Navegador no compatible"], "initFail": ["Runtime could not initialize", "模型运行失败", "模型執行失敗", "Échec du moteur", "Error del motor"], "loading": ["Loading", "正在下载", "正在下載", "Chargement", "Cargando"], "ready": ["Model ready", "模型就绪 · 请选择歌曲", "模型就緒 · 請選擇歌曲", "Modèle prêt", "Modelo listo"], "review": ["Review draft", "识别初稿已生成，请试听校对", "辨識初稿已產生，請試聽校對", "Vérifiez le brouillon", "Revisa el borrador"], "badTimes": ["No valid timestamps", "未取得可靠时间戳", "未取得可靠時間戳", "Repères non valides", "Tiempos no válidos"], "error": ["Experiment failed", "实验失败", "實驗失敗", "Échec de l’expérience", "Falló el experimento"], "initializing": ["Initializing", "正在初始化", "正在初始化", "Initialisation", "Inicializando"], "initError": ["Could not initialize", "无法初始化", "無法初始化", "Impossible d’initialiser", "No se pudo inicializar"], "selected": ["Audio selected", "已选择歌曲", "已選擇歌曲", "Audio sélectionné", "Audio seleccionado"], "badFile": ["Choose audio up to 12 MiB", "请选择不超过 12 MiB 的音频", "請選擇不超過 12 MiB 的音訊", "Choisissez un audio de 12 Mio maximum", "Elige audio de hasta 12 MiB"], "badStart": ["Invalid start", "起点无效", "起點無效", "Début invalide", "Inicio no válido"], "decode": ["Decoding locally", "解码本地音频", "解碼本機音訊", "Décodage local", "Decodificación local"], "transcribe": ["Transcribing locally · keep the page open", "本机识别中 · 请保持页面打开", "本機辨識中 · 請保持頁面開啟", "Transcription locale · gardez la page ouverte", "Transcripción local · mantén la página abierta"], "asrError": ["Could not transcribe", "无法识别", "無法辨識", "Impossible de transcrire", "No se pudo transcribir"], "blank": ["No result", "尚无识别结果", "尚無辨識結果", "Aucun résultat", "Sin resultado"]};
Object.assign(rows,{
 fullRunning:['Recognizing entire song','整曲识别中','整曲辨識中','Reconnaissance de la chanson','Reconociendo toda la canción'],
 fullDone:['Full-song draft ready · review all cues','整曲初稿已生成 · 请校对','整曲初稿已產生 · 請校對','Brouillon complet à vérifier','Borrador completo para revisar'],
 partial:['Partial draft · incomplete segments','部分初稿 · 存在未完成片段','部分初稿 · 存在未完成片段','Brouillon partiel · segments incomplets','Borrador parcial · segmentos incompletos'],
 repairRunning:['Repairing empty windows','正在补识别无字幕片段','正在補辨識無字幕片段','Reconnaissance des passages vides','Reconociendo fragmentos vacíos'],
 repaired:['Repair pass finished · review draft','补识别完成 · 请校对初稿','補辨識完成 · 請校對初稿','Passages traités · vérifiez le brouillon','Reparación terminada · revisa el borrador'],
 imported:['Existing draft imported','已有初稿已导入','已有初稿已匯入','Brouillon existant importé','Borrador existente importado'],
 draftWaiting:['Draft loaded · choose the matching song','歌词已导入 · 请选择对应歌曲','歌詞已匯入 · 請選擇對應歌曲','Brouillon chargé · choisissez la chanson','Borrador cargado · elige la canción'],
 needAudio:['Choose the matching audio to check gaps','导入对应歌曲后即可检测缺段','匯入對應歌曲後即可檢查缺段','Choisissez le fichier audio correspondant','Elige el audio correspondiente'],
 needDraft:['Import the existing SRT draft or recognize the whole song','导入已有初稿，或先识别整首歌曲','匯入已有初稿，或先辨識整首歌曲','Importez le SRT ou reconnaissez la chanson','Importa el SRT o reconoce toda la canción'],
 needModel:['Initialize the model to recognize gaps','初始化模型后即可补识别','初始化模型後即可補辨識','Initialisez le modèle pour compléter les passages','Inicializa el modelo para reparar los fragmentos'],
 noGaps:['No entirely empty candidate windows · review lyrics','未发现整段空白 · 仍需校对歌词','未發現整段空白 · 仍需校對歌詞','Aucun passage entièrement vide · vérifiez les paroles','Sin fragmentos totalmente vacíos · revisa la letra'],
 canRepair:['Ready to repair empty windows','可以补识别空白片段','可以補辨識空白片段','Prêt à reconnaître les passages vides','Listo para reparar los fragmentos vacíos'],
 invalidDraft:['Invalid or mismatched SRT draft','SRT 格式无效或超出歌曲长度','SRT 格式無效或超出歌曲長度','SRT invalide ou incompatible','SRT no válido o incompatible'],
 emptyWindows:['Empty candidate windows','无字幕候选片段','無字幕候選片段','Passages vides à vérifier','Fragmentos vacíos por revisar'],
 stoppedPartial:['Stopped · partial draft retained','已停止 · 保留部分初稿','已停止 · 保留部分初稿','Arrêté · brouillon partiel conservé','Detenido · borrador parcial conservado']
});
let uiLanguage=window.RUNLULanguage?.get()||'en',statusKey='notReady',statusSuffix='';
const keys=['en','zh','zh-hant','fr','es'];
function say(key,suffix=''){statusKey=key;statusSuffix=suffix;$('status').textContent=rows[key][Math.max(0,keys.indexOf(uiLanguage))]+(suffix?' · '+suffix:'');$('draftStatus').textContent=$('status').textContent;}
function localize(lang){uiLanguage=lang;document.documentElement.lang=({zh:'zh-CN','zh-hant':'zh-Hant'})[lang]||lang;document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset[lang==='zh-hant'?'zhHant':lang]||el.dataset.en);$('result').placeholder=rows.blank[keys.indexOf(lang)];$('traditional').setAttribute('aria-pressed',String(lang==='zh-hant'));say(statusKey,statusSuffix);renderGaps();renderRepairGate();}
window.addEventListener('runlu:languagechange',e=>localize(e.detail.language));
$('traditional').onclick=()=>{localize(uiLanguage==='zh-hant'?'zh':'zh-hant');$('language').value=uiLanguage==='zh-hant'?'':uiLanguage;};
$('language').addEventListener('change',()=>{if(keys.includes($('language').value))localize($('language').value);});
localize(uiLanguage);
function renderGaps(){
 const el=$('gapList');el.replaceChildren();
 $('gapStatus').hidden=!repairEligible;
 $('gapStatus').textContent=rows.emptyWindows[Math.max(0,keys.indexOf(uiLanguage))]+' · '+gaps.length;
 for(const g of gaps){
  const b=document.createElement('button');b.type='button';b.disabled=running;
  b.textContent='#'+(g.index+1)+' · '+(g.start/16000).toFixed(1)+' – '+((g.start+g.n)/16000).toFixed(1)+' s';
  b.onclick=()=>{if(!running){$('audio').currentTime=g.start/16000;$('audio').scrollIntoView({block:'center'});}};
  el.append(b);
 }
}
function resetRepair(){gaps=[];repairEligible=false;repairImported=false;pendingDraft=null;draftReadId++;$('draftFilename').textContent='';$('draftFilename').hidden=true;renderGaps();}
function renderRepairGate(){
 const key=!selected||!Number.isFinite($('audio').duration)||pendingDraft?'needAudio':!repairEligible?'needDraft':!gaps.length?'noGaps':!ready?'needModel':'canRepair';
 $('repairGate').textContent=rows[key][Math.max(0,keys.indexOf(uiLanguage))];
}
function bindPendingDraft(){
 if(!pendingDraft||!selected||$('audio').readyState<1||!Number.isFinite($('audio').duration))return;
 try{
  scanGaps(pendingDraft,Math.floor($('audio').duration*16000));pendingDraft=null;repairImported=true;
  say('imported');
 }catch(e){gaps=[];repairEligible=false;renderGaps();say('invalidDraft');}
}
function scanGaps(cues,total){
 repairEligible=true;gaps=missingWindows(total,cues);renderGaps();
}
function controls(){
 $('init').disabled=!!worker;$('cancel').disabled=!worker;
 $('file').disabled=running;$('recognize').disabled=!ready||running||!selected;
 $('fromPlayhead').disabled=!ready||running||!selected||!Number.isFinite($('audio').duration);
 $('fullSong').disabled=$('fromPlayhead').disabled;$('stopSong').disabled=!running||$('fullProgress').hidden;
 $('start').disabled=running;$('lang').disabled=running;
 $('export').disabled=running||!$('result').value;
 $('importDraft').disabled=running;
 $('repairGaps').disabled=running||!ready||!selected||!repairEligible||!gaps.length;
 for(const b of $('gapList').children)b.disabled=running;renderRepairGate();
}
function stop(){
 const wasFull=running&&!$('fullProgress').hidden;const j=job;if(j){scanGaps(j.cues,j.total);}epoch++;worker?.terminate();worker=null;ready=false;running=false;job=null;
 $('progress').hidden=true;say(wasFull?'stoppedPartial':'stop');controls();
}
$('cancel').onclick=stop;$('stopSong').onclick=stop;
$('init').onclick=()=>{
 if(worker)return;
 if(!window.Worker||!window.WebAssembly){say('unsupported');return;}
 const attempt=++epoch;
 try{
  worker=new Worker('./worker.mjs',{type:'module'});
  worker.onerror=()=>{if(attempt!==epoch)return;stop();say('initFail');};
  worker.onmessage=({data})=>{
   if(attempt!==epoch)return;
   if(data.type==='progress'){
    $('progress').hidden=false;if(data.progress===null)$('progress').removeAttribute('value');else $('progress').value=data.progress;
    say('loading',(data.file||data.phase)+(data.progress!==null?' '+data.progress+'%':''));
   }else if(data.type==='ready'){ready=true;$('progress').hidden=true;say('ready');controls();}
   else if(data.type==='result'){
    if(job){acceptWindow(data.chunks);return;}
    try{$('result').value=asrSrt(data.chunks,offset,duration);say('review');}
    catch(e){$('result').value='';say('badTimes');}
    running=false;controls();$('draftStatus').hidden=false;$('draft').scrollIntoView({block:'start'});
   }else if(data.type==='error'){
    if(job&&data.stage==='transcribe'){acceptWindow(null);return;}
    const msg=data.message;if(data.stage==='init')stop();else{running=false;controls();}
    $('progress').hidden=true;say('error');
   }
  };
  say('initializing');worker.postMessage({type:'init'});controls();
 }catch(e){stop();say('initError');}
};
$('file').onchange=()=>{
 const f=$('file').files[0];if(!f||running)return;
 $('file').value='';
 if(!f.size||f.size>12*1024*1024){say('badFile');return;}
 const staged=!!pendingDraft;
 selected=null;if(!staged){resetRepair();$('result').value='';$('draftStatus').hidden=true;}
 $('fullProgress').hidden=true;$('windowInfo').hidden=true;$('filename').hidden=true;$('filename').textContent='';$('start').value='0';
 if(source)URL.revokeObjectURL(source);source=null;$('audio').pause();$('audio').removeAttribute('src');$('audio').hidden=true;
 if(f&&f.size>0&&f.size<=12*1024*1024){
  selected=f;$('filename').textContent=f.name;$('filename').hidden=false;source=URL.createObjectURL(f);$('audio').src=source;$('audio').hidden=false;say('selected');
 }else say('badFile');
 $('file').value='';controls();
};
$('audio').addEventListener('loadedmetadata',()=>{bindPendingDraft();controls();});
$('audio').addEventListener('durationchange',controls);
$('fromPlayhead').onclick=()=>{
 if($('fromPlayhead').disabled)return;
 const t=$('audio').currentTime;
 if(!Number.isFinite(t)||t<0||t>600){say('badStart');return;}
 $('start').value=String(Math.floor(t*10)/10);
 recognize();
};
$('recognize').onclick=recognize;
async function recognize(){
 if(!worker||!ready||running||!selected)return;
 const current=epoch,begin=$('start').valueAsNumber,language=$('lang').value,file=selected;
 if(!Number.isFinite(begin)||begin<0||begin>600){say('badStart');return;}
 $('audio').pause();running=true;resetRepair();$('fullProgress').hidden=true;$('windowInfo').hidden=true;$('draftStatus').hidden=true;$('result').value='';say('decode');controls();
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
  $('windowTime').textContent=offset.toFixed(1)+' – '+(offset+duration).toFixed(1)+' s';$('windowInfo').hidden=false;
  if(current!==epoch||!worker)return;
  say('transcribe');worker.postMessage({type:'transcribe',audio:pcm,language},[pcm.buffer]);
 }catch(e){if(current===epoch){running=false;say('asrError');controls();}}
 finally{if(ctx)await ctx.close().catch(()=>{});}
}
function pcmWindow(decoded,start,n){
 const pcm=new Float32Array(n),rate=decoded.sampleRate;
 for(let ch=0;ch<decoded.numberOfChannels;ch++){
  const src=decoded.getChannelData(ch);
  for(let i=0;i<n;i++){
   const p=(start+i)*rate/16000,a=Math.min(src.length-1,Math.floor(p)),b=Math.min(src.length-1,a+1);
   pcm[i]+=(src[a]+(src[b]-src[a])*(p-a))/decoded.numberOfChannels;
  }
 }
 return pcm;
}
function updateSongProgress(j){
 $('songProgress').max=j.plan.length;$('songProgress').value=j.next;
 $('songCount').textContent=j.next+' / '+j.plan.length+' · '+Math.floor(j.next/j.plan.length*100)+'%'+(j.failed.length?' · ⚠ '+j.failed.map(i=>i+1).join(', '):'');
}
function sendWindow(){
 const j=job;if(!j||!worker||!running)return;
 if(j.next===j.plan.length){
  job=null;running=false;scanGaps(j.cues,j.total);say(j.repair?'repaired':j.failed.length?'partial':'fullDone',j.repair?('+'+j.added+(j.failed.length?' · ⚠ '+j.failed.length:'')):'');controls();$('draft').scrollIntoView({block:'start'});return;
 }
 const {start,n}=j.plan[j.next];
 try{
  const pcm=pcmWindow(j.decoded,start,n);
  say(j.repair?'repairRunning':'fullRunning',(j.next+1)+' / '+j.plan.length);
  worker.postMessage({type:'transcribe',audio:pcm,language:j.language},[pcm.buffer]);
 }catch(e){stop();}
}
function acceptWindow(chunks){
 const j=job;if(!j||!running)return;
 const {start,n}=j.plan[j.next];
 try{
  const cues=asrCues(chunks,start/16000,n/16000);
  if(j.repair){
   const m=mergeRepairCues(j.cues,cues);
   j.cues=m.cues;j.added+=m.added;$('result').value=cuesSrt(j.cues);
   if(m.rejected||!m.added)j.failed.push(j.next);
  }else{
  // Floating-point rounding at a shared sample boundary must not overlap adjacent cues.
  const a=j.cues.at(-1)?.[1]??0;
  if(cues[0][0]<a)throw Error('Overlapping window');
  const merged=j.cues.concat(cues);$('result').value=cuesSrt(merged);j.cues=merged;}
 }catch(e){j.failed.push(j.next);}
 j.next++;updateSongProgress(j);
 // Let worker finish its message handler and let the UI paint before the next inference.
 setTimeout(()=>{if(job===j)sendWindow();},0);
}
$('fullSong').onclick=async()=>{
 if(!worker||!ready||running||!selected)return;
 const current=epoch,file=selected,language=$('lang').value;
 $('audio').pause();running=true;resetRepair();$('result').value='';$('windowInfo').hidden=true;$('fullProgress').hidden=false;$('songProgress').value=0;$('songCount').textContent='';$('draftStatus').hidden=false;say('decode');controls();
 let ctx;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');
  ctx=new Audio({sampleRate:16000});const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
  if(current!==epoch)return;
  const plan=planWindows(Math.floor(decoded.duration*16000));
  job={plan,decoded,next:0,failed:[],cues:[],language,total:Math.floor(decoded.duration*16000)};
  updateSongProgress(job);controls();$('draft').scrollIntoView({block:'start'});sendWindow();
 }catch(e){if(current===epoch){job=null;running=false;say('asrError');controls();}}
 finally{if(ctx)await ctx.close().catch(()=>{});}
};
$('importDraft').onchange=async()=>{
 const f=$('importDraft').files[0];$('importDraft').value='';if(!f||running)return;
 const id=++draftReadId;
 try{
  if(f.size>1024*1024)throw Error('Too large');
  const cues=parseSrt(await f.text());
  if(id!==draftReadId||running)return;
  // Keep the prior valid draft unless the incoming file passes syntax and, when available, duration checks.
  const audioReady=selected&&$('audio').readyState>=1&&Number.isFinite($('audio').duration);
  const candidates=audioReady?missingWindows(Math.floor($('audio').duration*16000),cues):[];
  pendingDraft=audioReady?null:cues;
  $('result').value=cuesSrt(cues);repairEligible=!!audioReady;repairImported=true;gaps=candidates;
  $('draftFilename').textContent=f.name;$('draftFilename').hidden=false;
  $('fullProgress').hidden=true;$('windowInfo').hidden=true;$('draftStatus').hidden=false;
  say(audioReady?'imported':'draftWaiting');renderGaps();controls();
 }catch(e){if(id===draftReadId&&!running){$('draftStatus').hidden=false;say('invalidDraft');controls();}}
};
$('repairGaps').onclick=async()=>{
 if(!ready||running||!selected||!repairEligible||!gaps.length)return;
 const current=epoch,file=selected,language=$('lang').value;let ctx;
 try{
  const cues=$('result').value?parseSrt($('result').value):[];
  $('audio').pause();running=true;$('windowInfo').hidden=true;$('fullProgress').hidden=false;$('songProgress').value=0;$('songCount').textContent='';$('draftStatus').hidden=false;say('decode');controls();
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');
  ctx=new Audio({sampleRate:16000});const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
  if(current!==epoch)return;
  const total=Math.floor(decoded.duration*16000),plan=repairWindows(missingWindows(total,cues));
  if(!plan.length){running=false;scanGaps(cues,total);say('repaired','+0');controls();return;}
  job={plan,decoded,next:0,failed:[],cues,language,total,repair:true,added:0};
  updateSongProgress(job);controls();sendWindow();
 }catch(e){if(current===epoch){job=null;running=false;say('asrError');controls();}}
 finally{if(ctx)await ctx.close().catch(()=>{});}
};
$('export').onclick=()=>{
 if(!$('result').value)return;
 const u=URL.createObjectURL(new Blob([$('result').value],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=(statusKey==='repaired'||statusKey==='imported'||repairImported)?(gaps.length?'RUNLU-ASR-repair-partial-draft.srt':'RUNLU-ASR-repair-draft.srt'):$('fullProgress').hidden?'RUNLU-ASR-draft.srt':statusKey==='fullDone'?'RUNLU-ASR-full-draft.srt':'RUNLU-ASR-partial-draft.srt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
};
controls();
