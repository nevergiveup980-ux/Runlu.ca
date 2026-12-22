export function validateMovie(file){
 if(!file||!Number.isFinite(file.size)||file.size<12||file.size>512*1024*1024||!(file.type==='video/mp4'||(!file.type&&/\.mp4$/i.test(file.name||''))))throw Error('Select an MP4 up to 512 MiB');
}
export function syncDecision(audio,video,tolerance=.35){
 if(!Number.isFinite(audio.currentTime)||!Number.isFinite(video.duration)||video.duration<=0)return {pause:true,seek:null};
 const target=Math.min(audio.currentTime,video.duration);
 return {pause:audio.paused||audio.ended||audio.currentTime>=video.duration,seek:Math.abs(video.currentTime-target)>tolerance?target:null};
}
// A muted background follows the audio clock; standalone movies retain original sound.
export function attachMovie(video,file,{audio=null,onError=()=>{}}={}){
 validateMovie(file);
 const url=URL.createObjectURL(file);
 let disposed=false,pending=false;
 const follow=()=>{
  if(disposed||!audio)return;
  const d=syncDecision(audio,video);
  if(d.seek!==null)video.currentTime=d.seek;
  if(d.pause)video.pause();
  else if(video.paused&&!pending){pending=true;Promise.resolve(video.play()).catch(e=>{if(!disposed)onError(e)}).finally(()=>{pending=false;if(disposed||audio.paused||audio.ended)video.pause()});}
 };
 const events=['play','pause','seeking','seeked','timeupdate','ended','ratechange'];
 const rate=()=>{if(audio)video.playbackRate=audio.playbackRate;follow();};
 const fail=()=>onError(video.error||Error('Movie playback failed'));
 video.pause();video.muted=!!audio;video.playsInline=true;video.controls=!audio;video.loop=false;video.preload='metadata';
 video.addEventListener('error',fail);video.addEventListener('loadedmetadata',rate);
 if(audio)for(const event of events)audio.addEventListener(event,rate);
 video.src=url;
 return ()=>{if(disposed)return;disposed=true;if(audio)for(const event of events)audio.removeEventListener(event,rate);video.removeEventListener('error',fail);video.removeEventListener('loadedmetadata',rate);video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);};
}
