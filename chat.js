(()=>{"use strict";
const title=document.querySelector("#conversation-title span");
const buttons=[...document.querySelectorAll(".room-choice")];
const message=document.getElementById("message");
const count=document.getElementById("message-count");
const drafts=new Map();let room="5";
function updateCount(){count.textContent=message.value.length+"/1000";}
buttons.forEach(button=>button.addEventListener("click",()=>{
 drafts.set(room,message.value);room=button.dataset.room;
 buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
 title.dataset.i18n=room;title.textContent=button.textContent;
 message.value=drafts.get(room)||"";updateCount();
}));
message.addEventListener("input",updateCount);
document.getElementById("garden-compose").addEventListener("submit",e=>e.preventDefault());
updateCount();
// Preview only: no network requests, persistent storage, or simulated visitors.
})();