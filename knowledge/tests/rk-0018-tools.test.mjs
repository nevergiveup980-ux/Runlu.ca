import assert from 'node:assert/strict';
import {attentionCost,informationDecision,emptyJournal,loadJournal,saveJournal,clearJournal} from '../articles/rk-0018-tools.mjs';
assert.equal(attentionCost(12,3,250,50).annual,150);
for(const p of [0,25,50,75,100]){const x=attentionCost(12,3,250,p);assert.equal(x.saved,150*p/100);assert.equal(x.remaining,150-x.saved);}
assert.equal(attentionCost(0,3,250,50).beforeWidth,0);
assert.equal(attentionCost(0,3,250,50).afterWidth,0);
assert.throws(()=>attentionCost(-1,3,250,50),RangeError);
assert.throws(()=>attentionCost(12,3,250,101),RangeError);
const expected=[['moderate','limit','reduce'],['select','context','caution'],['prioritize','arrange','schedule']];
for(let v=1;v<=5;v++)for(let c=1;c<=5;c++)assert.equal(informationDecision(v,c),expected[v<3?0:v===3?1:2][c<3?0:c===3?1:2]);
assert.throws(()=>informationDecision(0,3),RangeError);
const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const j=emptyJournal();assert.equal(j.length,7);j[0].goal='test';j[0].done=true;assert.equal(j[1].goal,'');assert.equal(saveJournal(storage,j),true);assert.deepEqual(loadJournal(storage),j);assert.equal(clearJournal(storage),true);assert.deepEqual(loadJournal(storage),emptyJournal());assert.deepEqual(loadJournal({getItem:()=>'{bad'}),emptyJournal());assert.equal(saveJournal(undefined,j),false);assert.equal(clearJournal(undefined),false);
console.log('RK-0018 core tests passed');
