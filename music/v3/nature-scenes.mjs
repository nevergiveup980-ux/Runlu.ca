// Procedural illustrations, not photographic video. No external assets.
export const natureModes=['landscape','spring','summer','autumn','winter','cosmos'];
export function drawNature(ctx,w,h,t,mode='landscape',bands=[0,0,0]){
 if(!natureModes.includes(mode))throw Error('Unknown nature mode');
 if(!(w>0&&h>0&&Number.isFinite(t)))return;
 const bass=Math.max(0,Math.min(1,Number(bands[0])||0));
 const mid=Math.max(0,Math.min(1,Number(bands[1])||0));
 const high=Math.max(0,Math.min(1,Number(bands[2])||0));
 ctx.save();
 try{
 const sky=ctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,mode==='cosmos'?'#070d24':mode==='winter'?'#354b60':'#193e42');
 sky.addColorStop(1,mode==='cosmos'?'#30213f':'#c4a97a');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 if(mode==='cosmos'){
  for(let i=0;i<140;i++){
   const a=i*2.39996+t*.025,r=(i%47)/47*Math.min(w,h)*.55;
   ctx.globalAlpha=.25+.65*(.5+.5*Math.sin(i+t*(.4+high)));
   ctx.fillStyle=i%4?'#e4e6ff':'#f5ce86';ctx.beginPath();ctx.arc(w/2+Math.cos(a)*r*(1+bass*.1),h/2+Math.sin(a)*r*.65,1+i%3*.5,0,Math.PI*2);ctx.fill();
  }return;
 }
 for(let j=0;j<3;j++){
  ctx.fillStyle=['#667c77','#405f59','#24453f'][j];ctx.beginPath();ctx.moveTo(0,h);
  for(let i=0;i<=80;i++){const x=i*w/80,y=h*(.38+j*.09)+Math.sin(i*.12+j*2)*h*.09+Math.cos(i*.23+j)*h*.035;ctx.lineTo(x,y);}
  ctx.lineTo(w,h);ctx.closePath();ctx.fill();
 }
 ctx.fillStyle='#345b59';ctx.fillRect(0,h*.65,w,h*.35);
 for(let j=0;j<12;j++){
  ctx.globalAlpha=.12+j*.015;ctx.strokeStyle='#e7d5a5';ctx.beginPath();
  for(let i=0;i<=80;i++){const x=i*w/80,y=h*(.66+j*.027)+Math.sin(i*.18+t*.8+j)*(1+bass*4);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
 }
 for(let i=0;i<5;i++){
  const x=((i*w*.29+t*(3+mid*2))%(w*1.4)+w*1.4)%(w*1.4)-w*.2;
  ctx.globalAlpha=.12;ctx.fillStyle='#fff1d6';ctx.beginPath();ctx.ellipse(x,h*(.12+i%3*.08),w*.16,h*.035,0,0,Math.PI*2);ctx.fill();
 }
 if(mode!=='landscape')for(let i=0;i<64;i++){
  const speed=mode==='spring'?75:mode==='winter'?15:22;
  const y=((i*71+t*speed)%h+h)%h,x=((i*137+Math.sin(t*.7+i)*(20+mid*12))%w+w)%w;
  ctx.globalAlpha=.35+i%4*.12;ctx.fillStyle=mode==='autumn'?'#d9a34f':mode==='summer'?'#d6ed99':'#f0f5f7';
  if(mode==='spring'){ctx.fillRect(x,y,1,8+high*4);}
  else{ctx.beginPath();ctx.ellipse(x,y,mode==='autumn'?4:2,mode==='autumn'?2:2,Math.sin(t+i),0,Math.PI*2);ctx.fill();}
 }
 }finally{ctx.restore();}
}
