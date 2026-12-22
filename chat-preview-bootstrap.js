(()=>{"use strict";
// Only the preview Worker may authorize writes. UI deadline is conservative; server and persistent grant are authoritative (closure can precede the deadline).
async function readiness(){
 const started=performance.now();
 const r=await fetch("/api/rcg-preview-ready",{credentials:"same-origin",cache:"no-store",redirect:"error"});
 if(!r.ok||!r.headers.get("Content-Type")?.includes("application/json"))return null;
 const c=await r.json();
 if(c.enabled!==true||c.mode!=="isolated-preview")return null;
 const end=Date.parse(c.writeUntilUtc),server=Date.parse(c.serverNowUtc);
 const left=end-server-(performance.now()-started);
 return Number.isFinite(left)&&left>0&&left<=30*60*1000?{left,end}:null;
}
async function start(){
 try{
  const initial=await readiness();if(!initial)return;
  if(!window.RunluChatAPI||!window.RunluChatRuntime||!window.RunluChatRefresh)return;
  const api=window.RunluChatAPI.create({cookieSession:true});
  const wall=Date.now()+initial.left,mono=performance.now()+initial.left;
  let runtime,locked=false,timer=null,poll=null;
  const expired=()=>Date.now()>=wall||performance.now()>=mono;
  function lock(){
   if(locked)return;locked=true;clearTimeout(timer);clearInterval(poll);
   document.removeEventListener("visibilitychange",onWake);window.removeEventListener("online",onWake);window.removeEventListener("offline",lock);
   runtime?.lockWrites();
  }
  async function check(){
   if(locked||expired()){lock();return false;}
   try{const current=await readiness();if(!current||current.end!==initial.end||expired()||locked){lock();return false;}return true;}catch{lock();return false;}
  }
  function onWake(){if(expired()){lock();return;}if(document.visibilityState==="visible")void check();}
  runtime=window.RunluChatRuntime.mount(api,{autoRefresh:true,refreshInterval:15000,checkWrites:check});
  document.documentElement.dataset.rcgPreviewActive="true";
  timer=setTimeout(lock,initial.left);poll=setInterval(()=>void check(),15000);
  document.addEventListener("visibilitychange",onWake);window.addEventListener("online",onWake);window.addEventListener("offline",lock);
 }catch{/* Fail closed: existing disabled compose remains unchanged. */}
}
void start();
})();
