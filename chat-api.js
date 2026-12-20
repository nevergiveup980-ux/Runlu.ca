(()=>{"use strict";
// Candidate client. No network activity until explicitly instantiated by a verified runtime.
function create({endpoint="/api/rcg-chat",cookieSession=false}={}){
 const url=new URL(endpoint,location.origin);
 if(url.origin!==location.origin||url.username||url.password||url.search||url.hash)throw new Error("invalid_endpoint");
 let token=null;let publishing=false;
 async function request(action,data={},authenticated=false,signal){
  if(authenticated&&!cookieSession&&!token)throw new Error("invalid_credential");
  const headers={"Content-Type":"application/json"};
  if(authenticated&&!cookieSession)headers.Authorization="Bearer "+token;
  const response=await fetch(url,{method:"POST",headers,body:JSON.stringify({...data,action}),signal,credentials:cookieSession?"same-origin":"omit",cache:"no-store",redirect:"error"});
  const result=await response.json();
  if(!response.ok)throw new Error(typeof result.error==="string"?result.error:"request_failed");
  return result;
 }
 return Object.freeze({
  async issue(nickname){const r=await request("issue",{nickname});if(cookieSession){if(r.created!==true)throw new Error("invalid_response");return;}if(!/^[a-f0-9]{64}$/.test(r.token))throw new Error("invalid_credential");token=r.token;},
  clearIdentity(){token=null;},
  ...(cookieSession?{status:()=>request("status"),revoke:()=>request("revoke"),messageState:(ids,signal)=>request("message_state",{ids},true,signal)} : {}),
  history(room,before=null,signal){return request("history",{room,before},false,signal);},
  async publish(room,body,reply_to=null){if(publishing)throw new Error("publish_pending");publishing=true;try{return await request("publish",{room,body,reply_to},true);}finally{publishing=false;}},
  react(message,active){return request("react",{message,active},true);},
  report(message,reason){return request("report",{message,reason},true);},
  remove(message){return request("delete",{message},true);}
 });
}
window.RunluChatAPI=Object.freeze({create});
})();