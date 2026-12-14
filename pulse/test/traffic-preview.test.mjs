import {test} from 'node:test';
import assert from 'node:assert/strict';
import {demoReport,renderDemo,demoLocales} from '../src/traffic-preview.mjs';
test('preview integrates audit, anomaly, provider evidence and security without live data',()=>{const r=demoReport();assert.equal(r.mode,'synthetic');assert.equal(r.audit.metrics.reportedPublicViews,100);assert.equal(r.audit.metrics.trendDifference,4);assert.equal(r.anomaly.ratio,5);assert.equal(r.evidence.category,'UNKNOWN');assert.equal(r.security.eventCount,1);assert.equal(r.concentration.share,.4)});
test('all five locales render independent accessible pages',()=>{assert.equal(demoLocales.length,5);for(const l of demoLocales){const h=renderDemo(l);assert(h.includes('<html lang="'+l+'"'));assert(h.includes('name="viewport"'));assert(h.includes('noindex,nofollow'));assert.equal((h.match(/<article>/g)||[]).length,7);assert.equal((h.match(/aria-current="page"/g)||[]).length,1)}});
test('unrecognized locale safely falls back to English',()=>assert.equal(renderDemo('<script>'),renderDemo('en')));
test('preview explicitly labels synthetic data and unavailable human count',()=>{const h=renderDemo();assert(h.includes('Synthetic preview'));assert(h.includes('Unavailable'));assert.equal(demoReport().audit.scope.humanVisitors,null)});
test('preview contains no external assets, scripts or raw event IDs',()=>{for(const l of demoLocales){const h=renderDemo(l);assert(!/https?:\/\/|<script|fixture-event|fixture-request/.test(h))}});
