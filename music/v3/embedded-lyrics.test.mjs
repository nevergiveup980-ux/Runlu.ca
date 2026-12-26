import test from 'node:test';
import assert from 'node:assert/strict';
import {readEmbeddedLyrics,embeddedSrt} from './embedded-lyrics.mjs';
import {parseTimedLyrics} from './timed-lyrics.mjs';
const u32=n=>Buffer.from([n>>>24,(n>>>16)&255,(n>>>8)&255,n&255]);
const ss=n=>Buffer.from([(n>>>21)&127,(n>>>14)&127,(n>>>7)&127,n&127]);
const frame=(id,data,version=3,flag=0)=>Buffer.concat([Buffer.from(id),version===4?ss(data.length):u32(data.length),Buffer.from([0,flag]),data]);
const tag=(frames,version=3,flag=0)=>{const b=Buffer.concat(frames);return new Blob([Buffer.from([73,68,51,version,0,flag]),ss(b.length),b]);};
const uslt=text=>Buffer.concat([Buffer.from([3,101,110,103,0]),Buffer.from(text)]);
test('no tag and plain UTF8 or UTF16 text',async()=>{
 assert.deepEqual(await readEmbeddedLyrics(new Blob(['fixture'])),{kind:'none'});
 assert.deepEqual(await readEmbeddedLyrics(tag([frame('USLT',uslt('春\n秋'),4)],4)),{kind:'plain',text:'春\n秋'});
 const body=Buffer.concat([Buffer.from([1,122,104,111,255,254,0,0,255,254]),Buffer.from('润庐','utf16le')]);
 assert.deepEqual(await readEmbeddedLyrics(tag([frame('USLT',body)])),{kind:'plain',text:'润庐'});
});
test('timed metadata preferred over plain, parseable embedded LRC',async()=>{
 const got=await readEmbeddedLyrics(tag([frame('USLT',uslt('test')),frame('USLT',uslt('[00:01.00]春\n[00:02.00]秋'))]));
 assert.equal(got.kind,'lrc');assert.equal(parseTimedLyrics(got.text,3).timeline[1].text,'秋');
});
test('millisecond synchronized ID3 fragments preserve timestamps',async()=>{
 const fragment=(s,ms)=>Buffer.concat([Buffer.from(s),Buffer.from([0]),u32(ms)]);
 const payload=Buffer.concat([Buffer.from([3,101,110,103,2,1,0]),fragment('春',1000),fragment('秋',2000)]);
 const got=await readEmbeddedLyrics(tag([frame('SYLT',payload,4)],4));
 assert.equal(got.kind,'sylt');const p=parseTimedLyrics(embeddedSrt(got.entries,4),4);
 assert.deepEqual(p.timeline.map(c=>[c.start,c.end,c.text]),[[1,2,'春'],[2,4,'秋']]);
 assert.throws(()=>embeddedSrt(got.entries,1.5));
});
test('malformed, unsupported and flagged frames fail closed',async()=>{
 assert.equal((await readEmbeddedLyrics(tag([frame('USLT',uslt('x'),3,1)]))).kind,'unsupported');
 assert.equal((await readEmbeddedLyrics(tag([frame('USLT',uslt('x'))],3,128))).kind,'unsupported');
 assert.equal((await readEmbeddedLyrics(tag([frame('USLT',Buffer.from([3,101,110,103]))]))).kind,'invalid');
 assert.equal((await readEmbeddedLyrics(new Blob([Buffer.from([73,68,51,3,0,0]),ss(100)]))).kind,'invalid');
});
