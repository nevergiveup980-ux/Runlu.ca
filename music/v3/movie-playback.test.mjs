import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMovie,syncDecision} from './movie-playback.mjs';
test('MP4 size and type',()=>{validateMovie({size:1024,type:'video/mp4'});assert.throws(()=>validateMovie({size:1024,type:'text/plain'}));assert.throws(()=>validateMovie({size:513*1024*1024,type:'video/mp4'}))});
test('follow audio clock',()=>{const a={currentTime:12,paused:false,ended:false},v={currentTime:10,duration:30};assert.deepEqual(syncDecision(a,v),{pause:false,seek:12});assert.deepEqual(syncDecision(a,{...v,currentTime:11.9}),{pause:false,seek:null});assert.equal(syncDecision({...a,paused:true},v).pause,true)});
test('short movie stops at end',()=>assert.deepEqual(syncDecision({currentTime:40,paused:false},{currentTime:29,duration:30}),{pause:true,seek:30}));

test('QuickTime MOV and generic iOS Files MIME accepted, bad type rejected',()=>{for(const type of ['video/quicktime','video/x-quicktime','video/mov','','application/octet-stream'])validateMovie({name:'music.MOV',size:1024,type});assert.throws(()=>validateMovie({name:'music.mov',size:1024,type:'text/plain'}));assert.throws(()=>validateMovie({name:'music.mov',size:513*1024*1024,type:'video/quicktime'}));});
