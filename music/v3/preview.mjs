import {createVisualController,visualModes} from './visual-controller.mjs';
import {createSpectrumAdapter} from './audio-spectrum.mjs';
import {lyricLines,markLine,buildEstimatedTimeline} from './lyric-calibration.mjs';
import {frameAt} from './lyric-timeline.mjs';
import {attachMovie} from './movie-playback.mjs';
import {createPreviewLanguage,errorKey} from './preview-language.mjs';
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
$('file').onchange=()=>{const f=$('file').files[0];if(!f)return;if(f.size>50*1024*1024||!(/\.mp3$/i.test(f.name))){status('mp3');return;}active=audio;audio.pause();video.pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);audio.src=url;lines=[];marks=[];timeline=[];$('cue').textContent='';playback('audioLoaded');};
$('spectrum').onclick=async()=>{try{reader=await adapter.attach(audio);status('spectrum');}catch(e){fail(e,'spectrumFail');}};
$('prepare').onclick=()=>{try{lines=lyricLines($('lyrics').value);marks=lines.map(()=>null);timeline=[];status('ready',{n:lines.length});}catch(e){fail(e);}};
$('mark').onclick=()=>{try{const i=marks.indexOf(null);if(i<0){status('allMarked');return;}marks=markLine(marks,i,audio.currentTime,audio.duration);status('marked',{n:i+1,total:lines.length});}catch(e){fail(e);}};
$('finish').onclick=()=>{try{timeline=buildEstimatedTimeline(lines,marks,audio.duration);status('complete');}catch(e){fail(e);}};
const update=()=>{const frame=frameAt(timeline,audio.currentTime);$('cue').textContent=frame?.text??'';};
audio.addEventListener('timeupdate',update);audio.addEventListener('seeked',update);
for(const [media,other,playing,error] of [[audio,video,'playing','audioError'],[video,audio,'moviePlaying','videoError']]){
 media.addEventListener('play',()=>{active=media;other.pause();playback(playing);});
 media.addEventListener('pause',()=>{if(active===media&&!media.ended)playback('paused');});
 media.addEventListener('ended',()=>{if(active===media)playback('ended');});
 media.addEventListener('error',()=>{if(active===media)playback(error);});
}
$('movie').onchange=()=>{try{const f=$('movie').files[0];if(!f)return;audio.pause();disposeMovie?.();disposeMovie=attachMovie(video,f,{onError:e=>fail(e,'videoError')});active=video;video.hidden=false;playback('movieLoaded');}catch(e){fail(e,'videoError');}};
window.addEventListener('pagehide',e=>{if(e.persisted)return;controller?.dispose();disposeMovie?.();if(url)URL.revokeObjectURL(url);});
