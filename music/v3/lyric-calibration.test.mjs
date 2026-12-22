import test from 'node:test';
import assert from 'node:assert/strict';
import {lyricLines,markLine,buildEstimatedTimeline} from './lyric-calibration.mjs';
test('line marking',()=>{let m=markLine([null,null],0,1,10);m=markLine(m,1,4,10);assert.deepEqual(m,[1,4]);assert.throws(()=>markLine(m,1,.5,10));assert.throws(()=>markLine(m,1,10,10))});
test('mixed language preserves text',()=>{const l=lyricLines('春天 Rise again\n\n归来');const t=buildEstimatedTimeline(l,[1,4],8);assert.equal(t[0].units.map(u=>u.text).join(''),l[0]);assert.equal(t[1].end,8);assert.equal(t[0].units[0].text,'春')});
test('incomplete marks rejected',()=>assert.throws(()=>buildEstimatedTimeline(['a','b'],[1,null],8)));
