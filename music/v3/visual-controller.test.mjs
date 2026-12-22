import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisualController,visualModes} from './visual-controller.mjs';
test('single loop, pause, visibility and disposal',()=>{
 const audio=new EventTarget();audio.paused=false;audio.ended=false;
 const doc=new EventTarget();doc.hidden=false;
 let n=0;const pending=new Map();
 const c=createVisualController({getContext:()=>({})},audio,{doc,request:fn=>{pending.set(++n,fn);return n},cancel:id=>pending.delete(id)});
 assert.equal(visualModes.length,8);assert.equal(pending.size,1);
 c.setMode('winter');assert.equal(pending.size,1);
 audio.paused=true;audio.dispatchEvent(new Event('pause'));assert.equal(pending.size,0);
 audio.paused=false;audio.dispatchEvent(new Event('play'));assert.equal(pending.size,1);
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(pending.size,0);
 doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(pending.size,1);
 c.dispose();assert.equal(pending.size,0);audio.dispatchEvent(new Event('play'));assert.equal(pending.size,0);
});
