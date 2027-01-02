// Public sources only. Parse data as text, never run source scripts or insert HTML.
(function(){
  'use strict';
  function evidence(row){
    const [page,key]=row.href.split('#');
    if(page==='book/' && key)return 'book/index.html';
    if(page==='digital.html' && key)return page;
    if(page==='knowledge/tools/think5.html'||/^knowledge\/articles\/RK-\d{4}\.html$/.test(page))return 'knowledge/index.html';
    if(page==='documentaries/')return 'documentaries/index.html';
    if(page==='music/anthems/'||page==='brand-film/')return page+'release.js';
    return null;
  }
  function media(path,text){
    const anthem=path.startsWith('music/');
    const source=text.replace(/^\s*\/\/[^\n]*\n/,'').trim();
    const match=anthem?
      source.match(/^window\.RUNLUAnthemRelease\s*=\s*Object\.freeze\((\{.*\})\);$/s):
      source.match(/^window\.RUNLUBrandFilmRelease\s*=\s*Object\.freeze\(\{approved:true,\s*editions:Object\.freeze\((\{.*\})\)\}\);$/s);
    if(!match)return false;
    const data=JSON.parse(match[1]);
    if(anthem&&data.approved!==true)return false;
    const editions=anthem?data.editions:data;
    return ['zh','en'].every(lang=>{
      const entry=editions?.[lang];
      const video=anthem?entry?.video:entry;
      return /^https:\/\/media\.runlu\.ca\/videos\/[\w./-]+\.mp4$/.test(video) &&
        (!anthem||(entry.sync===true && /^https:\/\/media\.runlu\.ca\/videos\/[\w./-]+\.mp3$/.test(entry.audio)));
    });
  }
  function resolve(row,text){
    const path=evidence(row);
    if(!path)return row;
    if(!text)return null;
    if(path.endsWith('.js'))return media(path,text)?row:null;
    const html=text.replace(/<!--[\s\S]*?-->/g,'');
    if(/<meta[^>]*name=["']robots["'][^>]*noindex/i.test(html))return null;
    if(path==='knowledge/index.html'){
      if(row.href==='knowledge/tools/think5.html')return html.includes('a.href="./tools/think5.html?lang="')?row:null;
      const guides=html.match(/const GUIDES\s*=\s*(\[[\s\S]*?\])\s*;/);
      const id=row.href.split('/').pop().split('.')[0];
      // The first two legacy records are JavaScript literals. Read only strict JSON lines.
      const line=guides&&guides[1].split('\n').map(s=>s.trim()).find(s=>s.startsWith('{"id":"'+id+'"'));
      const guide=line&&JSON.parse(line.replace(/,$/,''));
      if(!guide)return null;
      const titles=['en','zh','fr','es'].map(l=>guide.titles[l]);
      return titles.every(t=>typeof t==='string'&&t.trim())?{...row,titles}:null;
    }
    const body=html.replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    if(path==='documentaries/index.html')
      return ['zh','en'].every(l=>body.includes('href="../watch/dongying-bird-waves-'+l+'.html"'))?row:null;
    const key=row.href.split('#')[1];
    const app=path==='digital.html';
    const cards=body.match(app?/<article\b[^>]*>[\s\S]*?<\/article>/gi:/<section\b(?=[^>]*class="published-book-feature")[^>]*>[\s\S]*?<\/section>/gi)||[];
    const card=cards.find(c=>c.split('>')[0].includes(' id="'+key+'"'));
    if(!card)return null;
    const tag=card.split('>')[0];
    if(/\shidden\b|aria-hidden="true"|display:\s*none/i.test(tag))return null;
    if(app){
      const store=card.match(/href="https:\/\/apps\.apple\.com\/ca\/app\/([a-z0-9-]+)\/id\d+"/);
      if(!tag.includes('class="app-release-card"')||store?.[1]!==key||
         !/<p class="product-state" data-en="iOS [\d.]+ · Available on the App Store"/.test(card))return null;
      const heading=card.match(/<h3\b[^>]*>/)?.[0]||'';
      const titles=['en','zh','fr','es'].map(l=>heading.split('data-'+l+'="')[1]?.split('"')[0]);
      return titles.every(t=>t?.trim())?{...row,titles}:null;
    }
    const date=tag.match(/data-book-release="(\d{4}-\d\d-\d\d)"/)?.[1];
    if(!date||!tag.includes('class="published-book-feature"')||
       !/href="https:\/\/(books\.apple\.com\/|play\.google\.com\/store\/books\/)/.test(card))return null;
    return row.stage==='released'?{...row,date}:row;
  }
  // Only previously published listings are scanned. A new project opts in once,
  // in its own public listing. No fetches of undeclared draft URLs.
  const inputs=['knowledge/index.html','book/index.html','digital.html','documentaries/index.html','music/catalog.mjs'];
  const langs=['en','zh','fr','es'];
  function discover(path,source){
    const found=[];
    if(!source)return found;
    const html=source.replace(/<!--[\s\S]*?-->/g,'');
    if(/<meta\b(?=[^>]*name=["']robots["'])(?=[^>]*noindex)/i.test(html))return found;
    function add(id,date,label,href,titles){
      if(!date||!titles.every(t=>typeof t==='string'&&t.trim()))return;
      found.push({id,date,stage:'released',href,label,titles});
    }
    if(path==='knowledge/index.html'){
      const guides=html.match(/const GUIDES\s*=\s*\[([\s\S]*?)\]\s*;/)?.[1]||'';
      for(const line of guides.split('\n')){
        if(!line.includes('"homeRelease"'))continue;
        try{
          const g=JSON.parse(line.trim().replace(/,$/,''));
          if(/^RK-\d{4}$/.test(g.id)&&g.status==='published'&&g.homeApproved===true)
            add(g.id.toLowerCase(),g.homeRelease,'KNOWLEDGE','knowledge/articles/'+g.id+'.html',langs.map(l=>g.titles?.[l]));
        }catch{continue}
      }
      return found;
    }
    if(path==='music/catalog.mjs'){
      const list=source.match(/export const recordings\s*=\s*\[([\s\S]*?)\n\];/)?.[1]||'';
      for(const block of list.match(/^  \{\n[\s\S]*?^  \},?$/gm)||[]){
        const field=name=>block.match(new RegExp('^    '+name+': (.+),$','m'))?.[1];
        if(field('homeApproved')!=='true'||field('streamingApproved')!=='true')continue;
        try{
          const id=JSON.parse(field('workId')),audio=JSON.parse(field('audio')),title=JSON.parse(field('title'));
          if(/^[a-z0-9-]+$/.test(id)&&/^recordings\/[a-z0-9][a-z0-9-]*\.(mp3|m4a|ogg|wav)$/i.test(audio))
            add('music-'+id,JSON.parse(field('homeRelease')),'MUSIC','music/?work='+id,langs.map(l=>title[l]));
        }catch{continue}
      }
      return found;
    }
    const body=html.replace(/<(script|template|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
    const book=path==='book/index.html',app=path==='digital.html';
    const cards=body.match(book?/<section\b(?=[^>]*class="published-book-feature")[^>]*>[\s\S]*?<\/section>/gi:/<article\b[^>]*>[\s\S]*?<\/article>/gi)||[];
    for(const card of cards){
      const tag=card.split('>')[0];
      if(!/\sdata-home-approved="true"/.test(tag)||/\shidden\b|aria-hidden="true"|display:\s*none/i.test(tag))continue;
      const key=tag.match(/\sid="([a-z0-9-]+)"/)?.[1];
      if(!key)continue;
      const date=tag.match(book?/\sdata-book-release="([^"]+)"/:/\sdata-home-release="([^"]+)"/)?.[1];
      const heading=card.match(/<h[23]\b[^>]*>/)?.[0]||'';
      const titles=langs.map(l=>heading.split('data-'+l+'="')[1]?.split('"')[0]);
      if(!book&&!app){
        const title=card.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1]||'';
        const spans=Array.from(title.matchAll(/<span[^>]* lang="([^"]+)">([^<]+)<\/span>/g));
        langs.forEach((l,i)=>{titles[i]??=spans.find(m=>m[1]===(l==='zh'?'zh-Hans':l))?.[2]});
      }
      if(book||app){
        const href=app?'digital.html#'+key:'book/#'+key;
        if(resolve({href,stage:'released'},html))add(app?key:'book-'+key,date,app?'APPS':'BOOKS',href,titles);
      }else{
        const paired=['zh','en'].every(l=>card.includes('href="../watch/'+key+'-'+l+'.html"'));
        if(paired)add('doc-'+key,date,'DOCUMENTARIES','documentaries/#'+key,titles);
      }
    }
    return found;
  }
  async function reconcile(rows,read,validate){
    const requests=new Map();
    function get(path){
      if(!requests.has(path))requests.set(path,Promise.resolve().then(()=>read(path)).catch(()=>null));
      return requests.get(path);
    }
    const ids=new Set(rows.map(r=>r.id)),links=new Set(rows.map(r=>r.href));
    const automatic=Promise.all(inputs.map(async path=>{
      try{return discover(path,await get(path))}catch{return []}
    }));
    const results=await Promise.all(rows.map(async row=>{
      try{
        if(row.stage==='withdrawn')return null;
        validate([row],'9999-12-31');
        const path=evidence(row);
        if(!path)return row;
        const result=resolve(row,await get(path));
        if(result)validate([result],'9999-12-31');
        return result;
      }catch{return null}
    }));
    for(const row of (await automatic).flat()){
      if(ids.has(row.id)||links.has(row.href))continue;
      try{validate([row],'9999-12-31')}catch{continue}
      ids.add(row.id);links.add(row.href);results.push(row);
    }
    return results.filter(Boolean);
  }
  if(typeof module==='object'&&module.exports)module.exports={reconcile,evidence,inputs,discover};
  else window.runluPublicMilestones=reconcile;
})();
