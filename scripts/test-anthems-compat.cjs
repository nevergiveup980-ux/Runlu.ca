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
