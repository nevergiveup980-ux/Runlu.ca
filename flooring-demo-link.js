(() => {
  const link = document.getElementById("flooringDemoLink");
  const syncLanguage = () => {
    const language = document.documentElement.dataset.runluLanguage || "en";
    link.href = "flooring-demo/?lang=" + encodeURIComponent(language);
  };
  window.addEventListener("runlu:languagechange", syncLanguage);
  document.addEventListener("DOMContentLoaded", syncLanguage, {once: true});
})();
