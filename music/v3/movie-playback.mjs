export function validateMovie(file){
 const type=(file?.type||'').toLowerCase().split(';')[0].trim();
 const ext=/\.(mp4|mov)$/i.test(file?.name||'');
 const accepted=['video/mp4','video/quicktime','video/x-quicktime','video/mov'].includes(type);
 if(!file||!Number.isFinite(file.size)||file.size<12||file.size>512*1024*1024||!(accepted||((!type||type==='application/octet-stream')&&ext)))throw Error('Select an MP4 or MOV up to 512 MiB');
}
export function syncDecision(audio,video,tolerance=.35,loop=false){
 if(!Number.isFinite(audio.currentTime)||!Number.isFinite(video.duration)||video.duration<=0)return {pause:true,seek:null};
 const target=loop?Math.max(0,audio.currentTime)%video.duration:Math.min(audio.currentTime,video.duration);
 return {pause:audio.paused||audio.ended||audio.seeking===true||(!loop&&audio.currentTime>=video.duration),seek:Math.abs(video.currentTime-target)>tolerance?target:null};
}
// A muted background follows the audio clock; standalone movies retain original sound.
export function attachMovie(video,file,{audio=null,loop=false,onError=()=>{}}={}){
 validateMovie(file);
 const type=(file.type||'').toLowerCase();
 let mime=!type||type==='application/octet-stream'?(/\.mov$/i.test(file.name||'')?'video/quicktime':'video/mp4'):type;
 // Some browsers expose an MP4 demuxer for H.264/AAC QuickTime containers but no QuickTime MIME handler.
 if(['video/quicktime','video/x-quicktime','video/mov'].includes(mime)&&!video.canPlayType?.(mime)&&video.canPlayType?.('video/mp4'))mime='video/mp4';
 const source=mime===type?file:file.slice(0,file.size,mime);
 const url=URL.createObjectURL(source);
 let disposed=false,pending=false;
 const follow=()=>{
  if(disposed||!audio)return;
  const d=syncDecision(audio,video,.35,loop);
  if(d.seek!==null)video.currentTime=d.seek;
  if(d.pause)video.pause();
  else if(video.paused&&!pending){pending=true;Promise.resolve(video.play()).catch(e=>{if(!disposed&&e?.name!=='AbortError')onError(e)}).finally(()=>{pending=false;if(!disposed&&(audio.paused||audio.ended||audio.seeking))video.pause()});}
 };
 const events=['play','playing','pause','seeking','seeked','timeupdate','ended','ratechange','loadedmetadata','emptied'];
 const wait=()=>{if(!disposed)video.pause();};
 const rate=()=>{if(audio)video.playbackRate=audio.playbackRate;follow();};
 const fail=()=>onError(video.error||Error('Movie playback failed'));
 video.pause();video.muted=!!audio;video.playsInline=true;video.controls=!audio;video.loop=!!audio&&loop;video.preload='metadata';
 video.addEventListener('error',fail);video.addEventListener('loadedmetadata',rate);
 if(audio){for(const event of events)audio.addEventListener(event,rate);audio.addEventListener('waiting',wait);}
 video.src=url;
 return ()=>{if(disposed)return;disposed=true;if(audio){for(const event of events)audio.removeEventListener(event,rate);audio.removeEventListener('waiting',wait);}video.removeEventListener('error',fail);video.removeEventListener('loadedmetadata',rate);video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);};
}
