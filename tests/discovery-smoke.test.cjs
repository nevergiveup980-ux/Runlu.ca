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
const expectedDirectory = ["read.html","book/","notes.html","short-fiction.html","poetry.html","workplace-literature.html","knowledge/","frontiers.html","everyday-research/","guanshi.html","health.html","wellness.html","chronicle.html","our-canadian-years.html","music/","moments/","play/","build.html","#studio","digital.html","lab.html","goods.html","gardens/#chat","gardens/#council","forum.html","about-runlu.html","timeline.html","#current","#contact"];
const directoryLinks = [...directory.matchAll(/<li><a\b[^>]*?\bhref="([^"]+)"([^>]*)>/g)];
assert.deepEqual(directoryLinks.map(m=>m[1]),expectedDirectory);
const priorityLinks = [...directory.matchAll(/<li><a\s+class="home-directory-priority"\s+href="([^"]+)"/g)].map(m=>m[1]);
assert.deepEqual(priorityLinks,['book/','digital.html']);
assert.equal((directory.match(/home-directory-priority/g)||[]).length,2);
for(const [,href,attrs] of directoryLinks){
  if(href.startsWith('#')) assert.ok(html.includes('id="'+href.slice(1)+'"'),href);
  else if (href==='gardens/#chat'||href==='gardens/#council') {
    const page=read('gardens/index.html');
    assert.ok(page.includes('id="'+href.split('#')[1]+'"'),href+' anchor');
    assert.ok(page.includes('href="#'+href.split('#')[1]+'"'),href+' switch');
    assert.ok(page.includes('connect-src \'none\''),'Local decisions only');
  } else assert.ok(fs.existsSync(path.join(root,href)),href);
  for(const lang of ['en','zh','fr','es']) assert.match(attrs,new RegExp('data-'+lang+'="[^"]+"'));
}
for(const [,attrs] of directory.matchAll(/<h3([^>]*)>/g)){
  for(const lang of ['en','zh','fr','es']) assert.match(attrs,new RegExp('data-'+lang+'="[^"]+"'));
}
assert.doesNotMatch(directory,/control\/|pulse\.runlu\.ca|warehouse-v8\/|<script|<iframe/);
assert.match(html,/runlu-home-directory\.css\?v=20261222-rde003c/);
const directoryCss=read('runlu-home-directory.css');
assert.match(directoryCss,/:focus-visible/);
assert.match(directoryCss,/max-width:760px/);
assert.match(directoryCss,/min-height:44px/);
console.log('RDE-001: six groups, 29 local destinations and four-language labels verified');

/* RDE-001B mobile menu: all original links, mirrored groups, private shortcuts. */
const mobile = html.match(/<nav id="mobileMenu"[\s\S]*?<\/nav>/)?.[0];
assert.ok(mobile);
const mobileGroups = [...mobile.matchAll(/<details class="rde-menu-group">([\s\S]*?)<\/details>/g)];
assert.equal(mobileGroups.length,6);
const mobilePublicLinks = mobileGroups.flatMap(m=>[...m[1].matchAll(/<a href="([^"]+)"/g)].map(a=>a[1]));
assert.deepEqual(mobilePublicLinks.filter(h=>expectedDirectory.includes(h)),expectedDirectory);
for (const href of ['#top','#studio','#current','#about','account.html']) assert.ok(mobile.includes('href="'+href+'"'),href);
const admin=mobile.match(/<div class="rde-menu-admin"[\s\S]*?<\/div>/)?.[0];
assert.ok(admin);
for(const href of ['https://pulse.runlu.ca/','control/']){
  assert.equal([...admin.matchAll(/href="([^"]+)"/g)].filter(m=>m[1]===href).length,1);
  assert.ok(html.slice(html.indexOf('<footer class="site-footer">')).includes('href="'+href+'"'));
}
for(const m of mobile.matchAll(/<(?:a|summary|h2|p)\b([^>]*)>/g)){
  for(const lang of ['en','zh','fr','es']) assert.match(m[1],new RegExp('data-'+lang+'="[^"]+"'));
}
assert.match(mobile,/data-everyday-research/);
assert.doesNotMatch(admin,/<iframe|<script|data-token|data-key/);
console.log('RDE-001B mobile menu: six mirrored groups, retained shortcuts and separate private entry points verified');

/* RDE-003A: exact desktop hierarchy and cross-surface labels. */
const desktop=html.match(/<nav class="desktop-nav desktop-nav-v2"[\s\S]*?<\/nav>/)?.[0];
assert.ok(desktop);
const desktopGroups=[...desktop.matchAll(/<div class="nav-dropdown(?: nav-dropdown-right)?">([\s\S]*?)<\/div>/g)];
assert.equal(desktopGroups.length,4);
const expectedDesktop=[["read.html","book/","notes.html","short-fiction.html","poetry.html","workplace-literature.html","chronicle.html","our-canadian-years.html"],["knowledge/","frontiers.html","everyday-research/","guanshi.html","health.html","wellness.html","music/","moments/","play/"],["build.html","#studio","digital.html","lab.html","goods.html"],["gardens/#chat","gardens/#council","forum.html","about-runlu.html","timeline.html","#current","#contact","account.html"]];
const actualDesktop=desktopGroups.map(m=>[...m[1].matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(a=>a[1]));
assert.deepEqual(actualDesktop,expectedDesktop);
const labelsFor = block => new Map([...block.matchAll(/<a\b([^>]*href="[^"]+"[^>]*)>/g)].map(([,attrs])=>[attrs.match(/href="([^"]+)"/)[1],['en','zh','fr','es'].map(l=>attrs.match(new RegExp('data-'+l+'="([^"]+)"'))?.[1])]));
const desktopLabels=labelsFor(desktop),mobileLabels=labelsFor(mobile),directoryLabels=labelsFor(directory);
for(const href of expectedDirectory){
  assert.deepEqual(mobileLabels.get(href),directoryLabels.get(href),href+' mobile label');
  assert.deepEqual(desktopLabels.get(href),directoryLabels.get(href),href+' desktop label');
}
console.log('RDE-003A: exact desktop placement and consistent four-language public labels verified');

/* RDE-003D: preserve visible shortcuts and language-aware independent editions. */
const quickCss=read('runlu-quick-paths.css');
assert.match(quickCss,/flex-wrap:wrap/);
assert.match(quickCss,/@media\(max-width:760px\)[^\n]+min-height:44px/);
assert.match(html,/runlu-quick-paths\.css\?v=20261222-rde003d/);
for(const [page,count] of [['index.html',3],['read.html',1]]){
  const pageHtml=read(page);
  assert.equal((pageHtml.match(/href="workplace-literature\.html" data-workplace-literature/g)||[]).length,count);
  assert.ok(pageHtml.indexOf('workplace-literature-language.js')>pageHtml.indexOf('runlu-language.js'));
}
const routeScript=read('workplace-literature-language.js');
const vm=require('node:vm');
const routeAnchors=Array.from({length:4},()=>({href:''}));
let onLanguageChange;
vm.runInNewContext(routeScript,{
  document:{querySelectorAll(selector){assert.equal(selector,'[data-workplace-literature]');return routeAnchors;}},
  window:{RUNLULanguage:{get:()=> 'zh'},addEventListener(name,cb){assert.equal(name,'runlu:languagechange');onLanguageChange=cb;}}
});
assert.ok(routeAnchors.every(a=>a.href==='workplace-literature-zh.html'));
for(const lang of ['en','fr','es','zh']){
  onLanguageChange({detail:{language:lang}});
  const expected='workplace-literature'+(lang==='en'?'':'-'+lang)+'.html';
  assert.ok(fs.existsSync(path.join(root,expected)));
  assert.ok(routeAnchors.every(a=>a.href===expected));
}
console.log('RDE-003D: mobile touch size and independent edition language routes verified');
