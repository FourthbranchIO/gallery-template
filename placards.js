/* ==========================================================================
   VALENCE — placards.js
   Interactive museum placards that live on the gallery wall, beside each work.

   Each placard is a small dark plate with the work's title, creator and medium,
   plus two buttons:
     ABOUT    opens a larger card with the description and a QR code
     SUPPORT  opens the creator's own support link (desktop) or shows the
              QR code so a visitor in a VR headset can scan it with their phone
   Open cards also offer COLLECT and the creator's X profile when those exist.

   Everything is read from data/exhibition.js. You normally don't edit this file.
   ========================================================================== */

(function () {
  const THREE = AFRAME.THREE;
  const FONT = () => window.VALENCE_FONT || "Georgia, 'Times New Roman', serif";

  /* ---------- Safe links (shared with app.js) ---------- */
  // Only ordinary web addresses are accepted. Anything else is ignored.
  function safeUrl(value) {
    try {
      const parsed = new URL(value);
      if (['http:', 'https:'].includes(parsed.protocol)) return parsed.href;
    } catch (err) { /* blank or invalid: not configured, by design */ }
    return null;
  }
  // '@CinderMountain' -> https://x.com/CinderMountain (only simple handles are accepted)
  function xUrl(handle) {
    const clean = String(handle || '').trim().replace(/^@/, '');
    return /^[A-Za-z0-9_]{1,15}$/.test(clean) ? `https://x.com/${clean}` : null;
  }
  window.VALENCE_LINKS = { safeUrl, xUrl };

  /* ---------- Look ---------- */
  const COL = {
    plate: '#1b1611', border: '#8c6a3d', ivory: '#f1e8d6', soft: '#cdbfa6',
    bronze: '#b08d57', gold: '#c99a4e', goldHover: '#e6bd73', dark: '#1b1611', muted: '#7d7364',
  };
  const PPM_PLATE = 300; // canvas pixels per meter on the small plate (bigger = smaller plate)
  const PPM_CARD = 400;  // ...and on the expanded card

  /* ---------- Small drawing helpers ---------- */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }
  function toTexture(canvas, crisp) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    if (crisp) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
    else t.anisotropy = 8;
    return t;
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function trackedText(g, text, x, y, tracking, align) { // letter-spaced text; returns its width
    const chars = [...text], widths = chars.map(c => g.measureText(c).width + tracking);
    const total = widths.reduce((a, b) => a + b, 0) - tracking;
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    chars.forEach((c, i) => { g.fillText(c, cx, y); cx += widths[i]; });
    return total;
  }
  function trackedWidth(g, text, tracking) {
    return [...text].reduce((a, c) => a + g.measureText(c).width + tracking, 0) - tracking;
  }
  function fitFont(g, text, weight, maxPx, minPx, maxWidth) { // largest size that fits on one line
    for (let s = maxPx; s >= minPx; s -= 2) {
      g.font = `${weight} ${s}px ${FONT()}`;
      if (g.measureText(text).width <= maxWidth) return s;
    }
    return minPx;
  }
  function wrapLines(g, text, maxWidth, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean), lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > maxWidth && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      let last = kept[maxLines - 1];
      while (last && g.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      kept[maxLines - 1] = last.trimEnd() + '…';
      return kept;
    }
    return lines;
  }

  /* Italics in descriptions: put *asterisks* around a word or phrase. The helpers below draw it on the canvas placards
     and window.VALENCE_fillRich(el, text) shows it in the page's own cards (About card, video overlay, reading page). */
  function richWords(text) {
    const words = []; let cur = [], ital = false, buf = '';
    const flush = () => { if (buf) { cur.push({ t: buf, i: ital }); buf = ''; } };
    const endWord = () => { flush(); if (cur.length) { words.push(cur); cur = []; } };
    for (const ch of String(text)) {
      if (ch === '*') { flush(); ital = !ital; }
      else if (/\s/.test(ch)) endWord();
      else buf += ch;
    }
    endWord();
    return words;
  }
  function richWrap(g, text, maxWidth, maxLines, weight, size) {
    const fnt = i => `${i ? 'italic ' : ''}${weight} ${size}px ${FONT()}`;
    const wid = run => { g.font = fnt(run.i); return g.measureText(run.t).width; };
    const wordW = w => w.reduce((s, r) => s + wid(r), 0);
    g.font = fnt(false); const spaceW = g.measureText(' ').width;
    const lines = []; let line = [], lw = 0;
    for (const w of richWords(text)) {
      const ww = wordW(w);
      if (line.length && lw + spaceW + ww > maxWidth) { lines.push(line); line = [w]; lw = ww; }
      else { lw += (line.length ? spaceW : 0) + ww; line.push(w); }
    }
    if (line.length) lines.push(line);
    const over = lines.length > maxLines;
    const kept = lines.slice(0, maxLines);
    if (over) {            // cut the last line short with an ellipsis
      const last = kept[maxLines - 1], runs = last.map(w => w.map(r => ({ ...r })));
      const flat = () => runs.reduce((s, w, k) => s + wordW(w) + (k ? spaceW : 0), 0);
      g.font = fnt(false); const ell = g.measureText('…').width;
      while (runs.length && flat() + ell > maxWidth) {
        const lw2 = runs[runs.length - 1], lr = lw2[lw2.length - 1];
        lr.t = lr.t.slice(0, -1); if (!lr.t) lw2.pop(); if (!lw2.length) runs.pop();
      }
      if (runs.length) runs[runs.length - 1].push({ t: '…', i: false });
      kept[maxLines - 1] = runs;
    }
    return { lines: kept, total: lines.length, fnt, wid, spaceW };
  }
  function richDraw(g, rw, x, y, lineH) {
    rw.lines.forEach((words, li) => {
      let cx = x;
      words.forEach((w, k) => {
        if (k) cx += rw.spaceW;
        w.forEach(r => { g.font = rw.fnt(r.i); g.fillText(r.t, cx, y + li * lineH); cx += rw.wid(r); });
      });
    });
  }
  window.VALENCE_fillRich = (el, text) => {
    el.textContent = '';
    String(text || '').split('*').forEach((part, k) => {
      if (!part) return;
      if (k % 2) { const em = document.createElement('em'); em.textContent = part; el.appendChild(em); }
      else el.appendChild(document.createTextNode(part));
    });
  };
  function drawHeart(g, cx, cy, size, color, filled) {
    g.save(); g.translate(cx, cy); g.scale(size, size);
    g.beginPath(); g.moveTo(0, 0.9);
    g.bezierCurveTo(-1.25, 0.1, -0.95, -0.95, 0, -0.38);
    g.bezierCurveTo(0.95, -0.95, 1.25, 0.1, 0, 0.9);
    g.closePath();
    if (filled) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.lineWidth = 0.16; g.lineJoin = 'round'; g.stroke(); }
    g.restore();
  }

  /* ---------- Buttons ---------- */
  // kind: 'primary' (gold), 'secondary' (outlined), 'disabled' (dim, not clickable)
  function buttonTextures(label, wpx, hpx, kind, withHeart) {
    const draw = hover => {
      const [c, g] = makeCanvas(wpx, hpx);
      const r = hpx * 0.22;
      if (kind === 'primary') {
        roundRect(g, 1, 1, wpx - 2, hpx - 2, r); g.fillStyle = hover ? COL.goldHover : COL.gold; g.fill();
      } else if (kind === 'secondary') {
        roundRect(g, 2, 2, wpx - 4, hpx - 4, r);
        g.fillStyle = hover ? 'rgba(201,154,78,.28)' : 'rgba(255,255,255,.05)'; g.fill();
        g.lineWidth = 3; g.strokeStyle = hover ? COL.goldHover : COL.border; g.stroke();
      } else {
        roundRect(g, 2, 2, wpx - 4, hpx - 4, r); g.lineWidth = 2; g.setLineDash([8, 7]); g.strokeStyle = '#4a4034'; g.stroke(); g.setLineDash([]);
      }
      const textColor = kind === 'primary' ? COL.dark : kind === 'disabled' ? COL.muted : COL.ivory;
      const size = Math.round(hpx * 0.33);
      g.font = `600 ${size}px ${FONT()}`; g.textBaseline = 'alphabetic';
      const tracking = size * 0.16, tw = trackedWidth(g, label, tracking);
      const heartW = withHeart ? size * 1.25 : 0, total = heartW + tw;
      let x = (wpx - total) / 2;
      if (withHeart) { drawHeart(g, x + size * 0.5, hpx / 2 - size * 0.02, size * 0.4, textColor, false); x += heartW; }
      g.fillStyle = textColor;
      trackedText(g, label, x, hpx / 2 + size * 0.3, tracking, 'left');
      return toTexture(c);
    };
    return { normal: draw(false), hover: draw(true) };
  }

  function planeMesh(wm, hm, texture, order) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false }));
    m.renderOrder = order; m.userData.noMirror = true;
    return m;
  }
  function panelBox(wm, hm, depth, frontTexture) { // a thin slab with a printed front
    const side = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.6, metalness: 0.4 });
    const front = new THREE.MeshBasicMaterial({ map: frontTexture, toneMapped: false });
    const box = new THREE.Mesh(new THREE.BoxGeometry(wm, hm, depth), [side, side, side, side, front, side]);
    box.userData.noMirror = true;
    return box;
  }

  /* ---------- The component ---------- */
  AFRAME.registerComponent('placard', {
    schema: {
      work: { type: 'string' },
      placement: { default: 'right' },   // right | left | below (relative to the artwork)
      artWidth: { default: 3.4 },
      artHeight: { default: 2.34 },
      wallZ: { default: -0.06 },        // how far behind the artwork's origin the wall surface is
    },

    init: function () {
      const d = this.data, el = this.el, sceneEl = el.sceneEl;
      if (typeof exhibition === 'undefined') return;
      const work = exhibition.works.concat(exhibition.placeholders || []).find(w => w.id === d.work);
      if (!work) return;
      const idx = work.number ? work.number - 1 : exhibition.works.indexOf(work);   // (the number follows the wall order, see gallery.js)
      this.work = work;
      const support = safeUrl(work.supportUrl), collect = safeUrl(work.collectibleUrl), xLink = xUrl(work.xHandle);
      const handle = String(work.xHandle || '').trim().replace(/^@/, '');

      // ----- where the placard sits -----
      const PW = 600 / PPM_PLATE, PH = 360 / PPM_PLATE, CW = 880 / PPM_CARD, CH = 520 / PPM_CARD;
      let px, py, cx, cy;
      if (d.placement === 'below') {
        px = 0; py = -d.artHeight / 2 - 0.08 - PH / 2; cx = 0; cy = py + 0.2;
      } else {
        const side = d.placement === 'left' ? -1 : 1;
        px = side * (d.artWidth / 2 + 0.4 + PW / 2); py = -d.artHeight / 2 + PH / 2;
        cx = side * (d.artWidth / 2 + 0.4 + CW / 2); cy = py;
      }

      const group = (parent, x, y, z) => {
        const g = document.createElement('a-entity');
        g.setAttribute('position', `${x} ${y} ${z}`);
        parent.appendChild(g);
        return g;
      };
      this.plateGroup = group(el, px, py, d.wallZ + 0.025); // sits just in front of the wall surface
      this.cardGroup = group(el, cx, cy, 0.14);
      this.cardGroup.setAttribute('visible', false);

      // ----- buttons -----
      this.plateButtons = []; this.cardButtons = [];
      const makeButton = (parent, list, o) => {
        const tex = buttonTextures(o.label, o.wpx, o.hpx, o.kind, o.heart);
        const mesh = planeMesh(o.wpx / o.ppm, o.hpx / o.ppm, tex.normal, 6);
        const ent = document.createElement('a-entity');
        ent.setAttribute('position', `${o.x} ${o.y} 0.022`);
        ent.setObject3D('mesh', mesh);
        ent.dataset.action = o.action || 'none';
        ent.dataset.enabled = o.kind === 'disabled' ? '0' : '1';
        if (o.kind !== 'disabled') {
          ent.addEventListener('mouseenter', () => { mesh.material.map = tex.hover; mesh.material.needsUpdate = true; document.body.style.cursor = 'pointer'; });
          ent.addEventListener('mouseleave', () => { mesh.material.map = tex.normal; mesh.material.needsUpdate = true; document.body.style.cursor = 'default'; });
          ent.addEventListener('click', o.onClick);
        }
        parent.appendChild(ent);
        list.push(ent);
        return ent;
      };

      const openSupport = () => {
        if (!support) return;
        if (sceneEl.is('vr-mode')) { this.setExpanded(true); return; } // headset: show the QR code instead
        window.open(support, '_blank', 'noopener,noreferrer');
      };
      const openLink = url => () => { if (!sceneEl.is('vr-mode')) window.open(url, '_blank', 'noopener,noreferrer'); };

      // ----- the small plate -----
      {
        const [c, g] = makeCanvas(600, 360);
        const W = c.width, H = c.height, pad = 34;
        g.fillStyle = COL.plate; g.fillRect(0, 0, W, H);
        g.strokeStyle = COL.border; g.lineWidth = 3; g.strokeRect(8, 8, W - 16, H - 16);
        g.textBaseline = 'alphabetic';
        g.font = `600 22px ${FONT()}`; g.fillStyle = COL.bronze;
        trackedText(g, String(idx + 1).padStart(2, '0'), pad, 58, 6, 'left');
        const ts = fitFont(g, work.title, '500', 52, 20, W - pad * 2);
        g.font = `500 ${ts}px ${FONT()}`; g.fillStyle = COL.ivory; g.fillText(work.title, pad, 118);
        g.font = `400 28px ${FONT()}`; g.fillStyle = COL.soft;
        const cs = fitFont(g, work.creator, '400', 28, 20, W - pad * 2);
        g.font = `400 ${cs}px ${FONT()}`; g.fillText(work.creator, pad, 158);
        if (work.medium) {
          g.font = `500 20px ${FONT()}`; g.fillStyle = COL.bronze;
          trackedText(g, String(work.medium).toUpperCase(), pad, 192, 2.5, 'left');
        }
        if (work.placeholder) { // an empty slot: just the number and a quiet "coming soon" (no buttons)
          g.fillStyle = COL.plate; g.fillRect(0, 0, W, H); g.strokeStyle = COL.border; g.lineWidth = 3; g.strokeRect(8, 8, W - 16, H - 16);
          g.font = `600 22px ${FONT()}`; g.fillStyle = COL.bronze; trackedText(g, String(idx + 1).padStart(2, '0'), pad, 58, 6, 'left');
          g.font = `500 44px ${FONT()}`; g.fillStyle = COL.soft; g.fillText('Coming soon', pad, 128);
          g.font = `400 24px ${FONT()}`; g.fillStyle = COL.muted; g.fillText('A work will hang here.', pad, 172);
          this.plateGroup.setObject3D('mesh', panelBox(PW, PH, 0.02, toTexture(c)));
          return;
        }
        const plate = panelBox(PW, PH, 0.02, toTexture(c));
        this.plateGroup.setObject3D('mesh', plate);
        const by = (H / 2 - 296) / PPM_PLATE; // button row sits along the bottom of the plate
        makeButton(this.plateGroup, this.plateButtons, { label: 'ABOUT', wpx: 150, hpx: 68, kind: 'secondary', ppm: PPM_PLATE, action: 'about', x: (pad + 75 - W / 2) / PPM_PLATE, y: by, onClick: () => this.setExpanded(true) });
        if (!work.hideSupport) makeButton(this.plateGroup, this.plateButtons, { label: support ? 'SUPPORT' : 'SUPPORT SOON', wpx: support ? 240 : 290, hpx: 68, kind: support ? 'primary' : 'disabled', heart: !!support, ppm: PPM_PLATE, action: 'support', x: (pad + 150 + 14 + (support ? 120 : 145) - W / 2) / PPM_PLATE, y: by, onClick: openSupport });
      }

      // ----- the expanded card -----
      {
        const W = 880, H = 520, pad = 44, qrSize = 304;
        const noQr = !!work.hideSupport && !support;   // no support at all: the text gets the whole card
        const qrX = W - pad - qrSize, qrY = 52, textW = noQr ? W - pad * 2 : qrX - pad - 30;
        const [c, g] = makeCanvas(W, H);
        g.fillStyle = COL.plate; g.fillRect(0, 0, W, H);
        g.strokeStyle = COL.border; g.lineWidth = 3; g.strokeRect(8, 8, W - 16, H - 16);
        g.textBaseline = 'alphabetic';
        g.font = `600 22px ${FONT()}`; g.fillStyle = COL.bronze;
        trackedText(g, `EXHIBIT ${String(idx + 1).padStart(2, '0')}`, pad, 62, 6, 'left');
        const ts = fitFont(g, work.title, '500', 52, 20, textW);
        g.font = `500 ${ts}px ${FONT()}`; g.fillStyle = COL.ivory; g.fillText(work.title, pad, 122);
        const cs = fitFont(g, work.creator, '400', 28, 20, textW);
        g.font = `400 ${cs}px ${FONT()}`; g.fillStyle = COL.soft; g.fillText(work.creator, pad, 162);
        if (work.medium) {
          g.font = `500 20px ${FONT()}`; g.fillStyle = COL.bronze;
          trackedText(g, String(work.medium).toUpperCase(), pad, 196, 2.5, 'left');
        }
        g.font = `400 25px ${FONT()}`; g.fillStyle = COL.ivory;
        const maxDescLines = noQr ? 6 : 5;
        const descRich = richWrap(g, work.description || '', textW, maxDescLines, 400, 25);
        const descOverflows = descRich.total > maxDescLines;   // too long for the card: a READ MORE button opens the whole text
        richDraw(g, descRich, pad, 246, 36);

        // QR code or a note that support isn't enabled yet
        let qrTexture = null;
        const grid = support ? window.VALENCE_QR && window.VALENCE_QR.encode(support) : null;
        if (grid) {
          const n = grid.length, scale = Math.max(2, Math.floor(qrSize / (n + 8)));
          const [qc, qg] = makeCanvas((n + 8) * scale, (n + 8) * scale);
          qg.fillStyle = '#ffffff'; qg.fillRect(0, 0, qc.width, qc.height);
          qg.fillStyle = '#000000';
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (grid[y][x]) qg.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
          qrTexture = toTexture(qc, true);
          g.font = `600 20px ${FONT()}`; g.fillStyle = COL.bronze;
          trackedText(g, 'SCAN TO SUPPORT', qrX + qrSize / 2, qrY + qrSize + 34, 4, 'center');
        } else if (!noQr) {
          g.setLineDash([10, 8]); g.strokeStyle = '#4a4034'; g.lineWidth = 2;
          roundRect(g, qrX, qrY, qrSize, qrSize, 14); g.stroke(); g.setLineDash([]);
          g.font = `500 24px ${FONT()}`; g.fillStyle = COL.muted;
          wrapLines(g, 'Support link not yet enabled for this work.', qrSize - 60, 4).forEach((line, i, all) =>
            trackedText(g, line, qrX + qrSize / 2, qrY + qrSize / 2 + (i - (all.length - 1) / 2) * 34, 0.5, 'center'));
        }
        this.cardGroup.setObject3D('mesh', panelBox(CW, CH, 0.03, toTexture(c)));
        if (qrTexture) {
          const qm = new THREE.Mesh(new THREE.PlaneGeometry(qrSize / PPM_CARD, qrSize / PPM_CARD), new THREE.MeshBasicMaterial({ map: qrTexture, toneMapped: false }));
          qm.position.set((qrX + qrSize / 2 - W / 2) / PPM_CARD, (H / 2 - (qrY + qrSize / 2)) / PPM_CARD, 0.017); qm.userData.noMirror = true;
          const qe = document.createElement('a-entity'); qe.setObject3D('mesh', qm); this.cardGroup.appendChild(qe);
        }

        // Buttons along the bottom of the card
        const rowY = (H / 2 - 472) / PPM_CARD, gap = 12;
        let x = pad;
        const addBtn = (label, wpx, kind, heart, action, onClick) => {
          makeButton(this.cardGroup, this.cardButtons, { label, wpx, hpx: 64, kind, heart, ppm: PPM_CARD, action, x: (x + wpx / 2 - W / 2) / PPM_CARD, y: rowY, onClick });
          x += wpx + gap;
        };
        addBtn('CLOSE', 120, 'secondary', false, 'close', () => this.setExpanded(false));
        if (descOverflows) addBtn('READ MORE', 180, 'secondary', false, 'more', () => window.VALENCE_openWorkText && window.VALENCE_openWorkText(work, idx + 1));
        if (support) addBtn('SUPPORT', 210, 'primary', true, 'support', openSupport);
        if (collect) addBtn('COLLECT', 150, 'secondary', false, 'collect', openLink(collect));
        if (xLink) addBtn(`@${handle}`.toUpperCase().slice(0, 17), Math.max(120, Math.min(W - pad - x, 60 + handle.length * 20)), 'secondary', false, 'x', openLink(xLink));
      }

      // Cards start closed, so their buttons must not be clickable yet.
      this.cardButtons.forEach(b => b.classList.remove('clickable'));
      this.plateButtons.forEach(b => { if (b.dataset.enabled === '1') b.classList.add('clickable'); });

      // ----- open / close wiring -----
      el.addEventListener('placard-open', () => this.setExpanded(true));
      sceneEl.addEventListener('placard-opened', e => { if (e.detail && e.detail.id !== work.id) this.setExpanded(false); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') this.setExpanded(false); });
    },

    setExpanded: function (open) {
      if (!this.plateGroup || this.expanded === open) return;
      this.expanded = open;
      this.plateGroup.setAttribute('visible', !open);
      this.cardGroup.setAttribute('visible', open);
      this.plateButtons.forEach(b => b.classList.toggle('clickable', !open && b.dataset.enabled === '1'));
      this.cardButtons.forEach(b => b.classList.toggle('clickable', open && b.dataset.enabled === '1'));
      document.body.style.cursor = 'default';
      if (open) this.el.sceneEl.emit('placard-opened', { id: this.work.id }, false);
      const viewer = document.querySelector('#viewer');
      if (viewer && viewer.components.raycaster) viewer.components.raycaster.refreshObjects();
    },
  });
})();
