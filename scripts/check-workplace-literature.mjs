import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const suffixes=['','-zh','-zh-Hant','-fr','-es'];
const langs=['en','zh','zh-Hant','fr','es'];
const read=p=>readFileSync(p,'utf8');
const sitemap=read('sitemap.xml'), notes=read('notes.html');
assert(notes.includes('href="workplace-literature.html"'));
for(const [i,s] of suffixes.entries()){
 for(const p of ['workplace-literature'+s+'.html','workplace-literature/rwl-001'+s+'.html']){
  const html=read(p);
  assert(html.includes('lang="'+langs[i]+'"'),p);
  assert(html.includes('rel="canonical" href="https://runlu.ca/'+p+'"'),p);
  assert(sitemap.includes('<loc>https://runlu.ca/'+p+'</loc>'),p);
  assert.equal((html.match(/rel="alternate"/g)||[]).length,5,p);
  assert(!/1994|2003|55岁|55歲|Calgary|Deerfoot|warehouse\.runlu|RC0726/i.test(html),p+' privacy');
  for(const match of html.matchAll(/href="([^"]+)"/g)){
    const href=match[1];
    if(/^(https?:|#)/.test(href))continue;
    assert(existsSync(resolve(dirname(p),href.split('#')[0])),p+' broken '+href);
  }
  if(p.includes('/rwl-001')){
    assert.equal((html.match(/<h2>/g)||[]).length,6,p);
    assert.equal((html.match(/<section><h2>[\s\S]*?<\/section>/g)||[]).length,6,p);
    assert(html.includes('class="rwl-poem"'),p);
  }
 }
}
console.log('RWL-001: five-language paths, canonical URLs, sitemap, local links, sections and limited privacy checks passed.');
