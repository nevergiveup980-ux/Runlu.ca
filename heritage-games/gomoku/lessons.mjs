import {newBoard,play,winningMoves} from './engine.mjs';
const at=(x,y)=>y*15+x;
const make=(id,black,white,goal)=>({id,black:black.map(p=>at(...p)),white:white.map(p=>at(...p)),goal});
export const lessons=[make('five',[[3,7],[4,7],[5,7],[6,7]],[[2,7]],'win'),make('block',[[7,6],[8,8]],[[3,7],[4,7],[5,7],[6,7]],'block'),make('three',[[5,7],[6,7]],[[2,7]],'three'),make('four',[[5,7],[6,7],[7,7]],[],'four'),make('gap',[[3,7],[4,7],[6,7],[7,7]],[],'win'),make('fork',[[5,7],[6,7],[8,7],[7,5],[7,6],[7,8]],[[4,7],[7,4]],'fork')];
// Block lesson has exactly one open end.
lessons[1].black.push(at(2,7));
export function setup(l){const b=newBoard();for(const i of l.black)b[i]=1;for(const i of l.white)b[i]=2;return b;}
export function assess(l,i){const b=setup(l),r=play(b,i,1);if(!r)return false;const w=winningMoves(r.board,1);switch(l.goal){case 'win':return !!r.win.length;case 'block':return winningMoves(b,2).includes(i)&&!winningMoves(r.board,2).length;case 'three':return [at(4,7),at(7,7)].includes(i);case 'four':return w.length>=2;case 'fork':return i===at(7,7)&&w.includes(at(9,7))&&w.includes(at(7,9));default:return false;}}
export function answers(l){return setup(l).flatMap((v,i)=>!v&&assess(l,i)?[i]:[]);}
