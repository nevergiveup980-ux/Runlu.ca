(() => {
  'use strict';
  const shared = 'runlu_site_language', local = 'runlu_moments_language';
  const locales = ['en','zh','zh-Hant','fr','es'];
  const select = document.querySelector('#rm-language');
  if (!select) return;
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key,value) => { try { localStorage.setItem(key,value); } catch {} };
  const label = {en:'Choose language',zh:'选择语言','zh-Hant':'選擇語言',fr:'Choisir la langue',es:'Elegir idioma'};
  let current = read(shared) || 'en';
  if (current === 'zh' && read(local) === 'zh-Hant') current='zh-Hant';
  function render(language) {
    current = locales.includes(language) ? language : 'en';
    const attr = 'data-' + current.toLowerCase();
    document.querySelectorAll('[data-en]').forEach(el => { el.textContent=el.getAttribute(attr) || el.getAttribute('data-en'); });
    document.documentElement.lang = current === 'zh' ? 'zh-CN' : current;
    select.value=current; select.setAttribute('aria-label',label[current]);
    const movie=document.querySelector('#rm-video');
    if(movie) movie.setAttribute('aria-label',document.querySelector('h1').textContent);
    const title=document.querySelector('h1'); if(title) document.title=title.textContent+' | RUNLU';
  }
  select.addEventListener('change',() => {render(select.value);save(local,current);save(shared,current==='zh-Hant'?'zh':current);});
  render(current);
  const share = document.querySelector('#rm-share');
  if (share) share.addEventListener('click',async () => {
    const url=document.querySelector('link[rel="canonical"]').href;
    const message={en:'Link copied.',zh:'链接已复制。','zh-Hant':'連結已複製。',fr:'Lien copié.',es:'Enlace copiado.'};
    const result=document.querySelector('#rm-share-result');
    try { await navigator.clipboard.writeText(url); result.textContent=message[current]; }
    catch { result.textContent=url; }
  });
  const video=document.querySelector('#rm-video');
  if(video) video.addEventListener('error',() => {
    const error={en:'Video unavailable. Please try again later.',zh:'视频暂时无法播放，请稍后重试。','zh-Hant':'影片暫時無法播放，請稍後重試。',fr:'Vidéo indisponible. Réessayez plus tard.',es:'Vídeo no disponible. Inténtalo más tarde.'};
    const status=document.querySelector('#rm-status'); if(status){ for(const [k,v] of Object.entries(error)) status.setAttribute('data-'+k.toLowerCase(),v); status.textContent=error[current]; }
  });
})();
