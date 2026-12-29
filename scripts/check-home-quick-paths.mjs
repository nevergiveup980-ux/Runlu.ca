import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const nav = html.match(/<nav\b[^>]*data-runlu-quick-paths[^>]*>([\s\S]*?)<\/nav>/)?.[1];
if (!nav) throw new Error('Homepage quick navigation is missing');
const expected = ['latest-reading', 'studio', 'view-preview', 'book-preview', 'digital-preview', 'contact'];
const anchors = [...nav.matchAll(/<a\b([^>]*)>/g)];
if (anchors.length !== expected.length) throw new Error(`Expected ${expected.length} quick links, found ${anchors.length}`);
for (const [index, match] of anchors.entries()) {
  const attrs = match[1];
  const target = expected[index];
  if (!attrs.includes(`href="#${target}"`)) throw new Error(`Quick link ${index + 1} must target #${target}`);
  if (!html.includes(`id="${target}"`) && !html.includes(`id='${target}'`)) throw new Error(`Missing homepage section #${target}`);
  for (const lang of ['en', 'zh', 'fr', 'es']) {
    if (!attrs.includes(`data-${lang}="`) || attrs.includes(`data-${lang}=""`)) throw new Error(`#${target} missing ${lang} label`);
  }
}
console.log('Homepage quick paths: six destinations and four-language labels verified.');

// Media navigation must remain discoverable for anonymous visitors through all three homepage surfaces.
const desktop = html.match(/<div class="nav-group" data-runlu-media-nav>[\s\S]*?<div class="nav-dropdown">([\s\S]*?)<\/div>/)?.[1];
const mobile = html.match(/<details class="rde-menu-group" data-runlu-media-nav>([\s\S]*?)<\/details>/)?.[1];
const directory = html.match(/<section class="home-directory-group" data-runlu-media-nav>([\s\S]*?)<\/section>/)?.[1];
const mediaPaths = ['watch/','documentaries/','music/','moments/','play/'];
for (const [name, block] of Object.entries({desktop,mobile,directory})) {
  if (!block) throw new Error(name+' missing dedicated media group');
  const links=[...block.matchAll(/<a\b([^>]*)>/g)].map(m=>m[1]);
  const paths=links.map(a=>a.match(/href="([^"]+)"/)?.[1]);
  const expected=name==='directory'?[...mediaPaths,'music/anthems/','music/christmas/']:mediaPaths;
  if (JSON.stringify(paths)!==JSON.stringify(expected)) throw new Error(name+' incorrect media order: '+paths);
  for (const attrs of links.slice(0,5)) {
    for (const lang of ['en','zh','fr','es']) if (!attrs.includes('data-'+lang+'="')) throw new Error(name+' missing '+lang);
    if (attrs.includes('hidden')||attrs.includes('display:none')) throw new Error(name+' public media link gated');
  }
  for (const p of mediaPaths) if (!fs.existsSync(new URL('../'+p+'index.html',import.meta.url))) throw new Error('Missing media destination '+p);
}
console.log('PASS: public VIDEO and DOCS first in desktop, mobile and homepage directory; gated direct music links retained.');
