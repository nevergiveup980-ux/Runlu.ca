import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validTrack,openTrackLibrary,saveTrack} from './local-track-library.mjs';
test('MP3 size and extension validation',()=>{
 assert.ok(validTrack({name:'song.MP3',size:3}));
 for(const f of [null,{name:'song.mp4',size:3},{name:'song.mp3',size:0},{name:'song.mp3',size:50*1024*1024+1}])assert.equal(validTrack(f),false);
 assert.throws(()=>saveTrack(null,{name:'bad.txt',size:1}),/Invalid MP3/);
});
test('unavailable or blocked IndexedDB fails explicitly',async()=>{
 await assert.rejects(openTrackLibrary(null),/unavailable/);
 const request={};const result=openTrackLibrary({open:()=>request});
 request.onblocked();await assert.rejects(result,/blocked/);
 let closed=false;request.result={close:()=>{closed=true;}};request.onsuccess();assert.ok(closed);
});
test('batch writes sequentially; invalid and failed tracks counted independently',async()=>{
 const {importTracks}=await import('./local-track-library.mjs');
 const files=['one.mp3','bad.txt','fail.mp3','four.MP3'].map(name=>({name,size:1}));
 const attempts=[],progress=[];
 const result=await importTracks(files,async file=>{
  attempts.push(file.name);
  if(file.name==='fail.mp3')throw Error('quota');
  return attempts.length;
 },entry=>progress.push(entry.done));
 assert.deepEqual(attempts,['one.mp3','fail.mp3','four.MP3']);
 assert.deepEqual(progress,[1,2,3,4]);
 assert.deepEqual([result.saved,result.skipped,result.failed],[2,1,1]);
 assert.deepEqual(result.items.map(item=>item.id),[1,3]);
});
