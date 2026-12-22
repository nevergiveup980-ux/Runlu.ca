const names={en:['Golden waves','Starlight','Landscape','Spring rain','Summer fireflies','Autumn leaves','Winter snow','Cosmos'],zh:['金色音浪','星河流光','山水之间','春雨绵绵','夏夜流萤','秋叶飘零','冬雪静落','宇宙回响'],'zh-Hant':['金色音浪','星河流光','山水之間','春雨綿綿','夏夜流螢','秋葉飄零','冬雪靜落','宇宙迴響'],fr:['Ondes dorées','Lumière des étoiles','Paysage','Pluie printanière','Lucioles','Feuilles automnales','Neige hivernale','Cosmos'],es:['Ondas doradas','Luz estelar','Paisaje','Lluvia primaveral','Luciérnagas','Hojas otoñales','Nieve invernal','Cosmos']};
const scene=document.getElementById('scene'),button=document.getElementById('traditional');
function apply(lang){[...scene.options].forEach((o,i)=>o.textContent=names[lang]?.[i]??names.en[i]);button.setAttribute('aria-pressed',String(lang==='zh-Hant'));}
window.addEventListener('runlu:languagechange',e=>apply(e.detail.language));
button.addEventListener('click',()=>{document.documentElement.lang='zh-Hant';document.querySelectorAll('[data-zh-hant]').forEach(e=>e.textContent=e.getAttribute('data-zh-hant'));apply('zh-Hant');});
document.getElementById('language').addEventListener('change',()=>apply(window.RUNLULanguage.get()));
window.addEventListener('DOMContentLoaded',()=>apply(window.RUNLULanguage.get()),{once:true});
apply(window.RUNLULanguage.get());
