// Actual workerd scheduled-event dispatch via Miniflare's local-only /cdn-cgi/mf/scheduled.
// No remote endpoints, credentials, timers or deployed test routes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
const {Miniflare}=createRequire(import.meta.url)(process.env.MF_ENTRY);
const fixture='.rcg-scheduled-fixture.mjs',persist=mkdtempSync(join(tmpdir(),'rcg-scheduled-d1-'));
const schema=readFileSync('database/rcg-d1-preview-schema.sql','utf8');
const ledger=readFileSync('database/rcg-d1-grant-ledger-draft.sql','utf8');
writeFileSync(fixture,`import worker from './core/rcg-d1-worker.mjs';
import {RELEASE_ID} from './core/rcg-d1-write-window.mjs';
const schema=${JSON.stringify(schema)},ledger=${JSON.stringify(ledger)};
export default {scheduled:worker.scheduled,async fetch(req,env){
 const u=new URL(req.url),db=env.RCG_DB;
 if(u.pathname==='/__init'){
  for(const s of schema.replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(s).run();
  for(const s of ledger.split('-- rcg-ledger-statement').map(s=>s.trim()).filter(Boolean))await db.prepare(s).run();
  return new Response('ok');
 }
 if(u.pathname==='/__add'){
  const {seq,id,from,until,release}=await req.json();
  await db.prepare('INSERT INTO rcg_write_grants(seq,grant_id,release_id,from_ms,until_ms) VALUES(?,?,?,?,?)').bind(seq,id,release||RELEASE_ID,from,until).run();return new Response('ok');
 }
 if(u.pathname==='/__rows')return Response.json((await db.prepare('SELECT * FROM rcg_write_grants ORDER BY seq').all()).results);
 if(u.pathname==='/__counts'){
  const counts={};
  for(const table of ['rooms','identities','messages','reactions','reports','moderation_audit','issuance_quota'])counts[table]=(await db.prepare('SELECT count(*) n FROM '+table).first()).n;
  return Response.json(counts);
 }
 return worker.fetch(req,env);
 }};`,{flag:'wx'});
const origin='https://preview.example';
const locked={RCG_ORIGIN:origin,RCG_PREVIEW_ACTIVE:'false',RCG_ENABLE_WRITES:'false',RCG_WRITE_FROM_UTC:'',RCG_WRITE_UNTIL_UTC:'',RCG_WRITE_GRANT_ID:'',RCG_WRITE_RELEASE_ID:''};
let mf;
function start(withD1=true,dbId="rcg-scheduled-test-only"){
 return new Miniflare({host:'127.0.0.1',port:0,modules:true,scriptPath:fixture,modulesRoot:process.cwd(),modulesRules:[{type:'ESModule',include:['**/*.js','**/*.mjs'],fallthrough:true}],compatibilityDate:'2025-07-18',bindings:locked,...(withD1?{d1Databases:{RCG_DB:dbId},d1Persist:persist}:{})});
}
const get=async(path)=>mf.dispatchFetch(origin+path);
const rows=async()=> (await get('/__rows')).json();
const counts=async()=> (await get('/__counts')).json();
const add=async(seq,id,from,until,release)=>assert.equal((await mf.dispatchFetch(origin+'/__add',{method:'POST',body:JSON.stringify({seq,id,from,until,release})})).status,200);
const tick=async(time,expected=200)=>{
 const r=await get('/cdn-cgi/mf/scheduled?cron='+encodeURIComponent('* * * * *')+'&time='+time);
 const body=await r.text();assert.equal(r.status,expected,body);if(expected===200)assert.equal(body,'ok');
};
try{
 mf=start();await mf.ready;assert.equal(await (await get('/__init')).text(),'ok');
 const base=Date.now(),before=await counts();
 await tick(base);assert.deepEqual(await rows(),[]);
 await add(1,'a'.repeat(32),base-240000,base-120000);
 await tick(base-200000);assert.equal((await rows())[0].closed_ms,null);
 await Promise.all(Array.from({length:8},()=>tick(base)));
 const c=(await rows())[0].closed_ms;assert.ok(c>=base);
 await tick(base);assert.equal((await rows())[0].closed_ms,c);
 await add(2,'b'.repeat(32),base-120000,base+120000);
 await tick(base+100000);assert.equal((await rows())[1].closed_ms,null,'future scheduled time cannot bypass DB clock');
 await tick(base-200000);assert.equal((await rows())[1].closed_ms,null,'stale tick cannot close newer grant');
 assert.deepEqual(await counts(),before);
 await mf.dispose();mf=start();await mf.ready;
 assert.equal((await rows())[0].closed_ms,c,'persistent closure retained on actual runtime restart');
 assert.equal((await rows())[1].closed_ms,null);
 assert.deepEqual(await counts(),before);
 assert.equal((await (await get('/api/rcg-preview-ready')).json()).enabled,false);
 for(const action of ['issue','publish','react','report','delete','revoke']){
  const r=await mf.dispatchFetch(origin+'/api/rcg-chat',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({action})});
  assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'preview_read_only'});
 }
 await add(3,'c'.repeat(32),base+120000,base+240000,'f'.repeat(64));
 await tick(base+240000);assert.equal((await rows())[2].closed_ms,null);
 assert.deepEqual(await counts(),before);
 // Real scheduled execution without D1 must fail (not silently acknowledge).
 await mf.dispose();mf=start(false);await mf.ready;await tick(base,500);
 // Restart with original local persisted database: duplicate/stale event cannot alter ledger.
 await mf.dispose();mf=start();await mf.ready;await tick(base);
 const final=await rows();assert.equal(final.length,3);assert.equal(final[0].closed_ms,c);assert.equal(final[1].closed_ms,null);assert.equal(final[2].closed_ms,null);
 assert.deepEqual(await counts(),before);
 // Separate persisted synthetic DB: an already expired grant for a different release is untouched,
 // then a due matching-release grant survives a failed invocation and closes on recovery.
 await mf.dispose();mf=start(true,'rcg-failure-recovery-only');await mf.ready;
 assert.equal(await (await get('/__init')).text(),'ok');
 const secondBefore=await counts(),t=Date.now();
 await add(1,'d'.repeat(32),t-360000,t-240000,'f'.repeat(64));
 await tick(t);assert.equal((await rows())[0].closed_ms,null);
 await add(2,'e'.repeat(32),t-240000,t-120000);
 await mf.dispose();mf=start(false);await mf.ready;await tick(t,500);
 await mf.dispose();mf=start(true,'rcg-failure-recovery-only');await mf.ready;
 assert.equal((await rows())[1].closed_ms,null);
 await tick(t);const recovered=await rows();assert.equal(recovered[0].closed_ms,null);assert.ok(recovered[1].closed_ms>=t);
 await tick(t);assert.deepEqual(await rows(),recovered);assert.deepEqual(await counts(),secondBefore);
 console.log('PASS native Miniflare/workerd scheduled events: empty ledger, stale, concurrent, duplicate, DB-clock future event, runtime restart, release mismatch, failed binding, six denials, business rows unchanged');
}finally{try{if(mf)await mf.dispose();}finally{unlinkSync(fixture);rmSync(persist,{recursive:true,force:true});}}
