// VALENCE — day and night.
// A sun/moon button swaps the room between its daylight look and a night look: the sunlight fades to cool moonlight, the sky behind the
// roof openings becomes a starry night, and the windows turn deep blue while the room's own warm lights take over.
// Visitors' choice is remembered on their device. The lighting itself is applied in fx.js (it reads window.VALENCE_NIGHT).
(function () {
  const CFG = {
    start: 'day',                       // what a first-time visitor sees: 'day', 'night', or 'auto' (follow the device's light/dark setting)
    levels: { sun: 0.16, hemi: 0.45, shaft: 0.55 }, // how much of the daylight is left at night (0 = none, 1 = all)
    moon: 0x9db8ff,                     // the colour of the moonlight
    glass: [0.40, 0.46, 0.78],          // the rose window's glass tint at night (red, green, blue, 0 to 1)
    backlight: 0.85,                    // strength of the glow round each artwork at night (0 = none, 1 = strong)
    dim: 0.38,                          // how much darker the whole picture gets at night (0 = not at all, 1 = black); the room's own lights stay the brightest things
    seconds: 1.6,                       // how long the change takes
  };
  const THREE = AFRAME.THREE, params = new URLSearchParams(location.search), q = params.get('time');
  const N = window.VALENCE_NIGHT = { now: 0, target: 0, levels: CFG.levels, moonColor: new THREE.Color(CFG.moon) };
  let stored = null; try { stored = localStorage.getItem('valence-time'); } catch (e) {}
  const dark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  const auto = q === 'auto' || (!q && !stored && CFG.start === 'auto');
  const initial = (q === 'night' || q === 'day') ? q : (stored === 'night' || stored === 'day') ? stored : auto ? (dark.matches ? 'night' : 'day') : CFG.start;

  /* ---- the night sky: deep blue with stars (same above and below the horizon, so the polished floor reflects it) ---- */
  function nightSky() {
    const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#04070f'); gr.addColorStop(0.3, '#0a1226'); gr.addColorStop(0.5, '#1a2748'); gr.addColorStop(0.7, '#0a1226'); gr.addColorStop(1, '#04070f');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const moon = (x, y, r) => { // a soft moon with a halo
      const hg = g.createRadialGradient(x, y, r * 0.5, x, y, r * 9); hg.addColorStop(0, 'rgba(170,195,255,0.35)'); hg.addColorStop(1, 'rgba(170,195,255,0)');
      g.fillStyle = hg; g.beginPath(); g.arc(x, y, r * 9, 0, 6.2832); g.fill();
      g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
    };
    moon(W * 0.26, H * 0.17, 15);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * W, y = rnd() * H, m = rnd(), r = m > 0.985 ? 2.1 : m > 0.9 ? 1.3 : 0.8;
      const a = 0.35 + 0.65 * rnd(), tint = rnd() > 0.7 ? '200,215,255' : '255,245,225';
      g.fillStyle = `rgba(${tint},${a})`; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
      if (r > 2) { g.fillStyle = `rgba(${tint},0.12)`; g.beginPath(); g.arc(x, y, r * 3.2, 0, 6.2832); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  let daySky = null, nightTex = null, glass = null, baseExposure, glows = null, backs = null, shimmerOn = false;
  const smooth = v => v * v * (3 - 2 * v);
  function apply() {
    const ROOM = window.VALENCE_ROOM, n = N.now, scene = document.querySelector('a-scene');
    const sky = ROOM && ROOM.sky;
    if (sky) {
      if (!daySky) daySky = sky.material.map;
      if (!nightTex && n > 0) nightTex = nightSky();
      const want = n < 0.5 ? daySky : nightTex;
      if (want && sky.material.map !== want) { sky.material.map = want; sky.material.needsUpdate = true; }
      sky.material.color.setScalar(Math.abs(1 - 2 * n));      // the sky dips through dark as it changes
    }
    if (!glass && scene && scene.object3D) {
      glass = [];
      scene.object3D.traverse(o => { if (o.userData && o.userData.roseGlass) glass.push({ m: o.material, base: o.material.color.clone() }); });
    }
    if (!glows && scene && scene.object3D) { // the soft halos round the artworks and the rose window glow more at night
      glows = []; backs = [];
      scene.object3D.traverse(o => {
        if (!o.userData || !o.material) return;
        if (o.userData.nightGlow) { if (o.userData.baseOpacity === undefined) o.userData.baseOpacity = o.material.opacity; glows.push({ m: o.material, base: o.userData.baseOpacity, k: o.userData.nightGlow }); }
        if (o.userData.nightBack) backs.push(o.material);
      });
    }
    if (glows) glows.forEach(g => { g.m.opacity = g.base * (1 + g.k * n); });
    if (backs) backs.forEach(m => { m.opacity = CFG.backlight * n; });
    if (glass) glass.forEach(g => g.m.color.copy(g.base).lerp(new THREE.Color(CFG.glass[0], CFG.glass[1], CFG.glass[2]), n));
    if (n > 0.98 && !shimmerOn) shimmer();
    const rd = scene && scene.renderer;
    if (rd) { if (baseExposure === undefined) baseExposure = rd.toneMappingExposure; rd.toneMappingExposure = baseExposure * (1 - n * CFG.dim); }
    document.documentElement.classList.toggle('is-night', N.target === 1);
  }

  /* A slow, soft shimmer on the rose window at night: the glass drifts between blue and violet-teal, like light moving on pearl. */
  function shimmer() {
    shimmerOn = true;
    const a = new THREE.Color(CFG.glass[0], CFG.glass[1], CFG.glass[2]), b = new THREE.Color(0.55, 0.42, 0.85), tmp = new THREE.Color();
    (function loop(t) {
      if (N.now < 0.98) { shimmerOn = false; return; }
      const k = 0.5 + 0.5 * Math.sin(t * 0.0005);
      if (glass) glass.forEach(g => g.m.color.copy(g.base).lerp(tmp.copy(a).lerp(b, k * 0.6), 1));
      requestAnimationFrame(loop);
    })(performance.now());
  }

  let lin = 0, last = 0;
  function step(t) {
    const dt = last ? Math.min(250, t - last) : 16; last = t;
    const goal = N.target, d = goal - lin;
    if (Math.abs(d) <= 0.0005) { lin = goal; N.now = goal; apply(); last = 0; return; }
    lin += Math.sign(d) * Math.min(Math.abs(d), dt / (CFG.seconds * 1000));
    N.now = smooth(lin); apply();
    requestAnimationFrame(step);
  }
  function setMode(mode, animate) {
    glows = null; backs = null;   // look for any newly hung works
    N.target = mode === 'night' ? 1 : 0;
    if (animate) requestAnimationFrame(step); else { lin = N.target; N.now = N.target; apply(); }
    if (btn) refresh();
  }

  /* ---- the sun/moon button ---- */
  const SUN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z"/></svg>';
  let btn = null;
  function refresh() {
    const night = N.target === 1;
    btn.innerHTML = (night ? MOON : SUN) + '<span>' + (night ? 'NIGHT' : 'DAY') + '</span>';
    btn.setAttribute('aria-pressed', String(night));
    btn.setAttribute('aria-label', night ? 'Night view. Tap for the daytime view.' : 'Daytime view. Tap for the night view.');
    btn.classList.toggle('is-night', night);
  }
  function build() {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'time-toggle';
    btn.addEventListener('click', () => {
      const next = N.target === 1 ? 'day' : 'night';
      try { localStorage.setItem('valence-time', next); } catch (e) {}
      stored = next; setMode(next, true);
    });
    document.body.appendChild(btn);
    const scene = document.querySelector('a-scene');
    if (scene) { scene.addEventListener('enter-vr', () => { btn.hidden = true; }); scene.addEventListener('exit-vr', () => { btn.hidden = false; }); }
    refresh();
  }

  if (auto && dark.addEventListener) dark.addEventListener('change', e => { if (!stored) setMode(e.matches ? 'night' : 'day', true); });

  function start() {
    const ROOM = window.VALENCE_ROOM;
    if (!(ROOM && ROOM.sky)) { setTimeout(start, 150); return; }
    build(); setMode(initial, false);
    // pick up the artwork glows as the gallery hangs the works (some hang a little later)
    [4000, 9000, 16000, 30000].forEach(ms => setTimeout(() => { glows = null; backs = null; apply(); }, ms));
    setInterval(() => { if (N.now > 0.5 && N.now === N.target) { glows = null; backs = null; apply(); } }, 5000);   // works hung later (as you walk) get their glow too
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
