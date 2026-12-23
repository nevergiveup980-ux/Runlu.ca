(()=>{"use strict";
// Dependency-injected controller; deliberately not activated on the public page.
function create(api,notify){
 let room=null,rows=[],more=false,busy=false,epoch=0,request=null,reply=null,loaded=false,error=null,failedOlder=false;
 const snapshot=()=>({room,rows:rows.slice(),more,busy,reply,loaded,error});
 const emit=()=>notify(snapshot());
 async function load(older=false,poll=false){
  if(!room||busy||(older&&!more)||(poll&&rows.length>30))return;
  const current=epoch;const target=room;const abort=new AbortController();request=abort;
  const last=older?rows.at(-1):null;busy=true;error=null;emit();
  try{
   const result=await api.history(target,last?{time:last.created_at,id:last.id}:null,abort.signal);
   if(current!==epoch||abort.signal.aborted)return;
   if(!Array.isArray(result.messages))throw new Error("invalid_response");
   const page=result.messages;
   const unique=new Map((older?rows.concat(page):page).map(r=>[r.id,r]));
   rows=[...unique.values()];more=page.length===30;
   busy=false;loaded=true;error=null;failedOlder=false;emit();return true;
  }catch(e){if(current===epoch&&!abort.signal.aborted){busy=false;error=e && typeof e.message==="string"?e.message:"request_failed";failedOlder=older;emit();return false;}}
  finally{if(request===abort)request=null;}
 }
 function selectRoom(id){
  request?.abort();epoch++;room=id;rows=[];more=false;busy=false;reply=null;loaded=false;error=null;failedOlder=false;emit();return load();
 }
 async function publish(body){
  if(!room)throw new Error("room_unavailable");
  const target=room,current=epoch,parent=reply;
  const result=await api.publish(target,body,parent);
  if(current===epoch){reply=null;request?.abort();epoch++;busy=false;await load();}
  return result;
 }
 return Object.freeze({selectRoom,older:()=>load(true),retry:()=>load(failedOlder),refresh:()=>load(),poll:()=>load(false,true),publish,
  setReply(id){reply=id;emit();},
  dispose(){request?.abort();epoch++;room=null;rows=[];busy=false;more=false;reply=null;loaded=false;error=null;failedOlder=false;},
  snapshot});
}
window.RunluChatController=Object.freeze({create});
})();