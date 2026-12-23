import {createVisualController,visualModes} from './visual-controller.mjs';
import {createSpectrumAdapter} from './audio-spectrum.mjs';
import {lyricLines,markLine,buildEstimatedTimeline} from './lyric-calibration.mjs';
import {frameAt} from './lyric-timeline.mjs';
import {attachMovie} from './movie-playback.mjs';
import {openTrackLibrary,validTrack,saveTrack,listTracks,removeTrack} from './local-track-library.mjs';
import {createPreviewLanguage,errorKey,translate} from './preview-language.mjs';
const $=id=>document.getElementById(id),audio=$('audio'),video=$('video');
let url=null,disposeMovie=null,lines=[],marks=[],timeline=[],reader=()=>[0,0,0],active=null;
for(const mode of visualModes){const o=document.createElement('option');o.value=mode;o.textContent=mode;$('scene').append(o);}
const locale=createPreviewLanguage();
const status=(key,params)=>locale.setStatus(key,params);
const playback=key=>locale.setPlayback(key);
const fail=(e,fallback)=>status(errorKey(e,fallback));
const adapter=createSpectrumAdapter();
let controller;
try{controller=createVisualController($('canvas'),audio,{readBands:()=>reader(),onError:e=>fail(e,'visualError')});}
catch(e){fail(e,'visualError');}
$('scene').onchange=()=>{try{controller?.setMode($('scene').value);}catch(e){fail(e,'visualError');}};
// Keep playback usable even when IndexedDB is disabled or full.
let db=null,tracks=[],selected=null,busy=false,libraryKey='libraryLoading';
const trackSelect=$('tracks'),removeButton=$('remove-track');
function renderLibrary(){
 const t=(key,params)=>translate(locale.language,key,params);
 const placeholder=new Option(t('libraryChoose'), '');
 trackSelect.replaceChildren(placeholder,...tracks.map(track=>new Option(track.name,String(track.id))));
 trackSelect.value=selected===null?'':String(selected);
 trackSelect.disabled=busy||!tracks.length;
 removeButton.disabled=busy||selected===null||!db;
 $('track-status').textContent=t(libraryKey,{n:tracks.length});
}
function loadAudio(blob){
 active=audio;audio.pause();video.pause();if(url)URL.revokeObjectURL(url);
 url=URL.createObjectURL(blob);audio.src=url;lines=[];marks=[];timeline=[];
 $('lyrics').value='';$('cue').textContent='';playback('audioLoaded');
}
function chooseTrack(id){
 const track=tracks.find(t=>t.id===id);
 if(!track)return;
 selected=id;loadAudio(track.blob);renderLibrary();
}
window.addEventListener('runlu:v3-language-applied',renderLibrary);
renderLibrary();
const opened=openTrackLibrary().then(async value=>{
 db=value;tracks=await listTracks(db);libraryKey='libraryCount';
 if(!busy&&tracks.length)chooseTrack(tracks.at(-1).id);
}).catch(()=>{libraryKey='libraryFailed';db=null;}).finally(renderLibrary);
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return;
 if(!validTrack(f)){status('mp3');return;}
 busy=true;selected=null;loadAudio(f);libraryKey='librarySaving';renderLibrary();
 $('file').disabled=true;
 try{
  await opened;if(!db)throw Error('Storage unavailable');
  selected=await saveTrack(db,f);tracks=await listTracks(db);libraryKey='libraryCount';
 }catch{selected=null;libraryKey='libraryFailed';}
 finally{busy=false;$('file').disabled=false;$('file').value='';renderLibrary();}
};
trackSelect.onchange=()=>{if(trackSelect.value)chooseTrack(Number(trackSelect.value));else renderLibrary();};
removeButton.onclick=async()=>{
 if(busy||selected===null||!db||!window.confirm(translate(locale.language,'libraryRemove')))return;
 busy=true;const id=selected;$('file').disabled=true;renderLibrary();
 try{
  await removeTrack(db,id);tracks=await listTracks(db);selected=null;
  audio.pause();audio.removeAttribute('src');audio.load();if(url)URL.revokeObjectURL(url);url=null;
  lines=[];marks=[];timeline=[];$('lyrics').value='';$('cue').textContent='';playback('noMedia');libraryKey='libraryCount';
 }catch{libraryKey='libraryFailed';}
 finally{busy=false;$('file').disabled=false;renderLibrary();}
};
$('spectrum').onclick=async()=>{try{reader=await adapter.attach(audio);status('spectrum');}catch(e){fail(e,'spectrumFail');}};
$('prepare').onclick=()=>{try{lines=lyricLines($('lyrics').value);marks=lines.map(()=>null);timeline=[];update();status('ready',{n:lines.length});}catch(e){fail(e);}};
$('mark').onclick=()=>{try{const i=marks.indexOf(null);if(i<0){status('allMarked');return;}marks=markLine(marks,i,audio.currentTime,audio.duration);status('marked',{n:i+1,total:lines.length});}catch(e){fail(e);}};
$('finish').onclick=()=>{try{timeline=buildEstimatedTimeline(lines,marks,audio.duration);status('complete');update();}catch(e){fail(e);}};
let renderedLine=null;
const update=()=>{
 const frame=frameAt(timeline,audio.currentTime),cue=$('cue');
 if(!frame){if(cue.childNodes.length)cue.replaceChildren();renderedLine=null;return;}
 if(renderedLine!==frame.index||cue.children.length!==frame.units.length){
  cue.replaceChildren(...frame.units.map(u=>{const span=document.createElement('span');span.textContent=u.text;return span;}));
  renderedLine=frame.index;
 }
 frame.units.forEach((unit,i)=>{cue.children[i].style.setProperty('--progress',unit.progress*100+'%');});
};
audio.addEventListener('timeupdate',update);audio.addEventListener('seeked',update);
for(const [media,other,playing,error] of [[audio,video,'playing','audioError'],[video,audio,'moviePlaying','videoError']]){
 media.addEventListener('play',()=>{active=media;other.pause();playback(playing);});
 media.addEventListener('pause',()=>{if(active===media&&!media.ended)playback('paused');});
 media.addEventListener('ended',()=>{if(active===media)playback('ended');});
 media.addEventListener('error',()=>{if(active===media)playback(error);});
}
$('movie').onchange=()=>{try{const f=$('movie').files[0];if(!f)return;audio.pause();disposeMovie?.();disposeMovie=attachMovie(video,f,{onError:e=>fail(e,'videoError')});active=video;video.hidden=false;playback('movieLoaded');}catch(e){fail(e,'videoError');}};
window.addEventListener('pagehide',e=>{if(e.persisted)return;controller?.dispose();disposeMovie?.();if(url)URL.revokeObjectURL(url);});
