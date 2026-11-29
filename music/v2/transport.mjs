// Native <audio> remains the playback engine, including background playback.
const groups=new WeakMap();
export function addTransport(audio,container) {
 let group=groups.get(container);if(!group){group={mode:0,entries:[]};groups.set(container,group);}
 const panel=document.createElement('div');panel.className='music-transport';
 const meter=document.createElement('div');meter.className='music-meter';meter.setAttribute('aria-hidden','true');
 for(let i=0;i<12;i++){const bar=document.createElement('i');bar.style.setProperty('--bar',i);meter.append(bar);}
 const buttons=document.createElement('div');buttons.className='music-buttons';
 const note=document.createElement('p');note.setAttribute('role','status');
 const entry={audio,panel};group.entries.push(entry);
 const button=(key,label,action)=>{const b=document.createElement('button');b.type='button';b.dataset.action=key;b.textContent=label;b.onclick=action;buttons.append(b);return b;};
 const showError=()=>{note.textContent='无法开始播放，请点击该歌曲播放器重试。';};
 async function start(target){
  try{if(!target.audio.getAttribute('src')&&target.audio.preparePlayback)await target.audio.preparePlayback();
   if(!target.audio.getAttribute('src'))throw Error('NOT_READY');
   await target.audio.play();note.textContent='';
  }catch{showError();}
 }
 const move=offset=>{const index=group.entries.indexOf(entry);if(group.entries.length)return start(group.entries[(index+offset+group.entries.length)%group.entries.length]);};
 button('previous','上一首',()=>move(-1));
 button('back','后退 10 秒',()=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,audio.currentTime-10);});
 const toggle=button('toggle','播放',()=>audio.paused?start(entry):audio.pause());
 button('forward','前进 10 秒',()=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+10);});
 button('next','下一首',()=>move(1));
 const repeat=button('repeat','重复：关闭',()=>{group.mode=(group.mode+1)%3;syncRepeat();});entry.repeat=repeat;
 function syncRepeat(){for(const e of group.entries){e.audio.loop=group.mode===1;e.repeat.textContent=['重复：关闭','重复：单曲','重复：全部'][group.mode];e.repeat.setAttribute('aria-pressed',String(group.mode!==0));}}
 function sync(){toggle.textContent=audio.paused?'播放':'暂停';}
 const playing=()=>{panel.classList.add('is-playing');sync();for(const [action,offset] of [['previoustrack',-1],['nexttrack',1]])try{navigator.mediaSession?.setActionHandler(action,()=>move(offset));}catch{/* Optional OS controls. */}};
 const stopped=()=>{panel.classList.remove('is-playing');sync();};
 const ended=()=>{stopped();const index=group.entries.indexOf(entry);if(group.mode===1){audio.currentTime=0;start(entry);}else if(index<group.entries.length-1||group.mode===2)move(1);};
 for(const [event,handler] of [['playing',playing],['play',sync],['pause',stopped],['waiting',stopped],['ended',ended],['error',stopped]])audio.addEventListener(event,handler);
 syncRepeat();panel.append(meter,buttons,note);
 return {element:panel,cleanup(){audio.pause();for(const [event,handler] of [['playing',playing],['play',sync],['pause',stopped],['waiting',stopped],['ended',ended],['error',stopped]])audio.removeEventListener(event,handler);group.entries=group.entries.filter(e=>e!==entry);}};
}
