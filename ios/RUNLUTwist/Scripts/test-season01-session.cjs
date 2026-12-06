'use strict';
const assert=require('node:assert/strict');
const {createSession}=require('./season01-session.cjs');
const data=require('./season01-levels.json');
const solutions=[{answerId:'already-open'},{lamp:240},{ids:[0,1,2,3]},{ids:[0,1,2],excluded:[0,2,3,4]},{ids:[1,2],guess:3},{actions:[{type:'letter'},...Array.from({length:3},(_,door)=>({type:'unlock',door,ticket:door}))]},{deletions:[0]}];
for(let i=0;i<solutions.length;i++){
 const s=createSession(i,3);
 assert.equal(s.levelId,data.levels[i].id);
 assert.equal(s.completed,false);
 assert.equal(s.nextEnabled,false);
 assert.equal(s.submit({}),false);
 assert.equal(s.nextEnabled,false);
 assert.equal(s.submit(solutions[i]),true);
 assert.equal(s.completed,true);
 assert.equal(s.nextEnabled,true);
 for(const lang of ['zh','en'])for(const k of ['title','story','hint','explanation'])assert.equal(s.text(lang)[k],data.levels[i][k][lang]);
 assert.equal(s.completed,true);
 assert.equal(createSession(i,3).completed,false);
}
for(let actual=0;actual<4;actual++){
 const s=createSession(4,actual);
 const expected=[[false,false],[false,true],[true,true],[true,false]][actual];
 assert.deepEqual([s.testCard(1),s.testCard(2)],expected);
 assert.equal(s.submit({ids:[1,2],guess:(actual+1)%4}),false);
 assert.equal(s.submit({ids:[1,2],guess:actual}),true);
}
const t=createSession(7);
assert.equal(t.timerEvent('pause',0),'idle');
assert.equal(t.submit({elapsed:1}),false);
assert.equal(t.timerEvent('start',100),'running');
assert.equal(t.timerEvent('pause',30099),'won');
assert.equal(t.completed,true);
assert.equal(t.nextEnabled,false);
assert.equal(t.timerEvent('red',30100),'won');
for(const [action,now] of [['pause',30100],['red',101],['tick',99],['tick',NaN]]){
 const s=createSession(7);s.timerEvent('start',100);
 assert.equal(s.timerEvent(action,now),'failed');
 assert.equal(s.timerEvent('pause',102),'failed');
 assert.equal(s.completed,false);
}
for(const i of [-1,8,1.5])assert.throws(()=>createSession(i),RangeError);
console.log('Season 01 session assertions passed');
