import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {configuredWindow,createWindowClock,MAX_WINDOW_MS,COMMIT_MARGIN_MS} from "../core/rcg-d1-write-window.mjs";
import {closeExpired} from "../deploy/rcg-preview/close-window-local.mjs";
const ms=Date.parse("2026-12-22T13:00:00.000Z");
const cfg=(from=ms,until=ms+MAX_WINDOW_MS)=>({mode:"isolated-local-test",RCG_PREVIEW_ACTIVE:"true",RCG_ENABLE_WRITES:"true",RCG_WRITE_FROM_UTC:new Date(from).toISOString(),RCG_WRITE_UNTIL_UTC:new Date(until).toISOString()});
test("absolute UTC boundaries and conservative commit margin",()=>{
 const e=cfg(),cutoff=ms+MAX_WINDOW_MS-COMMIT_MARGIN_MS;
 assert.equal(configuredWindow(e,ms-1),null);
 assert.equal(configuredWindow(e,ms).cutoff,cutoff);
 assert.ok(configuredWindow(e,cutoff-1));
 assert.equal(configuredWindow(e,cutoff),null);
 assert.equal(configuredWindow(e,ms+MAX_WINDOW_MS),null);
 assert.equal(configuredWindow(cfg(ms,ms+MAX_WINDOW_MS+1),ms),null);
 assert.equal(configuredWindow(cfg(ms,ms+COMMIT_MARGIN_MS),ms),null);
 for(const n of [NaN,Infinity,-1,ms+0.25])assert.equal(configuredWindow(e,n),null);
 for(const value of [undefined,null,123,"2026-02-31T00:00:00.000Z","2026-12-22T13:30:00Z","2026-12-22T13:30:00.000+00:00"])assert.equal(configuredWindow({...e,RCG_WRITE_UNTIL_UTC:value},ms),null);
});
test("observed rollback latches the same window closed; restart after expiry remains closed",()=>{
 const e=cfg(),clock=createWindowClock();
 assert.ok(clock(e,ms+100));
 assert.equal(clock(e,ms+50),null);
 assert.equal(clock(e,ms+200),null);
 const restarted=createWindowClock();
 assert.equal(restarted(e,ms+MAX_WINDOW_MS),null);
 assert.equal(restarted(e,ms+100),null);
});
test("sleep or scheduler failure: server expires independently of still-true flags",()=>{
 const e=cfg(),clock=createWindowClock();
 assert.ok(clock(e,ms+100));
 assert.equal(clock(e,ms+MAX_WINDOW_MS+100),null);
 assert.equal(e.RCG_ENABLE_WRITES,"true");
 const closed=closeExpired(e,ms+MAX_WINDOW_MS+100);
 assert.equal(closed.RCG_PREVIEW_ACTIVE,"false");assert.equal(closed.RCG_ENABLE_WRITES,"false");
 assert.equal(closeExpired(closed,ms+MAX_WINDOW_MS+100),closed);
 assert.equal(closeExpired({...e,RCG_WRITE_UNTIL_UTC:"bad"},ms).RCG_ENABLE_WRITES,"false");
 assert.throws(()=>closeExpired({...e,mode:"production"},ms),/not_isolated/);
});
test("independent process closes expired local configuration atomically, including restart",()=>{
 const dir=mkdtempSync(join(tmpdir(),"rcg-deadman-")),file=join(dir,"isolated.json");
 try{
  const now=Date.now();writeFileSync(file,JSON.stringify(cfg(now-120000,now-1000)));
  for(let i=0;i<2;i++){
   const out=JSON.parse(execFileSync(process.execPath,[resolve("deploy/rcg-preview/close-window-local.mjs"),file],{encoding:"utf8"}));
   assert.deepEqual(out,{mode:"isolated-local-test",active:"false",writes:"false"});
   const result=JSON.parse(readFileSync(file,"utf8"));
   assert.equal(result.RCG_PREVIEW_ACTIVE,"false");assert.equal(result.RCG_ENABLE_WRITES,"false");
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test("independent timer actually closes both flags without a user request",()=>{
 const dir=mkdtempSync(join(tmpdir(),"rcg-deadman-timer-")),file=join(dir,"isolated.json");
 try{
  const now=Date.now(),e=cfg(now-1000,now+COMMIT_MARGIN_MS+500);
  assert.ok(configuredWindow(e,now));writeFileSync(file,JSON.stringify(e));
  const out=JSON.parse(execFileSync(process.execPath,[resolve("deploy/rcg-preview/close-window-local.mjs"),file,"--wait"],{encoding:"utf8",timeout:10000}));
  assert.deepEqual(out,{mode:"isolated-local-test",active:"false",writes:"false"});
  assert.ok(Date.now()>=now+500);
  assert.equal(JSON.parse(readFileSync(file,"utf8")).RCG_ENABLE_WRITES,"false");
 }finally{rmSync(dir,{recursive:true,force:true});}
});
