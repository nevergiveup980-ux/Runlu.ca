import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
const root=new URL("../",import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),"utf8");
const evidence=JSON.parse(read("docs/video-seo/vse-001a1-evidence.json"));
const provenance=JSON.parse(read("docs/video-seo/vse-003-date-evidence.json"));
const origin="https://runlu.ca/";
const release=read("music/videos/release.mjs");
const expectedPosters={
 "glass-throne-teaser":"../assets/books/the-glass-throne-teaser-poster.webp",
 "christmas-front":"media/christmas-2026/front-steps-poster.webp",
 "christmas-driveway":"media/christmas-2026/driveway-poster.webp",
 "one-trip-then-another":"../assets/video-seo/one-trip-then-another-poster.webp",
 "half-a-life-of-storms":"assets/video-seo/half-a-life-of-storms-poster.webp",
 "still-seasons-left-to-sow":"assets/video-seo/still-seasons-left-to-sow-poster.webp"
};
for(const page of new Set(evidence.videos.map(v=>v.page))){
 const html=read(page);
 const matches=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
 const objects=matches.flatMap(m=>{const d=JSON.parse(m[1]);return d["@graph"]||[d]}).filter(x=>x["@type"]==="VideoObject");
 const expected=evidence.videos.filter(v=>v.page===page);
 assert.equal(objects.length,expected.length,page);
 const players=[...html.matchAll(/<video\b[^>]*>[\s\S]*?<\/video>/g)].map(m=>m[0]);
 for(const v of expected){
  const o=objects.find(x=>x.contentUrl===v.contentUrl);
  assert.ok(o,v.video);
  for(const k of ["name","description","thumbnailUrl","uploadDate","contentUrl","duration"])assert.equal(o[k],v[k],v.video+":"+k);
  const dateProof=provenance.videos.find(x=>x.video===v.video);
  assert.ok(dateProof,v.video+": date provenance record");
  if(dateProof.verifiedFirstPublication){
   assert.equal(dateProof.verificationStatus,"verified-first-formal-runlu-website-publication");
   assert.match(o.uploadDate,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/);
   assert.equal(o.uploadDate,dateProof.verifiedFirstPublication);
   assert.ok(dateProof.productionDeploymentStatusSource&&dateProof.publishedSource&&dateProof.productionWorkflow);
  }else{
   // Only the exact unresolved historical field may survive. The independent
   // strict guard still fails for this field: this does not waive the warning.
   assert.equal(dateProof.verificationStatus,"unresolved-preserve-original-date");
   assert.equal(o.uploadDate,dateProof.originalDate);
   assert.match(o.uploadDate,/^\d{4}-\d{2}-\d{2}$/);
  }
  const thumbnail=new URL(o.thumbnailUrl);assert.equal(thumbnail.origin,"https://runlu.ca");
  const file=fs.readFileSync(new URL(thumbnail.pathname.slice(1),root));
  assert.equal(file.subarray(8,12).toString(),"WEBP");
  const p=players.filter(x=>x.includes('poster="'+expectedPosters[v.video]+'"'));
  assert.equal(p.length,1,v.video);
  if(v.video==="half-a-life-of-storms"){
   assert.ok(p[0].includes('id="mv-video"')); assert.ok(release.includes('video: "'+v.contentUrl+'"')); assert.ok(release.includes("video.src = release.video"));
  } else assert.ok(p[0].includes(v.contentUrl)||p[0].includes(v.contentUrl.replace(origin+"notes/","")),v.video);
  const proof=evidence.evidence.a2_media.find(x=>x.video===v.video);
  if(proof)assert.equal(crypto.createHash("sha256").update(file).digest("hex"),proof.poster_sha256);
 }
}
for(const page of ["notes/one-trip-then-another.html","music/videos/index.html"]){
 const v=evidence.videos.find(x=>x.page===page);
 assert.ok(read(page).includes('property="og:image" content="'+v.thumbnailUrl+'"'));
}
assert.equal(evidence.pending.length,0);
assert.equal(evidence.videos.length,6);
assert.equal(new Set(evidence.videos.map(v=>v.page)).size,4);
assert.equal(new Set(evidence.videos.map(v=>v.thumbnailUrl)).size,6);
assert.equal(new Set(evidence.videos.map(v=>v.contentUrl)).size,6);
console.log("VSE-001A2 PASS: 6 verified videos across 4 pages; unique thumbnails, player/schema/source parity and A2 poster hashes.");
