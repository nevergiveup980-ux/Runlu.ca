import assert from "node:assert/strict";
import fs from "node:fs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
const evidence=JSON.parse(read("docs/video-seo/vse-001a1-evidence.json"));
const origin="https://runlu.ca/";
for(const page of new Set(evidence.videos.map(v=>v.page))){
 const html=read(page);
 const matches=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
 const objects=matches.flatMap(m=>{const d=JSON.parse(m[1]);return d["@graph"]||[d]}).filter(x=>x["@type"]==="VideoObject");
 const expected=evidence.videos.filter(v=>v.page===page);
 assert.equal(objects.length,expected.length,page);
 for(const v of expected){
  const o=objects.find(x=>x.contentUrl===v.contentUrl);
  assert.ok(o,v.video);for(const k of ["name","description","thumbnailUrl","uploadDate","contentUrl"])assert.equal(o[k],v[k],k);
  assert.equal(o.duration,v.duration);
  const thumbnail=new URL(o.thumbnailUrl);assert.equal(thumbnail.origin,"https://runlu.ca");
  assert.ok(fs.statSync(new URL("../"+thumbnail.pathname.slice(1),import.meta.url)).size>0,thumbnail.pathname);
  assert.ok(html.includes('poster="'+(page.startsWith("book/")?"../assets/books/the-glass-throne-teaser-poster.webp":o.thumbnailUrl.replace(origin+"notes/",""))+'"'),v.video);
  assert.ok(html.includes(v.contentUrl)||html.includes(v.contentUrl.replace(origin+"notes/","")));
 }
}
assert.ok(read("notes/one-trip-then-another.html").includes('property="og:image" content="https://runlu.ca/runlu-hero.png"'));
assert.ok(!read("notes/one-trip-then-another.html").includes("VideoObject"),"unverified video must not advertise incomplete schema");
assert.equal(evidence.pending.length,3);
assert.equal(new Set(evidence.videos.map(v=>v.thumbnailUrl)).size,3);
console.log("VSE-001A1 PASS: 3 verified videos, unique thumbnails, schema and source consistency. 3 pending assets deliberately excluded.");
