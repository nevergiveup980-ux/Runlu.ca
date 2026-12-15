'use strict';
// Browser scene adapter. Requires a session and its matching level data.
function mountScene(root,level,session,lang,onWin,lifecycle){
 const zh=lang==='zh',c=level.config;
 const el=(tag,text,parent=root)=>{const n=document.createElement(tag);if(text)n.textContent=text;parent.append(n);return n;};
 const button=(label,fn,parent=root)=>{const b=el('button',label,parent);b.type='button';b.addEventListener('click',fn);return b;};
 root.replaceChildren();el('h2',level.title[lang]);el('p',level.story[lang]);
 const scene=el('section','');const feedback=el('p','');feedback.setAttribute('role','status');
 function submit(input,why){const ok=session.submit(input);feedback.textContent=ok?(zh?'挑战完成！':'Challenge complete!'):(why?.()??(zh?'继续探索。':'Keep exploring.'));if(ok)onWin();return ok;}
 switch(level.engine){
 case 'choice':{
 const choices=[['closed','箱门一直关闭','The door remained closed'],['already-open','箱门在今天开始前已打开','The door was already open before today'],['deleted','日志被删除','The log was deleted']];
 for(const [id,z,en] of choices)button(zh?z:en,()=>submit({answerId:id}),scene);break;}
 case 'shadow':{
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 300 220');svg.style.width='100%';svg.style.touchAction='none';scene.append(svg);
 function shape(tag,attrs){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);return n;}
 shape('rect',{x:25,y:176,width:60,height:30,fill:'#d8b65e'});shape('circle',{cx:140,cy:130,r:14,fill:'#64748b'});
 shape('rect',{x:132,y:144,width:16,height:36,rx:5,fill:'#64748b'});
 const shadow=shape('ellipse',{cx:140,cy:190,rx:12,ry:7,fill:'#263746'});
 const lamp=shape('circle',{cx:140,cy:35,r:15,fill:'#e9bd42'});
 const slider=el('input','',scene);slider.type='range';slider.min=20;slider.max=280;slider.value=140;slider.setAttribute('aria-label',zh?'光源位置':'Light position');
 function move(x){x=Math.max(20,Math.min(280,x));lamp.setAttribute('cx',x);shadow.setAttribute('cx',140+(140-x)*.8);slider.value=x;submit({lamp:x});}
 slider.addEventListener('input',()=>move(Number(slider.value)));
 let pointer=null;lamp.addEventListener('pointerdown',e=>{if(pointer!==null||!e.isPrimary)return;pointer=e.pointerId;lamp.setPointerCapture(pointer);});
 lamp.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();if(m)move(p.matrixTransform(m.inverse()).x);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])lamp.addEventListener(event,e=>{if(e.pointerId===pointer)pointer=null;});break;}
 case 'proof':{
 el('p',zh?'一次只假设一人是窃贼。只判断那个人自己的话：如果与假设矛盾，就勾选该项。这里不是让你选出窃贼。':'Assume one person at a time is the thief. Check only that person’s own statement. Tick the box if it contradicts the assumption. You are not choosing a culprit.',scene);
 const ids=new Set();for(const [i,s] of c.suspects.entries()){const label=el('label','',scene),box=el('input','',label);box.type='checkbox';label.append(document.createTextNode(zh?s+' 是窃贼时本人说谎':s+' would lie if guilty'));box.addEventListener('change',()=>{box.checked?ids.add(i):ids.delete(i);if(!session.completed)feedback.textContent='';});}
 button(zh?'提交矛盾证明':'Submit contradiction',()=>submit({ids:[...ids]},()=>zh?'证明还不完整。请逐个核对假设与该人自己的陈述。':'The proof is incomplete. Check each assumption against that person’s own statement.'),scene);scene.append(feedback);break;}
 case 'evidence':{
 const ids=new Set(),excluded=new Set(),buttons=new Map();let spent=0;const balance=el('p','',scene);
 const files=el('div','',scene);
 const records=el('ul','',scene);records.hidden=true;
 function update(){
  const left=c.budget-spent;
  balance.textContent=(zh?'剩余预算：':'Credits left: ')+left;
  for(const r of c.records){
   const b=buttons.get(r.id),bought=ids.has(r.id),tooExpensive=r.cost>left;
   b.disabled=bought||tooExpensive;
   b.textContent=r[lang]+' · '+r.cost+(bought?(zh?' · 已购买':' · Purchased'):tooExpensive?(zh?' · 预算不足':' · Not enough credits'):'');
   b.style.opacity=b.disabled?'.8':'';
  }
 }
 for(const r of c.records){buttons.set(r.id,button(r[lang]+' · '+r.cost,()=>{
  if(ids.has(r.id)||spent+r.cost>c.budget)return;
  ids.add(r.id);spent+=r.cost;records.hidden=false;
  el('li',r[lang]+': '+r.people.map(i=>c.suspects[i]).join(', '),records);
  if(!session.completed)feedback.textContent='';update();
 },files));}update();
 el('p',zh?'只排除至少有一份已购档案未列出的人。':'Exclude someone only if at least one purchased record does not list them.',scene);
 for(const [i,name] of c.suspects.entries()){const label=el('label','',scene),box=el('input','',label);box.type='checkbox';label.append(document.createTextNode((zh?'排除 ':'Exclude ')+name));box.addEventListener('change',()=>{box.checked?excluded.add(i):excluded.delete(i);if(!session.completed)feedback.textContent='';});}
 function explain(){
  if(!ids.size)return zh?'请先购买档案，再提交排除项。':'Purchase a record before submitting exclusions.';
  const unsupported=[...excluded].filter(i=>c.records.every(r=>!ids.has(r.id)||r.people.includes(i)));
  const names=unsupported.map(i=>c.suspects[i]).join(zh?'、':', ');
  if(unsupported.length){
   const reset=spent===c.budget?(zh?'预算已用完，可点「重新挑战」换一组档案。':'You’re out of credits. Use Restart to try a different set of records.'):'';
   return zh?'现有档案还不能排除：'+names+'。'+reset:'The records you bought don’t rule out: '+names+'.'+(reset?' '+reset:'');
  }
  return zh?'请依据已购档案排除四人，再提交。':'Use the purchased records to rule out four people, then submit.';
 }
 button(zh?'提交证据':'Submit evidence',()=>submit({ids:[...ids],excluded:[...excluded]},explain),scene);scene.append(feedback);break;}
 case 'experiment':{
 const ids=[];let guess=-1;const remaining=el('p','',scene);const buttons=[],choices=[];const update=()=>{remaining.textContent=(zh?'剩余实验：':'Tests left: ')+(c.budget-ids.length);if(ids.length>=c.budget)buttons.forEach(b=>b.disabled=true);};
 for(const [i,[gold,shapes]] of c.cards.entries()){const b=button((gold?'🟨 ':'⬜ ')+shapes.replace(/C/g,'●').replace(/T/g,'▲'),()=>{if(ids.includes(i)||ids.length>=c.budget)return;ids.push(i);b.disabled=true;b.textContent+=' · '+(session.testCard(i)?(zh?'接收':'Accepted'):(zh?'拒绝':'Rejected'));update();},scene);buttons.push(b);}
 update();for(const [i,name] of (zh?c.rulesZh:c.rulesEn).entries()){const b=button(name,()=>{guess=i;for(const x of choices)x.setAttribute('aria-pressed',String(x===b));},scene);choices.push(b);b.setAttribute('aria-pressed','false');} 
 button(zh?'提交结论':'Submit conclusion',()=>submit({ids,guess}),scene);break;}
 case 'ticket':{
 const actions=[],tickets=new Set(c.initialTickets),doors=new Set();let active=null;const panel=el('div','',scene);
 const colors=zh?['红','蓝','金','万能']:['Red','Blue','Gold','Universal'];
 function draw(){panel.replaceChildren();for(const t of tickets){const b=button(colors[t]+' 🎫',()=>{active=t;draw();},panel);b.setAttribute('aria-pressed',String(active===t));}
 for(const d of c.doors){const b=button(colors[d]+(doors.has(d)?' 🔓':' 🔒'),()=>{if(active===null||!tickets.has(active)||(active!==d&&active!==3))return;actions.push({type:'unlock',door:d,ticket:active});tickets.delete(active);doors.add(d);active=null;draw();if(doors.size===3)submit({actions});},panel);b.disabled=doors.has(d);}
 el('p',(zh?'剩余通行证：':'Tickets left: ')+tickets.size,panel);}
 const letter=button(zh?'城堡欢迎信 ✉':'Castle welcome letter ✉',()=>{letter.disabled=true;actions.push({type:'letter'});tickets.add(c.letterTicket);draw();if(doors.size===3)submit({actions});},scene);draw();break;}
 case 'robot':{
 const tokens=zh?c.tokensZh:c.tokensEn;let deleted=null;const lamp=el('p','💡',scene);lamp.setAttribute('aria-label',zh?'灯亮':'Light on');const words=el('div','',scene);
 const bs=tokens.map((word,i)=>button(word,()=>{if(deleted!==null)return;deleted=i;bs[i].hidden=true;bs.forEach(b=>b.disabled=true);execute.disabled=false;},words));
 const execute=button(zh?'执行指令':'Execute command',()=>{execute.disabled=true;if(submit({deletions:[deleted]})){lamp.textContent='⚫';lamp.setAttribute('aria-label',zh?'灯灭':'Light off');}},scene);execute.disabled=true;break;}
 case 'timer':{
 const toolbar=el('div','',scene),display=el('p','00:30',scene);display.setAttribute('role','timer');
 const start=performance.now(), wallStart=Date.now();session.timerEvent('start',start);let interval=null,finished=false;
 const controls=[];function finish(action){if(finished)return;const now=performance.now();
 const interrupted=action==='inactive'||(lifecycle&&!lifecycle.isActive());
 if(interrupted||(lifecycle&&Date.now()-wallStart>=c.durationMs)) action='red';
 const state=session.timerEvent(action,now);display.textContent='00:'+String(Math.max(0,Math.ceil((c.durationMs-(now-start))/1000))).padStart(2,'0');if(state==='running')return;finished=true;clearInterval(interval);controls.forEach(b=>b.disabled=true);feedback.textContent=state==='won'?(zh?'挑战完成！':'Challenge complete!'):interrupted?(zh?'计时已中断，请重新挑战。':'Timer interrupted. Restart the challenge.'):(zh?'挑战失败。':'Challenge failed.');if(state==='won')onWin();}
 const pause=button('Ⅱ',()=>finish('pause'),toolbar);pause.setAttribute('aria-label',zh?'暂停':'Pause');controls.push(pause);
 for(const name of (zh?['停止','保持','冻结']:['STOP','HOLD','FREEZE'])){const b=button(name,()=>finish('red'),scene);b.style.background='#a33';b.style.color='white';controls.push(b);}
 const unsubscribe=lifecycle?.onInactive(()=>finish('inactive'));
 if(!finished)interval=setInterval(()=>{if(!root.contains(display)){clearInterval(interval);return;}finish('tick');},100);return ()=>{finished=true;clearInterval(interval);unsubscribe?.();};}
 default:el('p',zh?'场景尚未接入。':'Scene not integrated yet.',scene);
 }
}
if(typeof module!=='undefined')module.exports={mountScene};
