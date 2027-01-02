(function(){
  'use strict';
  const validDate=d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
  function select(rows,today){
    const ids=new Set(), paths=new Set();
    const active=[], archive=[];
    for(const row of rows){
      const {id,stage,href,date,titles,label,until}=row;
      if(typeof id!=="string" || typeof href!=="string" || typeof label!=="string" || !/^[a-z0-9-]+$/.test(id||'') || ids.has(id) || paths.has(href) ||
         !['preview','released','updated','archived'].includes(stage) ||
         !validDate(date) || (until!==undefined && (!validDate(until)||until<=date)) ||
         !/^(?:[a-z0-9_-]+\/)*(?:[a-z0-9_-]+\.html|[a-z0-9_-]+\/)(?:#[\w-]+)?$/i.test(href||'') ||
         !Array.isArray(titles) || titles.length!==4 || !titles.every(s=>typeof s==='string'&&s.trim()) ||
         !/^[A-Z0-9 ·-]+$/.test(label||'') ||
         Object.keys(row).some(k=>!['id','stage','href','date','titles','label','until'].includes(k)))
        throw Error('Invalid public milestone');
      ids.add(id);paths.add(href);
      if(date>today) continue;
      (stage==='archived'||until<=today?archive:active).push(row);
    }
    const order=(a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id);
    active.sort(order);
    return {latest:active.slice(0,6),older:archive.concat(active.slice(6)).sort(order)};
  }
  if(typeof module==='object' && module.exports){module.exports=select;return}
  const root=document.getElementById('new-at-runlu');
  if(!root)return;
  const copy={
    preview:['Public preview','公开体验','Aperçu public','Vista previa'],
    updated:['Updated','已更新','Mise à jour','Actualizado'],
    released:['Published','已发布','Publié','Publicado'],
    archived:['Archive','往期','Archives','Archivo']
  };
  const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Edmonton'});
  function mount(rows){
    function draw(){
      const day=clock.format(new Date());
      const {latest,older}=select(rows,day);
      const lang=document.documentElement.lang.split('-')[0];
      const i=Math.max(0,['en','zh','fr','es'].indexOf(lang));
      function card(r){
        const a=document.createElement('a'), meta=document.createElement('small'),title=document.createElement('strong');
        a.href=r.href+(r.id==='think5'?'?lang='+['en','zh','fr','es'][i]:'');
        const stage=r.until<=day?'archived':r.stage;
        meta.textContent=[r.label,copy[stage][i],r.date.replaceAll('-','.')].join('  ·  ');
        title.textContent=r.titles[i];
        a.append(meta,title);
        return a;
      }
      root.querySelector('[data-new]').replaceChildren(...latest.map(card));
      root.querySelector('[data-older]').replaceChildren(...older.map(card));
      root.querySelector('details').hidden=!older.length;
      root.querySelector("[data-rh-fallback]").hidden=!!(latest.length+older.length);
    }
    draw();
    new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    window.addEventListener('pageshow',draw);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});
  }
  fetch('highlights/public.json',{cache:'no-cache'}).then(r=>{
    if(!r.ok)throw Error('Feed unavailable');
    return r.json();
  }).then(mount).catch(()=>{root.querySelector("[data-rh-fallback]").hidden=false});
})();
