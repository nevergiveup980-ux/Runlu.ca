// Optional visual renderer. Never owns audio playback or persistent storage.
export function spectrumBands(bins,sampleRate,fftSize){
 if(!bins?.length||!(sampleRate>0)||!(fftSize>0))return [0,0,0];
 return [[20,250],[250,2000],[2000,12000]].map(([low,high])=>{
  const a=Math.min(bins.length,Math.ceil(low*fftSize/sampleRate)),z=Math.min(bins.length,Math.ceil(high*fftSize/sampleRate));
  let sum=0;for(let i=a;i<z;i++)sum+=bins[i]/255;
  return z>a?sum/(z-a):0;
 });
}
export function drawVisual(ctx,w,h,time,bands=[0,0,0],mode='waves'){
 const [bass,mid,treble]=bands.map(v=>Math.max(0,Math.min(1,Number(v)||0)));
 const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.max(w,h)*.7);
 g.addColorStop(0,'#233b31');g.addColorStop(1,'#081410');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 ctx.save();
 if(mode==='particles'){
  for(let i=0;i<96;i++){
   const a=i*2.39996+time*(.06+mid*.15),r=Math.min(w,h)*(.08+(i%23)/65)*(1+bass*.25);
   ctx.globalAlpha=.25+(i%5)*.12;ctx.fillStyle='#e6c17b';ctx.beginPath();
   ctx.arc(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r,1+treble*2+(i%3)*.5,0,Math.PI*2);ctx.fill();
  }
 }else{
  for(let j=0;j<6;j++){
   ctx.beginPath();ctx.strokeStyle='#e6c17b';ctx.globalAlpha=.22+j*.1;ctx.lineWidth=1+j*.25;
   for(let i=0;i<=120;i++){
    const x=w*i/120,y=h*(.3+j*.08)+Math.sin(i*.11+time*(.6+mid)+j*.7)*h*(.025+bass*.12)+Math.sin(i*.23-time+j)*h*treble*.025;
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }ctx.stroke();
  }
 }
 ctx.restore();
}
export function startVisual(canvas,{readBands=()=>[0,0,0],mode='waves',fps=30,isPlaying=()=>true}={}){
 const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
 let id=0,last=-Infinity,stopped=false;
 const tick=t=>{
  if(stopped)return;
  if(!document.hidden&&isPlaying()&&t-last>=1000/Math.max(1,Math.min(60,fps))){
   last=t;drawVisual(ctx,canvas.width,canvas.height,t/1000,readBands(),mode);
  }
  id=requestAnimationFrame(tick);
 };
 id=requestAnimationFrame(tick);
 return ()=>{stopped=true;cancelAnimationFrame(id);};
}
