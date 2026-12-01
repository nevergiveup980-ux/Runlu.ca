// OS media controls enhance native audio; no timers or background auto-resume.
let active=null;
export function connectMedia(audio, title, version, onError=()=>{}) {
 const nav=globalThis.navigator;
 const safe=fn=>{try{fn();}catch{/* Optional OS media support. */}};
 const position=()=>{if(active===audio&&Number.isFinite(audio.duration)&&audio.duration>0)safe(()=>nav.mediaSession?.setPositionState({duration:audio.duration,playbackRate:audio.playbackRate,position:Math.min(audio.duration,Math.max(0,audio.currentTime))}));};
 const play=()=>{audio.play().catch(onError);};
 audio.addEventListener('play',()=>{
  document.querySelectorAll('audio').forEach(other=>{if(other!==audio)other.pause();});
  safe(()=>{if(nav?.audioSession)nav.audioSession.type='playback';});
  if(!nav?.mediaSession)return;
  active=audio;
  safe(()=>{if(globalThis.MediaMetadata)nav.mediaSession.metadata=new MediaMetadata({title,artist:'RUNLU MUSIC STUDIO',album:version});});
  const actions={play,pause:()=>audio.pause(),seekto:d=>{if(Number.isFinite(d.seekTime)&&Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,d.seekTime));},seekbackward:d=>{audio.currentTime=Math.max(0,audio.currentTime-(d.seekOffset||10));},seekforward:d=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+(d.seekOffset||10));}};
  for(const [action,handler] of Object.entries(actions))safe(()=>nav.mediaSession.setActionHandler(action,handler));
  safe(()=>{nav.mediaSession.playbackState='playing';});position();
 });
 const paused=()=>{if(active===audio)safe(()=>{nav.mediaSession.playbackState='paused';});};
 audio.addEventListener('pause',paused);audio.addEventListener('ended',paused);
 for(const event of ['loadedmetadata','timeupdate','seeked','ratechange'])audio.addEventListener(event,position);
 // Only the latest playing element owns OS handlers.
 return ()=>{if(active===audio&&nav?.mediaSession){safe(()=>{nav.mediaSession.playbackState='none';nav.mediaSession.metadata=null;});for(const action of ['play','pause','seekto','seekbackward','seekforward','previoustrack','nexttrack'])safe(()=>nav.mediaSession.setActionHandler(action,null));}if(active===audio)active=null;};
}
