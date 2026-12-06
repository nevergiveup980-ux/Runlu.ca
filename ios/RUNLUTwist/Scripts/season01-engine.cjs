'use strict';
// Experimental season 01 logic only. No storage or UI side effects.
const evidence = [[0,1,2,4],[1,2,3,4],[0,1,3],[0,1,2,3],[0,1,2,3,4]];
const costs = [2,2,3,1,2];
const cards = [[true,'CC'],[false,'TT'],[true,'CT'],[true,'C'],[false,'TTT'],[false,'CC']];
const rules = [(g,s)=>/^C+$/.test(s),(g,s)=>g,(g,s)=>s.length===2,(g,s)=>s.length===2&&s[0]===s[1]];
function validIds(ids,n,max=n){return Array.isArray(ids)&&ids.length<=max&&new Set(ids).size===ids.length&&Array.from(ids).every(i=>Number.isInteger(i)&&i>=0&&i<n);}
function shadowWin(lamp){return Number.isFinite(lamp)&&lamp>=20&&lamp<=280&&140+(140-lamp)*.8-12>=25&&140+(140-lamp)*.8+12<=85;}
function thiefTruth(i){if(!validIds([i],4))throw new RangeError('suspect');const statements=[i===1,i===3,i!==2,i!==1&&i!==3];return statements[i];}
function proofWin(ids){return validIds(ids,4)&&ids.length===4&&ids.every(i=>!thiefTruth(i));}
function evidenceWin(ids,excluded){return validIds(ids,5)&&validIds(excluded,5)&&ids.reduce((s,i)=>s+costs[i],0)<=7&&excluded.length===4&&!excluded.includes(1)&&[0,1,2,3,4].filter(i=>ids.every(j=>evidence[j].includes(i))).join(',')==='1';}
function experimentWin(ids,guess,actual=3){if(!validIds(ids,6,2)||!validIds([guess],4)||!validIds([actual],4))return false;const possible=rules.map((_,i)=>i).filter(i=>ids.every(j=>rules[i](...cards[j])===rules[actual](...cards[j])));return possible.length===1&&possible[0]===guess;}
function ticketWin(actions){if(!Array.isArray(actions))return false;const tickets=new Set([0,1,2]),doors=new Set();let letter=false;for(const a of actions){if(!a)return false;if(a.type==='letter'){if(letter)return false;letter=true;tickets.add(3);}else if(a.type==='unlock'){if(!validIds([a.door],3)||doors.has(a.door)||!tickets.has(a.ticket)||(a.ticket!==3&&a.ticket!==a.door))return false;tickets.delete(a.ticket);doors.add(a.door);}else return false;}return doors.size===3&&tickets.size>0;}
function robotWin(deletions){return Array.isArray(deletions)&&deletions.length===1&&deletions[0]===0;}
function timerState(state,action,elapsed){if(state!=='running')return state;if(!Number.isFinite(elapsed)||elapsed<0)return 'failed';if(elapsed>=30000||action==='red')return 'failed';if(action==='pause')return 'won';return 'running';}
module.exports={shadowWin,thiefTruth,proofWin,evidenceWin,experimentWin,ticketWin,robotWin,timerState};
