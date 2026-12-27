(()=>{
  "use strict";
  // Same shared preference and four language codes as the RUNLU site;
  // local opt-in Traditional Chinese uses the same zh-Hant convention as Living Memories.
  const languages={en:"en",zh:"zh-CN","zh-Hant":"zh-Hant",fr:"fr",es:"es"};
  const select=document.getElementById("language");
  if(!select)return;
  const key="runlu_site_language";
  const traditionalKey="runlu_anthem_language_hant";
  let currentLanguage="en";
  function read(){try{
    const shared=localStorage.getItem(key);
    return shared==="zh"&&localStorage.getItem(traditionalKey)==="1"?"zh-Hant":shared||currentLanguage;
  }catch{return currentLanguage;}}
  function apply(value,remember=false){
    const lang=Object.prototype.hasOwnProperty.call(languages,value)?value:"en";
    currentLanguage=lang;
    document.documentElement.lang=languages[lang];
    document.documentElement.dataset.runluLanguage=lang;
    select.value=lang;
    const accessibleNames={en:"Choose site language",zh:"选择网站语言","zh-Hant":"選擇網站語言",fr:"Choisir la langue du site",es:"Elegir el idioma del sitio"};
    select.setAttribute?.("aria-label",accessibleNames[lang]);
    const attr=lang==="zh-Hant"?"data-zh-hant":"data-"+lang;
    document.querySelectorAll("[data-en]").forEach(el=>{if(el.tagName!=="INPUT")el.textContent=el.getAttribute(attr)||el.getAttribute("data-en");});
    window.RUNLUMVSync?.translate(document,lang);
    for(const card of document.querySelectorAll("[data-edition]")){
      card.querySelectorAll("[data-media]").forEach(media=>media.setAttribute("aria-label",card.dataset.mediaTitle||card.querySelector("h3")?.textContent||card.querySelector("h2")?.textContent||""));
    }
    const heading=document.querySelector?.("h1");
    if(heading)document.title=heading.textContent;
    if(remember){try{
      localStorage.setItem(key,lang==="zh-Hant"?"zh":lang);
      localStorage.setItem(traditionalKey,lang==="zh-Hant"?"1":"0");
    }catch{}}
  }
  apply(read());
  // Keep the common website controller and key for the four standard locales.
  // Traditional Chinese is an anthem-only presentation overlay on the shared zh locale.
  // Handle this select in capture phase so the common handler never normalizes zh-Hant to en.
  select.addEventListener("change",event=>{
    const requested=select.value;
    event.stopImmediatePropagation();
    try{window.RUNLULanguage?.set(requested==="zh-Hant"?"zh":requested);}catch{}
    apply(requested,true);
  },true);
  // The common script binds and applies its four locales on DOMContentLoaded first.
  // Restore the local Traditional Chinese preference only after that initialization.
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>apply(read()),{once:true});
  window.addEventListener("pageshow",()=>apply(read()));
  const players=[...document.querySelectorAll("[data-media]")];
  function bindMedia(card,kind,url){
    const video=card.querySelector('[data-media="video"]');
    const media=kind==="audio"?card.querySelector('[data-media="audio"]'):video;
    if(media.getAttribute("src")!==url){
      media.pause();
      media.src=url;
      media.load();
    }
    media.hidden=false;
    if(kind==="video")card.querySelector(".media-placeholder").hidden=true;
  }
  players.forEach(player=>player.addEventListener("play",()=>{if(player.closest?.(".mv-sync-card"))return;players.filter(other=>other!==player).forEach(other=>other.pause());}));
  // Both editions must pass the same publication gate, including on a
  // single-edition watch page. No query parameter, host exception or file URL
  // enables playback. No film or audio source is assigned before user intent.
  const editions=window.RUNLUAnthemGate?.validate(window.RUNLUAnthemRelease);
  if(!editions)return;
  const cards=[...document.querySelectorAll("[data-edition]")];
  const ids=cards.map(card=>card.dataset.edition);
  if(!ids.length||new Set(ids).size!==ids.length||
     ids.some(id=>!Object.prototype.hasOwnProperty.call(editions,id)))return;
  const pending=document.getElementById("release-pending");
  if(pending)pending.hidden=true;
  document.querySelectorAll("[data-watch-link]").forEach(link=>{link.hidden=false;});
  cards.forEach(card=>{
    const edition=editions[card.dataset.edition];
    const error=card.querySelector(".media-error");
    const video=card.querySelector('[data-media="video"]');
    const audio=card.querySelector('[data-media="audio"]');
    if(edition.sync===true){
      card.querySelector(".media-placeholder").hidden=true;
      if(!window.RUNLUMVSync?.attach({card,video,audio,edition,error,controls:card.querySelector(".public-controls")})){error.hidden=false;return;}
      window.RUNLUMVSync.translate(card,currentLanguage);
      return;
    }
    video.poster=edition.poster;
    video.hidden=false;
    card.querySelector(".media-placeholder").hidden=true;
    card.querySelector(".public-controls").hidden=false;
    if(!edition.audio){
      const audioButton=card.querySelector('[data-open="audio"]');
      if(audioButton)audioButton.hidden=true;
    }
    [video,audio].filter(Boolean).forEach(media=>media.addEventListener("error",()=>{
      error.hidden=false;
      const button=card.querySelector('[data-open="'+media.dataset.media+'"]');
      if(button&&edition[media.dataset.media])button.hidden=false;
    }));
    card.querySelectorAll("[data-open]").forEach(button=>{
      const kind=button.dataset.open;
      if(!edition[kind])return;
      button.addEventListener("click",()=>{
        error.hidden=true;
        bindMedia(card,kind,edition[kind]);
        const player=kind==="video"?video:audio;
        const attempt=player.play();
        if(attempt&&typeof attempt.catch==="function")attempt.catch(()=>{error.hidden=false;});
      });
    });
  });
})();
