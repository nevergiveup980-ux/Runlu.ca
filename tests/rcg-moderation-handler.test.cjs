const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const origin="https://preview.example.com",id="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222";
async function setup(actor={id,role:"rcg_moderator"},overrides={}){
 const {makeModerationHandler}=await import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("core/rcg-moderation-handler.js")).toString("base64"));
 const calls=[];
 const handler=makeModerationHandler({origin,verifyModerator:async()=>actor,store:{queue:async()=>[{report_id:id,message_id:other,reason:"spam",reported_at:"2026-12-20T00:00:00Z",body:"hidden",deleted:true,token_hash:"secret"}],resolve:async(...args)=>{calls.push(args);return true;},block:async(...args)=>{calls.push(args);return true;},...overrides}});
 const send=(body,headers={},method="POST")=>handler(new Request(origin+"/admin",{method,headers:{origin,"content-type":"application/json",...headers},...(method==="POST"?{body:JSON.stringify(body)}:{})}));
 return {send,calls};
}
test("reject unauthorized roles and foreign origin",async()=>{for(const actor of [null,{id,role:"visitor"},{id:"bad",role:"rcg_moderator"}]){const {send}=await setup(actor);assert.equal((await send({action:"queue",role:"rcg_moderator"})).status,403);}const {send}=await setup();assert.equal((await send({action:"queue"},{origin:"https://evil.example"})).status,403);assert.equal((await send({},{},"GET")).status,405);});
test("verified actor overrides forged identity and validates mutations",async()=>{const {send,calls}=await setup();assert.equal((await send({action:"block",message:other,blocked:true,reason:"spam",moderator_id:other})).status,200);assert.deepEqual(calls[0],[id,other,true,"spam"]);assert.equal((await send({action:"resolve",report:other,decision:"remove",reason:" "})).status,400);assert.equal((await send({action:"block",message:other,blocked:"true",reason:"spam"})).status,400);assert.equal(calls.length,1);});
test("queue redaction, request bounds and backend error",async()=>{const {send}=await setup();const r=await send({action:"queue"});assert.equal(r.headers.get("cache-control"),"no-store");const data=await r.json();assert.equal(data.rows[0].body,null);assert.equal("token_hash" in data.rows[0],false);assert.equal((await send({action:"queue",before:{id:"bad",time:"bad"}})).status,400);assert.equal((await send({action:"queue",extra:"x".repeat(9000)})).status,413);const broken=await setup(undefined,{queue:async()=>{throw Error("private database secret");}});const err=await broken.send({action:"queue"});assert.equal(err.status,503);assert.deepEqual(await err.json(),{error:"service_unavailable"});});
