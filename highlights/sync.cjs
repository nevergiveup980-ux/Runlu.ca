// Accept one explicitly public milestone from a release job via stdin.
// No project logs, private workspaces, credentials or network access.
const fs=require('node:fs');
const file=require.resolve('./public.json');
const verify=require('./check.cjs');
function update(rows,e){
  if(!e || e.publicApproved!==true)throw Error('Public approval required');
  const {publicApproved,...item}=e;
  const prior=rows.find(r=>r.id===item.id);
  if(item.stage==='withdrawn'){
    if(!prior||Object.keys(item).length!==2)throw Error('Supply only existing id and withdrawn stage');
    return rows.filter(r=>r!==prior);
  }
  if(prior && item.date<prior.date)throw Error('Stale milestone');
  const next=prior?rows.map(r=>r===prior?item:r):rows.concat(item);
  verify(next);
  return next;
}
if(require.main===module){
  const next=update(require(file),JSON.parse(fs.readFileSync(0,'utf8')));
  verify(next);
  const tmp=file+'.'+process.pid+'.tmp';
  fs.writeFileSync(tmp,'[\n  '+next.map(r=>JSON.stringify(r)).join(',\n  ')+'\n]\n',{flag:'wx'});
  fs.renameSync(tmp,file);
}
module.exports=update;
