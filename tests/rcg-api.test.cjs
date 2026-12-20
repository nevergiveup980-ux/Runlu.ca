const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const token="a".repeat(64);
function setup(fetch){
 const ctx={window:{},URL,location:{origin:"https://preview.example"},fetch};
 vm.runInNewContext(fs.readFileSync("chat-api.js","utf8"),ctx);
 return ctx.window.RunluChatAPI.create;
}
const ok=data=>({ok:true,json:async()=>data});
test("reject foreign origin and URL credentials",()=>{
 const create=setup(()=>{throw Error("unexpected");});
 for(const endpoint of ["https://evil.example/api","https://a:b@preview.example/api","/api?token=x","/api#x"])assert.throws(()=>create({endpoint}),/invalid_endpoint/);
});
test("anonymous history and authenticated publish contract",async()=>{
 const calls=[];
 const api=setup(async(url,opt)=>{const body=JSON.parse(opt.body);calls.push({url:String(url),opt,body});return ok(body.action==="issue"?{token}:body.action==="history"?{messages:[]}:{id:"new"});})();
 await api.history("room",{time:"2026-12-19T00:00:00Z",id:"old"});
 await api.issue("Guest");await api.publish("room","hello","parent");
 assert.equal(calls[0].opt.headers.Authorization,undefined);
 assert.equal(calls[0].body.before.id,"old");
 assert.equal(calls[1].body.nickname,"Guest");
 assert.equal(calls[2].opt.headers.Authorization,"Bearer "+token);
 assert.deepEqual(calls[2].body,{action:"publish",room:"room",body:"hello",reply_to:"parent"});
 assert.equal(calls[2].opt.redirect,"error");
 assert.equal(calls[2].opt.credentials,"omit");
 assert.equal(calls[2].opt.cache,"no-store");
 api.clearIdentity();await assert.rejects(api.publish("room","hello"),/invalid_credential/);
});
test("concurrent publish blocked and lock released on error",async()=>{
 let reject;
 const api=setup(async(_u,o)=>JSON.parse(o.body).action==="issue"?ok({token}):new Promise((_r,j)=>{reject=j;}))();
 await api.issue("Guest");const first=api.publish("room","one");
 await assert.rejects(api.publish("room","two"),/publish_pending/);
 reject(Error("offline"));await assert.rejects(first,/offline/);
 const next=api.publish("room","three");reject(Error("offline"));await assert.rejects(next,/offline/);
});
test("invalid issued credential rejected",async()=>{
 const api=setup(async()=>ok({token:"bad"}))();
 await assert.rejects(api.issue("Guest"),/invalid_credential/);
 await assert.rejects(api.remove("id"),/invalid_credential/);
});
