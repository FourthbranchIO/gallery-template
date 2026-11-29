/* ==========================================================================
   VALENCE — the exhibition statement panel

   A wall-text panel (like the introductory text at the start of a museum
   exhibition). It hangs on the hall's left wall in the last bay before the
   arch into the rotunda. The words come from `exhibition.statement` in
   data/exhibition.js, so you change the text there, not here.

   In index.html:
     <a-entity statement-panel position="-5.96 2.3 -3.35" rotation="0 90 0"></a-entity>
   ========================================================================== */
(function () {
  const THREE = AFRAME.THREE;
  const FONT = () => window.VALENCE_FONT || "Georgia, 'Times New Roman', serif";
  const COL = { plate: '#1b1611', border: '#8c6a3d', ivory: '#f1e8d6', soft: '#cdbfa6', bronze: '#b08d57', gold: '#c99a4e', goldHover: '#e6bd73', dark: '#1b1611', muted: '#7d7364' };

  function tracked(g, text, x, y, tracking, align) { // letter-spaced text
    const chars = [...text], widths = chars.map(c => g.measureText(c).width + tracking);
    const total = widths.reduce((a, b) => a + b, 0) - tracking;
    let cx = align === 'center' ? x - total / 2 : x;
    chars.forEach((c, i) => { g.fillText(c, cx, y); cx += widths[i]; });
    return total;
  }
  function wrap(g, text, maxW) {
    const lines = []; let line = '';
    String(text).split(/\s+/).filter(Boolean).forEach(w => {
      const t = line ? line + ' ' + w : w;
      if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  }

  AFRAME.registerComponent('statement-panel', {
    schema: { width: { default: 2.6 }, height: { default: 3.6 }, ppm: { default: 400 } },

    init: function () {
      const d = this.data, el = this.el;
      const S = (typeof exhibition !== 'undefined' && exhibition.statement) || null;
      if (!S) return;
      const W = Math.round(d.width * d.ppm), H = Math.round(d.height * d.ppm);
      const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      this.tex = tex;
      const BTN = { w: 640, h: 84 }; // the button's size on the canvas, in pixels

      const draw = () => {
        const g = canvas.getContext('2d'), pad = 76, tw = W - pad * 2;
        g.clearRect(0, 0, W, H);
        g.fillStyle = COL.plate; g.fillRect(0, 0, W, H);
        g.strokeStyle = COL.border; g.lineWidth = 4; g.strokeRect(12, 12, W - 24, H - 24);
        g.strokeStyle = 'rgba(140,106,61,0.35)'; g.lineWidth = 1.5; g.strokeRect(26, 26, W - 52, H - 52);
        g.textBaseline = 'alphabetic';
        let y = 118;
        g.font = `600 26px ${FONT()}`; g.fillStyle = COL.bronze; tracked(g, S.kicker, pad, y, 9, 'left');
        y += 118;
        { // the title: shrinks to fit the panel's width if it's long
          let ts = 112; const tw0 = s => { g.font = `500 ${s}px ${FONT()}`; return g.measureText(S.title).width + 14 * s / 112 * Math.max(0, [...S.title].length - 1); };
          while (ts > 48 && tw0(ts) > tw) ts -= 4;
          g.font = `500 ${ts}px ${FONT()}`; g.fillStyle = COL.ivory; tracked(g, S.title, pad, y, 14 * ts / 112, 'left');
        }
        y += 52;
        g.font = `italic 400 41px ${FONT()}`; g.fillStyle = COL.soft;
        wrap(g, S.subtitle, tw).forEach(l => { g.fillText(l, pad, y); y += 50; });
        y += 6;
        g.fillStyle = COL.bronze; g.fillRect(pad, y, 120, 3); y += 52;
        g.font = `italic 500 38px ${FONT()}`; g.fillStyle = COL.ivory;
        wrap(g, S.intro, tw).forEach(l => { g.fillText(l, pad, y); y += 52; });
        y += 20;
        g.font = `400 35px ${FONT()}`; g.fillStyle = COL.soft;
        (S.body || []).forEach(par => { wrap(g, par, tw).forEach(l => { g.fillText(l, pad, y); y += 49; }); y += 22; });
        if (S.closing) {
          g.font = `500 35px ${FONT()}`; g.fillStyle = COL.ivory;
          wrap(g, S.closing, tw).forEach(l => { g.fillText(l, pad, y); y += 49; });
        }
        this.endY = y;
      };
      draw();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); tex.needsUpdate = true; });

      const side = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.6, metalness: 0.4 });
      const front = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      const box = new THREE.Mesh(new THREE.BoxGeometry(d.width, d.height, 0.03), [side, side, side, side, front, side]);
      el.setObject3D('mesh', box);

      // The "Read the full statement" button along the bottom (drawn separately so it can light up when hovered).
      if (S.button) {
        const bw = 700, bh = 88, mk = hover => {
          const c = document.createElement('canvas'); c.width = bw; c.height = bh; const g = c.getContext('2d');
          g.fillStyle = hover ? COL.goldHover : COL.gold; g.beginPath(); g.roundRect(0, 0, bw, bh, 19); g.fill();
          g.font = `600 31px ${FONT()}`; g.fillStyle = COL.dark; g.textBaseline = 'middle';
          const chars = [...S.button], tr = 5, ws = chars.map(ch => g.measureText(ch).width + tr), tot = ws.reduce((a, b) => a + b, 0) - tr;
          let x = (bw - tot) / 2; chars.forEach((ch, i) => { g.fillText(ch, x, bh / 2 + 2); x += ws[i]; });
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
        };
        const normal = mk(false), hover = mk(true);
        const mat = new THREE.MeshBasicMaterial({ map: normal, toneMapped: false, transparent: true });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(bw / d.ppm, bh / d.ppm), mat);
        const btn = document.createElement('a-entity');
        btn.setAttribute('position', `0 ${(-d.height / 2 + 0.38).toFixed(3)} 0.022`);
        btn.setObject3D('mesh', m); btn.classList.add('clickable');
        btn.addEventListener('mouseenter', () => { mat.map = hover; mat.needsUpdate = true; document.body.style.cursor = 'pointer'; });
        btn.addEventListener('mouseleave', () => { mat.map = normal; mat.needsUpdate = true; document.body.style.cursor = 'default'; });
        btn.addEventListener('click', () => el.sceneEl.emit('statement-open'));
        el.appendChild(btn);
      }
    },
  });

  /* ---- The reading overlay: the full statement, opened by the panel's button ----
     The words come from data/statement.html. Close with ×, the Esc key, or a click outside the page. */
  let overlay = null, loaded = false;
  function setWalking(on) {
    const v = document.getElementById('viewer');
    if (v && v.components['wasd-controls']) v.setAttribute('wasd-controls', 'enabled', on);
  }
  function close() { if (!overlay || overlay.hidden) return; overlay.hidden = true; setWalking(true); }
  let showing = 'statement';
  function build() {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'statement-overlay'; overlay.hidden = true;
      overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Exhibition statement');
      overlay.innerHTML = '<article class="statement-page"><button class="statement-close" type="button" aria-label="Close the statement">×</button><div class="statement-body">Loading…</div></article>';
      overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
      overlay.querySelector('.statement-close').addEventListener('click', close);
      ['keydown', 'keyup'].forEach(t => overlay.addEventListener(t, e => { if (e.key === 'Escape' && t === 'keydown') close(); e.stopPropagation(); }));   // keys typed while reading don't walk the visitor
      document.body.appendChild(overlay);
    }
  }
  function show() {
    overlay.hidden = false; overlay.querySelector('.statement-page').scrollTop = 0;
    setWalking(false); overlay.querySelector('.statement-close').focus();
  }
  function open() {
    build();
    if (showing !== 'statement') { showing = 'statement'; loaded = false; }
    if (!loaded) {
      const v = (document.querySelector('meta[name="valence-version"]') || {}).content || Date.now();
      fetch('./data/statement.html?v=' + v).then(r => r.ok ? r.text() : Promise.reject(r.status))
        .then(html => { overlay.querySelector('.statement-body').innerHTML = html; loaded = true; })
        .catch(() => { overlay.querySelector('.statement-body').textContent = 'The statement could not be loaded. Please try again.'; });
    }
    show();
  }
  // The same reading page, used by a placard's READ MORE button to show a work's whole description.
  function openWork(work, number) {
    build(); showing = 'work';
    const body = overlay.querySelector('.statement-body'); body.textContent = '';
    const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; body.appendChild(e); return e; };
    if (number) add('p', 'st-kicker', 'EXHIBIT ' + String(number).padStart(2, '0'));
    add('h1', 'st-work-title', work.title || '');
    add('p', 'st-sub', [work.creator, work.medium].filter(Boolean).join(' · '));
    String(work.description || '').split(/\n\s*\n/).forEach(par => { const e = add('p', '', ''); if (window.VALENCE_fillRich) window.VALENCE_fillRich(e, par.trim()); else e.textContent = par.trim(); });
    show();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const hook = () => { const scene = document.querySelector('a-scene'); if (scene) scene.addEventListener('statement-open', open); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  window.VALENCE_openStatement = open;
  window.VALENCE_openWorkText = openWork;
})();
