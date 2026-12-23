(()=>{"use strict";
// Only the independent private preview may mount network history. The public
// or local static page remains inert. Read access and write authorization differ.
async function readiness(){
 const started=performance.now();
 const r=await fetch("/api/rcg-preview-ready",{credentials:"same-origin",cache:"no-store",redirect:"error"});
 if(!r.ok||!r.headers.get("Content-Type")?.includes("application/json"))return null;
 const c=await r.json();
 if(c.mode!=="isolated-preview"||typeof c.enabled!=="boolean")return null;
 if(!c.enabled)return {window:null};
 const end=Date.parse(c.writeUntilUtc),server=Date.parse(c.serverNowUtc);
 const left=end-server-(performance.now()-started);
 return {window:Number.isFinite(left)&&left>0&&left<=30*60*1000?{left,end}:null};
}
async function start(){
 if(location.protocol!=="https:"||/(^|\.)runlu\.ca$/i.test(location.hostname))return;
 try{
  const ready=await readiness();if(!ready)return;
  if(!window.RunluChatAPI||!window.RunluChatRuntime||!window.RunluChatRefresh)return;
  const api=window.RunluChatAPI.create({cookieSession:true});
  const initial=ready.window;
  if(!initial){
   // Verified private read-only endpoint. No identity issue/revoke or write
   // readiness polling; never automatically reopen writes within this mount.
   window.RunluChatRuntime.mount(api,{readOnly:true,autoRefresh:true,refreshInterval:15000});return;
  }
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
   try{const current=(await readiness())?.window;if(!current||current.end!==initial.end||expired()||locked){lock();return false;}return true;}catch{lock();return false;}
  }
  function onWake(){if(expired()){lock();return;}if(document.visibilityState==="visible")void check();}
  runtime=window.RunluChatRuntime.mount(api,{autoRefresh:true,refreshInterval:15000,checkWrites:check});
  document.documentElement.dataset.rcgPreviewActive="true";
  timer=setTimeout(lock,initial.left);poll=setInterval(()=>void check(),15000);
  document.addEventListener("visibilitychange",onWake);window.addEventListener("online",onWake);window.addEventListener("offline",lock);
 }catch{/* Unverified preview: fail closed, leave the non-network static view. */}
}
void start();
})();
