// Scoped to this book. The shared site shell remains four-language.
(()=>{
 const links=[...document.querySelectorAll('#tlc-languages a[lang]')];
 const sections=links.map(a=>document.getElementById(a.hash.slice(1)));
 if(sections.length!==5||sections.some(s=>!s))return;
 const labels={
  en:['RUNLU home','RUNLU books','Introduction languages'],
  'zh-Hans':['润庐首页','润庐书架','简介语言'],
  'zh-Hant':['潤廬首頁','潤廬書架','簡介語言'],
  fr:['Accueil RUNLU','Livres RUNLU','Langues de présentation'],
  es:['Inicio RUNLU','Libros RUNLU','Idiomas de presentación']
 };
 const key='runlu_tlc_intro_language',siteKey='runlu_site_language';
 const known=id=>sections.some(s=>s.id===id);
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 function apply(id){
  if(!known(id))id='en';
  sections.forEach(s=>{s.hidden=s.id!==id});
  links.forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  document.documentElement.lang=id;
  document.getElementById('tlc-home').textContent=labels[id][0];
  document.getElementById('tlc-books').textContent=labels[id][1];
  document.getElementById('tlc-footer').textContent=labels[id][1];
  document.getElementById('tlc-languages').setAttribute('aria-label',labels[id][2]);
  put(key,id);
 }
 function language(){
  const hash=location.hash.slice(1),saved=get(key),site=get(siteKey);
  if(known(hash))return hash;
  if(known(saved))return saved;
  return site==='zh'?'zh-Hans':known(site)?site:'en';
 }
 window.addEventListener('hashchange',()=>apply(language()));
 window.addEventListener('pageshow',()=>apply(language()));
 apply(language());
})();
