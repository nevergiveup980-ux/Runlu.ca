import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const tool=readFileSync(new URL('../tools/think5.html',import.meta.url),'utf8');
test('separate localized tool catalog',()=>{assert.match(index,/id="practice-tools"/);assert.match(index,/renderPracticeTools\(lang,q\)/);assert.match(index,/\.\/tools\/think5\.html\?lang=/);for(const k of ['en','zh','fr','es'])assert.match(index,new RegExp(k+':\{heading:'));assert.doesNotMatch(index.match(/const GUIDES=\[([\s\S]*?)\];/)[1],/RK-0020/)});
test('five native language choices and distinct static IDs',()=>{const ids=[...tool.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const k of ['zh','tw','en','fr','es']){assert.ok(ids.includes('choose-'+k));assert.ok(ids.includes('lang-'+k));assert.ok(ids.includes(k+'-enhanced'));assert.ok(ids.includes(k+'-fallback'))}});
test('no external script, no network connection, no automatic indexing',()=>{assert.match(tool,/connect-src 'none'/);assert.match(tool,/noindex,nofollow/);assert.doesNotMatch(tool,/<script[^>]+src=/i);assert.doesNotMatch(tool,/\b(fetch\s*\(|XMLHttpRequest|localStorage|indexedDB|document\.cookie|WebSocket|sendBeacon)\b/);assert.equal([...tool.matchAll(/href="\.\.\/\?lang=/g)].length,5)});
test('language handoff and session state logic present',()=>{assert.match(tool,/new URLSearchParams\(location.search\)/);assert.match(tool,/registry\[k\]\.restore\(registry\[current\]\.snapshot\(\)\)/);assert.match(tool,/function syncOthers\(key\)/);assert.match(tool,/autocomplete="off"/)});
