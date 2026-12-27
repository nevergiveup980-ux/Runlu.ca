const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const source=fs.readFileSync(require("node:path").join(__dirname,"../music/anthems/anthems.js"),"utf8");
const events={},onSelect={};
const select={value:"en",addEventListener:(name,fn)=>onSelect[name]=fn};
const strings={"data-en":"English","data-zh":"简体中文","data-zh-hant":"繁體中文","data-fr":"Français","data-es":"Español"};
const paragraph={getAttribute:key=>strings[key],textContent:""};
const document={documentElement:{dataset:{}},body:{dataset:{}},getElementById:()=>select,querySelectorAll:query=>query==="[data-en]"?[paragraph]:[],readyState:"complete"};
const storage={getItem:()=>{throw Error("storage blocked")},setItem:()=>{throw Error("storage blocked")}};
const window={addEventListener:(name,fn)=>events[name]=fn,RUNLUAnthemRelease:{approved:false}};
const context=vm.createContext({document,window,location:{protocol:"https:",hostname:"example.test"},localStorage:storage});
vm.runInContext("Object.hasOwn=undefined",context);
vm.runInContext(source,context);
for(const lang of ["zh","zh-Hant","fr","es","en"]){
  select.value=lang;
  onSelect.change({stopImmediatePropagation(){}});
  assert.equal(paragraph.textContent,strings["data-"+lang.toLowerCase()]);
  events.pageshow();
  assert.equal(select.value,lang);
  assert.equal(paragraph.textContent,strings["data-"+lang.toLowerCase()]);
}
assert.equal(window.RUNLUAnthemRelease.approved,false);
console.log("5 language selections and restoration with blocked storage and absent Object.hasOwn: PASS; release locked.");

// Test the shared approval predicate independently of either page shape.
const gateSource=fs.readFileSync(require("node:path").join(__dirname,"../music/anthems/release-gate.js"),"utf8");
const gateWindow={};
vm.runInNewContext(gateSource,{window:gateWindow,URL});
const gate=gateWindow.RUNLUAnthemGate;
const valid={
  approved:true,
  editions:{
    en:{video:"https://media.runlu.ca/videos/2026/test-en.mp4",poster:"https://media.runlu.ca/images/2026/test-en.jpg"},
    zh:{video:"https://media.runlu.ca/videos/2026/test-zh.mp4",poster:"https://media.runlu.ca/images/2026/test-zh.webp",audio:null}
  }
};
assert.equal(gate.validate(valid).en.audio,null);
assert.equal(gate.validate(valid).zh.audio,null);
assert.equal(gate.validate({...valid,approved:false}),null);
assert.equal(gate.validate({...valid,approved:"true"}),null);
const alter=(changes,id="en")=>({...valid,editions:{...valid.editions,[id]:{...valid.editions[id],...changes}}});
assert.equal(gate.validate({...valid,editions:{en:valid.editions.en}}),null);
assert.equal(gate.validate({...valid,editions:{...valid.editions,extra:{}}}),null);
assert.equal(gate.validate(alter({video:valid.editions.zh.video})),null);
assert.equal(gate.validate(alter({poster:valid.editions.zh.poster})),null);
for(const changes of [
  {video:undefined},{poster:null},{video:"blob:http://127.0.0.1/movie"},
  {video:"https://media.runlu.ca.evil.test/videos/2026/test-en.mp4"},
  {video:"https://media.runlu.ca/images/2026/test-en.mp4"},
  {poster:"https://media.runlu.ca/videos/2026/test-en.jpg"},
  {audio:"https://media.runlu.ca/videos/2026/test-en.mp3"},
  {audio:"https://media.runlu.ca/audio/2026/test-en.mp3?token=test"},
  {video:"https://media.runlu.ca/videos/2026/test-en.mp4#t=5"},
  {video:"https://media.runlu.ca/videos/2025/test-en.mp4"},
  {video:"https://media.runlu.ca/videos/2026/../2026/test-en.mp4"},
  {video:"https://user:password@media.runlu.ca/videos/2026/test-en.mp4"},
  {video:"https://media.runlu.ca/videos/2026/test-en.MP4"},
  {audio:""}
])assert.equal(gate.validate(alter(changes)),null,JSON.stringify(changes));
assert.equal(gate.validate(alter({audio:"https://media.runlu.ca/audio/2026/test-en.mp3"})).en.audio,"https://media.runlu.ca/audio/2026/test-en.mp3");
console.log("Both editions verified; independent audio optional; partial approval, unsafe URLs, duplicate assets, and mismatched resource types denied: PASS.");

// Exercise the actual controller with one watch card and two collection cards.
// No media requests are made; these are explicit deterministic DOM unit doubles.
function fakeMedia(kind){
  const listeners={};
  return {
    hidden:true,dataset:{media:kind},loadCount:0,playCount:0,pauseCount:0,poster:"",src:"",
    setAttribute(){},getAttribute(k){return k==="src"?this.src||null:null;},
    addEventListener(k,fn){listeners[k]=fn;},
    load(){this.loadCount++;},pause(){this.pauseCount++;},
    play(){this.playCount++;listeners.play?.();return Promise.resolve();},
    signalError(){listeners.error?.();}
  };
}
function fakeButton(kind){
  return {hidden:false,dataset:{open:kind},handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},click(){this.handlers.click?.();}};
}
function fakeCard(id){
  const video=fakeMedia("video"),audio=fakeMedia("audio"),vb=fakeButton("video"),ab=fakeButton("audio");
  const pending={hidden:false},controls={hidden:true},error={hidden:true};
  const map={'[data-media="video"]':video,'[data-media="audio"]':audio,'[data-open="video"]':vb,'[data-open="audio"]':ab,'.media-placeholder':pending,'.public-controls':controls,'.media-error':error};
  return {video,audio,vb,ab,pending,controls,error,dataset:{edition:id,mediaTitle:id},
    querySelector:k=>map[k],querySelectorAll:k=>k==="[data-media]"?[video,audio]:k==="[data-open]"?[vb,ab]:[]};
}
function runCards(ids,release){
  const cards=ids.map(fakeCard),pending={hidden:false},watch={hidden:true};
  const select={value:"en",addEventListener(){},setAttribute(){}};
  const document={
    documentElement:{dataset:{}},readyState:"complete",
    getElementById:k=>k==="language"?select:k==="release-pending"?pending:null,
    querySelector:()=>null,querySelectorAll:k=>k==="[data-edition]"?cards:k==="[data-media]"?cards.flatMap(c=>[c.video,c.audio]):k==="[data-watch-link]"?[watch]:[]
  };
  vm.runInNewContext(source,{window:{RUNLUAnthemGate:gate,RUNLUAnthemRelease:release,addEventListener(){}},document,localStorage:{getItem:()=>null,setItem(){}}});
  return {cards,pending,watch};
}
for(const ids of [["en"],["zh"],["en","zh"]]){
  let {cards,pending,watch}=runCards(ids,valid);
  assert.equal(pending.hidden,true);
  assert.equal(watch.hidden,false);
  for(const c of cards){
    assert.equal(c.video.hidden,false);
    assert.equal(c.video.src,"");
    assert.equal(c.audio.src,"");
    assert.equal(c.ab.hidden,true);
    assert.equal(c.controls.hidden,false);
    c.vb.click();
    assert.equal(c.video.src,valid.editions[c.dataset.edition].video);
    assert.equal(c.video.loadCount,1);
    c.vb.click();
    assert.equal(c.video.loadCount,1);
    c.video.signalError();
    assert.equal(c.error.hidden,false);
  }
  const closed=runCards(ids,{...valid,approved:false});
  assert.equal(closed.pending.hidden,false);
  assert.ok(closed.cards.every(c=>c.video.hidden&&c.audio.hidden&&!c.video.src&&!c.audio.src));
}
assert.equal(runCards(["en"],{...valid,editions:{en:valid.editions.en}}).cards[0].video.hidden,true);
assert.equal(runCards(["en","unknown"],valid).cards[0].video.hidden,true);
assert.equal(runCards(["en","en"],valid).cards[0].video.hidden,true);
const both=runCards(["en","zh"],alter({audio:"https://media.runlu.ca/audio/2026/test-en.mp3"})).cards;
assert.equal(both[0].ab.hidden,false);
both[0].vb.click();both[1].vb.click();assert.ok(both[0].video.pauseCount>0);
both[0].ab.click();assert.equal(both[0].audio.src,"https://media.runlu.ca/audio/2026/test-en.mp3");
console.log("One-card and two-card playback behind complete release gate; video-first, click-only load, no repeated reset, error and cross-player pause: PASS.");

const entrySource=fs.readFileSync(require("node:path").join(__dirname,"../music/anthems/entry.js"),"utf8");
for(const release of [valid,{...valid,approved:false}]){
  const container={hidden:true},link={hidden:true,style:{removeProperty(k){assert.equal(k,"display")}},closest:()=>container};
  vm.runInNewContext(entrySource,{window:{RUNLUAnthemGate:gate,RUNLUAnthemRelease:release},document:{querySelectorAll:()=>[link]}});
  assert.equal(link.hidden,!release.approved);assert.equal(container.hidden,!release.approved);
}
console.log("Home/Music/About reveal both link and wrapper only after complete dual-edition approval: PASS.");

const synced={approved:true,editions:Object.fromEntries([["en","en"],["zh","cn"]].map(([id,lang])=>{const base="https://media.runlu.ca/videos/2026/ra-anthem-"+lang+"-final-v3-";return [id,{sync:true,video:base+"visual.mp4",audio:base+"original.mp3",poster:base+"poster.jpg"}]}))};
assert.equal(gate.validate(synced).en.sync,true);
assert.equal(gate.validate({...synced,editions:{...synced.editions,en:{...synced.editions.en,audio:null}}}),null);
assert.equal(gate.validate({...synced,editions:{...synced.editions,en:{...synced.editions.en,audio:synced.editions.zh.audio}}}),null);
assert.equal(gate.validate({...synced,editions:{...synced.editions,en:{...synced.editions.en,video:synced.editions.en.video+"?signed=1"}}}),null);
console.log("Exact approved dual-stream paths and mandatory original signed audio: PASS.");
