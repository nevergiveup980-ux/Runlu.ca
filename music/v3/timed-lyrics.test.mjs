import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTimedLyrics,shiftLyricOffset} from './timed-lyrics.mjs';
import {frameAt} from './lyric-timeline.mjs';
test('enhanced LRC exact supplied unit times and plain LRC estimated units',()=>{
 const p=parseTimedLyrics('[00:01.00]<00:01.00>春<00:01.80>来<00:02.50>\n[00:03.00]hello world\n[00:05.00]',6);
 assert.equal(p.exact,1);assert.equal(p.timeline.length,2);
 assert.ok(Math.abs(frameAt(p.timeline,1.4).units[0].progress-.5)<1e-8);
 assert.equal(frameAt(p.timeline,2).units[1].text,'来');
 assert.equal(frameAt(p.timeline,5.2),null);
});
test('SRT respects cue boundaries and gaps; repeated LRC timestamps preserved',()=>{
 const a=parseTimedLyrics('1\n00:00:01,000 --> 00:00:02,000\nHello\n\n2\n00:00:03,000 --> 00:00:04,000\nWorld',5);
 assert.equal(a.exact,0);assert.equal(frameAt(a.timeline,2.5),null);
 assert.equal(parseTimedLyrics('[00:01.0][00:03.0]Hi',5).timeline.length,2);
});
test('invalid or overlapping cue, invalid word time, offsets',()=>{
 assert.throws(()=>parseTimedLyrics('[00:01.00]<00:00.10>oops',4));
 assert.throws(()=>parseTimedLyrics('1\n00:00:01,000 --> 00:00:04,000\na\n\n2\n00:00:03,000 --> 00:00:04,000\nb',5));
 assert.throws(()=>parseTimedLyrics('[00:50]late',5));
 assert.equal(shiftLyricOffset(9.9,.25),10);assert.equal(shiftLyricOffset(0,-.25),-.25);
});
