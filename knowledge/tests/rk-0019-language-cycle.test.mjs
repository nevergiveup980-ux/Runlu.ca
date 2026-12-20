import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../articles/RK-0019.html',import.meta.url),'utf8');
const shared=fs.readFileSync(new URL('../../runlu-language.js',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]||shared);
function make(request,saved){
 const events={},devents={},storage=new Map(saved?[['runlu_site_language',saved]]:[]);
 function el(tag='div'){return {tagName:tag,dataset:{},value:'',children:[],listeners:{},textContent:'',append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},setAttribute(k,v){this[k]=v},addEventListener(k,v){(this.listeners[k]??=[]).push(v)},fire(k){for(const f of this.listeners[k]||[])f()}}}
 const els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],el()]));
 els.lang.options=['en','zh','fr','es'].map(value=>({value}));els.lang.value='en';els['use-range'].value='20';els['times-range'].value='5';
 const doc={readyState:'loading',documentElement:el('html'),getElementById:id=>els[id],querySelectorAll:s=>s==='[data-runlu-language-select]'?[els.lang]:[],querySelector:()=>null,createElement:el,addEventListener(k,v){(devents[k]??=[]).push(v)}};
 let url=new URL('https://example.test/knowledge/articles/RK-0019.html'+(request?'?lang='+request:''));
 const context={document:doc,URL,URLSearchParams,location:{get href(){return url.href},get pathname(){return url.pathname},get search(){return url.search}},history:{replaceState(_s,_t,u){url=new URL(u)}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail}},addEventListener(k,v){(events[k]??=[]).push(v)},dispatchEvent(e){for(const f of events[e.type]||[])f(e)}};context.window=context;vm.createContext(context);scripts.forEach(s=>vm.runInContext(s,context));for(const f of devents.DOMContentLoaded)f();return {els,doc,context,storage};
}
for(const req of ['en','zh','fr','es']){
 const t=make(req,'fr');assert.equal(t.els.lang.value,req);assert.equal(t.storage.get('runlu_site_language'),req);assert.equal(t.els.intro.children.length,2);assert.equal(t.els.body.children.length,14);assert.equal(t.els.back.href,'../?lang='+req);assert.equal(t.doc.title.includes(t.els.title.textContent),true);
 for(const lang of ['es','zh','en','fr']){t.els.lang.value=lang;t.els.lang.fire('change');assert.equal(t.storage.get('runlu_site_language'),lang);assert.equal(t.els.back.href,'../?lang='+lang);assert.equal(t.doc.title.includes(t.els.title.textContent),true);assert.equal(t.els.body.children.length,14);}
}
assert.equal(make('', 'zh').els.lang.value,'zh');assert.equal(make('',null).els.lang.value,'en');
const t=make('en','zh');for(const [a,b,result] of [[20,5,1],[0,5,0],[100,50,50],[30,3,.9]]){t.els['use-range'].value=String(a);t.els['times-range'].value=String(b);t.els['use-range'].fire('input');assert.equal(t.els['cycle-result'].textContent,'Approximate full cycles: '+result);}
assert.equal(fs.statSync(new URL('../articles/rk-0019-original.png',import.meta.url)).size,209141);
console.log('PASS: 4 language URL precedence, global switch and stored preference, 8 sections, 4 calculator cases, original PNG size. VM DOM simulation, not browser rendering.');
