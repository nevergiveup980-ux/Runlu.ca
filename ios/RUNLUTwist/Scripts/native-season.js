// Season 01 never reads or writes the classic game storage or WebKit localStorage.
(() => {
  const bridge = window.webkit?.messageHandlers?.twist;
  if (!bridge) return;
  const snapshot = window.__twistSeasonSnapshot ?? {};
  const listeners = new Set();
  let active = window.__twistSeasonInitiallyActive === true;
  window.addEventListener('twist-native-active', event => {
    active = event.detail === true;
    if (!active) listeners.forEach(listener => listener());
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) listeners.forEach(listener => listener());
  });
  window.__twistSeason = Object.freeze({
    language: snapshot.language,
    progress: () => snapshot.progress ?? null,
    save: (progress, language) => bridge.postMessage({type: 'season-save', progress, language}),
    isActive: () => active && !document.hidden,
    onInactive(listener) {
      listeners.add(listener);
      if (!this.isActive()) listener();
      return () => listeners.delete(listener);
    }
  });
})();
