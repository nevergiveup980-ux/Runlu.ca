import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackgroundBindings} from './background-bindings.mjs';
test('stable song identities, shared film, reload and unlink',()=>{
 let data=null;const storage={getItem:()=>data,setItem:(_,v)=>{data=v}};
 const a=createBackgroundBindings(storage);
 assert.equal(a.set('idb:1','cache:film'),true);
 a.set('idb:2','cache:film');a.set('idb:3','idb:other');
 const b=createBackgroundBindings(storage);
 assert.equal(b.get('idb:1'),'cache:film');
 b.removeTrack('idb:1');assert.equal(b.get('idb:2'),'cache:film');
 b.removeMovie('cache:film');assert.equal(b.get('idb:2'),null);assert.equal(b.get('idb:3'),'idb:other');
 assert.equal(b.set('session:1','idb:other'),false);assert.equal(b.get('session:1'),'idb:other');assert.equal(b.isSaved('session:1'),false);assert.equal(createBackgroundBindings(storage).get('session:1'),null);
});
test('storage denial keeps session association without false claim of durability',()=>{
 const a=createBackgroundBindings({getItem(){throw Error()},setItem(){throw Error()}});
 assert.equal(a.set('idb:1','idb:film'),false);assert.equal(a.get('idb:1'),'idb:film');assert.equal(a.durable,false);
});

test('temporary films can be shared by saved and temporary songs without persisting temporary IDs',()=>{
 let data=null;const storage={getItem:()=>data,setItem:(_,v)=>{data=v}};
 const a=createBackgroundBindings(storage);
 assert.equal(a.set('idb:1','session:film'),false);
 assert.equal(a.set('session:2','session:film'),false);
 assert.equal(a.get('idb:1'),'session:film');assert.equal(a.get('session:2'),'session:film');
 assert.equal(createBackgroundBindings(storage).get('idb:1'),null);
 a.removeMovie('session:film');assert.equal(a.get('idb:1'),null);assert.equal(a.get('session:2'),null);
});
