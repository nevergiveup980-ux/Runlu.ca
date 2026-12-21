(()=>{"use strict";
// Only a configured preview Worker may authorize activation; static bundle stays inert.
async function start(){
 try{
  const r=await fetch("/api/rcg-preview-ready",{credentials:"same-origin",cache:"no-store",redirect:"error"});
  if(!r.ok||!r.headers.get("Content-Type")?.includes("application/json"))return;
  const config=await r.json();
  if(config.enabled!==true||config.mode!=="isolated-preview")return;
  if(!window.RunluChatAPI||!window.RunluChatRuntime||!window.RunluChatRefresh)return;
  const api=window.RunluChatAPI.create({cookieSession:true});
  window.RunluChatRuntime.mount(api,{autoRefresh:true,refreshInterval:15000});
  document.documentElement.dataset.rcgPreviewActive="true";
 }catch{/* Fail closed: existing disabled compose remains unchanged. */}
}
void start();
})();
