// VALENCE — loading screen.
// Shows the title and a thin progress line while the room is built, then fades away on its own.
// The bar moves with real milestones (scene ready, artworks hung, lighting ready) and glides between them.
(function () {
  const el = document.getElementById('loader');
  if (!el) return;
  const bar = el.querySelector('.loader-bar span'), msg = el.querySelector('.loader-msg');
  const scene = document.querySelector('a-scene');
  const MIN_SHOW = 1800;                 // never flash by: stay at least this long (ms)
  const GIVE_UP = 25000;                 // never trap anyone behind it
  const t0 = performance.now();
  let target = 8, shown = 0, finished = false, artReady = false, lightReady = false, hung = false;

  function say(text) {
    if (msg.textContent === text) return;
    msg.classList.add('is-swap');
    setTimeout(() => { msg.textContent = text; msg.classList.remove('is-swap'); }, 220);
  }
  function stage(pct, text) { if (pct > target) { target = pct; if (text) say(text); } }

  stage(12, 'Building the hall…');
  const afterHall = setTimeout(() => stage(30, 'Reticulating splines…'), 700);
  if (scene) {
    if (scene.hasLoaded) stage(34, 'Reticulating splines…'); else scene.addEventListener('loaded', () => stage(34, 'Reticulating splines…'));
    scene.addEventListener('renderstart', () => stage(52, 'Raising the dome…'), { once: true });
    scene.addEventListener('exhibition-ready', () => { hung = true; stage(72, 'Hanging the artworks…'); }, { once: true });
    scene.addEventListener('valence-sun-ready', () => { lightReady = true; stage(88, 'Lighting the rotunda…'); }, { once: true });
  }

  // all artworks have their picture on the wall?
  function artworksShown() {
    const arts = document.querySelectorAll('a-image[data-work-id]');
    if (!hung || arts.length < (window.exhibition ? exhibition.works.length : 1)) return false;
    return Array.prototype.every.call(arts, a => {
      const m = a.getObject3D && a.getObject3D('mesh');
      const map = m && m.material && m.material.map;
      return !!(map && map.image && (map.image.complete !== false) && (map.image.width || map.image.videoWidth));
    });
  }

  function finish() {
    if (finished) return;
    finished = true; clearTimeout(afterHall);
    target = 100; say('Welcome');
    setTimeout(() => {
      el.classList.add('is-done');
      el.setAttribute('aria-hidden', 'true');
      setTimeout(() => { el.hidden = true; }, 1000);
    }, 450);
  }

  (function loop() {
    const now = performance.now();
    shown += (target - shown) * 0.06 + 0.03;
    if (shown > target) shown = target;
    bar.style.transform = 'scaleX(' + Math.min(1, shown / 100).toFixed(4) + ')';
    if (!finished) {
      if (!artReady && artworksShown()) { artReady = true; stage(96, 'Almost there…'); }
      const ready = hung && lightReady && artReady;
      if ((ready && now - t0 > MIN_SHOW) || now - t0 > GIVE_UP) finish();
      else if (now - t0 > 10000 && !el.classList.contains('is-slow')) { el.classList.add('is-slow'); }
    }
    if (!el.hidden) requestAnimationFrame(loop);
  })();

  window.VALENCE_LOADER = { finish };
})();
