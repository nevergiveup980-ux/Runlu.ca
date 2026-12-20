const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const origin="https://preview.example";
async function setup(fetcher){
 const source=fs.readFileSync("core/rcg-session-gateway.js","utf8");
 const {makeGateway}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
 return makeGateway({origin,upstream:"https://backend.example/chat",ingressSecret:"test-only",clientKey:async()=>"trusted-key",fetcher});
}
function req(body,headers={},method="POST"){return new Request(origin+"/api/rcg-chat",{method,headers:{"Origin":origin,"Content-Type":"application/json",...headers},...(method==="POST"?{body:JSON.stringify(body)}:{})});}
test("reject foreign origin, non-POST and non-JSON",async()=>{
 const g=await setup(()=>{throw Error("unexpected upstream");});
 assert.equal((await g(req({action:"history"},{Origin:"https://evil.example"}))).status,403);
 assert.equal((await g(req({},{},"GET"))).status,405);
 assert.equal((await g(req({},{"Content-Type":"text/plain"}))).status,415);
});
test("read-only gateway rejects all mutations",async()=>{
 let calls=0;const g=await setup(()=>{calls++;});
 for(const action of ["issue","publish","delete","react","report"])assert.equal((await g(req({action}))).status,503);
 assert.equal(calls,0);
});
test("history strips incoming credentials and private response fields",async()=>{
 const g=await setup(async(url,opt)=>{
 assert.equal(String(url),"https://backend.example/chat");
 assert.equal(opt.redirect,"error");
 assert.equal(opt.headers.Authorization,undefined);
 assert.equal(opt.headers.Cookie,undefined);
 assert.equal(opt.headers["x-rcg-client-key"],"trusted-key");
 assert.deepEqual(JSON.parse(opt.body),{action:"history",room:"room",before:null});
 return Response.json({messages:[{id:"1",nickname:"secret",body:"deleted",deleted:true,author_id:"private"}],token:"private"});
 });
 const r=await g(req({action:"history",room:"room",token:"untrusted"},{Authorization:"Bearer untrusted",Cookie:"secret=untrusted","x-rcg-client-key":"spoof"}));
 assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");
 assert.deepEqual(await r.json(),{messages:[{id:"1",nickname:null,body:null,deleted:true}]});
});
test("oversized request and upstream failure fail closed",async()=>{
 const g=await setup(async()=>{throw Error("secret upstream error");});
 assert.equal((await g(req({action:"history",room:"x".repeat(17000)}))).status,413);
 const r=await g(req({action:"history",room:"room"}));
 assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:"gateway_unavailable"});
});
