const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const token="ab".repeat(32);
const name="__Host-rcg_session";
const load=()=>import("data:text/javascript;base64,"+Buffer.from(fs.readFileSync("core/rcg-session-cookie.js")).toString("base64"));
test("secure host-only cookie attributes",async()=>{
 const {issueSessionCookie}=await load();
 assert.equal(issueSessionCookie(token,3600),name+"="+token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=3600");
});
test("strict parsing rejects duplicates and malformed tokens",async()=>{
 const {readSessionCookie}=await load();
 assert.equal(readSessionCookie("other=1; "+name+"="+token),token);
 for(const h of [null,"",name+"=bad",name+"="+token+"; "+name+"="+token,name+"="+token.toUpperCase(),name+"="+token+"%20","x".repeat(17000)])assert.equal(readSessionCookie(h),null);
});
test("expiry bounds and injection rejection",async()=>{
 const {issueSessionCookie}=await load();
 for(const n of [0,-1,1.5,NaN,Infinity,90*86400+1])assert.throws(()=>issueSessionCookie(token,n));
 assert.throws(()=>issueSessionCookie(token+"; Domain=evil.example",60));
 assert.match(issueSessionCookie(token,90*86400),/Max-Age=7776000$/);
});
test("clear cookie matches security scope",async()=>{
 const {clearSessionCookie}=await load();
 assert.equal(clearSessionCookie(),name+"=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0");
});
