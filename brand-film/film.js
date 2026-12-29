(() => {
  "use strict";
  const validUI=["en","zh","zh-Hant","fr","es"];
  const langSelect=document.getElementById("language");
  const stage=document.getElementById("cinema"), video=document.getElementById("film"), poster=document.getElementById("poster"), launch=document.getElementById("start"), full=document.getElementById("fullScreen"), state=document.getElementById("loadState");
  const films={
    zh:{title:"润庐 · 由内而生",duration:"4:13",poster:"poster-zh.jpg",publicVideo:"https://media.runlu.ca/videos/2026/runlu-brand-film-v1.1-zh.mp4"},
    en:{title:"RUNLU · RISE FROM WITHIN",duration:"4:11",poster:"poster-en.jpg",publicVideo:"https://media.runlu.ca/videos/2026/runlu-brand-film-v1.1-en.mp4"}
  };
  const strings={
    en:{pending:"The film will be available after final approval.",ready:"Choose a film and press Play. No video loads before you choose.",loading:"Loading the selected film…",error:"Could not load the film. Please try again when it is available.",full:"Full-screen is not supported in this browser. Use the video player controls.",selected:"Selected edition",preview:"Private review copy · compressed video; original soundtrack unchanged."},
    zh:{pending:"影片将在正式批准后开放。",ready:"选择版本，再点播放。未点击前不加载视频。",loading:"正在加载所选影片…",error:"影片无法加载，请在影片可用时再试。",full:"当前浏览器不支持此全屏按钮，请使用播放器原生控件。",selected:"当前影片",preview:"私有验收副本 · 视频压缩，原始音轨保持不变。"},
    "zh-Hant":{pending:"影片將在正式批准後開放。",ready:"選擇版本，再點播放。未點擊前不載入影片。",loading:"正在載入所選影片…",error:"影片無法載入，請在影片可用時再試。",full:"目前瀏覽器不支援此全螢幕按鈕，請使用播放器原生控制項。",selected:"目前影片",preview:"私有驗收副本 · 影片壓縮，原始音軌保持不變。"},
    fr:{pending:"Le film sera disponible après validation finale.",ready:"Choisissez une version puis lancez la lecture. Aucun fichier vidéo n’est chargé avant votre choix.",loading:"Chargement du film…",error:"Impossible de charger le film. Réessayez quand il sera disponible.",full:"Le plein écran n’est pas pris en charge ici. Utilisez les commandes du lecteur.",selected:"Version sélectionnée",preview:"Copie de contrôle privée · vidéo compressée, piste audio originale inchangée."},
    es:{pending:"La película estará disponible tras la aprobación final.",ready:"Seleccione una versión y pulse reproducir. El vídeo no se carga antes de elegir.",loading:"Cargando la película…",error:"No se pudo cargar la película. Inténtelo cuando esté disponible.",full:"La pantalla completa no está disponible aquí. Use los controles del reproductor.",selected:"Versión seleccionada",preview:"Copia de revisión privada · vídeo comprimido, pista de audio original intacta."}
  };
  function safeGet(key){try{return localStorage.getItem(key)}catch{return null}}
  function safeSet(key,value){try{localStorage.setItem(key,value)}catch{}}
  const requested = new URLSearchParams(location.search).get("lang");
  let ui = validUI.includes(requested)?requested:(validUI.includes(safeGet("runlu_brand_film_ui"))?safeGet("runlu_brand_film_ui"):(validUI.includes(safeGet("runlu_site_language"))?safeGet("runlu_site_language"):(document.body.dataset.edition==="zh"?"zh":"en")));
  let selected=document.body.dataset.edition || ((ui==="zh"||ui==="zh-Hant")?"zh":"en");
  let chose=!!document.body.dataset.edition;
  let message="pending";
  let loaded=false;
  const release=window.RUNLUBrandFilmRelease;
  const publicReady=release?.approved===true&&["zh","en"].every(id=>release.editions?.[id]===films[id].publicVideo);
  const preview=window.RUNLUBrandFilmPrivateReview?.private===true&&["zh","en"].every(id=>window.RUNLUBrandFilmPrivateReview.editions?.[id]===("film-"+id+".mp4"));
  const playable=publicReady||preview;
  const videoURL=()=>preview?window.RUNLUBrandFilmPrivateReview.editions[selected]:(publicReady?films[selected].publicVideo:null);
  function showMessage(key){message=key;state.textContent=strings[ui][key]}
  function applyLanguage(){
    document.documentElement.lang=ui==="zh"?"zh-Hans":ui;langSelect.value=ui;
    const attr=ui==="zh-Hant"?"data-zh-hant":"data-"+ui;
    document.querySelectorAll("[data-en]").forEach(el=>{const s=el.getAttribute(attr)||el.getAttribute("data-en");if(s!==null)el.textContent=s});
    document.getElementById("privateNote").hidden=!preview;
    document.getElementById("privateNote").textContent=preview?strings[ui].preview:"";
    showMessage(message);
    document.getElementById("selectedLabel").textContent=strings[ui].selected+" · "+films[selected].title+" · "+films[selected].duration;
    document.title=films[selected].title+" | RUNLU Brand Film";
  }
  function resetFilm(){
    loaded=false;video.pause();video.removeAttribute("src");video.load();video.hidden=true;
    poster.src=films[selected].poster;poster.hidden=false;video.poster=films[selected].poster;launch.hidden=!playable;full.hidden=true;
    document.querySelectorAll("[data-film]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.film===selected)));
    showMessage(playable?"ready":"pending");applyLanguage();
  }
  langSelect.addEventListener("change",()=>{ui=validUI.includes(langSelect.value)?langSelect.value:"en";safeSet("runlu_brand_film_ui",ui);safeSet("runlu_site_language",ui==="zh-Hant"?"zh":ui);if(!chose){let newEdition=(ui==="zh"||ui==="zh-Hant")?"zh":"en";if(newEdition!==selected){selected=newEdition;resetFilm();return}}applyLanguage()});
  document.querySelectorAll("[data-film]").forEach(btn=>btn.addEventListener("click",()=>{chose=true;if(btn.dataset.film!==selected){selected=btn.dataset.film;resetFilm()}}));
  launch.addEventListener("click",()=>{let src=videoURL();if(!src)return;poster.hidden=true;launch.hidden=true;video.hidden=false;full.hidden=false;video.src=src;loaded=true;showMessage("loading");video.play().catch(()=>{if(loaded)showMessage("ready")})});
  video.addEventListener("loadeddata",()=>{if(loaded)showMessage("ready")});
  video.addEventListener("error",()=>{if(loaded){resetFilm();showMessage("error")}});
  full.addEventListener("click",async()=>{if(!loaded)return;try{if(video.webkitEnterFullscreen){video.webkitEnterFullscreen()}else if(video.requestFullscreen){await video.requestFullscreen()}else if(stage.requestFullscreen){await stage.requestFullscreen()}else showMessage("full")}catch{showMessage("full")}});
  resetFilm();
})();
