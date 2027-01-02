const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const select=require('./home.js');
const rows=require('./public.json');
const root=path.resolve(__dirname,'..');
function verify(list){
  select(list,'9999-12-31');
  for(const {href,stage} of list){
    if(stage==='withdrawn')continue;
    const [url,anchor]=href.split('?')[0].split('#');
    const html=fs.readFileSync(path.join(root,url.endsWith('/')?url+'index.html':url),'utf8');
    assert(html.includes('<title>'),href);
    if(anchor)assert(html.includes('id="'+anchor+'"')||html.includes("id='"+anchor+"'"),href);
  }
}
if(require.main===module){
  verify(rows);
  const d='2027-01-02';
  const row={id:'test',stage:'preview',label:'TEST',href:'test.html',date:d,titles:['A','乙','C','D']};
  const pick=patch=>select([{...row,...patch}],d);
  for(const stage of ['draft','private','qa','submitted','paused','withdrawn','unknown'])
    assert.throws(()=>pick({stage}));
  for(const href of ['../secret.html','//host/','javascript:alert(1)','https://host/','a/../b.html',''])
    assert.throws(()=>pick({href}));
  assert.throws(()=>pick({titles:['A']}));
  assert.throws(()=>pick({date:'2027-02-30'}));
  assert.throws(()=>pick({notes:'private'}));
  assert.throws(()=>select([row,row],d));
  assert.throws(()=>select([row,{...row,id:'second'}],d));
  assert.equal(pick({date:'2027-01-03'}).latest.length,0);
  assert.equal(pick({date:'2026-12-31',until:d}).older.length,1);
  assert.equal(pick({stage:'archived'}).latest.length,0);
  const seven=Array.from({length:7},(_,i)=>({...row,id:'r'+i,href:i+'.html',date:'2026-12-2'+i}));
  const result=select(seven,d);
  assert.equal(result.latest.length,6);
  assert.equal(result.older[0].id,'r0');
  assert.deepEqual(result,select(seven.reverse(),d));
  console.log('OK: public records and local destinations:',rows.length);
}
module.exports=verify;
