'use strict';
// Browser scene adapter. Requires a session and its matching level data.
function mountScene(root,level,session,lang,onWin){
 const zh=lang==='zh',c=level.config;
 const el=(tag,text,parent=root)=>{const n=document.createElement(tag);if(text)n.textContent=text;parent.append(n);return n;};
 const button=(label,fn,parent=root)=>{const b=el('button',label,parent);b.type='button';b.addEventListener('click',fn);return b;};
 root.replaceChildren();el('h2',level.title[lang]);el('p',level.story[lang]);
 const scene=el('section','');const feedback=el('p','');feedback.setAttribute('role','status');
 function submit(input){const ok=session.submit(input);feedback.textContent=ok?(zh?'挑战完成！':'Challenge complete!'):(zh?'继续探索。':'Keep exploring.');if(ok)onWin();return ok;}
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
 let pointer=null;lamp.addEventListener('pointerdown',e=>{pointer=e.pointerId;lamp.setPointerCapture(pointer);});
 lamp.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=svg.getScreenCTM();if(m)move(p.matrixTransform(m.inverse()).x);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])lamp.addEventListener(event,()=>{pointer=null;});break;}
 case 'proof':{
 const ids=new Set();for(const [i,s] of c.suspects.entries()){const label=el('label','',scene),box=el('input','',label);box.type='checkbox';label.append(document.createTextNode(zh?s+' 是窃贼时本人说谎':s+' would lie if guilty'));box.addEventListener('change',()=>box.checked?ids.add(i):ids.delete(i));}
 button(zh?'提交矛盾证明':'Submit contradiction',()=>submit({ids:[...ids]}),scene);break;}
 case 'evidence':{
 const ids=new Set(),excluded=new Set();let spent=0;const balance=el('p','',scene);const update=()=>balance.textContent=(zh?'剩余预算：':'Credits left: ')+(c.budget-spent);update();
 for(const r of c.records){const b=button(r[lang]+' · '+r.cost,()=>{if(ids.has(r.id)||spent+r.cost>c.budget)return;ids.add(r.id);spent+=r.cost;b.disabled=true;el('p',r[lang]+': '+r.people.map(i=>c.suspects[i]).join(', '),scene);update();},scene);}
 for(const [i,name] of c.suspects.entries()){const label=el('label','',scene),box=el('input','',label);box.type='checkbox';label.append(document.createTextNode((zh?'排除 ':'Exclude ')+name));box.addEventListener('change',()=>box.checked?excluded.add(i):excluded.delete(i));}
 button(zh?'提交证据':'Submit evidence',()=>submit({ids:[...ids],excluded:[...excluded]}),scene);break;}
 default:el('p',zh?'场景尚未接入。':'Scene not integrated yet.',scene);
 }
}
if(typeof module!=='undefined')module.exports={mountScene};
