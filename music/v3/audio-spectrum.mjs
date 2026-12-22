import {spectrumBands} from './living-visuals.mjs';
// One media source per element. Keep the output connected even when visuals stop.
export function createSpectrumAdapter({Context=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
 let context=null;const sources=new WeakMap();
 async function attach(audio){
  if(!Context)throw Error('Audio analysis unavailable');
  if(!audio||!audio.src||!audio.src.startsWith('blob:'))throw Error('Only local blob audio supported');
  context??=new Context();
  if(context.state!=='running')await context.resume();
  if(context.state!=='running')throw Error('Audio context not running');
  let entry=sources.get(audio);
  if(!entry){
   const analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.75;
   analyser.connect(context.destination);
   let source;
   try{source=context.createMediaElementSource(audio);source.connect(analyser);}
   catch(error){analyser.disconnect();if(source){try{source.connect(context.destination);}catch{}}throw error;}
   entry={source,analyser,bins:new Uint8Array(analyser.frequencyBinCount)};sources.set(audio,entry);
  }
  return ()=>{if(audio.paused||audio.ended||context.state!=='running')return [0,0,0];entry.analyser.getByteFrequencyData(entry.bins);return spectrumBands(entry.bins,context.sampleRate,entry.analyser.fftSize);};
 }
 return {attach};
}
