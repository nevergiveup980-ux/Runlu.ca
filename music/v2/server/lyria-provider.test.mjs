import test from 'node:test';
import assert from 'node:assert/strict';
import {createLyriaProvider,buildLyriaPrompt} from './lyria-provider.mjs';
import {createGenerationWorker} from './generation-worker.mjs';
const project={title:'Original',prompt:'Sad erhu and piano ballad',lyrics:'Love still glows',voice:'duet',style:'blues_pop',language:'en'};
const bytes=Buffer.concat([Buffer.from('ID3'),Buffer.alloc(200)]);
const response=()=>Response.json({steps:[{type:'model_output',content:[{type:'audio',data:bytes.toString('base64')}]}]});
test('disabled or missing key never contacts provider',async()=>{
 for(const config of [{apiKey:'test'},{enabled:true}]){let calls=0;const p=createLyriaProvider({...config,fetchImpl:async()=>{calls++;}});await assert.rejects(p.generate(project),/DISABLED/);assert.equal(calls,0);}
});
test('duet and supplied lyrics become a single server-side Lyria request',async()=>{
 let calls=0;const provider=createLyriaProvider({enabled:true,apiKey:'synthetic-test-secret',fetchImpl:async(url,init)=>{
 calls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');assert.equal(init.redirect,'error');assert.equal(init.headers['x-goog-api-key'],'synthetic-test-secret');
 const body=JSON.parse(init.body);assert.equal(body.model,'lyria-3.5');assert.match(body.input,/male and female/);assert.match(body.input,/Love still glows/);return response();}});
 const audio=await provider.generate(project);assert.deepEqual(audio.bytes,bytes);assert.equal(calls,1);
});
test('instrumental omits supplied lyrics; prompt-only requests original singing',()=>{
 assert.doesNotMatch(buildLyriaPrompt({...project,voice:'instrumental'}),/Love still glows/);
 assert.match(buildLyriaPrompt({...project,lyrics:''}),/Write and sing original lyrics/);
});
test('invalid draft rejected before provider call',async()=>{let calls=0;const p=createLyriaProvider({enabled:true,apiKey:'test',fetchImpl:async()=>{calls++;}});await assert.rejects(p.generate({...project,prompt:''}));assert.equal(calls,0);});
for(const [name,fetchImpl] of [
 ['HTTP rejection',async()=>new Response('secret internal body',{status:429})],
 ['network timeout',async()=>{throw Error('secret token timeout');}],
 ['missing audio',async()=>Response.json({steps:[]})],
 ['invalid audio',async()=>Response.json({steps:[{type:'model_output',content:[{type:'audio',data:'SGVsbG8='}]}]})],
 ['malformed JSON',async()=>new Response('{')],
 ['oversize stream',async()=>new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array(36*1024*1024+1));c.close();}}))]
])test(name+' is sanitized and never retried',async()=>{let calls=0;const p=createLyriaProvider({enabled:true,apiKey:'test',fetchImpl:async(...args)=>{calls++;return fetchImpl(...args);}});await assert.rejects(p.generate(project),{message:'PROVIDER_UNCERTAIN_NO_RETRY'});assert.equal(calls,1);});
function fixture(fail){
 const row={id:'job-1',owner_id:'owner',status:'queued',authorization_consumed:false,request_snapshot:project};let calls=0,publishes=0;
 const store={async claimAuthorized(owner,id){if(owner!==row.owner_id||id!==row.id||row.status!=='queued')return null;row.status='running';row.authorization_consumed=true;return {...row};},async complete(owner,id,version){row.status='completed';row.version=version;},async needsReview(){row.status='needs_review';}};
 const provider={async generate(){calls++;if(fail==='provider')throw Error('timeout');return {bytes,contentType:'audio/mpeg'};}};
 const publisher={async publishVerified(input){publishes++;assert.equal(input.owner,'owner');if(fail==='publisher')throw Error('decode failed');return {version_id:'version-1'};}};
 return {row,store,provider,publisher,calls:()=>calls,publishes:()=>publishes};
}
test('worker duplicate/concurrent calls claim once and complete only after publication',async()=>{const f=fixture(),run=createGenerationWorker(f);const results=await Promise.all([run({owner:'owner',id:'job-1'}),run({owner:'owner',id:'job-1'})]);assert.equal(results.filter(r=>r.processed).length,1);assert.equal(f.calls(),1);assert.equal(f.publishes(),1);assert.equal(f.row.status,'completed');});
test('other owner cannot trigger generation',async()=>{const f=fixture();assert.deepEqual(await createGenerationWorker(f)({owner:'other',id:'job-1'}),{processed:false});assert.equal(f.calls(),0);});
for(const stage of ['provider','publisher'])test(stage+' failure remains needs_review without replay',async()=>{const f=fixture(stage),run=createGenerationWorker(f);assert.equal((await run({owner:'owner',id:'job-1'})).status,'needs_review');assert.deepEqual(await run({owner:'owner',id:'job-1'}),{processed:false});assert.equal(f.calls(),1);assert.equal(f.row.version,undefined);});
