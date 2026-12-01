// Server-only adapter. Not wired into public routes until durable billing admission exists.
import {prepareCreation} from '../creation-contract.mjs';
const ENDPOINT='https://generativelanguage.googleapis.com/v1beta/interactions';
const MAX_RESPONSE=36*1024*1024;
export function buildLyriaPrompt(input){
 const {project:p}=prepareCreation(input);
 return ['Create an original full-length song, approximately 180 seconds.',
  'Title: '+p.title,'Creative direction: '+p.prompt,'Style: '+p.style,
  'Song language: '+p.language,'Vocal arrangement: '+p.voice,
  p.voice==='duet'?'Use distinct adult male and female singing voices, alternating lines and harmonizing in the chorus.':'',
  p.lyrics_mode==='none'?'Instrumental only, no vocals.':p.lyrics_mode==='provided'?'Sing these lyrics (do not sing instructions):\n'+p.lyrics:'Write and sing original lyrics based on the creative direction.',
  'Do not imitate a named artist or reuse an existing melody. Duration and voice characteristics are creative goals.'
 ].filter(Boolean).join('\n');
}
async function readBounded(response){
 const reader=response.body?.getReader();if(!reader)throw Error('PROVIDER_RESPONSE_INVALID');
 const chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
  if(size>MAX_RESPONSE)throw Error('PROVIDER_RESPONSE_TOO_LARGE');chunks.push(value);
 }}catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function extractAudio(payload){
 const blocks=(payload.steps||[]).filter(s=>s.type==='model_output').flatMap(s=>s.content||[]);
 const block=blocks.find(b=>b.type==='audio'&&typeof b.data==='string');
 if(!block||!block.data||block.data.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(block.data))throw Error('PROVIDER_AUDIO_MISSING');
 const bytes=Buffer.from(block.data,'base64');
 if(bytes.toString('base64')!==block.data||bytes.length<128||!(bytes.subarray(0,3).toString()==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224)))throw Error('PROVIDER_AUDIO_INVALID');
 // Signature is only a preliminary check. Publisher MUST fully decode before saving.
 return {bytes,contentType:'audio/mpeg'};
}
export function createLyriaProvider({apiKey,enabled=false,fetchImpl=fetch,timeoutMs=240000}={}){
 return Object.freeze({async generate(input){
  if(!enabled||typeof apiKey!=='string'||!apiKey.trim())throw Error('PAID_GENERATION_DISABLED');
  const prompt=buildLyriaPrompt(input);
  // One POST, no SDK retries, no redirects carrying credentials, no provider URLs fetched.
  try{
   const response=await fetchImpl(ENDPOINT,{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeoutMs),
    headers:{'Content-Type':'application/json','Api-Revision':'2026-05-20','x-goog-api-key':apiKey},
    body:JSON.stringify({model:'lyria-3.5',input:prompt})});
   if(!response.ok){await response.body?.cancel();throw Error('HTTP');}
   return extractAudio(await readBounded(response));
  }catch{throw Error('PROVIDER_UNCERTAIN_NO_RETRY');}
 }});
}
