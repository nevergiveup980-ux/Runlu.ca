const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {reconcile,evidence,inputs}=require('./sources.js');
const select=require('./home.js');
const rows=require('./public.json');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
async function test(){
  const calls=new Set();
  const resolved=await reconcile(rows,p=>{
    assert(!calls.has(p));calls.add(p);return read(p);
  },select);
  const active=rows.filter(r=>r.stage!=='withdrawn');
  require('./check.cjs')(resolved);
  assert.deepEqual(resolved.slice(0,active.length).map(r=>r.id),active.map(r=>r.id),'Registered release missing from public sources');
  assert.equal(calls.size,new Set([...inputs,...active.map(evidence).filter(Boolean)]).size);
  const snapshot=select(resolved,'2027-01-02');
  console.log('Snapshot:',snapshot.latest.map(r=>r.id),snapshot.older.length,'earlier works');
  const fixtures=[
    ['music/anthems/', 'music/anthems/release.js','window.RUNLUAnthemRelease=Object.freeze({"approved":false});'],
    ['brand-film/', 'brand-film/release.js','window.RUNLUBrandFilmRelease = Object.freeze({approved:false});'],
    ['digital.html#runlu-cycle','digital.html','<article class="app-release-card" id="runlu-cycle">Pending review</article>'],
    ['book/#the-seasons-within','book/index.html','<section id="the-seasons-within">Draft</section>'],
    ['documentaries/','documentaries/index.html','<a href="../watch/dongying-bird-waves-zh.html">中文</a>'],
    ['knowledge/tools/think5.html','knowledge/index.html','<p>Coming soon</p>']
  ];
  for(const [href,source,disabled] of fixtures){
    const item={id:'sample',href,stage:'released',date:'2026-12-01',label:'TEST',titles:['A','乙','B','C']};
    assert.equal(evidence(item),source);
    assert.deepEqual(await reconcile([item],()=>disabled,select),[]);
  }
  const down=await reconcile(rows,p=>p==='digital.html'?Promise.reject(Error('offline')):read(p),select);
  assert.deepEqual(down.map(r=>r.id),resolved.filter(r=>evidence(r)!=='digital.html').map(r=>r.id));
  const removed=await reconcile(rows.filter(r=>r.id!=='think5'),read,select);
  assert(!removed.some(r=>r.id==='think5'));
  const blocked=await reconcile(rows,p=>read(p).replace('"approved":true','"approved":false').replace('approved:true','approved:false').replaceAll('Available on the App Store','Pending review'),select);
  assert(!blocked.some(r=>['digital.html','music/anthems/release.js','brand-film/release.js'].includes(evidence(r))));
  console.log('Source withdrawal, isolation, request reuse and local catalog checks passed');
}
test().catch(e=>{console.error(e);process.exitCode=1});
