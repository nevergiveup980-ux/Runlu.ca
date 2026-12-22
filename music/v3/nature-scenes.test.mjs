import test from 'node:test';
import assert from 'node:assert/strict';
import {natureModes,drawNature} from './nature-scenes.mjs';
test('all modes restore canvas state',()=>{let depth=0,draws=0;const ctx={save(){depth++},restore(){depth--},createLinearGradient(){return {addColorStop(){}}},fillRect(){draws++},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){draws++},stroke(){draws++},ellipse(){},arc(){}};for(const mode of natureModes){drawNature(ctx,640,360,2,mode,[.4,.2,.1]);assert.equal(depth,0)}assert.ok(draws>100);assert.throws(()=>drawNature(ctx,640,360,2,'unknown'))});
