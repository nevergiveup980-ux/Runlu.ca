'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'native-season.js'),'utf8');
function boot({snapshot={},active=true, bridge=true}={}){
  const window=new EventTarget(),document=new EventTarget(),messages=[];
  window.__twistSeasonSnapshot=snapshot;
  window.__twistNativeSnapshot={'twist-lang':'zh','runlu-twist-node001-v6':'legacy'};
  window.__twistSeasonInitiallyActive=active;
  if(bridge)window.webkit={messageHandlers:{twist:{postMessage:message=>messages.push(JSON.parse(JSON.stringify(message)))}}};
  const context={window,document};
  Object.defineProperty(context,'localStorage',{get(){throw Error('WebKit storage is denied')}});
  vm.runInNewContext(source,context);
  return {window,document,messages,season:window.__twistSeason};
}
const B=boot({snapshot:{language:'zh',progress:'["TW-01"]'}});
assert.equal(B.season.language,'zh');
assert.equal(B.season.progress(),'["TW-01"]');
B.season.save('["TW-01","TW-02"]','en');
assert.deepEqual(B.messages,[{type:'season-save',language:'en',progress:'["TW-01","TW-02"]'}]);
assert.deepEqual(B.window.__twistNativeSnapshot,{'twist-lang':'zh','runlu-twist-node001-v6':'legacy'});
assert.equal(boot().season.progress(),null);
assert.equal(boot({bridge:false}).season,undefined);
assert.equal(boot({active:false}).season.isActive(),false);
let calls=0;
const unsubscribe=B.season.onInactive(()=>calls++);
function active(value){
  const event=new Event('twist-native-active');
  event.detail=value;
  B.window.dispatchEvent(event);
}
assert.equal(B.season.isActive(),true);
active(false);assert.equal(calls,1);assert.equal(B.season.isActive(),false);
active(true);assert.equal(calls,1);assert.equal(B.season.isActive(),true);
B.document.hidden=true;
B.document.dispatchEvent(new Event('visibilitychange'));
assert.equal(calls,2);
assert.equal(B.season.isActive(),false);
unsubscribe();active(false);assert.equal(calls,2);
console.log('Native Season bridge: isolated snapshot/payload, denied WebKit storage, lifecycle, visibility and cleanup assertions passed');
