import test from 'node:test';
import assert from 'node:assert/strict';
import {languages,messageKeys,translate,errorKey,readTraditional,writeTraditional,preferenceKey,createPreviewLanguage} from './preview-language.mjs';
import {visualModes} from './visual-controller.mjs';
test('all messages and stable scene identifiers have five language strings',()=>{
 for(const lang of languages)for(const key of [...messageKeys,...visualModes]){
  const value=translate(lang,key,{n:3,total:8});
  assert.ok(value.trim());
  assert.doesNotMatch(value,/\{\w+\}/);
 }
 assert.equal(translate('zh-Hant','marked',{n:3,total:8}),'已標記 3 / 8');
 assert.equal(translate('fr','winter'),'Neige hivernale');
 assert.equal(translate('es','unknownScene'),'Escena desconocida');
});
test('known errors classified; unknown browser messages never leak raw text',()=>{
 assert.equal(errorKey(Error('Invalid cue 4')),'timing');
 assert.equal(errorKey(Error('Marks must increase')),'increasing');
 assert.equal(errorKey(Error('private details'),'videoError'),'videoError');
 assert.equal(errorKey({message:'__proto__'}),'unknown');
 assert.equal(translate('zh','__proto__'),translate('zh','unknown'));
});
test('traditional preference scoped to V3, not shared site language',()=>{
 const map=new Map([['runlu_site_language','fr']]);
 const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 writeTraditional(storage,true);assert.equal(readTraditional(storage),true);
 assert.equal(map.get(preferenceKey),'1');
 writeTraditional(storage,false);assert.equal(readTraditional(storage),false);
 assert.equal(map.get('runlu_site_language'),'fr');
 const blocked={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
 assert.equal(readTraditional(blocked),false);assert.doesNotThrow(()=>writeTraditional(blocked,true));
});
test('language switch keeps scene value, message parameters and external media untouched',()=>{
 const node=()=>({textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this[k]=fn;}});
 const scene={...node(),value:'winter',options:visualModes.map(value=>({...node(),value}))};
 const traditional=node(),language=node(),status=node(),playback=node();
 const items={scene,traditional,language,status,'playback-status':playback};
 const title={...node(),getAttribute:k=>({'data-en':'Lyrics','data-zh-hant':'歌詞','data-fr':'Paroles'}[k]??null)};
 const doc={readyState:'complete',documentElement:{dataset:{}},getElementById:k=>items[k],querySelectorAll:()=>[title]};
 const win={RUNLULanguage:{get:()=>'en'},addEventListener(k,fn){this[k]=fn;}};
 const local=new Map(),storage={setItem:(k,v)=>local.set(k,v),getItem:k=>local.get(k),removeItem:k=>local.delete(k)};
 const locale=createPreviewLanguage({doc,win,storage});
 locale.setStatus('marked',{n:2,total:4});locale.setPlayback('playing');
 traditional.click();
 assert.equal(doc.documentElement.lang,'zh-Hant');assert.equal(status.textContent,'已標記 2 / 4');
 assert.equal(playback.textContent,'音訊播放中');assert.equal(scene.value,'winter');
 assert.equal(scene.options.find(o=>o.value==='winter').textContent,'冬雪靜落');
 win['runlu:languagechange']({detail:{language:'fr'}});
 assert.equal(status.textContent,'Repères : 2 / 4');assert.equal(title.textContent,'Paroles');
 assert.equal(traditional.attrs['aria-pressed'],'false');assert.equal(readTraditional(storage),false);
});
