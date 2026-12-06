// Experimental rules, not a claim of historical authenticity.
const pts=Array.from({length:25},(_,i)=>[i%5,Math.floor(i/5)]).concat([[5,1],[5,2],[5,3],[6,2]]);
const edges=[]; const add=(a,b)=>{if(!edges.some(([x,y])=>x===a&&y===b||x===b&&y===a))edges.push([a,b]);};
for(let i=0;i<25;i++){if(i%5<4)add(i,i+1);if(i<20)add(i,i+5);}
for(const p of [[0,6,12,18,24],[4,8,12,16,20],[10,6,2,8,14,18,22,16,10],[14,25,28,27,14],[14,26,28],[25,26,27]])for(let i=1;i<p.length;i++)add(p[i-1],p[i]);
const adj=(n,e)=>Array.from({length:n},(_,i)=>e.flatMap(([a,b])=>a===i?[b]:b===i?[a]:[]));
const ha=adj(29,edges),ba=adj(5,[[0,1],[0,2],[0,3],[1,2],[2,3],[2,4],[3,4]]);
const key=s=>s.b.join('')+':'+s.t+':'+!!s.first;
const count=(b,t)=>b.filter(x=>x===t).length;
export const blockStart=()=>({b:[1,1,0,2,2],t:1,first:true});
export const herdStart=()=>({b:pts.map((_,i)=>i<5?1:i>=20&&i<25?2:0),t:1});
export function moves(s,herd=false){const a=herd?ha:ba,o=3-s.t, out=[];for(let i=0;i<a.length;i++)if(s.b[i]===s.t&&(!s.first||i===0))for(const j of a[i])if(!s.b[j]&&(!herd||j<25||i>=25||count(s.b,s.t)===1||count(s.b,o)===1))out.push([i,j]);return out;}
function captures(b,i,t){const out=new Set(),o=3-t;for(const a of ha[i]){const dx=pts[a][0]-pts[i][0],dy=pts[a][1]-pts[i][1];if(b[a]!==o)continue;for(const c of ha[i])if(b[c]===o&&pts[c][0]===pts[i][0]-dx&&pts[c][1]===pts[i][1]-dy){out.add(a);out.add(c);}for(const c of ha[a])if(b[c]===t&&pts[c][0]===pts[a][0]+dx&&pts[c][1]===pts[a][1]+dy)out.add(a);}return [...out].sort((a,b)=>a-b);}
export function apply(s,m,herd=false){if(!moves(s,herd).some(x=>x[0]===m[0]&&x[1]===m[1]))throw Error('illegal move');const b=s.b.slice();b[m[0]]=0;b[m[1]]=s.t;if(herd){const c=captures(b,m[1],s.t); // deterministic survivor: lowest indexed threatened piece; experimental
if(c.length===count(b,3-s.t))c.shift();for(const i of c)b[i]=s.t;}return {b,t:3-s.t,first:false};}
export function terminal(s,herd=false){if(moves(s,herd).length)return null;return !herd||count(s.b,s.t)===1&&s.b[28]===s.t?3-s.t:0;}
export function solveBlock(){const states=new Map(),links=new Map(),q=[blockStart()];for(let i=0;i<q.length;i++){const s=q[i],k=key(s);if(states.has(k))continue;states.set(k,s);const next=moves(s).map(m=>apply(s,m));links.set(k,next.map(key));q.push(...next.filter(n=>!states.has(key(n))));}const val=new Map();for(const [k,a] of links)if(!a.length)val.set(k,-1);let changed=true;while(changed){changed=false;for(const [k,a] of links){if(val.has(k))continue;if(a.some(x=>val.get(x)===-1)){val.set(k,1);changed=true;}else if(a.every(x=>val.get(x)===1)){val.set(k,-1);changed=true;}}}return {states,values:new Map([...states.keys()].map(k=>[k,val.get(k)||0]))};}
const block=solveBlock();
const dist=Array(29).fill(Infinity);dist[28]=0;const queue=[28];for(let i=0;i<queue.length;i++)for(const j of ha[queue[i]])if(!Number.isFinite(dist[j])){dist[j]=dist[queue[i]]+1;queue.push(j);}
function score(s,t){const o=3-t,n=count(s.b,t),m=count(s.b,o);if(m===1||n===1){const weak=m===1?o:t, p=s.b.indexOf(weak),strong=3-weak;const exits=ha[p].filter(j=>!s.b[j]).length;const occupied=ha[28].filter(j=>s.b[j]===strong).length;const v=1000-25*dist[p]-12*exits+18*occupied;return weak===o?v:-v;}return 100*(n-m)+2*(moves({...s,t},true).length-moves({...s,t:o},true).length);}
function search(s,depth,a,b,t){const w=terminal(s,true);if(w!==null)return w===0?0:w===t?100000+depth:-100000-depth;if(!depth)return score(s,t);const max=s.t===t;let v=max?-Infinity:Infinity;for(const m of moves(s,true)){const x=search(apply(s,m,true),depth-1,a,b,t);v=max?Math.max(v,x):Math.min(v,x);if(max)a=Math.max(a,v);else b=Math.min(b,v);if(a>=b)break;}return v;}
export function choose(s,{herd=false,level='normal',random=Math.random}={}){const ms=moves(s,herd);if(!ms.length)return null;if(level==='easy')return ms[Math.floor(random()*ms.length)];const ranked=ms.map(m=>{const next=apply(s,m,herd);return {m,v:herd?search(next,level==='master'?2:1,-Infinity,Infinity,s.t):-(block.values.get(key(next))??0)};});ranked.sort((a,b)=>b.v-a.v);if(!herd&&level==='normal'&&ranked.length>1&&random()<0.30)return ranked[1].m;return ranked[0].m;}
export {edges,ha,key};
