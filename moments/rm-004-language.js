(() => {
  'use strict';
  const supported = {'zh':'zh-CN','zh-hant':'zh-Hant','en':'en','fr':'fr','es':'es'};
  const local = 'runlu_moments_language', shared = 'runlu_site_language';
  const get = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const set = (key,val) => { try { localStorage.setItem(key,val); } catch {} };
  function apply() {
    const value = location.hash.slice(4);
    const language = Object.hasOwn(supported,value) ? value : 'zh';
    document.documentElement.lang = supported[language];
    const heading=document.querySelector('h1 .loc-'+language);
    if (heading) document.title=heading.textContent+' | RUNLU';
    document.querySelectorAll('.rm004-nav a[href^="#lc-"]').forEach(link=>{
      if (link.getAttribute('href')==='#lc-'+language) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    });
    set(local,language==='zh-hant'?'zh-Hant':language);
    set(shared,language==='zh-hant'?'zh':language);
  }
  if (!location.hash) {
    const saved=get(shared);
    const preferred=saved==='zh'&&get(local)==='zh-Hant'?'zh-hant':saved;
    if (Object.hasOwn(supported,preferred)) {
      // Hash navigation updates CSS :target; History API alone may not.
      location.hash='lc-'+preferred;
    }
  }
  window.addEventListener('hashchange',apply); apply();
})();
