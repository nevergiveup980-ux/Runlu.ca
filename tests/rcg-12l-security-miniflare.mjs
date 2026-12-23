// RCG-001H-12L: real local Miniflare/D1 only. Never connect to a hosted binding.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {createRequire} from 'node:module';
const {Miniflare}=createRequire(import.meta.url)(process.env.MF_ENTRY);
const fixture='.rcg12l-security-worker.mjs';
const schema=readFileSync('database/rcg-d1-preview-schema.sql','utf8');
const ledger=readFileSync('database/rcg-d1-grant-ledger-draft.sql','utf8');
const prior='7a9c2644af38c0a49dae0316efde87968fe4c059fdaf8b05c6503569fab63f49';
writeFileSync(fixture,`import worker from './core/rcg-d1-worker.mjs';
import {RELEASE_ID} from './core/rcg-d1-write-window.mjs';
const schema=${JSON.stringify(schema)},ledger=${JSON.stringify(ledger)},old=${JSON.stringify(prior)};
let windowConfig;
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 const db=env.RCG_DB;
 if(path==='/__local_init'){
  for(const st of schema.replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(st).run();
  for(const st of ledger.split('-- rcg-ledger-statement').map(s=>s.trim()).filter(Boolean))await db.prepare(st).run();
  const now=Date.now(),from=now-1000,until=now+180000;
  windowConfig={RCG_WRITE_GRANT_ID:'d'.repeat(32),RCG_WRITE_RELEASE_ID:RELEASE_ID,RCG_WRITE_FROM_UTC:new Date(from).toISOString(),RCG_WRITE_UNTIL_UTC:new Date(until).toISOString()};
  await db.prepare('INSERT INTO rcg_write_grants(seq,grant_id,release_id,from_ms,until_ms) VALUES (1,?,?,?,?)').bind('c'.repeat(32),old,from-240000,from-60000).run();
  await db.prepare('INSERT INTO rcg_write_grants(seq,grant_id,release_id,from_ms,until_ms) VALUES (2,?,?,?,?)').bind(windowConfig.RCG_WRITE_GRANT_ID,RELEASE_ID,from,until).run();
  return Response.json({release:RELEASE_ID});
 }
 if(path==='/__local_snapshot'){
  const out={};for(const t of ['rooms','identities','messages','reactions','reports','moderation_audit','issuance_quota','rcg_write_grants'])out[t]=(await db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all()).results;
  return Response.json(out);
 }
 if(path==='/__local_close'){
  await db.prepare('UPDATE rcg_write_grants SET closed_ms=? WHERE seq=2 AND closed_ms IS NULL').bind(Date.now()).run();
  let immutable=0;
  for(const sql of ['UPDATE rcg_write_grants SET closed_ms=NULL WHERE seq=2','UPDATE rcg_write_grants SET until_ms=until_ms+1000 WHERE seq=2','DELETE FROM rcg_write_grants WHERE seq=2'])try{await db.prepare(sql).run();}catch{immutable++;}
  return Response.json({immutable});
 }
 let override={};
 switch(req.headers.get('X-Local-Test-Mode')){
 case 'readonly': override={RCG_PREVIEW_ACTIVE:'false',RCG_ENABLE_WRITES:'false'};break;
 case 'old-release': override={RCG_WRITE_GRANT_ID:'c'.repeat(32),RCG_WRITE_RELEASE_ID:old};break;
 case 'old-grant': override={RCG_WRITE_GRANT_ID:'c'.repeat(32)};break;
 case 'broken-db': override={RCG_DB:{prepare(){throw Error('synthetic storage unavailable')},batch(){throw Error('synthetic unavailable')}}};break;
 }
 return worker.fetch(req,{...env,...windowConfig,RCG_ORIGIN:'https://preview.example',RCG_PREVIEW_ACTIVE:'true',RCG_ENABLE_WRITES:'true',RCG_ABUSE_SECRET:'synthetic-isolated-secret-only-0123456789',...override});
}};
`,{flag:'wx'});
const mf=new Miniflare({host:'127.0.0.1',port:0,modules:true,scriptPath:fixture,modulesRoot:process.cwd(),modulesRules:[{type:'ESModule',include:['**/*.js','**/*.mjs'],fallthrough:true}],compatibilityDate:'2025-07-18',d1Databases:{RCG_DB:'rcg12l-security-disposable'}});
const origin='https://preview.example',room='c1000000-0000-4000-8000-000000000005',other='c1000000-0000-4000-8000-000000000006';
let checked=0;const log=(s)=>{checked++;console.log('PASS',s)};
async function call(action,data={},cookie='',mode='',extra={},raw){
 const r=await mf.dispatchFetch(origin+'/api/rcg-chat',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,'CF-Connecting-IP':'192.0.2.1','X-Local-Test-Mode':mode,...extra},body:raw??JSON.stringify({action,...data})});
 return {status:r.status,body:await r.json(),cookie:r.headers.get('Set-Cookie'),cache:r.headers.get('Cache-Control')};
}
async function local(path){return (await mf.dispatchFetch(origin+path)).json();}
try{
 await mf.ready; const init=await local('/__local_init');assert.notEqual(init.release,prior);log('new immutable release differs from 12K');
 const a=await call('issue',{nickname:'A'}),b=await call('issue',{nickname:'B'},'','',{'CF-Connecting-IP':'192.0.2.2'});
 assert.equal(a.status,200);assert.equal(b.status,200);assert.match(a.cookie,/; Secure; HttpOnly; SameSite=Strict/);assert.equal(a.body.token,undefined);
 const A=a.cookie.split(';')[0],B=b.cookie.split(';')[0];assert.notEqual(A,B);log('real independent cookies, Secure HttpOnly Strict, no token in JSON');
 assert.equal((await call('status',{},A)).body.nickname,'A');assert.equal((await call('status',{},B)).body.nickname,'B');assert.equal((await call('status',{},A+'; '+B)).body.valid,false);log('session isolation and duplicate-cookie fail-closed');
 assert.equal((await call('issue',{nickname:'  '})).status,400);assert.equal((await call('issue',{nickname:'x'.repeat(41)})).status,400);
 assert.equal((await call('publish',{room,body:'x'.repeat(1001)},A)).status,400);
 assert.equal((await call('publish',{room,body:' '},A)).status,400);
 assert.equal((await call('publish',{room,body:'x'.repeat(17000)},A)).status,413);
 assert.equal((await call('history',{room},'','',{},'{invalid')).status,400);log('input length, blank data, oversized body and malformed JSON rejected');
 const hostile='<img src=x onerror=alert(1)>; SELECT * FROM identities; --';
 const m=await call('publish',{room,body:hostile},A);assert.equal(m.status,200);
 const history=await call('history',{room});assert.equal(history.body.messages[0].body,hostile);assert.equal(history.cache,'no-store');
 assert.deepEqual(Object.keys(history.body.messages[0]).sort(),['body','created_at','deleted','id','nickname','reply_to'].sort());log('injection-like payload treated as literal bound data; response allowlist excludes credential/identity fields (DOM rendering separately tested)');
 const id=m.body.id;
 assert.equal((await call('publish',{room:other,body:'bad parent',reply_to:id},B)).status,403);
 assert.equal((await call('delete',{message:id},B)).status,403);
 assert.equal((await call('publish',{room,body:'no session'})).status,401);
 assert.equal((await call('history',{room},'','',{Origin:'https://attacker.example'})).status,403);
 assert.equal((await call('history',{room},'','',{'Content-Type':'text/plain'})).status,415);
 assert.equal((await call('history',{room:"' OR 1=1 --"})).status,400);log('cross-room reply, unauthorized delete/publish, cross-origin and invalid media / identifiers denied');
 for(let i=0;i<4;i++) assert.equal((await call('publish',{room,body:'bounded '+i},A)).status,200);
 assert.equal((await call('publish',{room,body:'sixth within minute'},A)).status,403);log('five-message per-identity minute bound enforced');
 assert.equal((await call('issue',{nickname:'C'})).status,200);assert.equal((await call('issue',{nickname:'D'})).status,200);assert.notEqual((await call('issue',{nickname:'E'})).status,200);log('three identities per HMAC-IP hour enforced, fourth denied');
 assert.equal((await call('react',{message:id,active:true},B)).body.active,true);assert.equal((await call('react',{message:id,active:true},B)).body.active,true);
 assert.equal((await call('report',{message:id,reason:'spam'},B)).body.reported,true);assert.equal((await call('report',{message:id,reason:'spam'},B)).status,409);assert.equal((await call('report',{message:id,reason:'undefined'},B)).status,400);log('duplicate likes idempotent, duplicate/invalid reports denied');
 assert.equal((await call('delete',{message:id},A)).body.deleted,true);const tomb=(await call('history',{room})).body.messages.find(r=>r.id===id);assert.equal(tomb.deleted,true);assert.equal(tomb.body,null);assert.equal(tomb.nickname,null);log('owner soft-delete retains structural tombstone, not message/nickname');
 assert.equal((await call('revoke',{},B)).body.revoked,true);assert.equal((await call('status',{},B)).body.valid,false);assert.equal((await call('publish',{room,body:'revoked'},B)).status,401);log('actual D1 session revoke prohibits subsequent publish');
 const before=await local('/__local_snapshot');
 const actions=['issue','publish','delete','react','report','revoke'];
 for(const mode of ['readonly','old-release','old-grant','broken-db']){
  for(const action of actions){const rr=await call(action,{nickname:'X',room,body:'denied',message:id,active:true,reason:'spam'},A,mode);assert.equal(rr.status,503,mode+':'+action);assert.equal(rr.body.error,'preview_read_only');assert.equal(rr.cookie,null);}
 }
 assert.equal((await call('history',{room},'','broken-db')).status,503);assert.deepEqual(await local('/__local_snapshot'),before);log('4 locked/legacy/storage failure modes × 6 writes deny; read failure generic; data unchanged');
 assert.equal((await local('/__local_close')).immutable,3);
 assert.equal((await call('history',{room},'','readonly')).status,200);
 for(const action of actions)assert.equal((await call(action,{room,body:'closed',message:id},A)).status,503);
 const final=await local('/__local_snapshot');assert.equal(final.messages.length,before.messages.length);assert.equal(final.identities.length,before.identities.length);
 assert.ok(final.rcg_write_grants[1].closed_ms);log('persistent closure, unclose/extend/delete trigger deny; all 6 write types remain closed, history readable');
 console.log('RCG-12L actual isolated Miniflare checks passed:',checked);
}finally{await mf.dispose();unlinkSync(fixture);}
