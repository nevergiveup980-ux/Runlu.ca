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
export const HERD_THREE = 'rhg-014-three-moves';
export const herdStart=(rules)=>({b:pts.map((_,i)=>i<5?1:i>=20&&i<25?2:0),t:1,
  ...(rules === HERD_THREE ? { rules } : {})});
export function herdChaser(s) {
  if (count(s.b, 1) === 1) return 2;
  if (count(s.b, 2) === 1) return 1;
  return 0;
}

function ordinaryMoves(s, herd = false) {
  const adjacency = herd ? ha : ba;
  const penOpen = herd && herdChaser(s) !== 0;
  const options = [];
  for (let from = 0; from < adjacency.length; from++) {
    if (s.b[from] !== s.t || (s.first && from !== 0)) continue;
    for (const to of adjacency[from]) {
      if (!s.b[to] && (!herd || to < 25 || from >= 25 || penOpen)) options.push([from, to]);
    }
  }
  return options;
}
function captures(b,i,t){const out=new Set(),o=3-t;for(const a of ha[i]){const dx=pts[a][0]-pts[i][0],dy=pts[a][1]-pts[i][1];if(b[a]!==o)continue;for(const c of ha[i])if(b[c]===o&&pts[c][0]===pts[i][0]-dx&&pts[c][1]===pts[i][1]-dy){out.add(a);out.add(c);}for(const c of ha[a])if(b[c]===t&&pts[c][0]===pts[a][0]+dx&&pts[c][1]===pts[a][1]+dy)out.add(a);}return [...out].sort((a,b)=>a-b);}
// Only triples with two real links and one unchanged direction can convert.
const pushLines = ha.map((neighbors, point) => {
  const lines = [];
  for (const ally of neighbors) {
    const dx = pts[ally][0] - pts[point][0];
    const dy = pts[ally][1] - pts[point][1];
    for (const target of ha[ally]) {
      if (pts[target][0] === pts[ally][0] + dx && pts[target][1] === pts[ally][1] + dy) {
        lines.push([ally, target]);
      }
    }
    for (const target of neighbors) {
      if (pts[target][0] === pts[point][0] - dx && pts[target][1] === pts[point][1] - dy) {
        lines.push([ally, target]);
      }
    }
  }
  return lines;
});

function conversions(b, point, player, rules) {
  const targets = new Set(captures(b, point, player));
  if (rules === HERD_THREE) {
    for (const [ally, enemy] of pushLines[point]) {
      if (b[ally] === player && b[enemy] === 3 - player) targets.add(enemy);
    }
  }
  return [...targets].sort((a, b) => a - b);
}
// A vacancy slides towards a neighbor of the blocked piece on the unchanged graph.
function relief(s, lone) {
  const distance = Array(ha.length).fill(Infinity);
  const queue = ha[lone].slice();
  for (const point of queue) distance[point] = 0;
  for (let i = 0; i < queue.length; i++) {
    const point = queue[i];
    for (const next of ha[point]) {
      if (next === lone || distance[next] !== Infinity) continue;
      distance[next] = distance[point] + 1;
      queue.push(next);
    }
  }
  const remaining = Math.min(...distance.filter((_, point) => !s.b[point]));
  const options = ordinaryMoves({ ...s, t: 3 - s.t }, true).filter(([from, to]) =>
    remaining !== Infinity && distance[to] === remaining && distance[from] === remaining - 1);
  return { kind: options.length ? 'relief' : 'unresolved', actor: 3 - s.t, options, remaining };
}

export function herdTurn(s) {
  const options = ordinaryMoves(s, true);
  const lone = count(s.b, s.t) === 1 ? s.b.indexOf(s.t) : -1;
  if (!options.length && lone >= 0 && lone !== 28) return relief(s, lone);
  return { kind: 'normal', actor: s.t, options };
}

export function actor(s, herd = false) {
  return herd ? herdTurn(s).actor : s.t;
}

export function moves(s, herd = false) {
  return herd ? herdTurn(s).options : ordinaryMoves(s);
}

function advance(s, m, player, herd) {
  const b = s.b.slice();
  b[m[0]] = 0;
  b[m[1]] = player;
  if (herd) {
    const opponent = 3 - player;
    const converted = conversions(b, m[1], player, s.rules);
    // The lowest indexed threatened piece survives an otherwise complete conversion.
    if (converted.length === count(b, opponent)) converted.shift();
    for (const point of converted) b[point] = player;
  }
  return { b, t: 3 - player, first: false, ...(s.rules === HERD_THREE ? { rules: s.rules } : {}) };
}

export function apply(s, m, herd = false) {
  const turn = herd ? herdTurn(s) : { options: ordinaryMoves(s), actor: s.t };
  if (!turn.options.some(([from, to]) => from === m[0] && to === m[1])) throw Error('illegal move');
  return advance(s, m, turn.actor, herd);
}

export function terminal(s, herd = false) {
  if (!herd) return ordinaryMoves(s).length ? null : 3 - s.t;
  const turn = herdTurn(s);
  if (turn.kind !== 'normal' || turn.options.length) return null;
  return count(s.b, s.t) === 1 && s.b[28] === s.t ? 3 - s.t : 0;
}
export function outcome(history, herd = false) {
  const state = history[history.length - 1];
  const winner = terminal(state, herd);
  if (winner !== null) return winner;
  const repeated = key(state);
  return history.filter(past => key(past) === repeated).length >= 3 ? 0 : null;
}

export function solveBlock(){const states=new Map(),links=new Map(),q=[blockStart()];for(let i=0;i<q.length;i++){const s=q[i],k=key(s);if(states.has(k))continue;states.set(k,s);const next=moves(s).map(m=>apply(s,m));links.set(k,next.map(key));q.push(...next.filter(n=>!states.has(key(n))));}const val=new Map();for(const [k,a] of links)if(!a.length)val.set(k,-1);let changed=true;while(changed){changed=false;for(const [k,a] of links){if(val.has(k))continue;if(a.some(x=>val.get(x)===-1)){val.set(k,1);changed=true;}else if(a.every(x=>val.get(x)===1)){val.set(k,-1);changed=true;}}}return {states,values:new Map([...states.keys()].map(k=>[k,val.get(k)||0]))};}
const block=solveBlock();
const dist=Array(29).fill(Infinity);dist[28]=0;const queue=[28];for(let i=0;i<queue.length;i++)for(const j of ha[queue[i]])if(!Number.isFinite(dist[j])){dist[j]=dist[queue[i]]+1;queue.push(j);}
function conversionThreat(s, side) {
  const turn = herdTurn({ ...s, t: side });
  if (turn.actor !== side) return 0;
  const current = count(s.b, side);
  return Math.max(0, ...turn.options.map(move =>
    count(advance(s, move, side, true).b, side) - current));
}

function score(s, side, turn) {
  const opponent = 3 - side;
  const material = count(s.b, side) - count(s.b, opponent);
  const chaser = herdChaser(s);
  const weak = chaser ? 3 - chaser : 0;
  let position = 0;
  if (weak) {
    const point = s.b.indexOf(weak);
    const strong = 3 - weak;
    const exits = ha[point].filter(next => !s.b[next]).length;
    const tipBlockers = ha[28].filter(next => s.b[next] === strong).length;
    const advantage = 120 - 18 * dist[point] - 10 * exits + 12 * tipBlockers;
    position = weak === side ? -advantage : advantage;
  }
  const pressure = conversionThreat(s, side) - conversionThreat(s, opponent);
  const reliefRisk = turn.kind === 'relief' ? (turn.actor === side ? -26 : 26) : 0;
  return 85 * material + position + 40 * pressure + reliefRisk;
}

function search(s, depth, alpha, beta, side) {
  const turn = herdTurn(s);
  if (turn.kind === 'unresolved') return 0;
  if (!turn.options.length) {
    const winner = count(s.b, s.t) === 1 && s.b[28] === s.t ? 3 - s.t : 0;
    return winner === 0 ? 0 : winner === side ? 100000 + depth : -100000 - depth;
  }
  if (depth === 0) return score(s, side, turn);
  const maximize = turn.actor === side;
  let best = maximize ? -Infinity : Infinity;
  for (const move of turn.options) {
    const value = search(advance(s, move, turn.actor, true), depth - 1, alpha, beta, side);
    best = maximize ? Math.max(best, value) : Math.min(best, value);
    if (maximize) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

export function choose(s, { herd = false, level = 'normal', random = Math.random } = {}) {
  const turn = herd ? herdTurn(s) : { options: ordinaryMoves(s), actor: s.t };
  if (!turn.options.length) return null;
  if (level === 'easy') {
    if (herd && s.rules === HERD_THREE) {
      const size = count(s.b, turn.actor);
      const options = turn.options.map(move => {
        const next = advance(s, move, turn.actor, true);
        return { move, value: count(next.b, turn.actor) - size - conversionThreat(next, 3 - turn.actor) };
      });
      const best = Math.max(...options.map(option => option.value));
      const safe = options.filter(option => option.value === best);
      return safe[Math.floor(random() * safe.length)].move;
    }
    return turn.options[Math.floor(random() * turn.options.length)];
  }
  const ranked = turn.options.map(move => {
    const next = advance(s, move, turn.actor, herd);
    const value = herd
      ? search(next, level === 'master' ? 2 : 1, -Infinity, Infinity, turn.actor)
      : -(block.values.get(key(next)) ?? 0);
    return { move, value };
  });
  ranked.sort((a, b) => b.value - a.value);
  if (!herd && level === 'normal' && ranked.length > 1 && random() < 0.30) return ranked[1].move;
  return ranked[0].move;
}
export {edges,ha,key};
