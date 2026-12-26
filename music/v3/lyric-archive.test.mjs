import test from 'node:test';
import assert from 'node:assert/strict';
import {createLyricArchive} from './lyric-archive.mjs';
const song={id:'idb:1',name:'test.mp3',size:12,persistent:true};
const profile={duration:4,offset:.25,source:'local text',exact:0,timeline:[{start:1,end:3,text:'local text'}]};
test('restore separate saved songs with offsets and validated timed lyrics',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const a=createLyricArchive(storage),other={...song,id:'idb:2'};
 assert.equal(a.save(song,profile),true);a.save(other,{...profile,offset:-.5});
 const b=createLyricArchive(storage);assert.equal(b.get(song).record.offset,.25);assert.equal(b.get(other).record.offset,-.5);
 assert.equal(b.get({...song,name:'different.mp3'}),null);
 assert.equal(b.remove(song),true);assert.equal(createLyricArchive(storage).get(song),null);
 assert.equal(b.get(other).record.source,'local text');
});
test('temporary song and refused storage still retain session only; remove never affects other tracks',()=>{
 const storage={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
 const a=createLyricArchive(storage),temp={...song,id:'session:2',persistent:false};
 assert.equal(a.save(song,profile),false);assert.equal(a.save(temp,profile),false);
 assert.equal(a.get(song).persistent,false);assert.equal(a.get(temp).record.offset,.25);
 assert.equal(a.remove(song),false);assert.equal(a.get(song),null);assert.equal(a.remove(temp),true);
 assert.equal(createLyricArchive(storage).get(temp),null);
});
test('reject corrupt times and mismatched exact count',()=>{
 const a=createLyricArchive(null);
 assert.throws(()=>a.save(song,{...profile,exact:2}));
 assert.throws(()=>a.save(song,{...profile,duration:2}));
 assert.throws(()=>a.save(song,{...profile,offset:12}));
});
