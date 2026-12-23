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
