import {createVisualController,visualModes} from './visual-controller.mjs';
import {createSpectrumAdapter} from './audio-spectrum.mjs';
import {lyricLines,markLine,buildEstimatedTimeline} from './lyric-calibration.mjs';
import {readEmbeddedLyrics,embeddedSrt} from './embedded-lyrics.mjs';
import {draftLyricTimeline,exportLyricSrt} from './lyric-draft.mjs';
import {createLyricArchive} from './lyric-archive.mjs';
import {parseTimedLyrics,shiftLyricOffset} from './timed-lyrics.mjs';
import {frameAt} from './lyric-timeline.mjs';
import {attachMovie,validateMovie} from './movie-playback.mjs';
import {appendMovies,movieNeighbor} from './movie-queue.mjs';
import {createMovieStorage,maySaveMovie} from './movie-storage.mjs';
import {validTrack,importTracks} from './local-track-library.mjs';
import {createTrackStorage} from './track-storage.mjs';
import {createPortableBackup,parsePortableBackup,planPortableRestore} from './portable-bindings.mjs';
import {createBackgroundBindings} from './background-bindings.mjs';
import {createPreviewLanguage,errorKey,translate} from './preview-language.mjs';
const $=id=>document.getElementById(id),audio=$('audio'),video=$('video');
let lyricDraftKey=null,embeddedKey='embeddedIdle',embedded=null,embeddedAuto=false;
let lyricOffset=0,lyricRAF=0,lyricSource='',lyricExact=0,archiveKey='archiveNone',archiveExpected=null;
let currentTrackName='',url=null,disposeMovie=null,disposeBackground=null,lines=[],marks=[],timeline=[],reader=()=>[0,0,0],active=null;
for(const mode of visualModes){const o=document.createElement('option');o.value=mode;o.textContent=mode;$('scene').append(o);}
const locale=createPreviewLanguage();
const status=(key,params)=>locale.setStatus(key,params);
const playback=key=>locale.setPlayback(key);
const fail=(e,fallback)=>status(errorKey(e,fallback));
const adapter=createSpectrumAdapter();
let controller;
try{controller=createVisualController($('canvas'),audio,{readBands:()=>reader(),onError:e=>fail(e,'visualError')});}
catch(e){fail(e,'visualError');}
$('scene').onchange=()=>{try{clearBackground();controller?.setMode($('scene').value);}catch(e){fail(e,'visualError');}};
const background=$('background-video');
let store=null,tracks=[],selected=null,busy=false,libraryKey='libraryLoading',importState=null;
let movieKey='movieChoose',movieQueue=[],movieIndex=-1,movieImport=null,movieStore=null,movieSaveKey=null,movieBusy=false,movieLoading=true,movieGeneration=0;
let bindingStorage;try{bindingStorage=window.localStorage;}catch{}
const bindings=createBackgroundBindings(bindingStorage);
const lyricArchive=createLyricArchive(bindingStorage);
let backgroundFile=null,backgroundMovieId=null,bindingKey='bindingChoose',bindingBusy=false;
const bindingSelect=$('background-saved'),sessionFilms=new Map();
let filmSequence=0;
function registerSessionFilm(file){
 for(const [id,record] of sessionFilms)if(record.file===file)return id;
 const id='session:film-'+(++filmSequence);sessionFilms.set(id,{id,name:file.name,file});return id;
}
function availableFilms(){return [...(movieStore?.list()||[]),...sessionFilms.values()];}

let backupKey='backupIntro',backupParams={},checkedBackup=null;
const backupText=$('backup-text');
function backupFilms(){
 // The cinema keeps an in-memory alias even after saving a film. Avoid treating that known alias as a different movie.
 const aliases=new Set(movieQueue.filter(x=>x.savedId&&x.sessionId).map(x=>x.sessionId));
 return availableFilms().filter(x=>!aliases.has(x.id));
}
function renderBackup(){
 $('backup-status').textContent=translate(locale.language,backupKey,backupParams);
 const locked=busy||bindingBusy||movieBusy||movieLoading;
 $('backup-export').disabled=locked||!tracks.some(x=>bindings.get(x.id));
 $('backup-check').disabled=locked||!backupText.value.trim();
 $('backup-restore').disabled=locked||!checkedBackup||backupText.value!==checkedBackup;
}
function backupStatus(key,params={}){backupKey=key;backupParams=params;renderBackup();}
backupText.oninput=()=>{checkedBackup=null;backupStatus('backupIntro');};
$('backup-export').onclick=()=>{
 const result=createPortableBackup(tracks,availableFilms(),id=>bindings.get(id));
 const text=JSON.stringify(result.manifest,null,2);backupText.value=text;checkedBackup=null;
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 link.href=url;link.download='RUNLU-MUSIC-links.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 backupStatus('backupExported',{n:result.manifest.links.length,skipped:result.skipped});
};
$('backup-file').onchange=async()=>{
 const f=$('backup-file').files[0];$('backup-file').value='';checkedBackup=null;
 if(!f)return;
 try{if(f.size>1024*1024)throw Error('Invalid backup');backupText.value=await f.text();backupStatus('backupIntro');}
 catch{backupStatus('backupInvalid');}
};
function checkBackup(){
 const links=parsePortableBackup(backupText.value);
 return planPortableRestore(links,tracks,backupFilms(),id=>bindings.get(id));
}
function backupCounts(p){return {n:p.matches.length,missing:p.missing,ambiguous:p.ambiguous,existing:p.existing};}
$('backup-check').onclick=()=>{
 try{const plan=checkBackup();checkedBackup=backupText.value;backupStatus('backupChecked',backupCounts(plan));}
 catch{checkedBackup=null;backupStatus('backupInvalid');}
};
$('backup-restore').onclick=()=>{
 if(checkedBackup!==backupText.value||busy||bindingBusy||movieBusy||movieLoading)return;
 try{
  const plan=checkBackup();let temporary=0;
  for(const pair of plan.matches)if(!bindings.set(pair.track,pair.movie))temporary++;
  checkedBackup=null;backupStatus('backupRestored',{...backupCounts(plan),temporary});
  if(plan.matches.some(x=>x.track===selected))restoreBinding(selected);
  renderBinding();
 }catch{checkedBackup=null;backupStatus('backupInvalid');}
};
function renderBinding(){
 const t=(key,params)=>translate(locale.language,key,params);
 const bound=bindings.get(selected),saved=availableFilms(),previous=bindingSelect.value;
 const record=saved.find(x=>x.id===bound);
 bindingSelect.replaceChildren(new Option(t('bindingChooseMovie'),''),...saved.map(x=>new Option(x.name+(x.id.startsWith('session:')?' · '+t('temporaryTrack'):''),x.id)));
 bindingSelect.value=saved.some(x=>x.id===previous)?previous:(record?.id||'');
 const eligible=tracks.some(x=>x.id===selected),locked=bindingBusy||movieBusy||busy;
 bindingSelect.disabled=!eligible||locked||!saved.length;
 $('background-bind').disabled=!eligible||locked||!bindingSelect.value;
 $('background-save-bind').disabled=!eligible||locked||!backgroundFile||(!!bound&&backgroundMovieId===bound);
 $('background-unbind').disabled=!bound||locked;
 $('binding-current').textContent=record?t('bindingCurrent',{name:record.name}):t(bound?'bindingMissing':'bindingNone');
 $('binding-status').textContent=t(bindingKey==='bindingChoose'&&!eligible?'bindingSelectSong':bindingKey);renderBackup();
}
function bindingStatus(key){bindingKey=key;renderBinding();}

let backgroundName='',backgroundKey='backgroundIdle',backgroundGeneration=0,backgroundLastTime=null,backgroundLastMotion=0;
function renderBackground(){
 $('background-name').textContent=backgroundName;
 $('background-status').textContent=translate(locale.language,backgroundKey);
 $('background-clear').disabled=!disposeBackground;
 $('background-resume').hidden=!disposeBackground||!['backgroundBlocked','backgroundReady','backgroundWaiting'].includes(backgroundKey);
}
function clearBackground(key='backgroundIdle'){
 ++backgroundGeneration;disposeBackground?.();disposeBackground=null;
 background.hidden=true;backgroundName='';backgroundKey=key;backgroundLastTime=null;backgroundLastMotion=0;backgroundFile=null;backgroundMovieId=null;
 controller?.setEnabled(true);renderBackground();renderBinding();
}
window.addEventListener('runlu:v3-language-applied',()=>{renderBackground();renderBinding();});
renderBackground();
background.addEventListener('loadedmetadata',()=>{
 if(!disposeBackground)return;
 backgroundKey=audio.paused?'backgroundReady':'backgroundWaiting';background.hidden=false;controller?.setEnabled(false);renderBackground();
});
function backgroundState(key){if(!disposeBackground||backgroundKey===key)return;backgroundKey=key;renderBackground();}
background.addEventListener('timeupdate',()=>{
 if(!disposeBackground||background.seeking||background.paused||audio.paused||audio.seeking)return;
 const t=background.currentTime;
 if(backgroundLastTime!==null&&Math.abs(t-backgroundLastTime)>.015){backgroundLastMotion=performance.now();backgroundState('backgroundActive');}
 backgroundLastTime=t;
});
background.addEventListener('waiting',()=>{if(!audio.paused&&backgroundKey!=='backgroundBlocked')backgroundState('backgroundWaiting');});
audio.addEventListener('pause',()=>{backgroundLastTime=null;backgroundState('backgroundReady');});
audio.addEventListener('playing',()=>{backgroundLastMotion=performance.now();if(backgroundKey!=='backgroundBlocked')backgroundState('backgroundWaiting');});
audio.addEventListener('timeupdate',()=>{if(!audio.paused&&backgroundKey==='backgroundActive'&&performance.now()-backgroundLastMotion>2500)backgroundState('backgroundWaiting');});
$('background-resume').onclick=()=>playAudio();
$('background-clear').onclick=()=>{clearBackground();bindingStatus('bindingChoose');};
function activateBackground(f,movieId=null){
 clearBackground();const generation=backgroundGeneration;
 try{
  backgroundFile=f;backgroundMovieId=movieId;
  backgroundName=f.name;backgroundKey='backgroundLoading';background.hidden=false;
  disposeBackground=attachMovie(background,f,{audio,loop:true,onError:()=>{if(generation===backgroundGeneration)clearBackground('backgroundFailed');},onBlocked:()=>{if(generation===backgroundGeneration)backgroundState('backgroundBlocked');}});
  disposeBackground.resume();renderBackground();renderBinding();
 }catch{clearBackground('backgroundFailed');}
}
$('background-file').onchange=()=>{
 const f=$('background-file').files[0];if(!f)return;
 try{validateMovie(f);activateBackground(f);bindingStatus('bindingChoose');}
 catch(e){backgroundKey=errorKey(e,'mp4');renderBackground();}
 finally{$('background-file').value='';}
};
async function restoreBinding(track){
 clearBackground();const generation=backgroundGeneration;
 const id=bindings.get(track);
 if(!id)return;
 bindingStatus('bindingLoading');
 try{
  const f=id.startsWith('session:')?sessionFilms.get(id)?.file:await movieStore?.load(id);
  if(!f)throw Error('Film missing');
  if(generation!==backgroundGeneration||selected!==track||bindings.get(track)!==id)return;
  activateBackground(f,id);bindingStatus(bindings.isSaved(track)?'bindingSaved':'bindingTemporary');
 }catch{if(generation===backgroundGeneration&&selected===track)bindingStatus('bindingMissing');}
}
bindingSelect.onchange=renderBinding;
$('background-bind').onclick=async()=>{
 const track=selected,id=bindingSelect.value;
 if(!track||!id||!tracks.some(x=>x.id===track)||bindingBusy||movieBusy)return;
 bindingStatus(bindings.set(track,id)?'bindingSaved':'bindingTemporary');await restoreBinding(track);
};
$('background-save-bind').onclick=async()=>{
 const track=selected,f=backgroundFile,generation=backgroundGeneration;
 const song=tracks.find(x=>x.id===track);
 if(!track||!f||!song||bindingBusy||movieBusy)return;
 bindingBusy=true;bindingStatus('bindingLoading');renderMovie();
 try{
  let id=backgroundMovieId;
  // A failed or unavailable persistent write must never prevent a usable session link.
  if(!id&&song.persistent&&movieStore?.available&&maySaveMovie(movieStore.bytes,f.size)){
   try{const record=await movieStore.save(f);id=record.id;movieQueue.push({...record,savedId:id,file:null});}catch{}
  }
  if(!id)id=registerSessionFilm(f);
  if(!tracks.some(x=>x.id===track))return;
  const durable=bindings.set(track,id);
  if(selected===track&&generation===backgroundGeneration){backgroundMovieId=id;bindingStatus(durable?'bindingSaved':'bindingTemporary');}
 }finally{bindingBusy=false;renderMovie();renderBinding();}
};
$('background-unbind').onclick=()=>{
 if(!selected||bindingBusy||movieBusy)return;
 const durable=bindings.removeTrack(selected);clearBackground();bindingStatus(durable?'bindingRemoved':'bindingRemovedTemporary');
};
// Keep playback usable even when IndexedDB is disabled or full.
const trackSelect=$('tracks'),removeButton=$('remove-track'),playButton=$('play-toggle'),seek=$('seek');
const mode=$('play-mode');
function formatTime(time){if(!Number.isFinite(time)||time<0)return '0:00';const n=Math.floor(time);return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function renderTransport(){
 const t=key=>translate(locale.language,key);
 const loaded=!!url,playing=loaded&&!audio.paused&&!audio.ended;
 $('song-title').textContent=currentTrackName?currentTrackName.replace(/\.mp3$/i,''):t('noTrack');
 playButton.disabled=!loaded;playButton.textContent=playing?'❚❚':'▶';
 playButton.setAttribute('aria-label',t(playing?'pause':'play'));
 for(const id of ['previous','next']){$(id).disabled=busy||tracks.length<2;$(id).setAttribute('aria-label',t(id));}
 seek.disabled=!loaded||!Number.isFinite(audio.duration)||audio.duration<=0;
 seek.value=seek.disabled?0:Math.round(audio.currentTime/audio.duration*1000);
 seek.setAttribute('aria-label',t('seek'));seek.setAttribute('aria-valuetext',formatTime(audio.currentTime)+' / '+formatTime(audio.duration));
 $('elapsed').textContent=formatTime(audio.currentTime);$('duration').textContent=formatTime(audio.duration);
 for(const option of mode.options)option.textContent=t(option.value);
 const immersive=document.body.classList.contains('immersive');
 $('immersive').textContent=t(immersive?'exitImmersive':'immersive');
 $('immersive').setAttribute('aria-pressed',String(immersive));
}
function playAudio(){if(url){audio.play().catch(()=>playback('audioError'));disposeBackground?.resume();}}
playButton.onclick=()=>{if(audio.paused||audio.ended)playAudio();else audio.pause();};
seek.oninput=()=>{if(!seek.disabled)audio.currentTime=Number(seek.value)/1000*audio.duration;};
function moveTrack(direction,automatic=false){
 if(busy||!tracks.length)return;
 const index=tracks.findIndex(t=>t.id===selected),type=mode.value;
 if(automatic&&type==='loopOne'){if(url){audio.currentTime=0;playAudio();}return;}
 if(automatic&&index<0)return;
 let target=index+direction;
 if(type==='shuffle'&&tracks.length>1){const choices=tracks.map((_,i)=>i).filter(i=>i!==index);target=choices[Math.floor(Math.random()*choices.length)];}
 else if(automatic&&type==='order'&&target>=tracks.length)return;
 else target=(target+tracks.length)%tracks.length;
 chooseTrack(tracks[target].id);playAudio();
}
$('previous').onclick=()=>moveTrack(-1);
$('next').onclick=()=>moveTrack(1);
$('immersive').onclick=()=>{document.body.classList.toggle('immersive');renderTransport();};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('immersive')){document.body.classList.remove('immersive');renderTransport();}});
for(const event of ['loadedmetadata','durationchange','timeupdate','seeked','play','pause','ended','emptied'])audio.addEventListener(event,renderTransport);
audio.addEventListener('ended',()=>queueMicrotask(()=>moveTrack(1,true)));

function archiveTrack(){return tracks.find(t=>t.id===selected);}
function renderArchive(){
 $('embedded-status').textContent=translate(locale.language,embeddedKey);
 $('embedded-use').disabled=!embedded||audio.readyState<1||busy;
 $('lyric-quick-status').textContent=translate(locale.language,timeline.length?(lyricExact===timeline.length?'quickExact':'quickEstimate'):embeddedKey==='embeddedPlain'?'embeddedPlain':embeddedKey==='embeddedNone'?'embeddedNone':'quickNoLyrics');
 $('lyric-draft-status').textContent=lyricDraftKey?translate(locale.language,lyricDraftKey):'';
 $('export-lyric-srt').disabled=busy||!timeline.length||audio.readyState<1;
 const track=archiveTrack(),saved=lyricArchive.get(track);
 $('lyric-archive-save').disabled=busy||!track||!timeline.length||audio.readyState<1;
 $('lyric-archive-clear').disabled=busy||!track||(!saved&&!timeline.length);
 $('lyric-archive-status').textContent=translate(locale.language,archiveKey);
}
function archiveStatus(key){archiveKey=key;renderArchive();}
function resetLyrics(){
 lyricDraftKey=null;$('draft-start').value='0';$('draft-end').value='';
 lines=[];marks=[];timeline=[];lyricSource='';lyricExact=0;lyricOffset=0;archiveExpected=null;archiveKey='archiveNone';
 $('lyrics').value='';$('cue').replaceChildren();renderedLine=null;renderLyricOffset();
}
function restoreLyrics(track){
 const saved=lyricArchive.get(track);if(!saved){archiveStatus('archiveNone');return;}
 const r=saved.record;
 timeline=r.timeline;lines=r.timeline.map(c=>c.text);marks=lines.map(()=>null);lyricOffset=r.offset;lyricSource=r.source;lyricExact=r.exact;
 archiveExpected=r.duration;$('lyrics').value=r.source;renderedLine=null;renderLyricOffset();
 archiveStatus(saved.persistent?'archiveRestored':'archiveRestoredSession');
}
$('lyric-archive-save').onclick=()=>{
 const track=archiveTrack();if(!track||busy||!timeline.length||audio.readyState<1)return;
 try{
  const durable=lyricArchive.save(track,{duration:audio.duration,offset:lyricOffset,source:lyricSource,exact:lyricExact,timeline});
  archiveStatus(durable?'archiveSaved':'archiveSession');
 }catch{archiveStatus('archiveFailed');}
};
$('lyric-archive-clear').onclick=()=>{
 const track=archiveTrack();if(!track||busy||!window.confirm(translate(locale.language,'archiveConfirm')))return;
 const ok=lyricArchive.remove(track);resetLyrics();archiveStatus(ok?'archiveCleared':'archiveClearSession');update();
};
audio.addEventListener('loadedmetadata',()=>{
 if(archiveExpected!==null){
  const expected=archiveExpected;archiveExpected=null;
  if(!Number.isFinite(audio.duration)||Math.abs(audio.duration-expected)>.5){resetLyrics();archiveStatus('archiveMismatch');}
 }
 update();tryEmbeddedAuto();renderArchive();
});
function renderLibrary(){
 const t=(key,params)=>translate(locale.language,key,params);
 const placeholder=new Option(t('libraryChoose'), '');
 trackSelect.replaceChildren(placeholder,...tracks.map(track=>new Option(track.name+(track.persistent?'':' · '+t('temporaryTrack')),String(track.id))));
 trackSelect.value=selected===null?'':String(selected);
 trackSelect.disabled=busy||!tracks.length;
 removeButton.disabled=busy||selected===null||!store;
 const saved=tracks.filter(track=>track.persistent).length;
 const temporary=tracks.length-saved;
 $('track-status').textContent=t(temporary?'libraryMixed':libraryKey,{n:saved,temp:temporary});
 const report=$('import-status');report.hidden=!importState;
 report.textContent=importState?t(importState.key,importState.params):'';
 renderTransport();renderBinding();renderArchive();
}
async function scanEmbedded(blob,source){
 const result=await readEmbeddedLyrics(blob);if(url!==source)return;
 embedded=['plain','lrc','sylt'].includes(result.kind)?result:null;
 embeddedKey=({plain:'embeddedPlain',lrc:'embeddedTimed',sylt:'embeddedTimed',none:'embeddedNone',unsupported:'embeddedUnsupported',invalid:'embeddedInvalid'})[result.kind];
 embeddedAuto=!!embedded;tryEmbeddedAuto();renderArchive();
}
function useEmbedded(){
 if(!embedded||audio.readyState<1)return false;
 if(embedded.kind==='plain'){
  resetLyrics();$('lyrics').value=embedded.text;archiveStatus('archiveDraft');update();return true;
 }
 try{const text=embedded.kind==='sylt'?embeddedSrt(embedded.entries,audio.duration):embedded.text;
  if(!loadTimed(text))throw Error('Invalid metadata timing');$('lyrics').value=text;return true;
 }catch{embeddedKey='embeddedInvalid';renderArchive();return false;}
}
function tryEmbeddedAuto(){
 if(!embeddedAuto||audio.readyState<1)return;
 embeddedAuto=false;
 if(!timeline.length&&!$('lyrics').value.trim()&&!lyricArchive.get(archiveTrack()))useEmbedded();
}
$('embedded-use').onclick=()=>{if(!embedded||audio.readyState<1)return;if((timeline.length||$('lyrics').value.trim())&&!window.confirm(translate(locale.language,'embeddedConfirm')))return;embeddedAuto=false;useEmbedded();};
function loadAudio(blob,name){
 currentTrackName=name;
 active=audio;audio.pause();video.pause();if(url)URL.revokeObjectURL(url);
 url=URL.createObjectURL(blob);audio.src=url;resetLyrics();embedded=null;embeddedAuto=false;embeddedKey='embeddedChecking';void scanEmbedded(blob,url);playback('audioLoaded');renderTransport();
}
function chooseTrack(id){
 const track=tracks.find(t=>t.id===id);
 if(!track)return;
 selected=id;loadAudio(track.blob,track.name);restoreLyrics(track);bindingKey='bindingChoose';restoreBinding(id);renderLibrary();
}
window.addEventListener('runlu:v3-language-applied',renderLibrary);
renderLibrary();
document.body.classList.remove('no-custom');
const opened=createTrackStorage().then(value=>{
 store=value;tracks=store.list();libraryKey=store.persistentAvailable?'libraryCount':'libraryFailed';
 if(!busy&&tracks.length)chooseTrack(tracks.at(-1).id);
}).catch(()=>{libraryKey='libraryFailed';}).finally(renderLibrary);
$('file').onchange=async()=>{
 const files=Array.from($('file').files);if(!files.length||busy)return;
 const first=files.find(validTrack);
 if(!first){status('mp3');importState={key:'batchReport',params:{saved:0,skipped:files.length,failed:0}};renderLibrary();$('file').value='';return;}
 const initial=!url;
 busy=true;
 if(initial){selected=null;loadAudio(first,first.name);}
 importState={key:'batchProgress',params:{done:0,total:files.length,saved:0}};
 libraryKey='librarySaving';$('file').disabled=true;renderLibrary();
 try{
  await opened;
  const result=await importTracks(files,f=>{
   if(!store)throw Error('Storage unavailable');
   return store.save(f);
  },params=>{importState={key:'batchProgress',params};renderLibrary();});
  if(initial)selected=result.items.find(item=>item.file===first)?.id?.id??null;
  const temporary=result.items.filter(item=>!item.id.persistent).length;
  importState={key:temporary?'batchMixed':'batchReport',params:{...result,saved:result.saved-temporary,temp:temporary}};
  if(store)tracks=store.list();
  libraryKey=store?.persistentAvailable?'libraryCount':'libraryFailed';
 }catch{libraryKey='libraryFailed';}
 finally{busy=false;$('file').disabled=false;$('file').value='';renderLibrary();}
};
trackSelect.onchange=()=>{if(trackSelect.value)chooseTrack(trackSelect.value);else renderLibrary();};
removeButton.onclick=async()=>{
 if(busy||selected===null||!store||!window.confirm(translate(locale.language,'libraryRemove')))return;
 busy=true;const id=selected;$('file').disabled=true;renderLibrary();
 try{
  const removed=archiveTrack();await store.remove(id);if(removed)lyricArchive.remove(removed);bindings.removeTrack(id);tracks=store.list();selected=null;clearBackground();
  audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;currentTrackName='';embedded=null;embeddedAuto=false;embeddedKey='embeddedIdle';
  resetLyrics();playback('noMedia');libraryKey='libraryCount';
 }catch{libraryKey='libraryFailed';}
 finally{busy=false;$('file').disabled=false;renderLibrary();}
};
$('spectrum').onclick=async()=>{try{reader=await adapter.attach(audio);status('spectrum');}catch(e){fail(e,'spectrumFail');}};
$('open-lyrics').onclick=()=>{document.body.classList.remove('immersive');renderTransport();$('lyric-tools').open=true;$('lyric-tools').scrollIntoView({block:'start',behavior:'smooth'});};
$('draft-lyrics').onclick=()=>{
 try{
  if(!url||audio.readyState<1)throw Error('Song not ready');
  const text=$('lyrics').value;if(/^\s*\[\d+:|-->/m.test(text))throw Error('Timed lyrics');
  const start=$('draft-start').valueAsNumber,end=$('draft-end').value===''?audio.duration:$('draft-end').valueAsNumber;
  const draft=draftLyricTimeline(text,audio.duration,start,end);
  if(timeline.length&&!window.confirm(translate(locale.language,'draftConfirm')))return;
  timeline=draft;lines=draft.map(c=>c.text);marks=lines.map(()=>null);lyricSource=text;lyricExact=0;archiveExpected=null;lyricOffset=0;renderLyricOffset();renderedLine=null;update();lyricDraftKey='draftCreated';archiveStatus('archiveDraft');
 }catch{lyricDraftKey='draftError';renderArchive();}
};
$('export-lyric-srt').onclick=()=>{
 try{const text=exportLyricSrt(timeline,audio.duration,lyricOffset);const href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=href;a.download=(currentTrackName||'RUNLU-lyrics').replace(/[\\/:*?"<>|]/g,'_')+'.srt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),60000);lyricDraftKey='draftExported';}
 catch{lyricDraftKey='draftExportError';}renderArchive();
};
$('prepare').onclick=()=>{try{lyricDraftKey=null;lines=lyricLines($('lyrics').value);marks=lines.map(()=>null);timeline=[];lyricSource='';lyricExact=0;lyricOffset=0;archiveExpected=null;renderLyricOffset();update();archiveStatus('archiveDraft');status('ready',{n:lines.length});}catch(e){fail(e);}};
$('mark').onclick=()=>{try{const i=marks.indexOf(null);if(i<0){status('allMarked');return;}marks=markLine(marks,i,audio.currentTime,audio.duration);status('marked',{n:i+1,total:lines.length});}catch(e){fail(e);}};
$('finish').onclick=()=>{try{timeline=buildEstimatedTimeline(lines,marks,audio.duration);lyricSource=lines.join('\n');lyricExact=0;archiveExpected=null;renderedLine=null;status('complete');update();archiveStatus('archiveDraft');}catch(e){fail(e);}};
let renderedLine=null;
function renderLyricOffset(){
 $('lyric-offset').textContent=(lyricOffset>0?'+':'')+lyricOffset.toFixed(2)+' s';
}
function loadTimed(text){
 try{
  if(!url||audio.readyState<1)throw Error("Song not ready");
  const parsed=parseTimedLyrics(text,audio.duration);lyricDraftKey=null;
  timeline=parsed.timeline;lines=timeline.map(c=>c.text);marks=lines.map(()=>null);lyricSource=text;lyricExact=parsed.exact;archiveExpected=null;
  lyricOffset=0;renderLyricOffset();renderedLine=null;update();
  archiveStatus('archiveDraft');status(parsed.exact===timeline.length?'timedExact':parsed.exact?'timedMixed':'timedEstimated',{n:timeline.length,exact:parsed.exact});
  return true;
 }catch{status('timedInvalid');return false;}
}
$('lyrics-timed-load').onclick=()=>loadTimed($('lyrics').value);
$('lyrics-file').onchange=async()=>{
 const f=$('lyrics-file').files[0],source=url;$('lyrics-file').value='';if(!f)return;
 try{
  if(f.size>1024*1024)throw Error('Large file');
  const text=await f.text();
  if(source!==url)return;
  if(loadTimed(text))$('lyrics').value=text;
 }catch{if(source===url)status('timedInvalid');}
};
for(const [id,delta] of [['lyric-earlier',-.25],['lyric-later',.25],['lyric-reset',0]])$(id).onclick=()=>{
 lyricOffset=delta===0?0:shiftLyricOffset(lyricOffset,delta);renderLyricOffset();update();if(timeline.length)archiveStatus('archiveDraft');
};
renderLyricOffset();

const update=()=>{
 const frame=frameAt(timeline,audio.currentTime-lyricOffset),cue=$('cue');
 if(!frame){if(cue.childNodes.length)cue.replaceChildren();renderedLine=null;return;}
 if(renderedLine!==frame.index||cue.children.length!==frame.units.length){
  cue.replaceChildren(...frame.units.map(u=>{const span=document.createElement('span');span.textContent=u.text;return span;}));
  renderedLine=frame.index;
 }
 frame.units.forEach((unit,i)=>{cue.children[i].style.setProperty('--progress',unit.progress*100+'%');});
};
function lyricTick(){
 lyricRAF=0;update();
 if(!audio.paused&&!audio.ended&&!document.hidden)lyricRAF=requestAnimationFrame(lyricTick);
}
function startLyricTick(){if(!lyricRAF&&!audio.paused&&!audio.ended&&!document.hidden)lyricRAF=requestAnimationFrame(lyricTick);}
function stopLyricTick(){if(lyricRAF)cancelAnimationFrame(lyricRAF);lyricRAF=0;update();}
audio.addEventListener('timeupdate',update);audio.addEventListener('seeked',update);
audio.addEventListener('playing',startLyricTick);audio.addEventListener('pause',stopLyricTick);audio.addEventListener('ended',stopLyricTick);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLyricTick();else{update();startLyricTick();}});

for(const [media,other,playing,error] of [[audio,video,'playing','audioError'],[video,audio,'moviePlaying','videoError']]){
 media.addEventListener('play',()=>{active=media;other.pause();playback(playing);});
 media.addEventListener('pause',()=>{if(active===media&&!media.ended)playback('paused');});
 media.addEventListener('ended',()=>{if(active===media)playback('ended');});
 media.addEventListener('error',()=>{if(active===media)playback(error);});
}

const movieList=$('movie-list');
function renderMovie(){
 const t=(key,params)=>translate(locale.language,key,params);
 $('movie-status').textContent=t(movieKey);
 const placeholder=new Option(t('movieList'),'');
 movieList.replaceChildren(placeholder,...movieQueue.map((entry,i)=>new Option(entry.name+(entry.savedId?' · '+t('movieSavedTag'):''),String(i))));
 movieList.value=movieIndex<0?'':String(movieIndex);movieList.disabled=movieBusy||!movieQueue.length;
 for(const [id,direction,label] of [['movie-prev',-1,'moviePrevious'],['movie-next',1,'movieNext']]){
  $(id).disabled=movieBusy||movieNeighbor(movieQueue.length,movieIndex,direction)===null;
  $(id).setAttribute('aria-label',t(label));
 }
 $('movie-remove').disabled=movieBusy||bindingBusy||movieIndex<0;
 const selected=movieQueue[movieIndex];
 $('movie-save').disabled=movieBusy||bindingBusy||movieLoading||!movieStore?.available||!selected?.file||!!selected.savedId;
 $('movie').disabled=movieBusy;
 $('movie-storage').textContent=movieLoading?t('libraryLoading'):movieStore?.available?t('movieCollection',{n:movieStore.list().length,size:(movieStore.bytes/1048576).toFixed(1)}):t('movieStorageUnavailable');
 $('movie-save-status').hidden=!movieSaveKey;$('movie-save-status').textContent=movieSaveKey?t(movieSaveKey):'';
 const report=$('movie-import');report.hidden=!movieImport;
 report.textContent=movieImport?t('movieBatch',{...movieImport,total:movieQueue.length}):'';renderBinding();
}
function movieStatus(key){movieKey=key;renderMovie();}
window.addEventListener('runlu:v3-language-applied',renderMovie);
renderMovie();
createMovieStorage().then(store=>{
 movieStore=store;
 // Restore metadata only. Never interrupt a song or movie already playing.
 movieQueue.push(...store.list().map(record=>({...record,savedId:record.id,file:null})));
}).catch(()=>{}).finally(()=>{movieLoading=false;renderMovie();if(selected&&bindings.get(selected)&&!backgroundFile)restoreBinding(selected);});
$('open-cinema').onclick=()=>{
 document.body.classList.remove('immersive');renderTransport();
 $('movie-tools').open=true;$('movie-tools').scrollIntoView({block:'start',behavior:'smooth'});
};
video.addEventListener('loadedmetadata',()=>{movieStatus(video.paused?'movieReady':'moviePlaying');});
video.addEventListener('play',()=>{movieStatus('moviePlaying');});
video.addEventListener('pause',()=>{if(video.currentSrc&&!video.ended&&movieKey==='moviePlaying')movieStatus('paused');});
video.addEventListener('ended',()=>{movieStatus('ended');});
async function selectMovie(index,play=false){
 const entry=movieQueue[index];if(!entry)return;
 const generation=++movieGeneration;movieIndex=index;movieStatus('movieLoading');
 try{
  const f=entry.file??await movieStore.load(entry.savedId);
  if(generation!==movieGeneration)return;
  audio.pause();disposeMovie?.();active=video;
  disposeMovie=attachMovie(video,f,{onError:()=>{movieStatus('movieCodec');playback('videoError');}});
  $('movie-name').textContent=entry.name;video.hidden=false;movieStatus('movieLoading');playback('movieLoaded');
  if(play)video.play().catch(()=>{if(generation===movieGeneration&&!video.error)movieStatus('movieReady');});
 }catch(e){if(generation===movieGeneration)movieStatus(entry.savedId?'movieRestoreFailed':errorKey(e,'videoError'));}
}
$('movie').onchange=()=>{
 const files=Array.from($('movie').files);if(!files.length)return;
 const result=appendMovies([],files);const first=movieQueue.length;movieQueue.push(...result.queue.map(file=>({name:file.name,size:file.size,file,savedId:null,sessionId:registerSessionFilm(file)})));
 movieImport={added:result.added,skipped:result.skipped};
 if(movieIndex<0&&result.added)selectMovie(first);
 else if(!result.added)movieStatus('mp4');
 renderMovie();$('movie').value='';
};
movieList.onchange=()=>{
 if(movieList.value===''){renderMovie();return;}
 const index=Number(movieList.value);
 if(index!==movieIndex)selectMovie(index,!video.paused&&!video.ended);
};
for(const [id,direction] of [['movie-prev',-1],['movie-next',1]])$(id).onclick=()=>{
 const next=movieNeighbor(movieQueue.length,movieIndex,direction);
 if(next!==null)selectMovie(next,!video.paused&&!video.ended);
};
$('movie-save').onclick=async()=>{
 const entry=movieQueue[movieIndex];if(movieBusy||bindingBusy||!entry?.file||entry.savedId||!movieStore?.available)return;
 if(!maySaveMovie(movieStore.bytes,entry.file.size)){movieSaveKey='movieLimit';renderMovie();return;}
 movieBusy=true;movieSaveKey='movieSaving';renderMovie();
 try{const record=await movieStore.save(entry.file);entry.savedId=record.id;movieSaveKey='movieSaved';}
 catch{movieSaveKey='movieSaveFailed';}
 finally{movieBusy=false;renderMovie();}
};
$('movie-remove').onclick=async()=>{
 if(movieBusy||bindingBusy||movieIndex<0)return;
 const index=movieIndex,entry=movieQueue[index];
 if(entry.savedId&&!window.confirm(translate(locale.language,'movieRemoveSaved')))return;
 movieBusy=true;renderMovie();
 try{
  if(entry.savedId){await movieStore.remove(entry.savedId);const linked=bindings.get(selected)===entry.savedId;bindings.removeMovie(entry.savedId);if(backgroundMovieId===entry.savedId||linked)clearBackground();bindingStatus('bindingChoose');}
  if(entry.sessionId){const linked=bindings.get(selected)===entry.sessionId;bindings.removeMovie(entry.sessionId);sessionFilms.delete(entry.sessionId);if(backgroundMovieId===entry.sessionId||linked)clearBackground();bindingStatus('bindingChoose');}
  ++movieGeneration;movieQueue=movieQueue.filter((_,i)=>i!==index);
  disposeMovie?.();disposeMovie=null;movieIndex=-1;movieImport=null;movieSaveKey=null;
  if(movieQueue.length)selectMovie(Math.min(index,movieQueue.length-1));
  else{video.hidden=true;$('movie-name').textContent='';movieStatus('movieChoose');if(active===video){active=null;playback('noMedia');}}
 }catch{movieSaveKey='movieRemoveFailed';}
 finally{movieBusy=false;renderMovie();}
};
window.addEventListener('pagehide',e=>{if(e.persisted)return;controller?.dispose();disposeMovie?.();disposeBackground?.();if(url)URL.revokeObjectURL(url);});
