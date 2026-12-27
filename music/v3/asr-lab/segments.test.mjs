import test from 'node:test';import assert from 'node:assert/strict';import {asrSrt,asrCues,cuesSrt,planWindows,parseSrt,missingWindows,repairWindows,mergeRepairCues,activeCueIndex,correctCue} from './segments.mjs';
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

test('draft import preserves text and exact timing, rejects invalid or overlapping files',()=>{
 const original=[[0,1200,'first'],[1300,2500,'second\nline']];
 assert.deepEqual(parseSrt(cuesSrt(original)),original);
 assert.throws(()=>parseSrt('nonsense'));
 assert.throws(()=>parseSrt('1\n00:00:00,000 --> 00:00:02,000\na\n\n2\n00:00:01,000 --> 00:00:03,000\nb'));
});
test('empty window detection, smaller repair windows and original cue preservation',()=>{
 const original=[[0,3000,'first'],[40000,43000,'last']];
 const gaps=missingWindows(60*16000,original);
 assert.deepEqual(gaps.map(x=>x.index),[1]);
 const plan=repairWindows(gaps);
 assert.deepEqual(plan.map(x=>[x.start/16000,x.n/16000]),[[20,10],[30,10]]);
 const m=mergeRepairCues(original,[[2900,4000,'overlap'],[20000,23000,'repair']]);
 assert.equal(m.added,1);assert.equal(m.rejected,1);
 assert.deepEqual(m.cues,[[0,3000,'first'],[20000,23000,'repair'],[40000,43000,'last']]);
 assert.throws(()=>missingWindows(2*16000,original));
});

test('synchronized cue boundaries return no lyric during gaps',()=>{
 const cues=[[1000,2000,'a'],[3000,4000,'b'],[4000,5000,'c']];
 assert.deepEqual([0,1,1.999,2,2.8,3,4,5,NaN].map(t=>activeCueIndex(cues,t)),[-1,0,0,-1,-1,1,2,-1,-1]);
});
test('text correction preserves all times and other words, rejects blanks',()=>{
 const cues=[[0,1000,'a'],[1500,2000,'b']];
 const changed=correctCue(cues,1,'new\n\nline');
 assert.deepEqual(changed,[[0,1000,'a'],[1500,2000,'new\nline']]);
 assert.equal(cues[1][2],'b');
 assert.throws(()=>correctCue(cues,1,'   '));
 assert.throws(()=>correctCue(cues,3,'x'));
 assert.deepEqual(parseSrt(cuesSrt(changed)),changed);
});
