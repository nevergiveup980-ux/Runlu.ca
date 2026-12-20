const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
function fixture(refresh){
 const doc=new EventTarget(),win=new EventTarget();doc.visibilityState="visible";win.navigator={onLine:true};
 let next=0;const timers=new Map();win.setTimeout=(fn,ms)=>{timers.set(++next,{fn,ms});return next;};win.clearTimeout=id=>timers.delete(id);
 vm.runInNewContext(fs.readFileSync("chat-refresh.js","utf8"),{window:win,document:doc});
 const handle=win.RunluChatRefresh.start(refresh,{doc,win});
 return {doc,win,timers,handle,delay:()=>[...timers.values()][0]?.ms,fire:async()=>{const [id,t]=timers.entries().next().value;timers.delete(id);await t.fn();},flush:async()=>{await Promise.resolve();await Promise.resolve();}};
}
test("hidden and offline suspend; visible and online resume; disposal removes timers",async()=>{
 let calls=0;const f=fixture(async()=>{calls++;return true;});
 assert.equal(f.delay(),15000);f.doc.visibilityState="hidden";f.doc.dispatchEvent(new Event("visibilitychange"));assert.equal(f.timers.size,0);
 f.doc.visibilityState="visible";f.doc.dispatchEvent(new Event("visibilitychange"));await f.flush();assert.equal(calls,1);assert.equal(f.delay(),15000);
 f.win.navigator.onLine=false;f.win.dispatchEvent(new Event("offline"));assert.equal(f.timers.size,0);
 f.win.navigator.onLine=true;f.win.dispatchEvent(new Event("online"));await f.flush();assert.equal(calls,2);
 f.handle.dispose();assert.equal(f.timers.size,0);f.win.dispatchEvent(new Event("online"));assert.equal(calls,2);
});
test("failure backs off to cap and success resets interval",async()=>{
 let fail=true;const f=fixture(async()=>!fail);
 for(const delay of [30000,60000,120000,120000]){await f.fire();assert.equal(f.delay(),delay);}
 fail=false;await f.fire();assert.equal(f.delay(),15000);f.handle.dispose();
});
test("in-flight refresh does not overlap or reschedule after disposal",async()=>{
 let finish,calls=0;const f=fixture(()=>{calls++;return new Promise(r=>finish=r);});
 const pending=f.fire();f.win.dispatchEvent(new Event("online"));assert.equal(calls,1);assert.equal(f.timers.size,0);
 f.handle.dispose();finish(true);await pending;assert.equal(f.timers.size,0);
});
