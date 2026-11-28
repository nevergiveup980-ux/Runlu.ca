// Use the same language preference as the RUNLU homepage. Each research language has a static URL.
const language = window.RUNLULanguage;
if (language) {
  function updateEntry(lang) {
    const path = lang === 'en' ? 'everyday-research/' : `everyday-research/index-${lang}.html`;
    document.querySelectorAll('[data-everyday-research]').forEach(link => { link.href = path; });
  }
  updateEntry(language.get());
  window.addEventListener('runlu:languagechange', event => updateEntry(event.detail.language));
} else {
  const lang = document.documentElement.lang.split('-')[0];
  try { localStorage.setItem('runlu_site_language', lang); } catch {}
}
