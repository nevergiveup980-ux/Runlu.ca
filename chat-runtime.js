(()=>{"use strict";
// Explicit activation only; static preview never invokes this module.
function mount(api){
 const form=document.querySelector("#garden-compose"),message=document.querySelector("#message"),nickname=document.querySelector("#nickname"),post=form.querySelector("button"),history=document.querySelector("#history"),buttons=[...document.querySelectorAll(".room-choice")],language=document.querySelector("#garden-language");
 const status=document.createElement("p");status.setAttribute("role","status");form.before(status);
 let issued=false,sending=false,disposed=false,selected="5",checking=typeof api.status==="function";
 const forget=document.createElement("button");forget.type="button";forget.hidden=true;forget.textContent="Forget this device";form.after(forget);
 const controller=window.RunluChatController.create(api,state=>{
  if(disposed)return;
  status.textContent=state.error||"";
  window.RunluChatHistory.render(history,state.rows,{lang:language.value,hasMore:state.more,onOlder:()=>controller.older(),onReply:id=>{controller.setReply(id);message.focus();}});
 });
 const select=key=>{selected=key;const room=window.RunluChatRooms.get(key);if(room)return controller.selectRoom(room.id);};
 const listeners=[];
 function listen(el,event,fn){el.addEventListener(event,fn);listeners.push(()=>el.removeEventListener(event,fn));}
 for(const button of buttons)listen(button,"click",()=>select(button.dataset.room));
 listen(language,"change",()=>{const state=controller.snapshot();window.RunluChatHistory.render(history,state.rows,{lang:language.value,hasMore:state.more,onOlder:()=>controller.older(),onReply:id=>{controller.setReply(id);message.focus();}});});
 async function submit(e){
  e.preventDefault();if(checking||sending||disposed||!message.value.trim()||(!issued&&!nickname.value.trim()))return;
  sending=true;post.disabled=true;
  const room=selected,body=message.value;
  try{
   if(!issued){await api.issue(nickname.value.trim());issued=true;nickname.readOnly=true;forget.hidden=typeof api.revoke!=="function";}
   if(disposed||selected!==room)return;
   await controller.publish(body);
   if(!disposed&&selected===room&&message.value===body){message.value="";message.dispatchEvent(new Event("input"));}
  }catch(e){if(!disposed)status.textContent=e?.message||"request_failed";}
  finally{sending=false;if(!disposed)post.disabled=false;}
 }
 listen(form,"submit",submit);post.type="submit";post.disabled=checking;
 async function restore(){
  try{const s=await api.status();if(disposed)return;if(s.valid===true&&typeof s.nickname==="string"){issued=true;nickname.value=s.nickname;nickname.readOnly=true;forget.hidden=typeof api.revoke!=="function";}else if(s.valid!==false)throw Error("invalid_response");}
  catch(e){if(!disposed){status.textContent=e?.message||"request_failed";return;}}
  if(!disposed){checking=false;post.disabled=false;}
 }
 listen(forget,"click",async()=>{
  if(disposed||sending||checking)return;
  checking=true;post.disabled=true;forget.disabled=true;
  try{const r=await api.revoke();if(r.revoked!==true)throw Error("invalid_response");if(!disposed){issued=false;nickname.readOnly=false;nickname.value="";forget.hidden=true;}}
  catch(e){if(!disposed)status.textContent=e?.message||"request_failed";}
  finally{checking=false;if(!disposed){post.disabled=false;forget.disabled=false;}}
 });
 if(checking)void restore();
 select(buttons.find(b=>b.getAttribute("aria-pressed")==="true")?.dataset.room||"5");
 return Object.freeze({dispose(){disposed=true;controller.dispose();api.clearIdentity();listeners.forEach(fn=>fn());post.disabled=true;status.remove();forget.remove();}});
}
window.RunluChatRuntime=Object.freeze({mount});
})();
