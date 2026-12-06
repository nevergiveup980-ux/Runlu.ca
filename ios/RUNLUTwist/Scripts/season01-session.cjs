'use strict';
// Pure session controller; browser adapter and persistence are separate.
const data=require('./season01-levels.json');
const e=require('./season01-engine.cjs');
function createSession(index=0,actual=0){
 if(!Number.isInteger(index)||!data.levels[index])throw new RangeError('level');
 if(!Number.isInteger(actual)||actual<0||actual>3)throw new RangeError('rule');
 const level=data.levels[index];let won=false;
 function submit(input={}){
 if(won)return true;
 switch(level.engine){
 case 'choice':won=input.answerId===level.config.answerId;break;
 case 'shadow':won=e.shadowWin(input.lamp);break;
 case 'proof':won=e.proofWin(input.ids);break;
 case 'evidence':won=e.evidenceWin(input.ids,input.excluded);break;
 case 'experiment':won=e.experimentWin(input.ids,input.guess,actual);break;
 case 'ticket':won=e.ticketWin(input.actions);break;
 case 'robot':won=e.robotWin(input.deletions);break;
 // Timer must use a separate event-driven controller, not a submitted snapshot.
 default:return false;
 }return won;
 }
 let timer='running',started=null,last=null;
 function timerEvent(action,now){
 if(level.engine!=='timer')throw new Error('not timer level');
 if(timer!=='running')return timer;
 if(!Number.isFinite(now)||(last!==null&&now<last)){timer='failed';return timer;}
 if(started===null){if(action!=='start')return 'idle';started=now;last=now;return timer;}
 last=now;
 timer=e.timerState(timer,action,now-started);won=timer==='won';return timer;
 }
 return {levelId:level.id,submit,timerEvent,testCard(id){if(level.engine!=='experiment'||!Number.isInteger(id)||!level.config.cards[id])throw new RangeError('card');const [g,v]=level.config.cards[id];return [/^C+$/.test(v),g,v.length===2,v.length===2&&v[0]===v[1]][actual];},get completed(){return won;},get nextEnabled(){return won&&index+1<data.levels.length;},text(lang){const l=lang==='zh'?'zh':'en';return Object.fromEntries(['title','story','hint','explanation'].map(k=>[k,level[k][l]]));}};
}
module.exports={createSession};
