import test from 'node:test';
import assert from 'node:assert/strict';
import {appendMovies,movieNeighbor} from './movie-queue.mjs';
test('append mixed MP4/MOV files in order without replacing current files',()=>{
 const first={name:'first.mp4',type:'video/mp4',size:200},second={name:'second.mov',type:'video/quicktime',size:500};
 const previous=[first];
 const result=appendMovies(previous,[{name:'bad.txt',type:'text/plain',size:40},second,{name:'large.mov',type:'video/quicktime',size:513*1024*1024}]);
 assert.deepEqual(result,{queue:[first,second],added:1,skipped:2});assert.deepEqual(previous,[first]);
 assert.equal(result.queue[1],second);
});
test('neighbor stays within playlist boundaries',()=>{
 assert.equal(movieNeighbor(3,1,-1),0);assert.equal(movieNeighbor(3,1,1),2);
 assert.equal(movieNeighbor(3,0,-1),null);assert.equal(movieNeighbor(3,2,1),null);assert.equal(movieNeighbor(0,-1,1),null);
});
