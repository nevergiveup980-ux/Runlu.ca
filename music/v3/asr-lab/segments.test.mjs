import test from 'node:test';import assert from 'node:assert/strict';import {asrSrt} from './segments.mjs';
test('real timestamps offset into full song',()=>{assert.match(asrSrt([{timestamp:[.5,2.5],text:'test'}],10,3),/00:00:10,500 --> 00:00:12,500/);});
test('reject missing or invented timing',()=>{for(const chunks of [[],[{timestamp:[0,null],text:'hi'}],[{timestamp:[2,3],text:'a'},{timestamp:[1,2],text:'b'}]])assert.throws(()=>asrSrt(chunks,0,4));});
