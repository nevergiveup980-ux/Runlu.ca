// The spectrum is measured from the original audio offline. Rendering follows
// the native media clock, so enabling the visuals cannot change audio output.
export function createSpectrum(canvas, motion) {
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cache = new Map();
  let current;
  let data;
  let frame = 0;
  let enabled = !reduced.matches;
  const bandCount = 24;
  const frameRate = 15;

  function paint() {
    if (!context) return;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    const step = width / bandCount;
    const offset = data && current
      ? Math.min(Math.floor(current.audio.currentTime * frameRate) * bandCount, data.length - bandCount)
      : 0;
    const fill = context.createLinearGradient(0, height, 0, 0);
    fill.addColorStop(0, '#e1ad66');
    fill.addColorStop(1, '#fff2cc');
    context.fillStyle = fill;
    for (let i = 0; i < bandCount; i++) {
      const amplitude = enabled && data ? data[offset + i] / 255 : 0;
      const bar = 3 + amplitude * (height - 6);
      context.fillRect(step * i + 2, height - bar, step - 4, bar);
    }
  }

  function animate() {
    frame = 0;
    paint();
    if (enabled && current && !current.audio.paused && !current.audio.ended && !document.hidden) {
      frame = requestAnimationFrame(animate);
    }
  }

  function refresh() {
    cancelAnimationFrame(frame);
    animate();
    motion.setAttribute('aria-pressed', String(enabled));
  }

  function select(track) {
    current = track;
    data = undefined;
    refresh();
  }

  function load() {
    if (!context || !enabled || !current || document.hidden) return;
    const track = current;
    if (!cache.has(track.spectrum)) {
      cache.set(track.spectrum, fetch(track.spectrum)
        .then((response) => {
          if (!response.ok) throw new Error('Spectrum unavailable');
          return response.arrayBuffer();
        })
        .then((buffer) => new Uint8Array(buffer))
        .catch(() => null));
    }
    cache.get(track.spectrum).then((values) => {
      if (current !== track) return;
      data = values?.length && values.length % bandCount === 0 ? values : undefined;
      refresh();
    });
  }

  motion.addEventListener('click', () => {
    enabled = !enabled;
    if (enabled) load();
    refresh();
  });
  reduced.addEventListener('change', ({ matches }) => {
    enabled = !matches;
    if (enabled && current && !current.audio.paused) load();
    refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && current && !current.audio.paused) load();
    refresh();
  });
  refresh();
  return { select, load, refresh };
}
