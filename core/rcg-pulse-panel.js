import {renderCapacityPanel} from "./rcg-capacity-panel.js";
import {mountModerationPanel} from "./rcg-moderation-panel.js";
// Candidate private mount. Every supplied request must independently authorize on the server.
export async function mountChatGardenPulse(container,{verifyAccess,requestCapacity,requestModeration,confirmAction,capacityOptions={}}){
 if(typeof verifyAccess!=="function")throw Error("missing_access_verifier");
 const access=await verifyAccess();
 if(access?.privatePulse!==true)throw Error("access_denied");
 const doc=container.ownerDocument,root=doc.createElement("section");
 root.setAttribute("aria-label","Private Chat Garden management");
 const capacity=doc.createElement("div"),moderation=doc.createElement("div");
 root.append(capacity,moderation);container.append(root);
 let disposed=false,version=0,panel=null;
 async function refreshCapacity(){
  const current=++version;
  if(disposed||access.capacity!==true||typeof requestCapacity!=="function")return;
  try{const result=await requestCapacity();if(!disposed&&current===version)renderCapacityPanel(capacity,result?.snapshot,{...capacityOptions,previous:result?.previous??null});}
  catch{if(!disposed&&current===version)renderCapacityPanel(capacity,null,capacityOptions);}
 }
 if(access.capacity===true)await refreshCapacity();
 if(access.moderation===true&&typeof requestModeration==="function"){
  panel=mountModerationPanel(moderation,{request:requestModeration,confirmAction});
  await panel.refresh();
 }
 return Object.freeze({refreshCapacity,dispose(){disposed=true;version++;panel?.dispose();root.remove();}});
}
