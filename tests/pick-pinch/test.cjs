const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../../play/pick-pinch/index.html','utf8');
const elements=new Map();const element=()=>({hidden:true,style:{},dataset:{},classList:{toggle(){}},append(){},setAttribute(){},innerHTML:'',textContent:''});
const document={getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},querySelectorAll(){return []},createElement:element};
const ctx={document,localStorage:{getItem(){return null},setItem(){}},confirm:()=>true};vm.createContext(ctx);
let js=html.match(/<script>([\s\S]*?)<\/script>/)[1];js=js.replace('reset();})();',`reset();globalThis.api={forecast, danger,click,render,moves,captures,count,shrink,reconcile,targetSize,step,reset,get:()=>({N,startSize,s,logs,sel,threat,h}),set:(x)=>{N=x.N;s=x.s;logs=x.logs||[];sel=x.sel??-1;threat=x.threat??false;h=[];}};})();`);vm.runInContext(js,ctx);const a=ctx.api;let checks=0;function ok(x){assert(x);checks++}function state(n,counts){let b=Array(n*n).fill(0),pos=0;counts.forEach((c,p)=>{for(let k=0;k<c;k++)b[pos++]=p+1});return {b,turn:1,ply:1,quiet:0,last:[],alive:counts.map((c,i)=>i+1).filter(p=>counts[p-1]),score:[0,0,0,0],done:false,msg:'',notice:''};}
for(const [counts,target] of [[[6,6],6],[[6,4],6],[[5,4],5],[[4,3],4],[[3,2],3],[[1,1],3]]){let s=state(11,counts);a.set({N:11,s});a.reconcile(s);ok(a.get().N===target);for(let p of s.alive){ok(a.count(s.b,p)===counts[p-1]);ok(a.moves(s.b,p,target).length>0)}}
for(let n of [9,11,13]){a.set({N:n,s:state(n,[6,6,6,6])});a.reset();let x=a.get();ok(x.N===n&&x.startSize===n);ok(x.s.alive.every(p=>a.count(x.s.b,p)===6));ok(x.s.alive.every(p=>a.moves(x.s.b,p,n).length));}
let s=state(13,[6,6,6,0]);a.set({N:13,s});a.reconcile(s);ok(a.get().N===9);ok(s.alive.every(p=>a.count(s.b,p)===6));
// Corrected rule: blocked faction is removed only when its turn arrives.
s=state(9,[0,0]);s.b=Array(81).fill(0);s.b[0]=3;s.b[1]=1;s.b[9]=2;s.b[72]=1;s.b[80]=2;s.alive=[1,2,3];s.turn=3;a.set({N:9,s});a.reconcile(s);ok(!s.alive.includes(3)&&!s.b.includes(3));ok(a.get().N===3);
// A full 3x3 target cannot fit ten pieces: retain the original board atomically.
s=state(9,[5,5]);a.set({N:9,s});let old=JSON.stringify(s);ok(a.shrink(s,3)===false);ok(a.get().N===9&&JSON.stringify(s)===old);
// Undo crosses elimination and shrink, restoring all snapshot fields.
s=state(9,[0,0]);s.b=Array(81).fill(0);s.b[0]=3;s.b[1]=1;s.b[9]=2;s.b[72]=1;s.b[80]=2;s.alive=[1,2,3];s.turn=2;a.set({N:9,s,sel:80,threat:true,logs:['prior']});let before=JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v);a.step(80,79);ok(a.get().N===3);document.getElementById('undo').onclick();ok(JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v)===before);
// Dynamic size retried in an existing duel without another elimination.
s=state(6,[4,3]);a.set({N:6,s});a.reconcile(s);ok(a.get().N===4);
// Capture semantics from v1.5: pinch and pick.
let b=Array(25).fill(0);b[12]=1;b[13]=2;b[14]=1;ok(a.captures(b,12,1,5).includes(13));b[14]=0;b[11]=3;ok(a.captures(b,12,1,5).length===2);
// v1.7 free-distance movement, blocking, validation, final-square captures, threats.
function boardState(n,placements,alive=[1,2,3,4]){let s=state(n,[]);s.b=Array(n*n).fill(0);for(let [i,p] of placements)s.b[i]=p;s.alive=alive;return s;}
s=boardState(9,[[40,1],[0,2],[8,3],[80,4]]);a.set({N:9,s});let destinations=a.moves(s.b,1).filter(([f])=>f===40).map(([,t])=>t);ok(destinations.length===16);for(let t of [4,76,36,44,39,41])ok(destinations.includes(t));ok(!destinations.includes(40)&&!destinations.includes(30));
// Own and enemy pieces both stop rays; squares beyond a blocker are unreachable.
s.b[42]=2;s.b[38]=1;s.b[22]=3;s.b[58]=4;destinations=a.moves(s.b,1).filter(([f])=>f===40).map(([,t])=>t);ok(destinations.length===4);ok([31,49,39,41].every(t=>destinations.includes(t)));ok(!destinations.includes(42)&&!destinations.includes(43)&&!destinations.includes(38)&&!destinations.includes(37));
a.set({N:9,s});for(let [f,t] of [[40,43],[40,30],[40,42],[0,9],[40,40],[40,-1],[40,81]]){let before=JSON.stringify(a.get());ok(a.step(f,t)===false);ok(JSON.stringify(a.get())===before);}
// Green destinations and click routing use the very same long-distance move list.
s=boardState(9,[[40,1],[0,2],[8,3],[80,4]]);a.set({N:9,s});a.click(40);ok(a.get().sel===40);a.click(4);ok(a.get().s.b[4]===1&&a.get().s.b[40]===0);ok(a.get().s.turn===2);ok(a.get().logs[0].includes('5,5 → 1,5'));document.getElementById('undo').onclick();ok(a.get().s.b[40]===1&&a.get().sel===40&&a.get().s.turn===1);
// Pinch is executed at the final square after a five-square slide.
s=boardState(9,[[74,1],[29,2],[38,1],[0,2],[8,3],[80,4]]);a.set({N:9,s,sel:74,threat:true,logs:['before']});let snap=JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v);ok(a.step(74,29)===false); // occupied target
// Land on (4,3), enemy (4,4), friendly (4,5).
s=boardState(9,[[74,1],[30,2],[31,1],[0,2],[8,3],[80,4]]);a.set({N:9,s,sel:74,threat:true,logs:['before']});snap=JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v);ok(a.step(74,29));ok(a.get().s.b[30]===0&&a.get().s.score[0]===1&&a.get().s.quiet===0);document.getElementById('undo').onclick();ok(JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v)===snap);
// Pick: long vertical move lands between two enemies with empty outer squares.
s=boardState(9,[[74,1],[28,2],[30,3],[0,2],[8,3],[80,4]]);a.set({N:9,s});ok(a.step(74,29));ok(a.get().s.b[28]===0&&a.get().s.b[30]===0&&a.get().s.score[0]===2);
// No capture while travelling past a potential intermediate capture square.
s=boardState(9,[[74,1],[48,2],[49,1],[0,2],[8,3],[80,4]]);a.set({N:9,s});ok(a.step(74,29));ok(a.get().s.b[48]===2&&a.get().s.score[0]===0);
// Danger sees an opponent sliding from far away to a pinch square.
s=boardState(9,[[30,1],[31,2],[74,2],[0,3],[8,4]]);a.set({N:9,s});ok(a.danger().has(30));s.b[56]=3;ok(!a.danger().has(30));
// Long move captures last enemy, clears it, shrinks, and undo restores everything.
s=boardState(9,[[74,1],[30,3],[31,1],[0,2]] ,[1,2,3]);a.set({N:9,s,sel:74,threat:true,logs:['setup']});snap=JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v);ok(a.step(74,29));ok(!a.get().s.alive.includes(3)&&!a.get().s.b.includes(3));ok(a.get().N===3);ok(a.get().s.alive.every(p=>a.moves(a.get().s.b,p,3).length));document.getElementById('undo').onclick();ok(JSON.stringify(a.get(),(k,v)=>k==='h'?undefined:v)===snap);
console.log('v1.7 targeted movement / blockers / captures / threats / shrink / undo: PASS');
let seed=123456;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};let plies=0,shrinks=0,eliminations=0;
for(let game=0;game<100;game++){a.set({N:[9,11,13][game%3],s:state(9,[6,6,6,6])});a.reset();for(let k=0;k<500&&!a.get().s.done;k++){let x=a.get(),ms=a.moves(x.s.b,x.s.turn,x.N);ok(ms.length>0);let [f,t]=ms[Math.floor(rand()*ms.length)],prevN=x.N,alive=x.s.alive.length; a.step(f,t);let y=a.get();plies++;if(y.N<prevN)shrinks++;eliminations+=alive-y.s.alive.length;ok(y.s.b.length===y.N*y.N);ok(y.s.b.every(p=>!p||y.s.alive.includes(p)));if(!y.s.done)ok(a.moves(y.s.b,y.s.turn,y.N).length>0);}}
console.log(JSON.stringify({checks,randomGames:100,plies,shrinks,eliminations,result:'PASS'},null,2));
let accepted=0,deferred=0;for(let k=0;k<1000;k++){let n=9,counts=[1+Math.floor(rand()*6),1+Math.floor(rand()*6)];let s=state(n,[0,0]);s.alive=[1,2];s.b=Array(n*n).fill(0);for(let p of s.alive)for(let j=0;j<counts[p-1];j++){let i;do{i=Math.floor(rand()*81)}while(s.b[i]);s.b[i]=p;}a.set({N:n,s});let before=JSON.stringify(s),target=Math.max(3,...counts);if(a.shrink(s,target)){accepted++;ok(a.get().N===target);ok(s.alive.every(p=>a.count(s.b,p)===counts[p-1]&&a.moves(s.b,p,target).length>0));}else{deferred++;ok(a.get().N===n&&JSON.stringify(s)===before)}}
console.log(JSON.stringify({shrinkStressCases:1000,accepted,deferred,checks,result:'PASS'},null,2));
// Every candidate on a 3x3 board with a faction of eight stones is immobile.
s=state(9,[8,1]);a.set({N:9,s});let unchanged=JSON.stringify(s);ok(!a.shrink(s,3));ok(a.get().N===9&&JSON.stringify(s)===unchanged);

// v1.8 forecast must be pure, use captures at landing and permit risky moves.
s=boardState(9,[[74,1],[30,2],[31,1],[0,2],[8,3],[80,4]]);a.set({N:9,s});let pure=JSON.stringify(a.get());ok(a.forecast(74,29).cap.length===1);ok(JSON.stringify(a.get())===pure);
s=boardState(9,[[74,1],[30,2],[1,2],[0,3],[80,4]]);a.set({N:9,s});ok(a.forecast(74,29).risk);pure=JSON.stringify(a.get());a.render();ok(JSON.stringify(a.get())===pure);ok(a.step(74,29));ok(a.get().s.notice.includes('反吃风险'));document.getElementById('undo').onclick();ok(JSON.stringify(a.get())===pure);
document.getElementById('duel').onclick();ok(a.get().N===6);ok(a.get().s.alive.length===2);ok([1,2].every(p=>a.count(a.get().s.b,p)===6));ok(a.get().s.alive.every(p=>a.moves(a.get().s.b,p,6).length));document.getElementById('four').onclick();ok(a.get().N===11&&a.get().s.alive.length===4);
console.log(JSON.stringify({v18:'PASS',checks}));
