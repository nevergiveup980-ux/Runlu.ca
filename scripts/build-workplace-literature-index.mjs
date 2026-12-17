import fs from 'node:fs';
const catalog=JSON.parse(fs.readFileSync('workplace-literature/catalog.json','utf8'));
const langs=['en','zh','zh-Hant','fr','es'];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const suffix=l=>l==='en'?'':'-'+l;
const ids=new Set();
for(const a of catalog.articles){
 if(!/^RWL-\d{3}$/.test(a.id)||a.slug!==a.id.toLowerCase()||ids.has(a.id))throw Error('Invalid or duplicate ID: '+a.id);
 ids.add(a.id);
 if(!['published','publication-candidate','draft'].includes(a.status))throw Error('Invalid status: '+a.id);
 if(a.status==='draft')continue;
 for(const l of langs)if(!a.titles[l]?.trim()||!fs.existsSync('workplace-literature/'+a.slug+suffix(l)+'.html'))throw Error('Incomplete edition: '+a.id+' '+l);
}
for(const l of langs){
 const p='workplace-literature'+suffix(l)+'.html';
 const src=fs.readFileSync(p,'utf8');
 const cards=catalog.articles.filter(a=>a.status==='published'||a.status==='publication-candidate').sort((a,b)=>b.id.localeCompare(a.id)).map(a=>'<a class="rwl-card" href="workplace-literature/'+a.slug+suffix(l)+'.html"><p class="rwl-kicker">'+a.id+'</p><h2>'+escape(a.titles[l])+'</h2></a>').join('');
 const pattern=/(<section aria-label="[^"]+">)[\s\S]*?(<\/section>)/;
 if(!pattern.test(src))throw Error('Missing archive region: '+p);
 const next=src.replace(pattern,(_,open,close)=>open+cards+close);
 if(process.argv.includes('--check')){if(src!==next)throw Error('Stale archive: '+p);}
 else fs.writeFileSync(p,next);
}
console.log('Workplace archive: all five static indexes consistent with catalog.');
