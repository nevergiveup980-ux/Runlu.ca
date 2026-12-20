(()=>{"use strict";
// Explicit activation only; static preview never invokes this module.
function mount(api){
 const form=document.querySelector("#garden-compose"),message=document.querySelector("#message"),nickname=document.querySelector("#nickname"),post=form.querySelector("button"),history=document.querySelector("#history"),buttons=[...document.querySelectorAll(".room-choice")],language=document.querySelector("#garden-language");
 const status=document.createElement("p");status.setAttribute("role","status");form.before(status);
 let issued=false,sending=false,disposed=false,selected="5";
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
  e.preventDefault();if(sending||disposed||!message.value.trim()||(!issued&&!nickname.value.trim()))return;
  sending=true;post.disabled=true;
  const room=selected,body=message.value;
  try{
   if(!issued){await api.issue(nickname.value.trim());issued=true;nickname.readOnly=true;}
   if(disposed||selected!==room)return;
   await controller.publish(body);
   if(!disposed&&selected===room&&message.value===body){message.value="";message.dispatchEvent(new Event("input"));}
  }catch(e){if(!disposed)status.textContent=e?.message||"request_failed";}
  finally{sending=false;if(!disposed)post.disabled=false;}
 }
 listen(form,"submit",submit);post.type="submit";post.disabled=false;
 select(buttons.find(b=>b.getAttribute("aria-pressed")==="true")?.dataset.room||"5");
 return Object.freeze({dispose(){disposed=true;controller.dispose();api.clearIdentity();listeners.forEach(fn=>fn());post.disabled=true;status.remove();}});
}
window.RunluChatRuntime=Object.freeze({mount});
})();
