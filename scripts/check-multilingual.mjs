import '../flooring-demo/language.js';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
// Product builds, diagnostics, redirects, archived prototypes, and standalone
// legal/privacy policies are applications/support pages rather than editorial
// site pages. They own their localization and must not be made to load the
// public website's language switcher.
const excludedPrefixes = ['flooring/','flooring-u2-lab/','flooring-u3-preview/','knowledge/preview/'];
const excluded = new Set([
  // Standalone four-language board game; validated by PICK & PINCH game and i18n checks.
  'play/pick-pinch/index.html',
  'health-view-006-humid-heat.html',
  'health-view-007-staree-statins.html',
  'health-view-008-after-weight-loss.html',
  'view-011-model-hardware-standard.html',
  'view-012-ordinary-people-build-tools.html',
  'control/index.html',
  'engineering-reliability.html',
  'field-calculator-v15.html',
  'field-calculator.html',
  'field-calculator-support.html',
  'field-calculator-privacy.html',
  'roll-length.html',
  'runlu-ledger-privacy.html',
  'warehouse-privacy.html',
  // Standalone app policy/support pages and a separate book microsite own their locale UI.
  'invest/privacy.html',
  'invest/support.html',
  'truth-and-lies.html',
  // Standalone music prototype does not use the public site's locale selector.
  'music-living-visuals-test.html'
]);
const pages = [];
const languageScript = fs.readFileSync(path.join(root, 'runlu-language.js'), 'utf8');
function catalogKeys(language) {
  const start=languageScript.indexOf(`${language}:{`);
  const end=language==='fr'?languageScript.indexOf('    es:{',start):languageScript.indexOf('\n    }\n  };',start);
  const section=languageScript.slice(start,end);
  return new Set([...section.matchAll(/'((?:\\'|[^'])*)'\s*:/g)].map(match=>match[1].replaceAll("\\'", "'")));
}
const catalogs={fr:catalogKeys('fr'),es:catalogKeys('es')};

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'research') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) pages.push(full);
  }
}

walk(root);
const failures = [];
for (const file of pages) {
  const rel = path.relative(root, file);
  if (excluded.has(rel) || excludedPrefixes.some(prefix => rel.startsWith(prefix))) continue;
  // DOC-001I uses the independently accepted five-language radio/CSS interface.
  // It interoperates through the website's same locale key and preserves an explicit Hant flag.
  if (['documentaries/index.html','watch/dongying-bird-waves-en.html','watch/dongying-bird-waves-zh.html'].includes(rel)) {
    const edition=fs.readFileSync(file,'utf8');
    const locales=['zh-Hans','zh-Hant','en','fr','es'];
    for (const [i,locale] of locales.entries()) {
      if (!edition.includes(`id="lang${i}" value="${locale}"`)) failures.push(`${rel}: missing radio ${locale}`);
    }
    const translations=[...edition.matchAll(/<span class="t l(\d)" lang="([^"]+)">([\s\S]*?)<\/span>/g)];
    if (!translations.length || translations.length%5) failures.push(`${rel}: incomplete five-language groups`);
    for (const [i,m] of translations.entries()) if (+m[1]!==i%5 || m[2]!==locales[i%5] || !m[3].trim()) failures.push(`${rel}: missing or invalid translation at ${i+1}`);
    if (!edition.includes('docs.js" defer') || !edition.includes('docs.css"')) failures.push(`${rel}: missing DOCS locale assets`);
    const driver=fs.readFileSync(path.join(root,'documentaries/docs.js'),'utf8');
    if (!driver.includes('runlu_site_language') || !driver.includes('runlu_docs_language_hant')) failures.push(`${rel}: missing shared locale interoperability`);
    continue;
  }
  if (rel === 'flooring-demo/index.html') {
    const edition = fs.readFileSync(file, 'utf8');
    const {locales, words} = globalThis.FlooringDemoLanguage;
    const selector = edition.match(/<select id="language">([\s\S]*?)<\/select>/)?.[1] || '';
    for (const locale of ['en', 'zh', 'zh-Hant', 'fr', 'es']) {
      if (!locales.includes(locale) || !selector.includes(`value="${locale}"`)) failures.push(`${rel}: missing demo language ${locale}`);
    }
    for (const [key, row] of Object.entries(words)) {
      if (row.length !== locales.length || row.some(value => !value.trim())) failures.push(`${rel}: incomplete demo translations for ${key}`);
    }
    for (const [, key] of edition.matchAll(/data-text="([^"]+)"/g)) {
      if (!Object.hasOwn(words, key)) failures.push(`${rel}: missing demo translation key ${key}`);
    }
    if (!edition.includes('src="./language.js"')) failures.push(`${rel}: standalone language catalog is not loaded`);
    continue;
  }
  // RSF-005 owns five independent reading editions.
  const fiction005 = rel.match(/^short-fiction\/the-last-key(?:\.(zh|zh-Hant|fr|es))?\.html$/);
  if (fiction005) {
    const edition = fs.readFileSync(file, 'utf8');
    const locale = fiction005[1] === 'zh' ? 'zh-CN' : (fiction005[1] || 'en');
    const variants = [['en',''],['zh-CN','.zh'],['zh-Hant','.zh-Hant'],['fr','.fr'],['es','.es']];
    const navs = [...edition.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)].map(m => m[1]);
    const self = 'https://runlu.ca/' + rel;
    if (!edition.includes('<html lang="' + locale + '">')) failures.push(rel + ': wrong language');
    if (!edition.includes('content="index,follow" name="robots"')) failures.push(rel + ': missing indexable robots');
    if (!edition.includes('rel="canonical" href="' + self + '"')) failures.push(rel + ': wrong canonical');
    if (navs.length !== 2) failures.push(rel + ': missing edition navigation');
    for (const [lang,suffix] of variants) {
      const target = 'the-last-key' + suffix + '.html';
      if (!fs.existsSync(path.join(root,'short-fiction',target))) failures.push(rel + ': missing edition ' + target);
      if (!edition.includes('rel="alternate" hreflang="' + lang + '" href="https://runlu.ca/short-fiction/' + target + '"')) failures.push(rel + ': missing alternate ' + lang);
      for (const nav of navs) {
        const tags = [...nav.matchAll(/<a\b[^>]*>/g)].map(m=>m[0]).filter(tag=>tag.includes('href="' + target + '"') && tag.includes('hreflang="' + lang + '"'));
        if (tags.length !== 1 || tags[0].includes('aria-current="page"') !== (lang === locale)) failures.push(rel + ': incorrect edition link ' + lang);
      }
    }
    for (let i=1;i<=8;i++) {
      if (!edition.includes('<section id="s' + i + '">') || !edition.includes('href="#s' + i + '"')) failures.push(rel + ': missing section or contents link ' + i);
    }
    if ((edition.match(/<section id="s\d+">/g)||[]).length !== 8) failures.push(rel + ': expected eight sections');
    if (!edition.includes('JOHN ZHANG') || !edition.includes('RUNLU PUBLISHING')) failures.push(rel + ': missing attribution');
    if ((edition.match(/href="\.\.\/short-fiction\.html"/g)||[]).length !== 2) failures.push(rel + ': missing shelf returns');
    if (!fs.existsSync(path.join(root,'short-fiction','the-last-key.jpg'))) failures.push(rel + ': missing cover');
    continue;
  }
  // RSF-004 owns five independent reading editions.
  const fiction004 = rel.match(/^short-fiction\/if-it-hadnt-rained-that-day(?:\.(zh|zh-Hant|fr|es))?\.html$/);
  if (fiction004) {
    const edition = fs.readFileSync(file, 'utf8');
    const stem = 'if-it-hadnt-rained-that-day';
    const variants = [['en',''],['zh-CN','.zh'],['zh-Hant','.zh-Hant'],['fr','.fr'],['es','.es']];
    const locale = fiction004[1] === 'zh' ? 'zh-CN' : (fiction004[1] || 'en');
    const nav = edition.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    const article = edition.match(/<article>([\s\S]*?)<\/article>/)?.[1] || '';
    if (!edition.includes('<html lang="' + locale + '">')) failures.push(rel + ': wrong document language');
    if (!edition.includes('name="robots" content="index,follow"')) failures.push(rel + ': published edition must be indexable');
    for (const [lang,suffix] of variants) {
      const target = stem + suffix + '.html';
      if (!fs.existsSync(path.join(root,'short-fiction',target))) failures.push(rel + ': missing edition ' + target);
      const expected = 'href="' + target + '" hreflang="' + lang + '"' + (lang === locale ? ' aria-current="page"' : '');
      if (!nav.includes(expected + '>')) failures.push(rel + ': invalid edition navigation ' + lang);
    }
    if ((nav.match(/aria-current="page"/g)||[]).length !== 1) failures.push(rel + ': expected one active edition');
    if ((article.match(/<h2 id="chapter-\d+">/g)||[]).length !== 8) failures.push(rel + ': expected eight chapters');
    for (let i=1;i<=8;i++) {
      if (!article.includes('<h2 id="chapter-' + i + '">') || !edition.includes('href="#chapter-' + i + '"')) failures.push(rel + ': missing chapter or contents link ' + i);
    }
    if (!article.includes('JOHN ZHANG') || !article.includes('RUNLU PUBLISHING')) failures.push(rel + ': missing author or publisher');
    if ((edition.match(/href="\.\.\/short-fiction\.html"/g)||[]).length !== 2) failures.push(rel + ': missing shelf return links');
    continue;
  }
  // Workplace Literature uses complete independent editions, including Traditional Chinese.
  const workplace = rel.match(/^(workplace-literature(?:\/rwl-\d{3})?)(?:-(zh-Hant|zh|fr|es))?\.html$/);
  if (workplace) {
    const [, stem, locale = 'en'] = workplace;
    const edition = fs.readFileSync(file, 'utf8');
    const nav = edition.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    if (!edition.includes('<html lang="' + locale + '">')) failures.push(rel + ': incorrect document language');
    for (const lang of ['en','zh','zh-Hant','fr','es']) {
      const target = stem + (lang === 'en' ? '' : '-' + lang) + '.html';
      const filename = path.basename(target);
      if (!fs.existsSync(path.join(root,target))) failures.push(rel + ': missing edition ' + target);
      if (!edition.includes('rel="alternate" hreflang="' + lang + '" href="https://runlu.ca/' + target + '"')) failures.push(rel + ': missing alternate ' + lang);
      const links = [...nav.matchAll(/<a\b[^>]*>/g)].map(m=>m[0]).filter(tag=>tag.includes('hreflang="' + lang + '"') && tag.includes('href="' + filename + '"'));
      if (links.length !== 1 || links[0]?.includes('aria-current="page"') !== (lang === locale)) failures.push(rel + ': incorrect edition link ' + lang);
    }
    if ((nav.match(/aria-current="page"/g)||[]).length !== 1) failures.push(rel + ': expected one active edition');
    if (!edition.includes('rel="canonical" href="https://runlu.ca/' + rel + '"')) failures.push(rel + ': missing self canonical');
    if (/noindex/i.test(edition)) failures.push(rel + ': edition must be indexable');
    continue;
  }
  // Research serves complete, independently indexable language editions.
  const research = rel.match(/^everyday-research\/(index|er-00[12345])(?:-(zh-hant|zh|fr|es))?\.html$/);
  if (research) {
    const [, page, slug = 'en'] = research;
    const locale = slug === 'zh-hant' ? 'zh-Hant' : slug;
    const edition = fs.readFileSync(file, 'utf8');
    const nav = edition.match(/<nav class="research-languages"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    if (!edition.includes(`<html lang="${locale === 'zh' ? 'zh-CN' : locale}">`)) failures.push(`${rel}: incorrect document language`);
    const languages = ['en', 'zh', 'fr', 'es', 'x-default'];
    if (page === 'index' || page === 'er-005') languages.push('zh-Hant');
    for (const lang of languages) {
      const route = lang === 'en' || lang === 'x-default'
        ? (page === 'index' ? '' : `${page}.html`)
        : `${page}-${lang.toLowerCase()}.html`;
      const url = `https://runlu.ca/everyday-research/${route}`;
      if (!fs.existsSync(path.join(root, 'everyday-research', route || 'index.html'))) failures.push(`${rel}: missing edition ${url}`);
      if (!edition.includes(`rel="alternate" hreflang="${lang}" href="${url}"`)) failures.push(`${rel}: missing alternate ${lang}`);
      if (lang !== 'x-default') {
        const current = lang === locale ? ' aria-current="page"' : '';
        if (!nav.includes(`hreflang="${lang}" href="./${route}"${current}>`)) failures.push(`${rel}: invalid navigation for ${lang}`);
      }
      if (lang === locale && !edition.includes(`rel="canonical" href="${url}"`)) failures.push(`${rel}: missing self canonical`);
    }
    continue;
  }
  // Season 2–4 Chinese masters may initially precede translations. Once all
  // editions exist, validate the actual route-switching navigation instead.
  if (/^wellness-season-(?:02|03|04)-\d{2}\.html$/.test(rel)) {
    const edition = fs.readFileSync(file, 'utf8');
    if (!/<html lang="zh(?:-Hans|-CN)?"/.test(edition)) failures.push(`${rel}: expected Chinese master language`);
    const base = rel.replace(/\.html$/, '');
    const counterparts = ['-en', '-fr', '-es'].map(suffix => base + suffix + '.html');
    if (counterparts.every(target => fs.existsSync(path.join(root, target)))) {
      for (const [lang, suffix] of [['zh-Hans',''],['en','-en'],['fr','-fr'],['es','-es']]) {
        const target = base + suffix + '.html';
        if (!edition.includes(`hreflang="${lang}" href="https://runlu.ca/${target}"`)) failures.push(`${rel}: missing alternate ${target}`);
        const selfEdition = target === rel;
        const navStart = edition.indexOf('<nav class="languages"');
        const navEnd = navStart < 0 ? -1 : edition.indexOf('</nav>', navStart);
        const nav = navEnd < 0 ? '' : edition.slice(navStart, navEnd + 6);
        const hasLink = edition.includes(`href="${target}"`);
        const hasCurrent = edition.includes('aria-current="page"');
        if (selfEdition ? !(hasLink || hasCurrent) : !hasLink) failures.push(`${rel}: missing language navigation ${target}`);
      }
      if (!edition.includes(`rel="canonical" href="https://runlu.ca/${rel}"`)) failures.push(`${rel}: missing self canonical`);
    } else {
      if (!edition.includes('aria-label="语言版本 / Language editions"')) failures.push(`${rel}: missing edition navigation`);
      if (!edition.includes('coming later')) failures.push(`${rel}: missing translation-pending notice`);
    }
    continue;
  }
  // Season 2–4 translated editions use independent language pages, not the
  // shared in-page language switcher. Validate actual edition links instead.
  if (/^wellness-season-(?:02|03|04)-\d{2}-(?:en|fr|es)\.html$/.test(rel)) {
    const edition = fs.readFileSync(file, 'utf8');
    const base = rel.replace(/-(?:en|fr|es)\.html$/, '');
    const language = rel.match(/-(en|fr|es)\.html$/)?.[1];
    if (!edition.includes(`<html lang="${language}"`)) failures.push(`${rel}: incorrect document language`);
    for (const [lang, suffix] of [['zh-Hans',''],['en','-en'],['fr','-fr'],['es','-es']]) {
      const target = base + suffix + '.html';
      if (!fs.existsSync(path.join(root, target))) failures.push(`${rel}: missing edition ${target}`);
      if (!edition.includes(`hreflang="${lang}" href="https://runlu.ca/${target}"`)) failures.push(`${rel}: missing alternate ${target}`);
      const selfEdition = target === rel;
        const navStart = edition.indexOf('<nav class="languages"');
        const navEnd = navStart < 0 ? -1 : edition.indexOf('</nav>', navStart);
        const nav = navEnd < 0 ? '' : edition.slice(navStart, navEnd + 6);
        const hasLink = edition.includes(`href="${target}"`);
        const hasCurrent = edition.includes('aria-current="page"');
        if (selfEdition ? !(hasLink || hasCurrent) : !hasLink) failures.push(`${rel}: missing language navigation ${target}`);
    }
    if (!edition.includes(`rel="canonical" href="https://runlu.ca/${rel}"`)) failures.push(`${rel}: missing self canonical`);
    continue;
  }
  // The Wellness Twelve articles are four separate, canonical language editions.
  // They do not use in-page translation; validate their linked counterparts instead
  // of incorrectly requiring the shared in-page language selector/script.
  if (/^wellness-twelve-\d{2}(?:-[a-z-]+)?(?:-(?:en|fr|es))?\.html$/.test(rel)) {
    const edition = fs.readFileSync(file, 'utf8');
    const base = rel.replace(/-(?:en|fr|es)\.html$/, '.html').replace(/\.html$/, '');
    for (const [lang, suffix] of [['zh-Hans',''],['en','-en'],['fr','-fr'],['es','-es']]) {
      const target = base + suffix + '.html';
      if (!fs.existsSync(path.join(root, target))) failures.push(`${rel}: missing edition ${target}`);
      const expected = `hreflang="${lang}" href="https://runlu.ca/${target}"`;
      if (!edition.includes(expected)) failures.push(`${rel}: missing alternate ${expected}`);
    }
    const canonical = `href="https://runlu.ca/${rel}"`;
    if (!edition.includes(`rel="canonical" ${canonical}`)) failures.push(`${rel}: missing self canonical`);
    continue;
  }
  // Chronicle Twilight uses separate language editions with a route-switching selector.
  // Preserve the edition-specific navigation; verify all four targets instead.
  if (/^chronicle\/twilight-crescent-moon-2026(?:-(?:en|fr|es))?\.html$/.test(rel)) {
    const edition = fs.readFileSync(file, 'utf8');
    for (const suffix of ['', '-en', '-fr', '-es']) {
      const target = 'chronicle/twilight-crescent-moon-2026' + suffix + '.html';
      if (!fs.existsSync(path.join(root, target))) failures.push(`${rel}: missing edition ${target}`);
      if (!edition.includes('twilight-crescent-moon-2026' + suffix + '.html')) failures.push(`${rel}: missing language navigation ${target}`);
    }
    if (!edition.includes(`rel="canonical" href="https://runlu.ca/${rel}"`)) failures.push(`${rel}: missing self canonical`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  // RK-0020 THINK-5 is a self-contained, session-only five-language workspace.
  // Validate the native radio/CSS interface and isolated data flow rather than
  // requiring the shared four-language script (which would violate its CSP).
  if (rel === 'knowledge/tools/think5.html') {
    const locales = [['zh','zh-Hans'],['tw','zh-Hant'],['en','en'],['fr','fr'],['es','es']];
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    if (ids.length !== new Set(ids).size) failures.push(rel + ': duplicate IDs');
    for (const [key,lang] of locales) {
      const input = [...html.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]).filter(t=>t.includes('id="choose-'+key+'"'));
      if (input.length !== 1 || !['type="radio"','name="locale"','value="'+key+'"','aria-label="'].every(t=>input[0].includes(t)) || /\bdisabled\b/.test(input[0])) failures.push(rel + ': invalid language radio '+key);
      const label = html.match(new RegExp('<label for="choose-'+key+'" lang="'+lang+'">([^<]+)</label>'))?.[1];
      if (!label?.trim()) failures.push(rel + ': missing locale label '+key);
      const panel = html.indexOf('<section class="language" id="lang-'+key+'" lang="'+lang+'">');
      const next = html.indexOf('<section class="language" id="lang-', panel+1);
      const end = next === -1 ? html.indexOf('<script>',panel) : next;
      const copy = panel >= 0 ? html.slice(panel,end) : '';
      if (panel < 0 || !copy.includes('<main id="'+key+'-enhanced"') || !copy.includes('<main id="'+key+'-fallback"')) failures.push(rel + ': incomplete language panel '+key);
      for (let i=1;i<=3;i++) {
        if (!copy.includes('id="'+key+'-p'+i+'"') || !copy.includes('id="'+key+'-fb'+i+'"')) failures.push(rel + ': missing tool '+i+' in '+key);
      }
      if (!copy.includes('href="../?lang='+(key==='tw'?'zh':key)+'"')) failures.push(rel + ': missing return link '+key);
      if (!html.includes('#choose-'+key+':checked ~ #lang-'+key+'{display:block}') || !html.includes('const KEY="'+key+'";')) failures.push(rel + ': missing native/interactive language wiring '+key);
    }
    if ((html.match(/<input\b[^>]*name="locale"[^>]*\bchecked\b[^>]*>/g)||[]).length !== 1) failures.push(rel + ': expected one default language');
    if ((html.match(/registry\[KEY\]=\{snapshot,restore\}/g)||[]).length !== 5 || !html.includes('registry[k].restore(registry[current].snapshot())') || !html.includes('new URLSearchParams(location.search)')) failures.push(rel + ': missing session-preserving language handoff');
    if (!html.includes("default-src 'none'") || !html.includes("connect-src 'none'") || !html.includes("form-action 'none'") || !html.includes('name="robots" content="noindex,nofollow"') || /<script\b[^>]*\bsrc=/i.test(html) || /\bfetch\s*\(|\b(?:XMLHttpRequest|localStorage|indexedDB|WebSocket|sendBeacon)\b|document\.cookie/.test(html)) failures.push(rel + ': isolation/privacy contract violated');
    continue;
  }
  // Brand film is a scoped five-language player, not the shared four-language selector.
  // Require the full five-language translation set and exact player wiring.
  if (['brand-film/index.html','brand-film/zh.html','brand-film/en.html'].includes(rel)) {
    const selector=html.match(/<select id="language"[^>]*>([\s\S]*?)<\/select>/)?.[1] || '';
    for (const locale of ['en','zh','zh-Hant','fr','es']) {
      if (!selector.includes('value="' + locale + '"')) failures.push(rel + ': missing brand film locale ' + locale);
    }
    const translated=[...html.matchAll(/<[^>]*\bdata-en="[^"]*"[^>]*>/g)].map(m=>m[0]);
    if (translated.length < 10) failures.push(rel + ': incomplete brand film content');
    for (const tag of translated) {
      for (const locale of ['en','zh','zh-hant','fr','es']) {
        const values=[...tag.matchAll(new RegExp('\\sdata-' + locale + '="([^"]+)"','g'))];
        if (values.length !== 1) failures.push(rel + ': missing/duplicate brand film translation ' + locale);
      }
    }
    if (!/src="film\.js(?:\?v=rbf001a-public-20261229)?"/.test(html) || !/src="release\.js(?:\?v=rbf001a-public-20261229)?"/.test(html)) failures.push(rel + ': missing brand film locale and release wiring');
    continue;
  }
  // Standalone Gouji uses its own persistent language controls in both dialogs.
  if (rel === 'play/gouji/index.html') {
    for (const token of ['lang="zh-CN"', '开局约定', '确认发牌', '玩法说明', '设备检测', "zh:'中文'", "en:'English'", "fr:'Français'", "es:'Español'", 'runlu.gouji.language', 'applyLanguage()']) {
      if (!html.includes(token)) failures.push(rel + ': missing ' + token);
    }
    const hub = fs.readFileSync(path.join(root, 'play/index.html'), 'utf8');
    const card = hub.match(/<article[^>]+id="gouji"[^>]*>[\s\S]*?<\/article>/)?.[0] || '';
    for (const token of ['href="gouji/"', '4 languages', '中英法西', '4 langues', '4 idiomas']) {
      if (!card.includes(token)) failures.push('Gouji catalog missing ' + token);
    }
    continue;
  }
  // Moments uses a scoped five-language selector without changing the legacy
  // four-language global switcher. Retain every other existing assertion.
  if (rel === 'moments/rm-004.html') {
    const nativeLocales = ['zh','zh-hant','en','fr','es'];
    const counts = [];
    for (const lang of nativeLocales) {
      if (!html.includes('href="#lc-' + lang + '"') || !html.includes('id="lc-' + lang + '"')) failures.push(rel + ': missing native language link ' + lang);
      counts.push(html.split('class="rm-locale loc-' + lang + '"').length - 1);
      if (!html.includes('loc-' + lang + '{display:inline}')) failures.push(rel + ': missing no-JS locale styling ' + lang);
    }
    if (counts.some(n => n < 17 || n !== counts[0])) failures.push(rel + ': incomplete five-language article');
    if (!html.includes('src="./rm-004-language.js"')) failures.push(rel + ': missing shared language memory');
    continue;
  }
  if (['moments/index.html','moments/rm-001.html','moments/rm-003.html'].includes(rel)) {
    for (const lang of ['en','zh','zh-Hant','fr','es']) {
      if (!html.includes('value="' + lang + '"')) failures.push(rel + ': missing Moments locale ' + lang);
    }
    const scopedTags=[...html.matchAll(/<[^>]*\bdata-en="[^"]*"[^>]*>/g)].map(m=>m[0]);
    if (!scopedTags.length) failures.push(rel + ': missing Moments content');
    for (const tag of scopedTags) {
      for (const lang of ['en','zh','zh-hant','fr','es']) {
        if (!tag.includes('data-' + lang + '="')) failures.push(rel + ': missing Moments translation ' + lang);
      }
    }
    if (!html.includes('src="./moments.js"') || !html.includes('id="rm-language"')) failures.push(rel + ': missing Moments language wiring');
    continue;
  }

  for (const match of html.matchAll(/<[^!][^>]*>/g)) {
    const names=[...match[0].matchAll(/\s(data-(?:en|zh|fr|es))=/gi)].map(item=>item[1].toLowerCase());
    const duplicate=names.find((name,index)=>names.indexOf(name)!==index);
    if(duplicate) failures.push(`${rel}: duplicate ${duplicate} attribute`);
  }
  // Unpublished Frontiers editorial previews use self-contained language tabs.
  // Keep checking all four languages and draft privacy, rather than requiring
  // the public website's select control or shared script on a noindex draft.
  if (/^drafts\/frontiers-season-05-06-four-language-(?:editorial-preview-v0[1-4]|publication-candidate-v01)\.html$/.test(rel)) {
    if (!/<meta\s+name="robots"\s+content="noindex,nofollow"/i.test(html)) failures.push(rel + ': unpublished preview must remain noindex,nofollow');
    for (const lang of ['en', 'zh', 'fr', 'es']) {
      if (!html.includes('data-lang="' + lang + '"')) failures.push(rel + ': missing draft language ' + lang);
      if (!html.includes('id="article-' + lang + '"')) failures.push(rel + ': missing draft article ' + lang);
      if (!html.includes('aria-controls="article-' + lang + '"') && !html.includes('"article-"+b.dataset.lang')) failures.push(rel + ': missing draft language navigation ' + lang);
    }
    continue;
  }
  // LM-001 has a fifth locale and a self-contained reader.
  if (rel === 'notes/living-memories-lm001.html') {
    if (/noindex/i.test(html) || !html.includes('href="https://runlu.ca/' + rel + '"')) {
      failures.push(rel + ': published reader must be indexable with its canonical URL');
    }
    const options = html.match(/<select\b[^>]*id="lm-language"[^>]*>([\s\S]*?)<\/select>/i)?.[1] || '';
    for (const lang of ['zh', 'zh-Hant', 'en', 'fr', 'es']) {
      if (!new RegExp('<option\\b(?![^>]*disabled)[^>]*value="' + lang + '"').test(options)) {
        failures.push(rel + ': missing enabled option ' + lang);
      }
      if (!html.includes('<article data-lm-copy="' + lang + '"')) failures.push(rel + ': missing article ' + lang);
    }
    if (!/select\.addEventListener\(['"]change['"][^}]*player\.pause\(\)[^}]*show\(select\.value\)/.test(html)) {
      failures.push(rel + ': language switch must pause playback and show the selected article');
    }
    continue;
  }
  // Self-contained four-language editorial pages use their own accessible button
  // selector and language-specific article blocks; they intentionally do not
  // load the global site selector. Validate their own contract instead.
  if (['notes/where-did-the-time-we-saved-go.html', 'runlu-stories/story-001-preview.html'].includes(rel)) {
    for (const lang of ['en', 'zh', 'fr', 'es']) {
      if (!html.includes('data-switch="' + lang + '"')) failures.push(`${rel}: missing standalone ${lang} button`);
      if (!html.includes('data-lang="' + lang + '"')) failures.push(`${rel}: missing standalone ${lang} article`);
    }
    if (!html.includes("document.querySelectorAll('[data-switch]')") || !html.includes("document.querySelectorAll('article[data-lang]')")) {
      failures.push(`${rel}: standalone language switching script missing`);
    }
    continue;
  }
  // Frontiers V01 uses the owner-accepted accessible tab interface.
  // Validate its actual controls and panels instead of the unrelated global selector.
  if (rel === 'frontiers-season-05-06.html') {
    const destination = 'https://runlu.ca/frontiers-season-05-01.html';
    if (!html.includes('rel="canonical" href="' + destination + '"') || !html.includes('content="0; url=' + destination + '"') || !html.includes('href="' + destination + '"') || !html.includes('location.replace(')) failures.push(rel + ': invalid legacy essay redirect');
    continue;
  }
  if (rel === 'frontiers-season-05-01.html') {
    for (const lang of ['en', 'zh', 'fr', 'es']) {
      const tab = [...html.matchAll(/<button\b[^>]*>/gi)].map(m => m[0]).filter(t => t.includes('id="tab-' + lang + '"'));
      const panel = [...html.matchAll(/<article\b[^>]*>/gi)].map(m => m[0]).filter(t => t.includes('id="article-' + lang + '"'));
      if (tab.length !== 1 || !['role="tab"', 'data-lang="' + lang + '"', 'aria-controls="article-' + lang + '"', 'aria-selected="' + (lang === 'en') + '"'].every(x => tab[0].includes(x))) failures.push(rel + ': invalid ' + lang + ' tab');
      if (panel.length !== 1 || !['role="tabpanel"', 'aria-labelledby="tab-' + lang + '"', 'lang="' + lang + '"'].every(x => panel[0].includes(x)) || (/\bhidden\b/.test(panel[0]) !== (lang !== 'en'))) failures.push(rel + ': invalid ' + lang + ' panel');
    }
    for (const fragment of ["document.querySelectorAll('[role=\"tab\"]')", "getElementById('article-'+t.dataset.lang).hidden=!active", "t.setAttribute('aria-selected',String(active))", "document.documentElement.lang=tab.dataset.lang", "t.addEventListener('click',()=>choose(t))", "t.addEventListener('keydown'"]) {
      if (!html.includes(fragment)) failures.push(rel + ': missing tab behavior ' + fragment);
    }
    if ((html.match(/class="backlink" href="https:\/\/runlu\.ca\/frontiers-season-05\.html"/g) || []).length !== 2) failures.push(rel + ': expected two Frontiers return links');
    continue;
  }
  const selectors = [...html.matchAll(/<select\b[^>]*data-runlu-language-select[^>]*>([\s\S]*?)<\/select>/gi)];
  if (!selectors.length) failures.push(`${rel}: missing standard language selector`);
  for (const [, options] of selectors) {
    for (const lang of ['en', 'zh', 'fr', 'es']) {
      const option = options.match(new RegExp(`<option\\b[^>]*value=["']${lang}["'][^>]*>`, 'i'))?.[0];
      if (!option) failures.push(`${rel}: selector missing ${lang}`);
      else if (/\bdisabled\b/i.test(option)) failures.push(`${rel}: ${lang} is disabled`);
    }
  }
  for (const match of html.matchAll(/<[^>]*\bdata-en=(?:"[^"]*"|'[^']*')[^>]*>/gi)) {
    const tag = match[0];
    const english=(tag.match(/\bdata-en="([^"]*)"/i)?.[1]||tag.match(/\bdata-en='([^']*)'/i)?.[1]||'').replaceAll('&amp;','&');
    for (const lang of ['zh', 'fr', 'es']) {
      if (!new RegExp(`\\bdata-${lang}=(?:"[^"]*"|'[^']*')`, 'i').test(tag) && !catalogs[lang]?.has(english)) {
        failures.push(`${rel}: translatable element missing data-${lang}: ${tag.slice(0, 110)}`);
      }
    }
  }
  const counts = Object.fromEntries(['en', 'zh', 'fr', 'es'].map(lang => [lang, (html.match(new RegExp(`class=["'][^"']*\\b(?:copy|language)-${lang}\\b`, 'gi')) || []).length]));
  if (Math.max(...Object.values(counts)) > 0 && new Set(Object.values(counts)).size !== 1) {
    failures.push(`${rel}: long-form block counts differ ${JSON.stringify(counts)}`);
  }
  if (!html.includes('runlu-language.js')) failures.push(`${rel}: shared language script is not loaded`);
}

// Guard the three SEO-prerendered book pages against future accidental regressions.
// This is a static contract, not a substitute for browser-based language testing.
for (const chapter of ['prologue', 'chapter-01', 'chapter-02']) {
  const rel = `book/${chapter}.html`;
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) {
    failures.push(`${rel}: missing book chapter`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  const article = html.match(/<article\b[^>]*\bid="book-content"[^>]*>([\s\S]*?)<\/article>/i)?.[1];
  const template = html.match(/<template\b[^>]*\bid="book-content-zh"[^>]*>([\s\S]*?)<\/template>/i)?.[1];
  const paragraphs = fragment => [...(fragment || '').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(match => match[1].replace(/<[^>]+>/g, '').trim());
  const visible = paragraphs(article);
  const original = paragraphs(template);
  if (!visible.length || JSON.stringify(visible) !== JSON.stringify(original)) {
    failures.push(`${rel}: prerendered Chinese paragraphs differ from source template`);
  }
  if (!html.includes('data-runlu-language-select')) failures.push(`${rel}: missing language selector`);
  if (!html.includes('book-reader.js')) failures.push(`${rel}: missing multilingual reader script`);
  if (!html.includes('rel="canonical"')) failures.push(`${rel}: missing canonical URL`);
}

if (failures.length) {
  console.error(`Four-language check failed (${failures.length} issues):`);
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`Four-language check passed for ${pages.length} HTML pages.`);
