import test from 'node:test';import assert from 'node:assert/strict';import {asrSrt,asrCues,cuesSrt,planWindows} from './segments.mjs';
test('real timestamps offset into full song',()=>{assert.match(asrSrt([{timestamp:[.5,2.5],text:'test'}],10,3),/00:00:10,500 --> 00:00:12,500/);});
test('reject missing or invented timing',()=>{for(const chunks of [[],[{timestamp:[0,null],text:'hi'}],[{timestamp:[2,3],text:'a'},{timestamp:[1,2],text:'b'}]])assert.throws(()=>asrSrt(chunks,0,4));});

test('whole-song plan spans exact samples without overlap or tiny tail',()=>{
 for(const n of [1600,320000,320001,643200,4752000,9600000]){
  const plan=planWindows(n);let pos=0;
  for(const w of plan){assert.equal(w.start,pos);assert.ok(w.n>=1600&&w.n<=320000);pos+=w.n;}
  assert.equal(pos,n);
 }
 for(const n of [0,1599,9600001,NaN])assert.throws(()=>planWindows(n));
});
test('full timeline numbers across all fragments and rejects overlap',()=>{
 const a=asrCues([{timestamp:[0,2],text:'first'}],0,20);
 const b=asrCues([{timestamp:[1,3],text:'second'}],20,20);
 assert.match(cuesSrt(a.concat(b)),/2\n00:00:21,000 --> 00:00:23,000/);
 assert.throws(()=>cuesSrt(a.concat(a)));
 assert.equal(cuesSrt([]),'');
});
