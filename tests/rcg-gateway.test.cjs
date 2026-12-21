const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const origin="https://preview.example";
async function setup(fetcher,sessionCookies=null,enableWrites=false){
 const source=fs.readFileSync("core/rcg-session-gateway.js","utf8");
 const {makeGateway}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
 return makeGateway({origin,upstream:"https://backend.example/chat",ingressSecret:"test-only",clientKey:async()=>"trusted-key",fetcher,sessionCookies,enableWrites});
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

const token="ab".repeat(32),cookie="__Host-rcg_session="+token;
async function cookies(){return import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("core/rcg-session-cookie.js")).toString("base64"));}
test("issue keeps token out of response body and refuses replacement",async()=>{
 let calls=0;
 const g=await setup(async(_,opt)=>{calls++;assert.deepEqual(JSON.parse(opt.body),{action:"issue",nickname:"Guest"});assert.equal(opt.headers.Authorization,undefined);return Response.json({token},{status:201});},await cookies());
 const r=await g(req({action:"issue",nickname:"Guest",token:"spoof"},{Authorization:"Bearer spoof"}));
 assert.equal(r.status,201);assert.deepEqual(await r.json(),{created:true});assert.equal(r.headers.get("set-cookie"),cookie+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=7689600");
 assert.equal((await g(req({action:"issue",nickname:"Other"},{Cookie:cookie}))).status,409);assert.equal(calls,1);
});
test("status uses cookie only and strips private fields",async()=>{
 let calls=0;
 const g=await setup(async(_,opt)=>{calls++;assert.equal(opt.headers.Authorization,"Bearer "+token);assert.deepEqual(JSON.parse(opt.body),{action:"status"});return Response.json({valid:true,nickname:"Guest",token,author_id:"private"});},await cookies());
 assert.deepEqual(await (await g(req({action:"status"},{Authorization:"Bearer "+token}))).json(),{valid:false,nickname:null});
 assert.deepEqual(await (await g(req({action:"status"},{Cookie:cookie,Authorization:"Bearer spoof"}))).json(),{valid:true,nickname:"Guest",blocked:false});assert.equal(calls,1);
});
test("invalid session clears cookie; successful revoke clears only after confirmation",async()=>{
 const g=await setup(async(_,opt)=>Response.json(JSON.parse(opt.body).action==="status"?{valid:false}:{revoked:true}),await cookies());
 for(const action of ["status","revoke"]){const r=await g(req({action},{Cookie:cookie}));assert.equal(r.status,200);assert.match(r.headers.get("set-cookie"),/Max-Age=0$/);}
 const fail=await setup(async()=>Response.json({error:"failure"},{status:503}),await cookies());
 const r=await fail(req({action:"revoke"},{Cookie:cookie}));assert.equal(r.status,503);assert.equal(r.headers.get("set-cookie"),null);
});
test("enabled session gateway rejects cross-origin and unimplemented writes",async()=>{
 const g=await setup(()=>{throw Error("unexpected upstream");},await cookies());
 assert.equal((await g(req({action:"issue"},{Origin:"https://evil.example"}))).status,403);
 for(const action of ["publish","delete","react","report"])assert.equal((await g(req({action},{Cookie:cookie}))).status,503);
});

test("enabled writes use cookie and allowlisted payloads and responses",async()=>{
 const id="00000000-0000-4000-8000-000000000001";
 const cases=[
 [{action:"publish",room:id,body:"Hello",reply_to:null},{id},201],
 [{action:"publish",room:id,body:"Reply",reply_to:id},{id},201],
 [{action:"react",message:id,active:false},{active:false},200],
 [{action:"report",message:id,reason:"spam"},{reported:true},200],
 [{action:"delete",message:id},{deleted:true},200]
 ];
 for(const [payload,result,status] of cases){
  let calls=0;
  const g=await setup(async(_,opt)=>{calls++;assert.equal(opt.headers.Authorization,"Bearer "+token);assert.deepEqual(JSON.parse(opt.body),payload);return Response.json({...result,author_id:"private",token});},await cookies(),true);
  assert.equal((await g(req(payload))).status,401);
  const r=await g(req({...payload,author_id:"spoof",token:"spoof"},{Cookie:cookie,Authorization:"Bearer spoof"}));
  assert.equal(r.status,status);assert.deepEqual(await r.json(),result);assert.equal(calls,1);
 }
});
test("write failures sanitize backend errors and preserve rate limit",async()=>{
 const g=await setup(async()=>Response.json({error:"rate_limited",secret:"private"},{status:429}),await cookies(),true);
 const r=await g(req({action:"publish"},{Cookie:cookie}));assert.equal(r.status,429);assert.deepEqual(await r.json(),{error:"rate_limited"});
 const bad=await setup(async()=>Response.json({error:"database secret"},{status:500}),await cookies(),true);
 assert.deepEqual(await (await bad(req({action:"delete"},{Cookie:cookie}))).json(),{error:"request_failed"});
});

test("restricted valid session preserves cookie and exposes only public status",async()=>{
 const g=await setup(async()=>Response.json({valid:true,nickname:"Guest",blocked:true,token,author_id:"private"}),await cookies());
 const r=await g(req({action:"status"},{Cookie:cookie}));
 assert.equal(r.status,200);
 assert.deepEqual(await r.json(),{valid:true,nickname:"Guest",blocked:true});
 assert.equal(r.headers.get("set-cookie"),null);
});
