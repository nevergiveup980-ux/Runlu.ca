const {test}=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const context={window:{},AbortController};
vm.runInNewContext(fs.readFileSync("chat-controller.js","utf8"),context);
const create=context.window.RunluChatController.create;
const page=Array.from({length:30},(_,i)=>({id:String(i),created_at:"2026-12-19T00:00:00Z"}));
test("cursor pagination and deduplication",async()=>{
 let cursor;
 const c=create({history:async(_r,b)=>{cursor=b;return {messages:b?[page[29],{id:"30"}]:page};}},()=>{});
 await c.selectRoom("a");assert.equal(c.snapshot().more,true);
 await c.older();assert.equal(cursor.id,"29");assert.equal(c.snapshot().rows.length,31);assert.equal(c.snapshot().more,false);
});
test("late response cannot contaminate new room",async()=>{
 let resolve,signal;
 const c=create({history:(r,_b,s)=>r==="a"?(signal=s,new Promise(x=>resolve=x)):Promise.resolve({messages:[{id:"b"}]})},()=>{});
 const old=c.selectRoom("a");await c.selectRoom("b");assert.equal(signal.aborted,true);
 resolve({messages:[{id:"a"}]});await old;assert.equal(c.snapshot().rows[0].id,"b");
});
test("network failure retains history",async()=>{
 let fail=false,last;
 const c=create({history:async()=>{if(fail)throw Error("offline");return {messages:page};}},s=>last=s);
 await c.selectRoom("a");fail=true;await c.older();assert.equal(c.snapshot().rows.length,30);assert.equal(last.error,"offline");assert.equal(last.busy,false);
});
test("publish captures room and reply",async()=>{
 let args;
 const c=create({history:async()=>({messages:[]}),publish:async(...a)=>{args=a;return {id:"new"};}},()=>{});
 await c.selectRoom("a");c.setReply("parent");await c.publish("hello");assert.deepEqual(args,["a","hello","parent"]);assert.equal(c.snapshot().reply,null);
});
test("dispose cancels pending request",async()=>{
 let resolve,signal;
 const c=create({history:(_r,_b,s)=>(signal=s,new Promise(x=>resolve=x))},()=>{});
 const pending=c.selectRoom("a");c.dispose();assert.equal(signal.aborted,true);resolve({messages:page});await pending;assert.equal(c.snapshot().rows.length,0);
});
