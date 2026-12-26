import test from 'node:test';
import assert from 'node:assert/strict';
import {createPortableBackup,parsePortableBackup,planPortableRestore} from './portable-bindings.mjs';
test('portable metadata maps to fresh IDs, including temporary media',()=>{
 const t=[{id:'idb:1',name:'由内而生.mp3',size:5}],f=[{id:'session:old',name:'电影.mov',file:{size:22}}];
 const {manifest,skipped}=createPortableBackup(t,f,()=>f[0].id);
 assert.equal(skipped,0);
 const body=JSON.stringify(manifest);
 assert.equal(body.includes('session:old'),false);
 const entries=parsePortableBackup(body);
 const plan=planPortableRestore(entries,[{...t[0],id:'session:new'}],[{...f[0],id:'cache:other'}],()=>null);
 assert.deepEqual(plan.matches,[{track:'session:new',movie:'cache:other'}]);
});
test('missing files, ambiguous names, and existing links never change bindings',()=>{
 const rows=[{song:{name:'a.mp3',size:1},film:{name:'b.mov',size:2}}];
 const t={id:'t',name:'a.mp3',size:1},f={id:'f',name:'b.mov',size:2};
 assert.equal(planPortableRestore(rows,[t],[],()=>null).missing,1);
 assert.equal(planPortableRestore(rows,[t],[f,{...f,id:'g'}],()=>null).ambiguous,1);
 assert.equal(planPortableRestore(rows,[t],[f],()=>true).existing,1);
});
test('reject wrong schema, unsafe sizes and duplicate song rows before applying',()=>{
 assert.throws(()=>parsePortableBackup('{}'));
 const p={format:'RUNLU-MUSIC-SONG-FILM-LINKS',version:1,links:[{song:{name:'a',size:-1},film:{name:'b',size:1}}]};
 assert.throws(()=>parsePortableBackup(JSON.stringify(p)));
 p.links[0].song.size=1;p.links.push(p.links[0]);
 assert.throws(()=>parsePortableBackup(JSON.stringify(p)));
});
