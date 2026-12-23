import test from 'node:test';
import assert from 'node:assert/strict';
import {maySaveMovie,movieStorageLimit} from './movie-storage.mjs';
test('local movie collection limit rejects invalid and oversized totals',()=>{
 assert.equal(maySaveMovie(movieStorageLimit-1,1),true);
 assert.equal(maySaveMovie(movieStorageLimit,1),false);
 for(const value of [0,-1,NaN,Infinity])assert.equal(maySaveMovie(0,value),false);
});
