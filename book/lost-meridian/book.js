(()=>{
  const titles={en:'The Lost Meridian | RUNLU',zh:'失落经纬 | RUNLU',fr:'Le Méridien Perdu | RUNLU',es:'El Meridiano Perdido | RUNLU'};
  const alts={en:'The Lost Meridian flagship cover',zh:'《失落经纬》镇庐之作封面',fr:'Couverture phare de Le Méridien Perdu',es:'Portada emblemática de El Meridiano Perdido'};
  const langs=['en','zh','fr','es'];
  const covers={en:'cover-restored-en.avif',zh:'cover-restored-zh.avif',fr:'cover-restored-fr.avif',es:'cover-es.svg'};
  function lang(){
    const d=document.documentElement.dataset.runluLanguage;
    if(langs.includes(d))return d;
    const s=document.querySelector('[data-runlu-language-select]');
    return s&&langs.includes(s.value)?s.value:'en';
  }
  function ensurePlainCover(){
    let el=document.getElementById('localized-cover');
    if(!el)return null;
    if(el.tagName!=='IMG'){
      let img=el.querySelector('img');
      if(!img)img=document.createElement('img');
      img.id='localized-cover';img.className='cover';
      el.replaceWith(img);el=img;
    }
    document.querySelectorAll('.lost-cover-titleplate,.runlu-lost-titleplate,.runlu-lost-titleband').forEach(n=>n.remove());
    document.getElementById('lost-meridian-rebuilt-cover-style')?.remove();
    document.getElementById('runlu-lost-shelf-cover-style')?.remove();
    el.removeAttribute('aria-hidden');
    return el;
  }
  function sync(){
    const l=lang(),img=ensurePlainCover(),src=covers[l]||covers.en;
    if(img&&src){img.onerror=()=>{img.onerror=null;img.src=l==='en'?'cover-flagship.jpg?v=20261229-1':'cover-'+l+'.svg';};img.src=src;img.alt=alts[l]||alts.en;}
    document.title=titles[l]||titles.en;
  }
  function boot(){sync();}
  boot();
  window.addEventListener('runlu:languagechange',sync);
  window.addEventListener('pageshow',boot);
})();
