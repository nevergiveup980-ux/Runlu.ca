/* RUNLU Wellness: derive indexes from published lecture entries, not duplicate counts. */
(function () {
  'use strict';
  const languages = ['zh','en','fr','es'];
  const suffix = {zh:'',en:'-en',fr:'-fr',es:'-es'};
  function identity(href) {
    const match = /^wellness-(?:season-(\d{2})-(\d{2})|twelve-(\d{2})(?:-[a-z-]+)?)(?:\.html)$/.exec(href);
    if (!match) return null;
    return {season:Number(match[1] || 1),lecture:Number(match[2] || match[3])};
  }
  function collect(group, season) {
    const entries = group.querySelector('.wellness-season-entries');
    if (!entries) throw new Error('Missing lecture container: '+season);
    const records = Array.from(entries.children).map(node => {
      const versions = languages.map(lang => {
        const block = node.querySelector('.lang-'+lang);
        const title = block && block.querySelector('h2');
        const anchor = block && block.querySelector('a[href^="wellness-"]');
        if (!title || !anchor) throw new Error('Missing '+lang+' lecture title or link');
        return {lang,title:title.textContent.trim(),href:anchor.getAttribute('href')};
      });
      const key = identity(versions[0].href);
      if (!key || key.season !== season || key.lecture < 1 || key.lecture > 12) throw new Error('Invalid lecture identity');
      if (versions.some(v => v.href !== versions[0].href.replace(/\.html$/,suffix[v.lang]+'.html'))) throw new Error('Mismatched language links');
      return {node,number:key.lecture,versions};
    }).sort((a,b)=>a.number-b.number);
    if (new Set(records.map(r=>r.number)).size !== records.length) throw new Error('Duplicate lecture');
    if (records.some((r,i)=>r.number!==i+1)) throw new Error('Missing lecture number');
    return {group,entries,records};
  }
  function localize(node, values) {
    if (!node) return;
    languages.forEach((lang,i)=>{
      const span=node.querySelector('.lang-'+lang);
      if (span) span.textContent=values[i];
    });
  }
  function render() {
    const overview=document.getElementById('wellness-season-overview');
    if (!overview) return;
    try {
      // Validate all six groups before changing any visible content.
      const catalog=Array.from({length:6},(_,i)=>collect(document.getElementById('season-group-0'+(i+1)),i+1));
      let total=0, traditional=0;
      catalog.forEach(({group,entries,records},i)=>{
        const count=records.length; total+=count;
        // Count verified extra Traditional Chinese routes separately from the original four-language index.
        records.forEach(record=>{
          const href=record.versions[0].href.replace(/\.html$/,'-zh-hant.html');
          if (Array.from(record.node.querySelectorAll('a[lang="zh-Hant"]')).some(a=>a.getAttribute('href')===href)) traditional++;
        });
        records.forEach(record=>entries.appendChild(record.node));
        languages.forEach(lang=>{
          const index=group.querySelector('.wellness-season-heading .lang-'+lang+' .wellness-compact-index');
          if (!index) return; // preserve existing editorial archives
          const list=document.createDocumentFragment();
          records.forEach(record=>{
            const version=record.versions.find(v=>v.lang===lang);
            const li=document.createElement('li'), a=document.createElement('a');
            const number=document.createElement('span'),title=document.createElement('span');
            a.setAttribute('href',version.href); number.textContent=String(record.number).padStart(2,'0'); title.textContent=version.title;
            a.append(number,title); li.append(a); list.append(li);
          });
          index.replaceChildren(list);
        });
        const done=count===12;
        const values=[(done?'已完成':'连载中')+' · '+count+'/12讲',(done?'Complete':'In progress')+' · '+count+'/12',(done?'Terminée':'En cours')+' · '+count+'/12',(done?'Completa':'En curso')+' · '+count+'/12'];
        localize(group.querySelector('.wellness-season-heading .wellness-season-status'),values);
        localize(overview.querySelector('a[href="#season-group-0'+(i+1)+'"] .wellness-season-status'),values);
      });
      localize(overview.querySelector(':scope > p'),[
        '按季学习，也可直接选择感兴趣的主题。已发布'+total+'讲，共'+(total*4)+'个四语版本'+(traditional?'，另有'+traditional+'个繁体中文版本。':'。'),
        'Read in sequence or choose a topic. '+total+' published lectures, '+(total*4)+' editions in the four standard languages'+(traditional?', plus '+traditional+' Traditional Chinese '+(traditional===1?'edition.':'editions.'):'.'),
        'Suivez les saisons ou choisissez un thème. '+total+' leçons publiées, '+(total*4)+' versions dans les quatre langues habituelles'+(traditional?', plus '+traditional+' version'+(traditional===1?'':'s')+' en chinois traditionnel.':'.'),
        'Siga las temporadas o elija un tema. '+total+' lecciones publicadas, '+(total*4)+' versiones en los cuatro idiomas habituales'+(traditional?', más '+traditional+' '+(traditional===1?'versión':'versiones')+' en chino tradicional.':'.')
      ]);
      overview.dataset.indexStatus='ready';
    } catch(error) {
      overview.dataset.indexStatus='invalid';
      console.error('RUNLU Wellness index validation:',error);
    }
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',render,{once:true}); else render();
})();
