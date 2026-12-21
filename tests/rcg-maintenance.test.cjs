const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
async function load(){return import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("core/rcg-maintenance.js")).toString("base64"));}
test("bounded cleanup and backlog signal",async()=>{
 const {createMaintenanceRunner}=await load();
 for(const count of [0,1,1000]){
  const logs=[];let calls=0;
  const run=createMaintenanceRunner({runCleanup:async()=>{calls++;return count;},audit:async x=>logs.push(x)});
  assert.deepEqual(await run(),{outcome:"success",deleted:count,backlog:count===1000});
  assert.equal(calls,1);assert.equal(logs.length,1);assert.equal(logs[0].deleted,count);
 }
});
test("invalid counts and backend errors are sanitized without retry",async()=>{
 const {createMaintenanceRunner}=await load();
 for(const value of [-2,1001,1.5,"1",null,new Error("private credential")] ){
  let calls=0;const logs=[];
  const run=createMaintenanceRunner({runCleanup:async()=>{calls++;if(value instanceof Error)throw value;return value;},audit:async x=>logs.push(x)});
  assert.deepEqual(await run(),{outcome:"failed",category:"cleanup_failed"});
  assert.equal(calls,1);assert.equal(logs.length,1);assert.ok(!JSON.stringify(logs).includes("private credential"));
 }
});
test("overlap is refused and runner unlocks after completion",async()=>{
 const {createMaintenanceRunner}=await load();
 let release;const run=createMaintenanceRunner({runCleanup:()=>new Promise(r=>release=r),audit:async()=>{}});
 const first=run();assert.deepEqual(await run(),{outcome:"busy"});release(0);await first;
 const second=run();release(1);assert.equal((await second).deleted,1);
});
test("audit failure does not repeat completed cleanup",async()=>{
 const {createMaintenanceRunner}=await load();let calls=0;
 const run=createMaintenanceRunner({runCleanup:async()=>{calls++;return 5;},audit:async()=>{throw Error("private");}});
 assert.deepEqual(await run(),{outcome:"success",deleted:5,backlog:false,auditFailed:true});assert.equal(calls,1);
});

test("database contention is audited without retry",async()=>{const {createMaintenanceRunner}=await load();let calls=0;const logs=[];const run=createMaintenanceRunner({runCleanup:async()=>{calls++;return -1;},audit:async x=>logs.push(x)});assert.deepEqual(await run(),{outcome:"busy"});assert.equal(calls,1);assert.equal(logs[0].outcome,"busy");});
