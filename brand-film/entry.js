(() => {
  "use strict";
  const r=window.RUNLUBrandFilmRelease;
  if(r?.approved!==true || r.editions?.zh!=="https://media.runlu.ca/videos/2026/runlu-brand-film-v1.1-zh.mp4" || r.editions?.en!=="https://media.runlu.ca/videos/2026/runlu-brand-film-v1.1-en.mp4") return;
  document.querySelectorAll("[data-rbf-entry]").forEach(e=>{e.hidden=false;e.style.removeProperty("display")});
})();
