(()=>{"use strict";
const words={en:["Deleted message","Reply","Resonate","Report","Load older messages","Reply to","Deleted message","Earlier message (not loaded)"],"zh-Hans":["留言已删除","回复","共鸣","举报","加载更早留言","回复","留言已删除","较早留言（尚未载入）"],"zh-Hant":["留言已刪除","回覆","共鳴","舉報","載入更早留言","回覆","留言已刪除","較早留言（尚未載入）"],fr:["Message supprimé","Répondre","Réagir","Signaler","Messages plus anciens","Réponse à","Message supprimé","Message antérieur (non chargé)"],es:["Mensaje eliminado","Responder","Reaccionar","Denunciar","Cargar mensajes anteriores","Respuesta a","Mensaje eliminado","Mensaje anterior (sin cargar)"]};
function el(tag,text,cls){const node=document.createElement(tag);if(text!=null)node.textContent=String(text);if(cls)node.className=cls;return node;}
function render(container,rows,{lang="en",onReply,onReact,onReport,onDelete,ownedIds,reacted,onOlder,hasMore=false}={}){
 const w=words[lang]||words.en;const fragment=document.createDocumentFragment();
 const byId=new Map(rows.map(r=>[r.id,r]));
 for(const row of rows){
  const card=el("article",null,"garden-message");
  if(row.deleted){card.append(el("p",w[0],"muted"));fragment.append(card);continue;}
  const header=el("header",null,"message-meta");header.append(el("strong",row.nickname||""));
  const date=new Date(row.created_at);if(Number.isFinite(date.getTime())){const time=el("time",new Intl.DateTimeFormat(lang,{dateStyle:"medium",timeStyle:"short"}).format(date));time.dateTime=date.toISOString();header.append(time);}
  card.append(header);
  if(row.reply_to){const parent=byId.get(row.reply_to);card.append(el("p",w[5]+" · "+(parent?(parent.deleted?w[6]:(parent.nickname||w[7])):w[7]),"reply-context"));}
  card.append(el("p",row.body||"","message-body"));
  const actions=el("div",null,"message-actions");
  for(const [label,callback] of [[w[1],onReply],[w[2],onReact],[w[3],onReport]]){const b=el("button",label);b.type="button";if(label===w[2])b.setAttribute("aria-pressed",String(reacted?.has(row.id)===true));b.disabled=typeof callback!=="function";if(!b.disabled)b.addEventListener("click",()=>callback(row.id));actions.append(b);}
  if(typeof onDelete==="function"&&ownedIds?.has(row.id)){
   const labels={en:"Delete", "zh-Hans":"删除","zh-Hant":"刪除",fr:"Supprimer",es:"Eliminar"};
   const b=el("button",labels[lang]||labels.en);b.type="button";b.addEventListener("click",()=>onDelete(row.id));actions.append(b);
  }
  card.append(actions);fragment.append(card);
 }
 if(hasMore){const older=el("button",w[4],"older-messages");older.type="button";older.disabled=typeof onOlder!=="function";if(!older.disabled)older.addEventListener("click",onOlder);fragment.append(older);}
 container.replaceChildren(fragment);
}
window.RunluChatHistory=Object.freeze({render});
})();