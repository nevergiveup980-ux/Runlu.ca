// Run with: node tests/discovery-smoke.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const js = read('runlu-discovery.js');
const css = read('runlu-discovery.css');
assert.match(html, /id="runluDiscoveryGrid"/);
assert.match(html, /runlu-discovery\.css\?v=20261024/);
assert.match(html, /runlu-discovery\.js\?v=20261024/);
for (const language of ['en', 'zh', 'fr', 'es']) {
  assert.match(html, new RegExp('data-' + language + '='));
  assert.match(js, new RegExp('\\b' + language + ':'));
}
for (const href of ['book/', 'frontiers.html', 'digital.html']) {
  assert.ok(js.includes("href:'" + href + "'"), href);
  assert.ok(fs.existsSync(path.join(root, href)), 'missing local destination: ' + href);
}
assert.doesNotMatch(js, /\bfetch\s*\(|sendBeacon|document\.cookie|localStorage/);
assert.match(js, /MutationObserver/);
assert.match(css, /:focus-visible/);
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /max-width:760px/);
console.log('RUNLU Discovery smoke checks passed');

/* RDE-001 public directory: stable paths, complete labels and preserved homepage. */
const directory = html.match(/<section class="runlu-home-directory"[\s\S]*?(?=    <nav class="runlu-quick-paths")/)?.[0];
assert.ok(directory, 'public directory before quick paths');
assert.equal((directory.match(/class="home-directory-group"/g)||[]).length, 6);
const expectedDirectory = ["book/","notes.html","short-fiction.html","poetry.html","workplace-literature.html","knowledge/","frontiers.html","everyday-research/","guanshi.html","health.html","wellness.html","chronicle.html","our-canadian-years.html","music/","play/","digital.html","build.html","lab.html","goods.html","forum.html","about-runlu.html","timeline.html","#contact"];
const directoryLinks = [...directory.matchAll(/<li><a href="([^"]+)"([^>]*)>/g)];
assert.deepEqual(directoryLinks.map(m=>m[1]),expectedDirectory);
for(const [,href,attrs] of directoryLinks){
  if(href.startsWith('#')) assert.ok(html.includes('id="'+href.slice(1)+'"'),href);
  else assert.ok(fs.existsSync(path.join(root,href)),href);
  for(const lang of ['en','zh','fr','es']) assert.match(attrs,new RegExp('data-'+lang+'="[^"]+"'));
}
for(const [,attrs] of directory.matchAll(/<h3([^>]*)>/g)){
  for(const lang of ['en','zh','fr','es']) assert.match(attrs,new RegExp('data-'+lang+'="[^"]+"'));
}
assert.doesNotMatch(directory,/control\/|pulse\.runlu\.ca|warehouse-v8\/|<script|<iframe/);
assert.match(html,/runlu-home-directory\.css\?v=20261221-rde001/);
const directoryCss=read('runlu-home-directory.css');
assert.match(directoryCss,/:focus-visible/);
assert.match(directoryCss,/max-width:760px/);
assert.match(directoryCss,/min-height:44px/);
console.log('RDE-001: six groups, 23 local destinations and four-language labels verified');
