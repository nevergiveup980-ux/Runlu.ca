import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = p=>readFileSync(new URL('../'+p,import.meta.url));
const str=p=>read(p).toString('utf8');
const hash=x=>createHash('sha256').update(x).digest('hex');
const slug='the-snow-that-came-before-christmas';
const loc='notes/'+slug+'.html';
const page=str(loc),index=str('notes.html'),site=str('sitemap.xml'),manifest=JSON.parse(str('docs/christmas-2026-integrity.json'));
const once=(s,m)=>assert.equal(s.split(m).length-1,1,m);
for(const [lang,code] of Object.entries({en:'en',zh:'zh-CN',fr:'fr',es:'es'})){
 const sec=page.match(new RegExp('<section class="copy-'+lang+'" lang="'+code+'">[\\s\\S]*?</section>'))?.[0];
 assert.ok(sec,lang); assert.equal(hash(sec),manifest.sectionsSha256[lang],lang+' approved section changed');
 once(sec,'<h1>');once(sec,'class="poem"');assert.equal((sec.match(/<h2>/g)||[]).length,7);
 assert.equal((sec.match(/<br>/g)||[]).length,6);
 assert.ok(sec.includes('../notes.html#philosophy-in-everyday-life'));
 assert.ok(str('docs/christmas-2026-'+lang+'.txt').includes('@POEM@'));
}
for(const [f,digest] of Object.entries(manifest.mediaSha256)){
 assert.equal(hash(read('notes/media/christmas-2026/'+f)),digest,f);
 assert.ok(page.includes('media/christmas-2026/'+f));
}
assert.equal((page.match(/<video /g)||[]).length,2);
once(page,'src="media/christmas-2026/front-steps.mp4"');once(page,'src="media/christmas-2026/driveway.mp4"');
assert.ok(!page.includes('media/snow.mp4'));
once(page,'data-runlu-language-select');assert.ok(page.includes('runlu-language.js'));assert.ok(page.includes('philosophy-essay.css'));
once(index,'data-stories-category="philosophy-in-everyday-life" href="'+loc+'"');
once(site,'https://runlu.ca/'+loc);
for(let i=1;i<=12;i++)assert.ok(index.includes('PHILOSOPHY · '+String(i).padStart(2,'0')),i);
assert.ok(!page.includes('noindex'));
console.log('PASS: RC2 four-language article and poems, media hashes, category card, canonical sitemap, historical numbering, shared language controls.');
