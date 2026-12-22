(()=>{"use strict";
// Explicit activation only; static preview never invokes this module.
function mount(api,{autoRefresh=false,refreshInterval=15000,checkWrites=null}={}){
 const form=document.querySelector("#garden-compose"),message=document.querySelector("#message"),nickname=document.querySelector("#nickname"),post=form.querySelector("button"),history=document.querySelector("#history"),buttons=[...document.querySelectorAll(".room-choice")],language=document.querySelector("#garden-language");
 const status=document.createElement("p");status.setAttribute("role","status");form.before(status);
 let restricted=false,writeLocked=false;
 const readOnlyNotice=document.querySelector("#rcg-readonly-notice");
 if(readOnlyNotice)readOnlyNotice.hidden=true;
 function lockWrites(){
  writeLocked=true;post.disabled=true;forget.hidden=true;
  if(readOnlyNotice)readOnlyNotice.hidden=false;
  delete document.documentElement.dataset.rcgPreviewActive;
  renderState(controller.snapshot());
 }
 async function canWrite(){
  if(writeLocked||disposed)return false;
  if(!checkWrites)return true;
  try{if(await checkWrites()===true&&!writeLocked&&!disposed)return true;}catch{}
  if(!disposed)lockWrites();return false;
 }
 function mutationError(e){
  if(e?.message==="preview_read_only"){lockWrites();return;}
  status.textContent=e?.message||"request_failed";
 }
 const restrictionNotice={en:'Posting is restricted. You may delete your own messages.', 'zh-Hans':'发言受限，仍可删除本人留言。','zh-Hant':'發言受限，仍可刪除本人留言。',fr:'Publication restreinte. Vous pouvez supprimer vos messages.',es:'Publicación restringida. Puedes eliminar tus mensajes.'};
 let issued=false,sending=false,disposed=false,selected="5",checking=typeof api.status==="function";
 const forget=document.createElement("button");forget.type="button";forget.hidden=true;forget.textContent="Forget this device";form.after(forget);
 const reacted=new Set(),ownedIds=new Set();let stateEpoch=0;let stateAbort=null;
 const labels={en:["Forget this device","Report reason: spam, harassment, privacy, unsafe, other","Sign in with a nickname first","Report submitted"],"zh-Hans":["退出匿名身份","举报原因（请输入 spam、harassment、privacy、unsafe 或 other）","请先使用昵称发表留言","举报已提交"],"zh-Hant":["退出匿名身分","舉報原因（請輸入 spam、harassment、privacy、unsafe 或 other）","請先使用暱稱發表留言","舉報已提交"],fr:["Oublier cet appareil","Motif : spam, harassment, privacy, unsafe, other","Publiez d’abord avec un pseudonyme","Signalement envoyé"],es:["Olvidar este dispositivo","Motivo: spam, harassment, privacy, unsafe, other","Publica primero con un apodo","Denuncia enviada"]};
 const words=()=>labels[language.value]||labels.en;
 const pending=new Set();
 const reportLabels={en:["Report message","Spam","Harassment","Privacy violation","Unsafe content","Other","Submit","Cancel"],"zh-Hans":["举报留言","垃圾信息","骚扰","侵犯隐私","不安全内容","其他","提交","取消"],"zh-Hant":["舉報留言","垃圾訊息","騷擾","侵犯隱私","不安全內容","其他","提交","取消"],fr:["Signaler le message","Spam","Harcèlement","Atteinte à la vie privée","Contenu dangereux","Autre","Envoyer","Annuler"],es:["Denunciar mensaje","Spam","Acoso","Violación de privacidad","Contenido peligroso","Otro","Enviar","Cancelar"]};
 let closeReport=null;
 function chooseReport(){
  if(closeReport)return Promise.resolve(null);
  return new Promise(resolve=>{
   const w=reportLabels[language.value]||reportLabels.en;
   const dialog=document.createElement("dialog"),heading=document.createElement("h2"),label=document.createElement("label"),select=document.createElement("select"),submit=document.createElement("button"),cancel=document.createElement("button");
   heading.textContent=w[0];label.textContent=w[0];select.setAttribute("aria-label",w[0]);
   ["spam","harassment","privacy","unsafe","other"].forEach((value,i)=>{const option=document.createElement("option");option.value=value;option.textContent=w[i+1];select.append(option);});
   submit.type=cancel.type="button";submit.textContent=w[6];cancel.textContent=w[7];
   label.append(select);dialog.append(heading,label,submit,cancel);document.body.append(dialog);
   const finish=value=>{if(!closeReport)return;closeReport=null;dialog.remove();resolve(value);};
   closeReport=()=>finish(null);
   submit.addEventListener("click",()=>finish(select.value));cancel.addEventListener("click",()=>finish(null));dialog.addEventListener("cancel",e=>{e.preventDefault();finish(null);});
   try{dialog.showModal();select.focus();}catch{finish(null);}
  });
 }
 async function community(id,kind){
  if(disposed||checking||restricted||writeLocked||pending.has(id))return;
  if(!issued){status.textContent=words()[2];nickname.focus();return;}
  let reason;
  if(kind==="report"){reason=await chooseReport();if(reason===null||disposed||checking||restricted||writeLocked||!issued||pending.has(id))return;}
  if(!await canWrite()||pending.has(id)||checking||restricted||!issued)return;
  pending.add(id);
  try{if(kind==="react"){const r=await api.react(id,!reacted.has(id));if(r.active===true)reacted.add(id);else if(r.active===false)reacted.delete(id);else throw Error("invalid_response");if(!disposed)renderState(controller.snapshot());}else{const r=await api.report(id,reason);if(r.reported!==true)throw Error("invalid_response");if(!disposed)status.textContent=words()[3];}}
  catch(e){if(!disposed)mutationError(e);}
  finally{pending.delete(id);}
 }
 async function removeOwn(id){
  if(disposed||checking||writeLocked||!issued||!ownedIds.has(id)||pending.has(id))return;
  const confirmText={en:'Delete this message permanently?', 'zh-Hans':'永久删除这条留言？','zh-Hant':'永久刪除這條留言？',fr:'Supprimer définitivement ce message ?',es:'¿Eliminar este mensaje permanentemente?'};
  if(!window.confirm(confirmText[language.value]||confirmText.en))return;
  if(!await canWrite()||pending.has(id)||checking||!issued)return;
  pending.add(id);
  try{const r=await api.remove(id);if(r.deleted!==true)throw Error('invalid_response');ownedIds.delete(id);if(!disposed)await controller.refresh();}catch(e){if(!disposed)mutationError(e);}finally{pending.delete(id);}
 }
 const communityActions={ownedIds,reacted,onDelete:typeof api.remove==='function'?removeOwn:undefined,onReact:typeof api.react==="function"?id=>community(id,"react"):undefined,onReport:typeof api.report==="function"?id=>community(id,"report"):undefined};
 function renderState(state){
  window.RunluChatHistory.render(history,state.rows,{lang:language.value,...communityActions,...(writeLocked?{onDelete:undefined,onReact:undefined,onReport:undefined}:restricted?{onReact:undefined,onReport:undefined}:{}),hasMore:state.more,onOlder:()=>controller.older(),onReply:(restricted||writeLocked)?undefined:id=>{controller.setReply(id);message.focus();}});
 }
 async function restoreStates(state){
  const epoch=++stateEpoch;stateAbort?.abort();stateAbort=null;
  if(disposed||checking||!issued||typeof api.messageState!=="function")return;
  const ids=state.rows.filter(r=>!r.deleted).map(r=>r.id);
  const abort=new AbortController();stateAbort=abort;
  try{
   const rows=[];
   for(let i=0;i<ids.length;i+=30){const result=await api.messageState(ids.slice(i,i+30),abort.signal);if(!Array.isArray(result.states))throw Error("invalid_response");rows.push(...result.states);}
   if(disposed||checking||!issued||epoch!==stateEpoch)return;
   for(const id of ids){ownedIds.delete(id);reacted.delete(id);}
   for(const row of rows){if(!ids.includes(row.message_id)||pending.has(row.message_id))continue;if(row.owned===true)ownedIds.add(row.message_id);if(row.reacted===true)reacted.add(row.message_id);}
   renderState(controller.snapshot());
  }catch(e){if(!abort.signal.aborted&&!disposed&&epoch===stateEpoch)status.textContent=e?.message||"request_failed";}
 }
 const controller=window.RunluChatController.create(api,state=>{
  if(disposed)return;
  status.textContent=state.error||(restricted?(restrictionNotice[language.value]||restrictionNotice.en):"");
  renderState(state);if(!state.busy)void restoreStates(state);
 });
 const select=key=>{selected=key;const room=window.RunluChatRooms.get(key);if(room)return controller.selectRoom(room.id);};
 const listeners=[];
 function listen(el,event,fn){el.addEventListener(event,fn);listeners.push(()=>el.removeEventListener(event,fn));}
 for(const button of buttons)listen(button,"click",()=>select(button.dataset.room));
 forget.textContent=words()[0];
 listen(language,"change",()=>{forget.textContent=words()[0];renderState(controller.snapshot());if(restricted)status.textContent=restrictionNotice[language.value]||restrictionNotice.en;});
 async function submit(e){
  e.preventDefault();if(checking||sending||disposed||restricted||writeLocked||!message.value.trim()||(!issued&&!nickname.value.trim()))return;
  sending=true;post.disabled=true;
  const room=selected,body=message.value;
  try{
   if(!await canWrite())return;
   if(!issued){await api.issue(nickname.value.trim());issued=true;nickname.readOnly=true;forget.hidden=writeLocked||typeof api.revoke!=="function";}
   if(disposed||selected!==room||!await canWrite())return;
   const result=await controller.publish(body);
   if(typeof result?.id!=="string"||!result.id.trim())throw Error("invalid_response");
   if(!disposed&&issued&&typeof result?.id==='string'){ownedIds.add(result.id);await controller.refresh();}
   if(!disposed&&selected===room&&message.value===body){message.value="";message.dispatchEvent(new Event("input"));}
  }catch(e){if(!disposed)mutationError(e);}
  finally{sending=false;if(!disposed)post.disabled=restricted||writeLocked;}
 }
 listen(form,"submit",submit);post.type="submit";post.disabled=checking;
 async function restore(){
  try{const s=await api.status();if(disposed)return;if(s.valid===true&&typeof s.nickname==="string"){issued=true;restricted=s.blocked===true;nickname.value=s.nickname;nickname.readOnly=true;forget.hidden=writeLocked||typeof api.revoke!=="function";}else if(s.valid!==false)throw Error("invalid_response");}
  catch(e){if(!disposed){status.textContent=e?.message||"request_failed";return;}}
  if(!disposed){checking=false;post.disabled=restricted||writeLocked;if(restricted)status.textContent=restrictionNotice[language.value]||restrictionNotice.en;renderState(controller.snapshot());void restoreStates(controller.snapshot());}
 }
 listen(forget,"click",async()=>{
  if(disposed||sending||checking||writeLocked)return;
  checking=true;post.disabled=true;forget.disabled=true;
  try{if(!await canWrite())return;const r=await api.revoke();if(r.revoked!==true)throw Error("invalid_response");if(!disposed){issued=false;restricted=false;++stateEpoch;stateAbort?.abort();reacted.clear();ownedIds.clear();renderState(controller.snapshot());nickname.readOnly=false;nickname.value="";forget.hidden=true;}}
  catch(e){if(!disposed)mutationError(e);}
  finally{checking=false;if(!disposed){post.disabled=restricted||writeLocked;forget.disabled=false;}}
 });
 if(checking)void restore();
 select(buttons.find(b=>b.getAttribute("aria-pressed")==="true")?.dataset.room||"5");
 let lastStatusCheck=0;
 async function pollActive(){
  if(disposed||sending||checking||pending.size||closeReport)return;
  if(issued&&typeof api.status==="function"&&Date.now()-lastStatusCheck>=60000){
   lastStatusCheck=Date.now();checking=true;post.disabled=true;
   try{
    const s=await api.status();if(disposed)return;
    if(s.valid===true&&typeof s.nickname==="string"){
     restricted=s.blocked===true;nickname.value=s.nickname;
     if(restricted)controller.setReply(null);
    }else if(s.valid===false){
     issued=false;restricted=false;++stateEpoch;stateAbort?.abort();ownedIds.clear();reacted.clear();nickname.readOnly=false;nickname.value="";forget.hidden=true;controller.setReply(null);
    }else throw Error("invalid_response");
   }catch(e){if(!disposed)status.textContent=e?.message||"request_failed";return false;}
   finally{checking=false;if(!disposed){post.disabled=restricted||writeLocked;renderState(controller.snapshot());}}
   if(disposed)return;
   status.textContent=restricted?(restrictionNotice[language.value]||restrictionNotice.en):"";
   void restoreStates(controller.snapshot());
  }
  return controller.poll();
 }
 const refresh=autoRefresh?window.RunluChatRefresh.start(pollActive,{interval:refreshInterval}):null;
 return Object.freeze({lockWrites,dispose(){disposed=true;refresh?.dispose();++stateEpoch;stateAbort?.abort();closeReport?.();controller.dispose();api.clearIdentity();listeners.forEach(fn=>fn());post.disabled=true;if(readOnlyNotice)readOnlyNotice.hidden=false;status.remove();forget.remove();}});
}
window.RunluChatRuntime=Object.freeze({mount});
})();
