(()=>{
  "use strict";
  // Same shared preference and four language codes as the RUNLU site;
  // local opt-in Traditional Chinese uses the same zh-Hant convention as Living Memories.
  const languages={en:"en",zh:"zh-CN","zh-Hant":"zh-Hant",fr:"fr",es:"es"};
  const select=document.getElementById("language");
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
    const attr=lang==="zh-Hant"?"data-zh-hant":"data-"+lang;
    document.querySelectorAll("[data-en]").forEach(el=>{el.textContent=el.getAttribute(attr)||el.getAttribute("data-en");});
    for(const card of document.querySelectorAll("[data-edition]")){
      card.querySelectorAll("[data-media]").forEach(media=>media.setAttribute("aria-label",card.querySelector("h2").textContent));
    }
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
  const local=location.protocol==="file:"||document.body.dataset.privateReview==="true"&&["localhost","127.0.0.1"].includes(location.hostname);
  const owned=new Map();
  const players=[...document.querySelectorAll("[data-media]")];
  function allowed(file,kind){
    if(kind==="video")return /\.mp4$/i.test(file.name);
    if(kind==="audio")return /^audio\//.test(file.type)||/\.(m4a|mp3|aac|wav)$/i.test(file.name);
    return /\.(jpg|jpeg|webp)$/i.test(file.name);
  }
  function bindMedia(card,kind,url){
    const video=card.querySelector('[data-media="video"]');
    const media=kind==="audio"?card.querySelector('[data-media="audio"]'):video;
    if(kind==="poster"){media.poster=url;media.hidden=false;card.querySelector(".media-placeholder").hidden=true;return;}
    media.pause();
    media.src=url;media.hidden=false;
    media.load();
    if(kind==="video")card.querySelector(".media-placeholder").hidden=true;
  }
  players.forEach(player=>player.addEventListener("play",()=>players.filter(other=>other!==player).forEach(other=>other.pause())));
  // Publication must be an explicit all-edition release; no query parameter or
  // private URL can turn it on. No media URL assigned before user intent.
  function publicURL(value,kind){
    if(typeof value!=="string")return false;
    try{
      const url=new URL(value);
      const patterns={video:/\.mp4$/,audio:/\.(m4a|mp3)$/,poster:/\.(jpg|webp)$/};
      return url.origin==="https://media.runlu.ca"&&!url.username&&!url.password&&
        /^\/(videos|audio|images)\/20[0-9]{2}\/[a-z0-9][a-z0-9.-]*$/.test(url.pathname)&&
        patterns[kind].test(url.pathname)&&!url.search&&!url.hash;
    }catch{return false;}
  }
  const release=window.RUNLUAnthemRelease;
  const valid=release?.approved===true&&["en","zh"].every(id=>
    ["video","audio","poster"].every(kind=>publicURL(release.editions?.[id]?.[kind],kind)));
  if(!local){
    if(!valid)return;
    document.getElementById("release-pending").hidden=true;
    document.querySelectorAll("[data-edition]").forEach(card=>{
      const edition=release.editions[card.dataset.edition];
      const error=card.querySelector(".media-error");
      const video=card.querySelector('[data-media="video"]');
      const audio=card.querySelector('[data-media="audio"]');
      // Poster is only a lightweight approved still; video/audio remain unloaded.
      video.poster=edition.poster;
      video.hidden=false;
      card.querySelector(".media-placeholder").hidden=true;
      card.querySelector(".public-controls").hidden=false;
      [video,audio].forEach(media=>media.addEventListener("error",()=>{error.hidden=false;card.querySelector('[data-open="'+media.dataset.media+'"]').hidden=false;}));
      card.querySelectorAll("[data-open]").forEach(button=>{
        button.addEventListener("click",()=>{
          error.hidden=true;
          bindMedia(card,button.dataset.open,edition[button.dataset.open]);
          const player=button.dataset.open==="video"?video:audio;
          const attempt=player.play();
          if(attempt&&typeof attempt.catch==="function")attempt.catch(()=>{error.hidden=false;});
        });
      });
    });
    return;
  }
  document.getElementById("private-notice").hidden=false;
  document.getElementById("release-pending").hidden=true;

  document.querySelectorAll("[data-edition]").forEach(card=>{
    card.querySelector(".pickers").hidden=false;
    const error=card.querySelector(".media-error");
    card.querySelectorAll("[data-media]").forEach(media=>media.addEventListener("error",()=>{error.hidden=false;}));
    card.querySelectorAll("[data-pick]").forEach(input=>{
      input.addEventListener("change",()=>{
        const file=input.files?.[0];
        if(!file)return;
        if(!allowed(file,input.dataset.pick)){error.hidden=false;return;}
        error.hidden=true;
        const old=owned.get(input),url=URL.createObjectURL(file);
        bindMedia(card,input.dataset.pick,url);
        owned.set(input,url);
        if(old)URL.revokeObjectURL(old);
      });
    });
  });
  window.addEventListener("pagehide",event=>{if(!event.persisted)owned.forEach(url=>URL.revokeObjectURL(url));});
})();
