import test from 'node:test';
import assert from 'node:assert/strict';
import {draftLyricTimeline,exportLyricSrt} from './lyric-draft.mjs';
import {parseTimedLyrics} from './timed-lyrics.mjs';
test('plain lyrics form an estimated bounded timeline with weighted line lengths',()=>{
 const t=draftLyricTimeline('春\n山河依旧',10,1,6);
 assert.deepEqual(t.map(c=>[c.start,c.end,c.text]),[[1,2,'春'],[2,6,'山河依旧']]);
 assert.equal(t[1].units.length,4);
});
test('invalid or empty draft rejected',()=>{
 for(const args of [['',10],['one',10,2,1],['one',10,-1,4],['one',10,0,11],['one',NaN]])assert.throws(()=>draftLyricTimeline(...args));
});
test('SRT timing is calibrated, clipped and reimportable',()=>{
 const t=draftLyricTimeline('春\n秋',4,0,4);
 const srt=exportLyricSrt(t,4,.25);
 const r=parseTimedLyrics(srt,4);
 assert.deepEqual(r.timeline.map(c=>[c.start,c.end,c.text]),[[.25,2.25,'春'],[2.25,4,'秋']]);
 assert.equal(r.exact,0);
 assert.equal(parseTimedLyrics(exportLyricSrt(t,4,-.25),4).timeline[0].start,0);
 assert.throws(()=>exportLyricSrt(t,4,10));
});
