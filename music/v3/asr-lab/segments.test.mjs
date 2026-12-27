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

import {lyricGaps,gapRepairPlan,editTimedCue} from './segments.mjs';
test('detect real gaps even inside occupied windows, head and tail; split without loss',()=>{
 const cues=[[1000,11000,'intro'],[19675,21675,'line'],[40000,43000,'last']];
 const gaps=lyricGaps(60*16000,cues);
 assert.deepEqual(gaps.map(g=>[g.start/16,g.n/16]),[[11000,8675],[21675,18325],[43000,17000]]);
 const plan=gapRepairPlan(gaps);
 for(const g of gaps){const p=plan.filter(w=>w.index===g.index);assert.equal(p[0].start,g.start);assert.equal(p.reduce((n,w)=>n+w.n,0),g.n);assert.ok(p.every(w=>w.n<=160000));assert.equal(p.at(-1).start+p.at(-1).n,g.start+g.n);}
 assert.deepEqual(lyricGaps(10*16000,[[3000,7000,'line']]).map(g=>g.n/16),[3000,3000]);
 assert.deepEqual(lyricGaps(10*16000,[[0,9000,'line']]),[]);
});
test('manual insertion and retiming preserve neighbors; reject overlap and song bounds',()=>{
 const original=[[0,11000,'intro'],[19675,21675,'line']];
 const inserted=editTimedCue(original,-1,12000,19000,'new',30000);
 assert.deepEqual(inserted,[[0,11000,'intro'],[12000,19000,'new'],[19675,21675,'line']]);
 assert.deepEqual(editTimedCue(inserted,1,12300,18900,'changed',30000),[[0,11000,'intro'],[12300,18900,'changed'],[19675,21675,'line']]);
 for(const [a,b,t] of [[10000,19000,'x'],[12000,20000,'x'],[22000,31000,'x'],[12000,19000,' '],[19000,12000,'x']])assert.throws(()=>editTimedCue(original,-1,a,b,t,30000));
 assert.deepEqual(original,[[0,11000,'intro'],[19675,21675,'line']]);
});

import {contextualGapPlan,acceptContextCues} from './segments.mjs';
test('contextual gap pass hears neighbors but cannot alter them or clip timestamps',()=>{
 const existing=[[0,11000,'intro'],[19675,21675,'existing']];
 const plan=contextualGapPlan(26000*16,existing);
 assert.deepEqual(plan[0],{start:9500*16,n:11675*16,index:0,allowedStart:11000,allowedEnd:19675});
 assert.ok(plan.every(w=>w.n<=320000&&w.start>=0&&w.start+w.n<=26000*16));
 const m=acceptContextCues(existing,[[9500,12000,'crosses left'],[12000,19000,'new'],[19000,20000,'crosses right']],plan[0]);
 assert.equal(m.added,1);assert.equal(m.rejected,2);
 assert.deepEqual(m.cues,[[0,11000,'intro'],[12000,19000,'new'],[19675,21675,'existing']]);
 assert.equal(contextualGapPlan(60000*16,[[0,1000,'a'],[58000,59000,'b']]).length,4);
});

import {splitNonLexical,presencePcm,compareGapCandidates} from './segments.mjs';
test('quality pass filters only symbol-only cues, preserves exact original lexical cues',()=>{
 const src=[[0,1000,'[音乐]'],[1000,2000,'('],[2000,3000,'你好！'],[3000,4000,'）'],[4000,5000,'2026']];
 const {kept,removed}=splitNonLexical(src);
 assert.deepEqual(kept,[src[0],src[2],src[4]]);assert.deepEqual(removed,[src[1],src[3]]);
 assert.equal(src.length,5);
});
test('speech-band enhancement preserves samples and bounds, attenuates low-frequency tone',()=>{
 const input=Float32Array.from({length:16000},(_,i)=>.4*Math.sin(2*Math.PI*50*i/16000)+.2*Math.sin(2*Math.PI*1000*i/16000));
 const copy=input.slice(),output=presencePcm(input);
 assert.deepEqual(input,copy);assert.equal(input.length,output.length);assert.ok(output.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
 const power=(x,f)=>Math.abs(x.reduce((n,v,i)=>n+v*Math.sin(2*Math.PI*f*i/16000),0));
 assert.ok(power(output,50)/power(output,1000)<power(input,50)/power(input,1000));
 assert.ok(presencePcm(new Float32Array(100)).every(x=>x===0));
});
test('agreement uses original timestamp, prevents duplicate and unsupported candidates',()=>{
 const old=[[0,1000,'old'],[9000,10000,'next']],w={allowedStart:1000,allowedEnd:9000};
 const raw=[[1000,3000,'Hello!'],[3500,5000,'different'],[6000,8000,'only'],[8000,8500,'(']];
 const enh=[[1100,3100,'hello'],[3500,5000,'another'],[8500,9500,'crosses']];
 const m=compareGapCandidates(old,raw,enh,w);
 assert.deepEqual(m.accepted,[raw[0]]);assert.deepEqual(m.cues,[old[0],raw[0],old[1]]);
 assert.equal(m.unmatchedRaw.length,2);assert.equal(m.unmatchedEnhanced.length,1);
 assert.equal(compareGapCandidates(old,raw,[],w).added,0);
});
