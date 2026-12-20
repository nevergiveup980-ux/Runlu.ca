const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {articleInventory,nextId,inventory}=require('./asset-registry.cjs');
const fixture=fn=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'runlu-registry-'));
  try {
    fs.mkdirSync(path.join(root,'articles'));
    fs.mkdirSync(path.join(root,'history'));
    fs.writeFileSync(path.join(root,'index.html'),'const GUIDES=[{id:"RK-0019"}];');
    fs.writeFileSync(path.join(root,'articles/RK-0019.html'),'existing article');
    fn(root);
  } finally {fs.rmSync(root,{recursive:true,force:true});}
};
test('existing public article identifiers are reserved even with only five drafts',()=>fixture(root=>{
  assert.equal(nextId(root,[{id:'RK-0005'}],[]),'RK-0020');
}));
test('unlisted article files and historical records reserve IDs',()=>fixture(root=>{
  fs.writeFileSync(path.join(root,'articles/RK-0021.html'),'not listed');
  fs.mkdirSync(path.join(root,'history/RK-0022'));
  assert.equal(nextId(root,[],[]),'RK-0023');
  assert.equal(articleInventory(root).find(a=>a.id==='RK-0021').listed,false);
}));
test('missing guide file prevents allocating a new identity',()=>fixture(root=>{
 fs.unlinkSync(path.join(root,'articles/RK-0019.html'));
 assert.throws(()=>nextId(root,[],[]),/no file/);
}));
test('malformed or duplicate guide declaration fails closed',()=>fixture(root=>{
 fs.writeFileSync(path.join(root,'index.html'),'const BROKEN=[];');
 assert.throws(()=>nextId(root,[],[]),/Cannot identify/);
 fs.writeFileSync(path.join(root,'index.html'),'const GUIDES=[{id:"RK-0019"},{id:"RK-0019"}];');
 assert.throws(()=>nextId(root,[],[]),/Duplicate/);
}));
test('live registry is read-only and distinguishes type, listing and review',()=>{
 const before=fs.readFileSync(path.join(__dirname,'data/records.json'),'utf8');
 const ledger=fs.readFileSync(path.join(__dirname,'data/internal-reviews.json'),'utf8');
 const result=inventory(__dirname);
 assert.ok(result.reserved_rk_ids.includes('RK-0019'));
 assert.ok(result.assets.some(a=>a.rk_id==='RK-0019'&&a.type==='article'&&a.review_status==='not_inferred_from_listing'));
 assert.equal(result.assets.filter(a=>a.rk_id==='RK-0018'&&a.type==='tool').length,3);
 assert.ok(result.assets.some(a=>a.rk_id==='RK-0005'&&a.type==='reference'));
 assert.ok(result.assets.some(a=>a.rk_id==='RK-0005'&&a.type==='template'));
 assert.equal(new Set(result.assets.map(x=>x.asset_id)).size,result.assets.length);
 assert.equal(before,fs.readFileSync(path.join(__dirname,'data/records.json'),'utf8'));
 assert.equal(ledger,fs.readFileSync(path.join(__dirname,'data/internal-reviews.json'),'utf8'));
});
