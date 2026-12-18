import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const suffixes=['','-zh','-zh-Hant','-fr','-es'];
const langs=['en','zh','zh-Hant','fr','es'];
const read=p=>readFileSync(p,'utf8');
const sitemap=read('sitemap.xml'), notes=read('notes.html');
const catalog=JSON.parse(read('workplace-literature/catalog.json'));
const articles=catalog.articles.filter(a=>a.status!=='draft');
assert(notes.includes('href="workplace-literature.html"'));
for(const a of articles){
 const cover=readFileSync('workplace-literature/'+a.slug+'-cover.webp');
 assert(cover.length>0 && cover.length<250000,a.id+' cover byte budget');
 assert.equal(cover.subarray(0,4).toString(),'RIFF');
 assert.equal(cover.subarray(8,12).toString(),'WEBP');
}
for(const [i,s] of suffixes.entries()){
 for(const p of ['workplace-literature'+s+'.html',...articles.map(a=>'workplace-literature/'+a.slug+s+'.html')]){
  const html=read(p);
  assert(html.includes('lang="'+langs[i]+'"'),p);
  assert(html.includes('rel="canonical" href="https://runlu.ca/'+p+'"'),p);
  assert(sitemap.includes('<loc>https://runlu.ca/'+p+'</loc>'),p);
  assert.equal((html.match(/rel="alternate"/g)||[]).length,5,p);
  assert(!/(?:19|20)\d{2}|\b\d{1,3}\s*(?:years? old|ans\b|años\b)|\d{1,3}\s*(?:岁|歲)|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(html),p+' potential identifying detail');
  for(const match of html.matchAll(/href="([^"]+)"/g)){
    const href=match[1];
    if(/^(https?:|#)/.test(href))continue;
    assert(existsSync(resolve(dirname(p),href.split('#')[0])),p+' broken '+href);
  }
  const slug=p.match(/\/(rwl-\d{3})/);
  if(slug){
    assert.equal((html.match(/<h2>/g)||[]).length,6,p);
    const sections=html.match(/<section><h2>[\s\S]*?<\/section>/g)||[];
    assert.equal(sections.length,6,p);
    assert(sections.every(x=>(x.match(/<p>/g)||[]).length===2),p+' paragraph count');
    assert(html.includes('class="rwl-poem"'),p);
    const coverTag=html.match(/<img class="rwl-cover"[^>]*>/g)||[];
    assert.equal(coverTag.length,1,p+' cover');
    assert(coverTag[0].includes('src="'+slug[1]+'-cover.webp"')&&coverTag[0].includes('width="1440" height="960"')&&/alt="[^"]+"/.test(coverTag[0]),p+' cover attributes');
    assert(html.includes('property="og:image" content="https://runlu.ca/workplace-literature/'+slug[1]+'-cover.webp"'),p+' OG cover');
  }
 }
}
console.log('Workplace articles: all published/candidate editions, sections, privacy scan, sitemap, links and cover checks passed.');
