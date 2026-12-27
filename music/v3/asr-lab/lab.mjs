import {asrSrt,asrCues,cuesSrt,planWindows,parseSrt,missingWindows,repairWindows,mergeRepairCues,activeCueIndex,correctCue,lyricGaps,gapRepairPlan,editTimedCue,contextualGapPlan,acceptContextCues,splitNonLexical,presencePcm,compareGapCandidates} from './segments.mjs';
const $=id=>document.getElementById(id);
let worker=null,ready=false,running=false,selected=null,source=null,epoch=0,offset=0,duration=0,job=null,gaps=[],repairEligible=false,repairImported=false,pendingDraft=null,draftReadId=0;
let gapEnd=null,reviewInsert=false,third=null,fourth=null;
let reviewRaw="",reviewCues=[],reviewActive=-1,reviewSelected=-1,reviewEdited=false,reviewFile=null;
const rows={"notReady": ["Not initialized", "等待主动初始化", "等待主動初始化", "Non initialisé", "Sin inicializar"], "stop": ["Stopped", "已停止", "已停止", "Arrêté", "Detenido"], "unsupported": ["Browser unsupported", "此浏览器不支持本机运行", "此瀏覽器不支援本機執行", "Navigateur non compatible", "Navegador no compatible"], "initFail": ["Runtime could not initialize", "模型运行失败", "模型執行失敗", "Échec du moteur", "Error del motor"], "loading": ["Loading", "正在下载", "正在下載", "Chargement", "Cargando"], "ready": ["Model ready", "模型就绪 · 请选择歌曲", "模型就緒 · 請選擇歌曲", "Modèle prêt", "Modelo listo"], "review": ["Review draft", "识别初稿已生成，请试听校对", "辨識初稿已產生，請試聽校對", "Vérifiez le brouillon", "Revisa el borrador"], "badTimes": ["No valid timestamps", "未取得可靠时间戳", "未取得可靠時間戳", "Repères non valides", "Tiempos no válidos"], "error": ["Experiment failed", "实验失败", "實驗失敗", "Échec de l’expérience", "Falló el experimento"], "initializing": ["Initializing", "正在初始化", "正在初始化", "Initialisation", "Inicializando"], "initError": ["Could not initialize", "无法初始化", "無法初始化", "Impossible d’initialiser", "No se pudo inicializar"], "selected": ["Audio selected", "已选择歌曲", "已選擇歌曲", "Audio sélectionné", "Audio seleccionado"], "badFile": ["Choose audio up to 12 MiB", "请选择不超过 12 MiB 的音频", "請選擇不超過 12 MiB 的音訊", "Choisissez un audio de 12 Mio maximum", "Elige audio de hasta 12 MiB"], "badStart": ["Invalid start", "起点无效", "起點無效", "Début invalide", "Inicio no válido"], "decode": ["Decoding locally", "解码本地音频", "解碼本機音訊", "Décodage local", "Decodificación local"], "transcribe": ["Transcribing locally · keep the page open", "本机识别中 · 请保持页面打开", "本機辨識中 · 請保持頁面開啟", "Transcription locale · gardez la page ouverte", "Transcripción local · mantén la página abierta"], "asrError": ["Could not transcribe", "无法识别", "無法辨識", "Impossible de transcrire", "No se pudo transcribir"], "blank": ["No result", "尚无识别结果", "尚無辨識結果", "Aucun résultat", "Sin resultado"]};
Object.assign(rows,{
 fourthRaw:['Quality pass · original mix','第四轮 · 原始混音','第四輪 · 原始混音','Qualité · mix original','Calidad · mezcla original'],
 fourthEnhanced:['Quality pass · speech-band enhancement','第四轮 · 人声频段增强','第四輪 · 人聲頻段增強','Qualité · bande vocale','Calidad · realce vocal'],
 fourthDone:['Quality-pass draft ready · review candidates','第四版初稿已生成 · 请核查候选','第四版初稿已產生 · 請核查候選','Brouillon qualité prêt · vérifiez les candidats','Borrador de calidad listo · revisa candidatos'],
 fourthRemoved:['Symbols removed','无效符号已过滤','無效符號已過濾','Symboles retirés','Símbolos eliminados'],
 fourthAgreed:['Agreed additions','双路一致新增','雙路一致新增','Ajouts concordants','Añadidos coincidentes'],
 fourthReview:['Unmatched candidates','待核查候选','待核查候選','Candidats à vérifier','Candidatos a revisar'],
 thirdContext:['Third pass · listening with context','第三轮 · 带上下文识别','第三輪 · 帶上下文辨識','Troisième passe · écoute avec contexte','Tercera pasada · escucha con contexto'],
 thirdFallback:['Third pass · retrying remaining gaps','第三轮 · 复查剩余空白','第三輪 · 複查剩餘空白','Troisième passe · passages restants','Tercera pasada · huecos restantes'],
 thirdDone:['Third-pass draft ready · review new lyrics','第三版初稿已生成 · 请核查新增歌词','第三版初稿已產生 · 請核查新增歌詞','Troisième brouillon prêt · vérifiez les ajouts','Tercer borrador listo · revisa los añadidos'],
 thirdBaseline:['Baseline','基准字幕','基準字幕','Base','Base'],
 thirdAdded:['New cues','新增字幕','新增字幕','Ajouts','Nuevos segmentos'],
 thirdRemaining:['Remaining gaps ≥ 2 s','剩余至少2秒空白','剩餘至少2秒空白','Passages restants ≥ 2 s','Huecos restantes ≥ 2 s'],
 thirdNew:['New · review','新增 · 待核查','新增 · 待核查','Nouveau · à vérifier','Nuevo · revisar'],
 reviewTimingInvalid:['Check text and times; lyrics must not overlap or exceed the song','请检查歌词和时间，不可重叠或超出歌曲','請檢查歌詞和時間，不可重疊或超出歌曲','Vérifiez le texte et les temps, sans chevauchement ni dépassement','Revisa texto y tiempos, sin solapar ni exceder la canción'],
 reviewDeleteConfirm:['Delete this lyric segment?','删除这段歌词？','刪除這段歌詞？','Supprimer ce passage ?','¿Eliminar este fragmento?'],
 reviewPlay:['Play','播放','播放','Lire','Reproducir'],
 reviewPause:['Pause','暂停','暫停','Pause','Pausar'],
 reviewNoCue:['No active lyric','当前无字幕','目前無字幕','Aucune parole active','Sin letra activa'],
 reviewApplied:['Correction applied · export to save','歌词已修改 · 请导出保存','歌詞已修改 · 請匯出儲存','Correction appliquée · exportez pour sauvegarder','Corrección aplicada · exporta para guardar'],
 reviewInvalid:['Enter non-empty lyric text','请输入非空歌词','請輸入非空歌詞','Saisissez des paroles non vides','Introduce una letra no vacía'],
 reviewUnsaved:['Apply or discard the current edit before choosing another line','请先确认或取消当前修改','請先確認或取消目前修改','Appliquez ou annulez la correction actuelle','Aplica o descarta la edición actual'],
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
 noGaps:['No uncovered interval of 2 seconds or longer · review lyrics','未发现至少2秒的空白 · 仍需校对歌词','未發現至少2秒的空白 · 仍需校對歌詞','Aucun passage vide de 2 s ou plus · vérifiez les paroles','Sin fragmentos vacíos de 2 s o más · revisa la letra'],
 canRepair:['Ready to repair empty windows','可以补识别空白片段','可以補辨識空白片段','Prêt à reconnaître les passages vides','Listo para reparar los fragmentos vacíos'],
 invalidDraft:['Invalid or mismatched SRT draft','SRT 格式无效或超出歌曲长度','SRT 格式無效或超出歌曲長度','SRT invalide ou incompatible','SRT no válido o incompatible'],
 emptyWindows:['Empty candidate windows','无字幕候选片段','無字幕候選片段','Passages vides à vérifier','Fragmentos vacíos por revisar'],
 stoppedPartial:['Stopped · partial draft retained','已停止 · 保留部分初稿','已停止 · 保留部分初稿','Arrêté · brouillon partiel conservé','Detenido · borrador parcial conservado']
});
let uiLanguage=window.RUNLULanguage?.get()||'en',statusKey='notReady',statusSuffix='';
const keys=['en','zh','zh-hant','fr','es'];
function say(key,suffix=''){statusKey=key;statusSuffix=suffix;$('status').textContent=rows[key][Math.max(0,keys.indexOf(uiLanguage))]+(suffix?' · '+suffix:'');$('draftStatus').textContent=$('status').textContent;}
function localize(lang){uiLanguage=lang;document.documentElement.lang=({zh:'zh-CN','zh-hant':'zh-Hant'})[lang]||lang;document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset[lang==='zh-hant'?'zhHant':lang]||el.dataset.en);$('result').placeholder=rows.blank[keys.indexOf(lang)];$('traditional').setAttribute('aria-pressed',String(lang==='zh-hant'));say(statusKey,statusSuffix);renderGaps();renderRepairGate();renderThird();renderFourth();if(!$('reviewBox').hidden)renderReview();updateReviewClock(true);}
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
  b.textContent='#'+(g.index+1)+' · '+formatReview(g.start/16)+' – '+formatReview((g.start+g.n)/16);
  b.onclick=()=>{if(!running&&!reviewDirty()){openReview();selectEditor(-1,g.start/16,(g.start+g.n)/16);$('editor').scrollIntoView({block:'center'});}else if(reviewDirty()){$('reviewFeedback').textContent=reviewLabel('reviewUnsaved');$('editor').scrollIntoView({block:'center'});}};
  el.append(b);
 }
}
function resetRepair(){third=null;fourth=null;renderThird();renderFourth();gaps=[];repairEligible=false;repairImported=false;pendingDraft=null;draftReadId++;$('draftFilename').textContent='';$('draftFilename').hidden=true;renderGaps();}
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
 repairEligible=true;gaps=lyricGaps(total,cues);renderGaps();
}
function controls(){
 $('init').disabled=!!worker;$('cancel').disabled=!worker;
 $('file').disabled=running;$('recognize').disabled=!ready||running||!selected;
 $('fromPlayhead').disabled=!ready||running||!selected||!Number.isFinite($('audio').duration);
 $('fullSong').disabled=$('fromPlayhead').disabled;$('stopSong').disabled=!running||$('fullProgress').hidden;
 $('start').disabled=running;$('lang').disabled=running;
 $('export').disabled=running||!$('result').value;
 $('importDraft').disabled=running;
 $('repairGaps').disabled=running||!ready||!selected||!repairEligible||!gaps.length||!!third||!!fourth;
 $('thirdPass').disabled=$('repairGaps').disabled||!!third||!!fourth;
 $('fourthPass').disabled=running||!ready||!selected||!repairEligible||!!third||!!fourth||!$('result').value;
 $('fourthReport').disabled=running||!fourth;
 renderFourth();
 renderThird();
 for(const b of $('gapList').children)b.disabled=running;renderRepairGate();syncReview();
}
function stop(){
 const wasFull=running&&!$('fullProgress').hidden;const j=job;if(j){scanGaps(j.cues,j.total);if(j.third)third.state='partial';if(j.fourth){fourth.state='partial';fourth.cues=j.cues;}}epoch++;worker?.terminate();worker=null;ready=false;running=false;job=null;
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
  if(j.third&&j.phase==='context'){
   const fallback=gapRepairPlan(lyricGaps(j.total,j.cues));
   if(fallback.length){j.phase='fallback';j.plan=fallback;j.next=0;j.failed=[];updateSongProgress(j);sendWindow();return;}
  }
  if(j.fourth){fourth.state='done';fourth.cues=j.cues;renderFourth();}
  if(j.third){third.state='done';third.cues=j.cues;renderThird();}
  job=null;running=false;scanGaps(j.cues,j.total);say(j.fourth?'fourthDone':j.third?'thirdDone':j.repair?'repaired':j.failed.length?'partial':'fullDone',j.repair?('+'+j.added+(j.failed.length?' · ⚠ '+j.failed.length:'')):'');controls();$('draft').scrollIntoView({block:'start'});return;
 }
 const {start,n}=j.plan[j.next];
 try{
  let pcm=pcmWindow(j.decoded,start,n);
  if(j.fourth&&j.variant==='enhanced')pcm=presencePcm(pcm);
  say(j.fourth?(j.variant==='raw'?'fourthRaw':'fourthEnhanced'):j.third?(j.phase==='context'?'thirdContext':'thirdFallback'):j.repair?'repairRunning':'fullRunning',(j.next+1)+' / '+j.plan.length);
  worker.postMessage({type:'transcribe',audio:pcm,language:j.language},[pcm.buffer]);
 }catch(e){stop();}
}
function acceptWindow(chunks){
 const j=job;if(!j||!running)return;
 const {start,n}=j.plan[j.next];
 if(j.fourth){
  let candidates=[],error=false;
  try{candidates=asrCues(chunks,start/16000,n/16000);}catch(e){error=true;}
  if(j.variant==='raw'){j.raw=candidates;j.rawError=error;j.variant='enhanced';setTimeout(()=>{if(job===j)sendWindow();},0);return;}
  const m=compareGapCandidates(j.cues,j.raw,candidates,j.plan[j.next]);
  fourth.windows.push({window:j.plan[j.next],raw:j.raw,enhanced:candidates,rawError:j.rawError,enhancedError:error,accepted:m.accepted,unmatchedRaw:m.unmatchedRaw,unmatchedEnhanced:m.unmatchedEnhanced});
  j.cues=m.cues;j.added+=m.added;fourth.cues=j.cues;$('result').value=cuesSrt(j.cues);renderFourth();
  if(j.rawError||error)j.failed.push(j.next);
  j.variant='raw';j.next++;updateSongProgress(j);setTimeout(()=>{if(job===j)sendWindow();},0);return;
 }
 try{
  const cues=asrCues(chunks,start/16000,n/16000);
  if(j.repair){
   const m=j.third&&j.phase==='context'?acceptContextCues(j.cues,cues,j.plan[j.next]):mergeRepairCues(j.cues,cues);
   j.cues=m.cues;j.added+=m.added;$('result').value=cuesSrt(j.cues);if(j.third){third.cues=j.cues;renderThird();}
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
  const candidates=audioReady?lyricGaps(Math.floor($('audio').duration*16000),cues):[];
  third=null;fourth=null;pendingDraft=audioReady?null:cues;
  $('result').value=cuesSrt(cues);repairEligible=!!audioReady;repairImported=true;gaps=candidates;
  $('draftFilename').textContent=f.name;$('draftFilename').hidden=false;
  $('fullProgress').hidden=true;$('windowInfo').hidden=true;$('draftStatus').hidden=false;
  say(audioReady?'imported':'draftWaiting');renderGaps();controls();
 }catch(e){if(id===draftReadId&&!running){$('draftStatus').hidden=false;say('invalidDraft');controls();}}
};
$('repairGaps').onclick=()=>runRepair(false);
$('thirdPass').onclick=()=>runRepair(true);
async function runRepair(isThird){
 if(!ready||running||!selected||!repairEligible||!gaps.length||third||fourth)return;
 if(reviewDirty()){ $('reviewFeedback').textContent=reviewLabel('reviewUnsaved');$('editor').scrollIntoView({block:'center'});return; }
 const current=epoch,file=selected,language=$('lang').value;let ctx;
 try{
  const cues=$('result').value?parseSrt($('result').value):[];
  $('audio').pause();running=true;$('windowInfo').hidden=true;$('fullProgress').hidden=false;$('songProgress').value=0;$('songCount').textContent='';$('draftStatus').hidden=false;say('decode');controls();
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');
  ctx=new Audio({sampleRate:16000});const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
  if(current!==epoch)return;
  const total=Math.floor(decoded.duration*16000),plan=isThird?contextualGapPlan(total,cues):gapRepairPlan(lyricGaps(total,cues));
  if(!plan.length){running=false;scanGaps(cues,total);say('repaired','+0');controls();return;}
  if(isThird)third={baseline:cues.map(c=>c.slice()),cues,total,state:'running'};
  job={plan,decoded,next:0,failed:[],cues,language,total,repair:true,added:0,third:isThird,phase:'context'};
  updateSongProgress(job);controls();sendWindow();
 }catch(e){if(current===epoch){job=null;running=false;say('asrError');controls();}}
 finally{if(ctx)await ctx.close().catch(()=>{});}
};
$('fourthPass').onclick=async()=>{
 if($('fourthPass').disabled)return;
 if(reviewDirty()){$('reviewFeedback').textContent=reviewLabel('reviewUnsaved');$('editor').scrollIntoView({block:'center'});return;}
 const current=epoch,file=selected,language=$('lang').value;let ctx;
 try{
  const baseline=parseSrt($('result').value),{kept,removed}=splitNonLexical(baseline);
  if(!kept.length)throw Error('No lexical cues');
  $('audio').pause();running=true;$('fullProgress').hidden=false;$('songProgress').value=0;$('songCount').textContent='';$('draftStatus').hidden=false;say('decode');controls();
  const Audio=window.AudioContext||window.webkitAudioContext;
  ctx=new Audio({sampleRate:16000});const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
  if(current!==epoch)return;
  const total=Math.floor(decoded.duration*16000),plan=contextualGapPlan(total,kept);
  fourth={baseline,removed,cues:kept,total,state:'running',windows:[]};
  $('result').value=cuesSrt(kept);
  job={plan,decoded,next:0,failed:[],cues:kept,language,total,repair:true,added:0,fourth:true,variant:'raw'};
  if(plan.length)updateSongProgress(job);
  controls();sendWindow();
 }catch(e){if(current===epoch){if(fourth)fourth.state='partial';job=null;running=false;say('asrError');controls();}}
 finally{if(ctx)await ctx.close().catch(()=>{});}
};
function renderFourth(){
 const p=$('fourthSummary'),details=$('fourthCandidates');p.hidden=!fourth;details.hidden=!fourth;
 if(!fourth){details.textContent='';return;}
 const added=fourth.windows.flatMap(w=>w.accepted),unmatched=fourth.windows.reduce((n,w)=>n+w.unmatchedRaw.length+w.unmatchedEnhanced.length,0);
 p.textContent=reviewLabel('fourthRemoved')+' '+fourth.removed.length+' · '+reviewLabel('fourthAgreed')+' '+added.length+' · '+reviewLabel('fourthReview')+' '+unmatched+' · '+reviewLabel('thirdRemaining')+' '+lyricGaps(fourth.total,fourth.cues).length;
 const line=(c)=>formatReview(c[0])+' – '+formatReview(c[1])+' · '+c[2];
 details.textContent=fourth.windows.map(w=>formatReview(w.window.allowedStart)+' – '+formatReview(w.window.allowedEnd)+'\n'+reviewLabel('fourthRaw')+':\n'+w.raw.map(line).join('\n')+'\n'+reviewLabel('fourthEnhanced')+':\n'+w.enhanced.map(line).join('\n')+'\n'+reviewLabel('fourthAgreed')+':\n'+w.accepted.map(line).join('\n')).join('\n\n');
}
$('fourthReport').onclick=()=>{
 if(!fourth||running)return;
 const report={version:'007Y',method:'same-model original vs speech-band enhanced; no source separation',...fourth};
 const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='RUNLU-ASR-fourth-pass-evidence.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
};
function renderThird(){
 const p=$('thirdSummary');p.hidden=!third;
 if(!third)return;
 const n=third.cues.length-third.baseline.length;
 p.textContent=reviewLabel('thirdBaseline')+' '+third.baseline.length+' · '+reviewLabel('thirdAdded')+' '+n+' · '+reviewLabel('thirdRemaining')+' '+lyricGaps(third.total,third.cues).length;
}
function reviewLabel(key){return rows[key][Math.max(0,keys.indexOf(uiLanguage))];}
function clearReview(){
 gapEnd=null;reviewInsert=false;
 $('reviewBox').hidden=true;$('editor').hidden=true;$('reviewFeedback').textContent='';reviewActive=-1;reviewSelected=-1;
}
function syncReview(){
 const raw=$('result').value;
 if(reviewFile!==selected||reviewRaw!==raw){
  reviewFile=selected;reviewRaw=raw;reviewEdited=false;reviewCues=[];clearReview();
  try{if(raw)reviewCues=parseSrt(raw);}catch(e){}
 }
 const valid=!running&&!!selected&&Number.isFinite($('audio').duration)&&reviewCues.length>0&&reviewCues.at(-1)[1]<=$('audio').duration*1000+50;
 $('openReview').disabled=!valid;$('draftReview').disabled=!valid;$('reviewExport').disabled=!valid;
 if(!valid)clearReview();
}
function formatReview(ms){return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');}
function updateReviewClock(force=false){
 const audio=$('audio');if(gapEnd!==null&&audio.currentTime>=gapEnd){gapEnd=null;audio.pause();} $('reviewPlay').textContent=reviewLabel(audio.paused?'reviewPlay':'reviewPause');
 if($('reviewBox').hidden)return;
 const index=activeCueIndex(reviewCues,audio.currentTime);
 $('reviewNow').textContent=formatReview(Math.max(0,Math.floor((audio.currentTime||0)*1000)))+' · '+(index<0?reviewLabel('reviewNoCue'):(index+1)+' / '+reviewCues.length);
 if(!force&&index===reviewActive)return;
 reviewActive=index;
 const list=$('reviewLines');
 for(let i=0;i<list.children.length;i++)list.children[i].setAttribute('aria-current',String(i===index));
 const active=list.children[index];
 if(active&&document.activeElement!==$('reviewText')){
  const r=active.getBoundingClientRect(),p=list.getBoundingClientRect();
  list.scrollTop+=r.top-p.top-(list.clientHeight-r.height)/2;
 }
}
function renderReview(){
 const list=$('reviewLines');list.replaceChildren();
 reviewCues.forEach(([a,b,text],i)=>{
  const line=document.createElement('button');line.type='button';line.dataset.selected=String(i===reviewSelected);
  const time=document.createElement('small');time.textContent=formatReview(a)+' – '+formatReview(b);
  const lyric=document.createElement('span');lyric.textContent=text;line.append(time,lyric);
  if((fourth&&fourth.windows.some(w=>w.accepted.some(c=>c[0]===a&&c[1]===b&&c[2]===text)))||(third&&third.cues.some(c=>c[0]===a&&c[1]===b&&c[2]===text)&&!third.baseline.some(c=>c[0]===a&&c[1]===b&&c[2]===text))){const tag=document.createElement('small');tag.textContent=reviewLabel('thirdNew');tag.style.color='#e3c584';line.append(tag);}
  line.onclick=()=>{
   if(running)return;
   if(reviewDirty()){ $('reviewFeedback').textContent=reviewLabel('reviewUnsaved');return; }
   selectEditor(i,a,b);
   for(let k=0;k<list.children.length;k++)list.children[k].dataset.selected=String(k===i);
   $('audio').currentTime=a/1000;updateReviewClock(true);
  };
  list.append(line);
 });
 updateReviewClock(true);
}
function openReview(){
 if($('openReview').disabled)return;
 $('reviewBox').hidden=false;renderReview();$('reviewBox').scrollIntoView({block:'start'});
}
$('openReview').onclick=openReview;$('draftReview').onclick=openReview;
$('closeReview').onclick=()=>{if(reviewDirty()){ $('reviewFeedback').textContent=reviewLabel('reviewUnsaved');return; }clearReview();};
$('reviewPlay').onclick=async()=>{gapEnd=null;const audio=$('audio');if(audio.paused){try{await audio.play();}catch(e){say('asrError');}}else audio.pause();};
for(const event of ['timeupdate','seeked','play','pause','ended'])$('audio').addEventListener(event,()=>updateReviewClock());
function reviewDirty(){
 if(!reviewInsert&&reviewSelected<0)return false;
 const c=reviewCues[reviewSelected];
 return reviewInsert?!!$('reviewText').value.trim():$('reviewText').value!==c[2]||Math.round($('reviewStart').valueAsNumber*1000)!==c[0]||Math.round($('reviewEnd').valueAsNumber*1000)!==c[1];
}
function selectEditor(i,a,b){
 const audio=$('audio');gapEnd=null;audio.pause();reviewSelected=i;reviewInsert=i<0;
 $('editor').hidden=false;$('reviewText').value=i>=0?reviewCues[i][2]:'';
 $('reviewStart').value=(a/1000).toFixed(3);$('reviewEnd').value=(b/1000).toFixed(3);
 $('reviewFeedback').textContent='';$('deleteReview').disabled=i<0||reviewCues.length<2;
 audio.currentTime=a/1000;renderReview();
}
$('newReview').onclick=()=>{
 if(reviewDirty()){$('reviewFeedback').textContent=reviewLabel('reviewUnsaved');return;}
 const a=Math.floor($('audio').currentTime*1000),end=Math.floor($('audio').duration*1000);
 selectEditor(-1,a,Math.min(a+2000,end));
};
$('auditionReview').onclick=async()=>{
 const a=$('reviewStart').valueAsNumber,b=$('reviewEnd').valueAsNumber,audio=$('audio');
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>audio.duration){$('reviewFeedback').textContent=reviewLabel('reviewTimingInvalid');return;}
 gapEnd=b;audio.currentTime=a;try{await audio.play();}catch(e){gapEnd=null;say('asrError');}
};
function commitReview(cues, index){
 const raw=cuesSrt(cues);$('result').value=raw;reviewRaw=raw;reviewCues=cues;reviewEdited=true;
 scanGaps(cues,Math.floor($('audio').duration*16000));controls();
 if(index>=0)selectEditor(index,cues[index][0],cues[index][1]);
 else{reviewSelected=-1;reviewInsert=false;$('editor').hidden=true;renderReview();}
 $('reviewFeedback').textContent=reviewLabel('reviewApplied');
}
$('applyReview').onclick=()=>{
 try{
  const a=Math.round($('reviewStart').valueAsNumber*1000),b=Math.round($('reviewEnd').valueAsNumber*1000);
  const corrected=editTimedCue(reviewCues,reviewSelected,a,b,$('reviewText').value,Math.floor($('audio').duration*1000));
  commitReview(corrected,corrected.findIndex(c=>c[0]===a&&c[1]===b));
 }catch(e){$('reviewFeedback').textContent=reviewLabel('reviewTimingInvalid');}
};
$('deleteReview').onclick=()=>{
 if(reviewSelected<0||reviewCues.length<2||!window.confirm(reviewLabel('reviewDeleteConfirm')))return;
 commitReview(reviewCues.filter((_,i)=>i!==reviewSelected),-1);
};
$('discardReview').onclick=()=>{if(reviewInsert){reviewInsert=false;reviewSelected=-1;$('editor').hidden=true;renderReview();}else if(reviewSelected>=0){const c=reviewCues[reviewSelected];selectEditor(reviewSelected,c[0],c[1]);}};
$('reviewExport').onclick=()=>{if(reviewDirty()){ $('reviewFeedback').textContent=reviewLabel('reviewUnsaved');return; }$('export').click();};
$('export').onclick=()=>{
 if(!$('result').value)return;
 if(reviewDirty()){ $('reviewFeedback').textContent=reviewLabel('reviewUnsaved');$('editor').scrollIntoView({block:'center'});return; }
 const u=URL.createObjectURL(new Blob([$('result').value],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=reviewEdited?'RUNLU-lyrics-corrected.srt':fourth?('RUNLU-ASR-fourth-pass-'+(fourth.state==='done'?'draft':'partial')+'.srt'):third?('RUNLU-ASR-third-pass-'+(third.state==='done'?'draft':'partial')+'.srt'):(statusKey==='repaired'||statusKey==='imported'||repairImported)?(gaps.length?'RUNLU-ASR-repair-partial-draft.srt':'RUNLU-ASR-repair-draft.srt'):$('fullProgress').hidden?'RUNLU-ASR-draft.srt':statusKey==='fullDone'?'RUNLU-ASR-full-draft.srt':'RUNLU-ASR-partial-draft.srt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
};
controls();
