// Independent reading editions; keep the shared site's four-language preference.
(() => {
  const supported = ['en','zh','fr','es'];
  const route = lang => 'workplace-literature' + (supported.includes(lang) && lang !== 'en' ? '-' + lang : '') + '.html';
  const update = lang => document.querySelectorAll('[data-workplace-literature]').forEach(a => {a.href=route(lang)});
  const shared=window.RUNLULanguage;
  if(shared){
    update(shared.get());
    window.addEventListener('runlu:languagechange', e=>update(e.detail.language));
  } else {
    // Explicitly selected independent edition; preserve traditional Chinese locally.
    const lang=document.documentElement.lang;
    if(supported.includes(lang))try{localStorage.setItem('runlu_site_language',lang)}catch{}
  }
})();
