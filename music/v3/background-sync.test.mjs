import test from 'node:test';
import assert from 'node:assert/strict';
import {syncDecision} from './movie-playback.mjs';
test('background loops by audio clock; standalone sync remains non-looping',()=>{
 const audio={currentTime:9.5,paused:false,ended:false},video={duration:4,currentTime:2.5};
 assert.deepEqual(syncDecision(audio,video,.35,true),{pause:false,seek:1.5});
 assert.deepEqual(syncDecision(audio,video),{pause:true,seek:4});
 assert.equal(syncDecision({...audio,paused:true},video,.35,true).pause,true);
 assert.equal(syncDecision({...audio,seeking:true},video,.35,true).pause,true);
 assert.deepEqual(syncDecision({...audio,currentTime:8},video,.35,true),{pause:false,seek:0});
});
