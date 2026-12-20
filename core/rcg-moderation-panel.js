// Candidate UI; mount only inside an authenticated private workspace.
export function mountModerationPanel(container,{request,confirmAction=async()=>false}){
 if(typeof request!=="function")throw new Error("missing authenticated request");
 const doc=container.ownerDocument,el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const root=el("section"),heading=el("h2","Chat Garden · Moderation"),status=el("p"),list=el("div"),refresh=el("button","Refresh"),older=el("button","Older reports");
 status.setAttribute("role","status");refresh.type=older.type="button";older.hidden=true;
 root.append(heading,status,refresh,list,older);container.append(root);
 let disposed=false,busy=false,cursor=null;
 async function load(before=null){
  if(disposed||busy)return;busy=true;refresh.disabled=older.disabled=true;status.textContent="Loading…";
  try{
   const result=await request({action:"queue",before});if(disposed)return;
   if(!Array.isArray(result.rows))throw Error("invalid response");
   const rows=result.rows.slice(0,30);list.replaceChildren();
   for(const row of rows){
    const item=el("article"),reason=el("p",String(row.reason)),body=el("p",row.deleted?"[Removed]":String(row.body??"")),date=el("time",String(row.reported_at));
    const input=el("textarea");input.maxLength=500;input.setAttribute("aria-label","Reason for moderation");
    item.append(reason,date,body,input);
    for(const [label,payload] of [["Dismiss",{action:"resolve",report:row.report_id,decision:"dismiss"}],["Remove",{action:"resolve",report:row.report_id,decision:"remove"}],["Block",{action:"block",message:row.message_id,blocked:true}],["Unblock",{action:"block",message:row.message_id,blocked:false}]]){
     const button=el("button",label);button.type="button";item.append(button);
     button.onclick=async()=>{
      if(busy||disposed)return;const why=input.value.trim();if(!why){status.textContent="Enter a moderation reason.";return;}
      busy=true;refresh.disabled=older.disabled=true;
      try{if(!await confirmAction(label)||disposed)return;const result=await request({...payload,reason:why});if(disposed)return;status.textContent=result.changed?"Action recorded.":"No change.";if(result.changed&&payload.action==="resolve")item.remove();}
      catch{if(!disposed)status.textContent="Action failed. Refresh before retrying.";}
      finally{busy=false;refresh.disabled=older.disabled=false;}
     };
    }
    list.append(item);
   }
   const last=rows.at(-1);cursor=last?{time:last.reported_at,id:last.report_id}:null;older.hidden=rows.length!==30;
   status.textContent=rows.length?rows.length+" pending reports":"No pending reports.";
  }catch{if(!disposed){list.replaceChildren();older.hidden=true;status.textContent="Unable to load reports.";}}
  finally{busy=false;refresh.disabled=older.disabled=false;}
 }
 refresh.onclick=()=>load();older.onclick=()=>load(cursor);
 return {refresh:()=>load(),dispose(){disposed=true;root.remove();}};
}
