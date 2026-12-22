import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTimeline,frameAt} from './lyric-timeline.mjs';
const t=validateTimeline([{start:1,end:3,text:'春天',units:[{text:'春',start:1,end:2},{text:'天',start:2,end:3}]},{start:4,end:6,text:'Rise again'}]);
test('before and after cues',()=>{assert.equal(frameAt(t,0),null);assert.equal(frameAt(t,3),null);assert.equal(frameAt(t,6),null)});
test('Chinese sweep and seek',()=>{assert.deepEqual(frameAt(t,2.5).units.map(u=>u.progress),[1,.5]);assert.equal(frameAt(t,1.5).units[0].progress,.5)});
test('English line fallback',()=>assert.equal(frameAt(t,5).units[0].progress,.5));
test('invalid timeline rejected',()=>{assert.throws(()=>validateTimeline([{start:2,end:1,text:'bad'}]));assert.throws(()=>validateTimeline([{start:0,end:2,text:'a'},{start:1,end:3,text:'b'}]));assert.throws(()=>validateTimeline([{start:0,end:2,text:'a',units:[{start:0,end:2,text:'b'}]}]))});
