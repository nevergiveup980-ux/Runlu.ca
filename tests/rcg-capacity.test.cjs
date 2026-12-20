const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const load=()=>import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("core/rcg-capacity.js")).toString("base64"));
const now=Date.parse("2026-12-20T12:00:00Z");
const snap=(n)=>({measured_at:new Date(now).toISOString(),garden_bytes:n*1000000,database_bytes:120000000});
test("threshold boundaries and unknown database quota",async()=>{const {capacityStatus}=await load();for(const [n,level] of [[0,"normal"],[49,"normal"],[50,"watch"],[70,"warning"],[80,"prepare"],[90,"critical"],[100,"critical"]]){const r=capacityStatus(snap(n),{now});assert.equal(r.garden.level,level);assert.equal(r.database,null);}});
test("growth projection and stale or invalid data",async()=>{const {capacityStatus}=await load();const previous={...snap(40),measured_at:new Date(now-86400000).toISOString()};const r=capacityStatus(snap(50),{now,previous,databaseBudget:500000000});assert.equal(r.garden.daysRemaining,5);assert.equal(r.database.level,"normal");assert.equal(capacityStatus(snap(50),{now:now+86400001}).status,"stale");assert.equal(capacityStatus(snap(130),{now}).status,"unavailable");assert.equal(capacityStatus(snap(40),{now,previous}).garden.daysRemaining,null);});
