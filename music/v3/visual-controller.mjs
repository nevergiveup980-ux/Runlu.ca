import {drawVisual} from './living-visuals.mjs';
import {drawNature,natureModes} from './nature-scenes.mjs';
export const visualModes=Object.freeze(['waves','particles',...natureModes]);
export function renderScene(ctx,w,h,t,mode,bands){
 if(!visualModes.includes(mode))throw Error('Unknown scene');
 if(natureModes.includes(mode))drawNature(ctx,w,h,t,mode,bands);
 else drawVisual(ctx,w,h,t,bands,mode);
}
export function createVisualController(canvas,audio,{readBands=()=>[0,0,0],fps=30,doc=globalThis.document,request=globalThis.requestAnimationFrame,cancel=globalThis.cancelAnimationFrame,onError=()=>{}}={}){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 let mode='waves',id=null,disposed=false,enabled=true,last=-Infinity;
 const interval=1000/Math.max(1,Math.min(60,Number(fps)||30));
 const stop=()=>{if(id!==null){cancel(id);id=null;}};
 const eligible=()=>!disposed&&enabled&&!doc.hidden&&!audio.paused&&!audio.ended;
 const schedule=()=>{if(eligible()&&id===null)id=request(tick);};
 function tick(t){
  id=null;if(!eligible())return;
  try{if(t-last>=interval){last=t;renderScene(ctx,canvas.width,canvas.height,t/1000,mode,readBands());}}
  catch(e){enabled=false;onError(e);return;}
  schedule();
 }
 const refresh=()=>{if(eligible())schedule();else stop();};
 const events=['play','playing','pause','ended','emptied'];
 for(const e of events)audio.addEventListener(e,refresh);
 doc.addEventListener('visibilitychange',refresh);
 refresh();
 return {
 setMode(value){if(!visualModes.includes(value))throw Error('Unknown scene');mode=value;last=-Infinity;refresh();},
 setEnabled(value){enabled=!!value;refresh();},
 dispose(){if(disposed)return;disposed=true;stop();for(const e of events)audio.removeEventListener(e,refresh);doc.removeEventListener('visibilitychange',refresh);}
 };
}
