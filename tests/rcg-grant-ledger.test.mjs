import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {COMMIT_MARGIN_MS,RELEASE_ID,grantWindow,grantEligible,createWindowClock,fenceStatement} from '../core/rcg-d1-write-window.mjs';
import {closeTick,scheduledCandidate} from '../core/rcg-d1-grant-closer.mjs';
const schema=readFileSync('database/rcg-d1-grant-ledger-draft.sql','utf8');
const id='a'.repeat(32),id2='b'.repeat(32), now=Date.now();
const setup=()=>{
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(schema);
 const db={prepare(sql){const stmt=sqlite.prepare(sql);const bound=args=>({first:async()=>stmt.get(...args),run:async()=>({success:true,meta:{changes:stmt.run(...args).changes}})});return {...bound([]),bind(...args){return bound(args)}};}};
 const add=(seq,grant,from,until,release=RELEASE_ID)=>sqlite.prepare('INSERT INTO rcg_write_grants(seq,grant_id,release_id,from_ms,until_ms) VALUES(?,?,?,?,?)').run(seq,grant,release,from,until);
 return {sqlite,db,add};
};
const cfg=(from,until,grant=id)=>({RCG_WRITE_GRANT_ID:grant,RCG_WRITE_RELEASE_ID:RELEASE_ID,RCG_WRITE_FROM_UTC:new Date(from).toISOString(),RCG_WRITE_UNTIL_UTC:new Date(until).toISOString()});
test('compiled release id, 60s margin and grant configuration must match',()=>{
 assert.match(RELEASE_ID,/^[0-9a-f]{64}$/);assert.equal(COMMIT_MARGIN_MS,60000);
 const e=cfg(now-1000,now+120000);
 assert.ok(grantWindow(e,now));assert.equal(grantWindow({...e,RCG_WRITE_RELEASE_ID:'f'.repeat(64)},now),null);
 assert.equal(grantWindow({...e,RCG_WRITE_GRANT_ID:'missing'},now),null);
 assert.equal(grantWindow(e,now+60000),null);
 const clk=createWindowClock();assert.ok(clk(e,now));assert.equal(clk(e,now-1),null);assert.equal(clk(e,now+1),null);
 assert.ok(clk({...e,RCG_WRITE_GRANT_ID:id2},now+1));
});
test('schema rejects overlap, replace, identity mutation, extension and reopen',()=>{
 const {sqlite,db,add}=setup();add(1,id,now-1000,now+120000);
 for(const action of [
 ()=>add(2,id2,now,now+120000),
 ()=>add(2,id,now+120000,now+240000),
 ()=>sqlite.prepare('INSERT OR REPLACE INTO rcg_write_grants VALUES(1,?,?,?,?,NULL)').run(id,RELEASE_ID,now,now+180000),
 ()=>sqlite.exec('UPDATE rcg_write_grants SET until_ms=until_ms+1'),
 ()=>sqlite.exec('UPDATE rcg_write_grants SET seq=2'),
 ()=>sqlite.exec('DELETE FROM rcg_write_grants')])assert.throws(action);
 sqlite.prepare('UPDATE rcg_write_grants SET closed_ms=?').run(now);
 assert.throws(()=>sqlite.exec('UPDATE rcg_write_grants SET closed_ms=NULL'));
 assert.throws(()=>sqlite.exec('UPDATE rcg_write_grants SET closed_ms=closed_ms+1'));
});
test('readiness requires newest open ledger, exact window/release and DB clock',async()=>{
 const {sqlite,db,add}=setup(),w=grantWindow(cfg(now-1000,now+120000),now);
 assert.equal(await grantEligible(db,w),false);
 add(1,id,w.from,w.until);assert.equal(await grantEligible(db,w),true);
 assert.equal(await grantEligible(db,{...w,until:w.until+1}),false);
 assert.equal(await grantEligible(db,{...w,releaseId:'c'.repeat(64)}),false);
 assert.equal(await grantEligible({prepare(){throw Error('offline')}},w),false);
 assert.equal((await fenceStatement(db,w).first()).rcg_write_fence,1);
 sqlite.prepare('UPDATE rcg_write_grants SET closed_ms=?').run(now);
 assert.equal(await grantEligible(db,w),false);await assert.rejects(fenceStatement(db,w).first(),/overflow/);
 // Restart does not reopen persisted closure.
 const restarted=createWindowClock();assert.ok(restarted(cfg(w.from,w.until),now));assert.equal(await grantEligible(db,w),false);
 add(2,id2,w.until,w.until+120000);assert.equal(await grantEligible(db,w),false);
});
test('close-only scheduler is idempotent, stale events cannot close a newer grant',async()=>{
 const {sqlite,db,add}=setup();add(1,id,now-240000,now-120000);
 assert.deepEqual(await closeTick(db,now-300000),{closed:0});
 assert.deepEqual(await scheduledCandidate({scheduledTime:now}, {RCG_DB:db}),{closed:1});
 assert.deepEqual(await closeTick(db,now),{closed:0});
 add(2,id2,now-1000,now+120000);
 assert.deepEqual(await closeTick(db,now+100000),{closed:0},'DB clock protects against future event');
 assert.deepEqual(await closeTick(db,now-100000),{closed:0});
 assert.equal(sqlite.prepare('SELECT closed_ms FROM rcg_write_grants WHERE seq=2').get().closed_ms,null);
 await assert.rejects(closeTick(db,NaN),/invalid scheduled time/);
 await assert.rejects(closeTick({prepare(){throw Error('offline')}},now),/offline/);
});

test('scheduled export rejects missing/failed binding and never touches management credentials',async()=>{
 const {default:worker}=await import('../core/rcg-d1-worker.mjs');
 const {sqlite,db,add}=setup();add(1,id,now-240000,now-120000);
 const env=new Proxy({RCG_DB:db},{get(obj,key){assert.equal(key,'RCG_DB');return obj[key];}});
 await worker.scheduled({scheduledTime:now},env);
 const closed=sqlite.prepare('SELECT closed_ms FROM rcg_write_grants').get().closed_ms;assert.ok(closed>=now);
 await worker.scheduled({scheduledTime:now},env);
 assert.equal(sqlite.prepare('SELECT closed_ms FROM rcg_write_grants').get().closed_ms,closed);
 await assert.rejects(worker.scheduled({scheduledTime:now},{}),/missing D1 binding/);
 await assert.rejects(worker.scheduled({scheduledTime:now},{RCG_DB:{prepare(){throw Error('outage')}}}),/outage/);
 assert.equal(await worker.fetch(new Request('https://preview.example/__scheduled'),{RCG_ORIGIN:'https://preview.example'}).then(r=>r.status),404);
});
test('concurrent closers close once, and a lost update response recovers on next tick',async()=>{
 const {sqlite,db,add}=setup();add(1,id,now-240000,now-120000);
 const results=await Promise.all(Array.from({length:12},()=>closeTick(db,now)));
 assert.equal(results.reduce((n,r)=>n+r.closed,0),1);
 const original=sqlite.prepare('SELECT closed_ms FROM rcg_write_grants WHERE seq=1').get().closed_ms;
 add(2,id2,now-120000,now-1000);
 const bad={prepare(sql){const s=db.prepare(sql);if(!sql.startsWith('UPDATE'))return s;return {bind(...args){const bound=s.bind(...args);return {async run(){await bound.run();throw Error('lost_response')}}}}}};
 await assert.rejects(closeTick(bad,now),/lost_response/);
 assert.deepEqual(await closeTick(db,now),{closed:0});
 assert.equal(sqlite.prepare('SELECT closed_ms FROM rcg_write_grants WHERE seq=1').get().closed_ms,original);
 assert.ok(sqlite.prepare('SELECT closed_ms FROM rcg_write_grants WHERE seq=2').get().closed_ms>=now);
});
test('stale selected grant cannot mutate an appended grant, and old release cannot close a new grant',async()=>{
 const {sqlite,db,add}=setup();add(1,id,now-240000,now-120000);
 const stale={prepare(sql){const s=db.prepare(sql);if(!sql.startsWith('SELECT'))return s;return {...s,async first(){const result=await s.first();add(2,id2,now-120000,now-1000);return result;}};}};
 assert.deepEqual(await closeTick(stale,now),{closed:0});
 assert.equal(sqlite.prepare('SELECT count(*) n FROM rcg_write_grants WHERE closed_ms IS NOT NULL').get().n,0);
 assert.deepEqual(await closeTick(db,now),{closed:1});
 const other=setup();other.add(1,id,now-240000,now-120000,'f'.repeat(64));
 assert.deepEqual(await closeTick(other.db,now),{closed:0});
 assert.equal(other.sqlite.prepare('SELECT closed_ms FROM rcg_write_grants').get().closed_ms,null);
});
test('read/update failure does not mint authorization, retry closes; old compiled identity cannot authorize newest grant',async()=>{
 const {sqlite,db,add}=setup();
 add(1,id,now-240000,now-120000);
 const bad={prepare(sql){const s=db.prepare(sql);if(!sql.startsWith('UPDATE'))return s;return {bind(){return {run:async()=>({success:false})}}}}};
 await assert.rejects(closeTick(bad,now),/closure not confirmed/);
 assert.equal(sqlite.prepare('SELECT closed_ms FROM rcg_write_grants').get().closed_ms,null);
 assert.deepEqual(await closeTick(db,now),{closed:1});
 add(2,id2,now-1000,now+120000);
 const w=grantWindow(cfg(now-1000,now+120000,id2),now);
 assert.ok(w);assert.equal(await grantEligible(db,w),true);
 const old='9f8f47c6748d9bd43466d966ded27de76cfa960a9cd8c73d2f2c01cf42d5aa17';
 assert.equal(await grantEligible(db,{...w,releaseId:old}),false);
 assert.equal(grantWindow({...cfg(w.from,w.until,id2),RCG_WRITE_RELEASE_ID:old},now),null);
 assert.throws(()=>sqlite.exec('UPDATE rcg_write_grants SET until_ms=until_ms+1 WHERE seq=2'));
 assert.throws(()=>sqlite.exec('UPDATE rcg_write_grants SET closed_ms=NULL WHERE seq=1'));
});
