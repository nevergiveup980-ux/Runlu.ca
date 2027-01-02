// Run the same two browser scripts with a minimal offline DOM.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source=read('highlights/sources.js')+'\n'+read('highlights/home.js');
async function run(fail){
  const nodes={};
  const element=()=>({append(...items){this.children=items},replaceChildren(...items){this.children=items},
    querySelector(key){return nodes[key]??=element()}});
  let draw;
  const document={documentElement:{lang:'zh-CN'},getElementById:element,createElement:element,addEventListener(){}};
  const window={addEventListener(){}};
  const fetch=async p=>({ok:!fail,text:async()=>read(p)});
  const Intl={DateTimeFormat:class{format(){return '2027-01-02'}}};
  vm.runInNewContext(source,{document,window,fetch,Intl,AbortController,setTimeout,clearTimeout,
    MutationObserver:class{constructor(fn){draw=fn}observe(){}}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(nodes['[data-rh-fallback]'].hidden,!fail);
  if(fail)return;
  const select=require('./home.js'),rows=require('./public.json');
  const {latest,older}=select(await require('./sources.js').reconcile(rows,read,select),'2027-01-02');
  for(const lang of ['en','zh','fr','es']){
    document.documentElement.lang=lang;draw();
    const cards=nodes['[data-new]'].children;
    assert.equal(cards.length,latest.length);
    assert.equal(nodes['[data-older]'].children.length,older.length);
    for(const card of [...cards,...nodes['[data-older]'].children]){
      if(card.href.startsWith('knowledge/'))assert(card.href.endsWith('?lang='+lang));
      assert(card.children[1].textContent.trim());
    }
  }
}
Promise.all([run(false),run(true)]).then(()=>console.log('Four languages and fallback OK'));
