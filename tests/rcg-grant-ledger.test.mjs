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
