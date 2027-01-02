const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {reconcile}=require('./sources.js'),select=require('./home.js'),update=require('./sync.cjs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const titles='data-en="A" data-zh="甲" data-fr="B" data-es="C"';
const testSources={
  'book/index.html':'<section class="published-book-feature" id="sample" data-book-release="2027-01-02" data-home-approved="true"><h3 '+titles+'></h3><a href="https://books.apple.com/ca/book/sample/id123">Store</a></section>',
  'digital.html':'<article class="app-release-card" id="sample" data-home-approved="true" data-home-release="2027-01-01"><p class="product-state" data-en="iOS 1.0 · Available on the App Store"></p><h3 '+titles+'></h3><a href="https://apps.apple.com/ca/app/sample/id123">Store</a></article>',
  'documentaries/index.html':'<article id="sample" data-home-approved="true" data-home-release="2027-01-01"><h2 '+titles+'></h2><a href="../watch/sample-zh.html"></a><a href="../watch/sample-en.html"></a></article>',
  'knowledge/index.html':'const GUIDES=[\n{"id":"RK-9999","status":"published","homeApproved":true,"homeRelease":"2027-01-01","titles":{"en":"A","zh":"甲","fr":"B","es":"C"}}\n];',
  'music/catalog.mjs':`export const recordings = [
  {
    title: {"en":"A","zh":"甲","fr":"B","es":"C"},
    workId: "sample",
    homeApproved: true,
    homeRelease: "2027-01-01",
    streamingApproved: true,
    audio: "recordings/sample.mp3",
  },
];`
};
async function test(){
  const simulate=(change=s=>s,rows=[])=>reconcile(rows,p=>change(testSources[p]||''),select);
  const first=await simulate();
  assert.equal(first.length,5);
  assert.equal(select(first,'2026-12-31').latest.length,0);
  assert.equal(select(first,'2027-01-01').latest.length,4);
  assert.deepEqual(await simulate(s=>s.replaceAll('true','false')),[]);
  assert.deepEqual(await simulate(s=>s.replaceAll('2027-01','2027-13')),[]);
  assert.deepEqual(await simulate(s=>s.replaceAll('data-fr','other').replaceAll('"fr"','"other"')),[]);
  assert.deepEqual(await simulate(s=>s.replace('books.apple.com','store.invalid').replace('id123','pending')
    .replace('sample-en.html','pending').replace('"published"','"draft"').replace('streamingApproved: true','streamingApproved: false')),[]);
  const duplicate=await simulate(s=>s+s);
  assert.deepEqual(duplicate,first);
  const guide=first.find(r=>r.id==='rk-9999');
  const blocked=update([],{id:guide.id,href:guide.href,stage:'withdrawn',publicApproved:true});
  assert.equal((await simulate(undefined,blocked)).length,4);
  assert.equal((await simulate(s=>s.replace('RK-9999','RK-9999'),[{...blocked[0],id:'different'}])).length,4);
  assert.deepEqual(select(blocked,'2027-01-02'),{latest:[],older:[]});
  const manual={...guide,stage:'archived'};
  const approved=await simulate(undefined,[manual]);
  assert.equal(approved.length,5);
  assert.equal(select(approved,'2027-01-02').older.length,1);
  // Replay existing public layouts with opt-ins injected only in memory.
  const replay=await reconcile([],p=>read(p)
    .replace('id="the-seasons-within"','id="the-seasons-within" data-home-approved="true"')
    .replace('id="runlu-cycle"','id="runlu-cycle" data-home-approved="true" data-home-release="2026-12-29"')
    .replace('<article class="card">','<article class="card" id="dongying-bird-waves" data-home-approved="true" data-home-release="2026-12-29">')
    .replace('    streamingApproved: true,','    homeApproved: true,\n    homeRelease: "2027-01-01",\n    streamingApproved: true,'),select);
  console.log('In-memory replay:',replay.map(r=>r.id));
  const rows=require('./public.json');
  const current=await reconcile(rows,read,select);
  const auto=current.filter(r=>!rows.some(x=>r.id===x.id));
  console.log('Automatically discovered:',auto.map(r=>r.id));
  if(process.env.GITHUB_STEP_SUMMARY){
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      ['## RUNLU public milestones',current.length+' visible or scheduled entries, '+auto.length+' derived from public sources.',
       ...auto.map(r=>'- '+r.date+' · '+r.id),''].join('\n'));
  }
  for(const r of auto){
    if(r.id.startsWith('doc-'))for(const lang of ['zh','en'])assert(read('watch/'+r.id.slice(4)+'-'+lang+'.html').includes('<video'));
  }
  console.log('Five source fixtures, invalid metadata, ranking, deduplication and suppression passed');
}
test().catch(e=>{console.error(e);process.exitCode=1});
