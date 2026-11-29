/* ==========================================================================
   VALENCE — gallery.js
   Reads data/exhibition.js and hangs each work in its wall slot.
   You normally never need to edit this file: edit data/exhibition.js instead.
   ========================================================================== */

AFRAME.registerComponent('exhibition-builder', {
  init: function () {
    const sceneEl = this.el.sceneEl;
    const go = () => this.build();
    if (sceneEl.hasLoaded) go(); else sceneEl.addEventListener('loaded', go, { once: true });
  },

  build: async function () {
    const sceneEl = this.el.sceneEl;
    const slots = window.VALENCE_ROOM.slots;
    const used = new Set();
    const created = [];

    /* Exhibit numbers follow the walls, not the order of the list: room.js / rotunda.js give ROOM.slotOrder (left wall, rotunda, right wall). */
    const order = window.VALENCE_ROOM.slotOrder;
    const numberOf = name => { if (!order || !slots[name]) return 0; const i = order.findIndex(n => slots[n] === slots[name]); return i < 0 ? 0 : i + 1; };
    exhibition.placeholders = [];

    for (const work of exhibition.works) {
      if (work.type !== 'image' && work.type !== 'video') {
        console.warn(`VALENCE: "${work.id}" has type "${work.type}", which isn't supported yet ("image" and "video" work). Skipped.`);
        continue;
      }
      // Pick the requested slot, or the next free one.
      let slotName = work.slot;
      if (!slotName || !slots[slotName] || used.has(slotName)) {
        if (slotName && !slots[slotName]) console.warn(`VALENCE: "${work.id}" asks for unknown slot "${slotName}".`);
        slotName = Object.keys(slots).find(n => !used.has(n));
      }
      if (!slotName) { console.warn(`VALENCE: no free wall slot for "${work.id}".`); continue; }
      used.add(slotName);
      const slot = slots[slotName];
      work.number = numberOf(slotName) || exhibition.works.indexOf(work) + 1;

      // Measure the image so the frame matches its own proportions.
      const size = await new Promise(resolve => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth || 1200, h: img.naturalHeight || 825 });
        img.onerror = () => { console.warn(`VALENCE: could not load image "${work.media}" for "${work.id}".`); resolve(null); };
        img.src = work.type === 'video' ? work.poster : work.media;
      });
      if (!size) continue;
      const aspect = size.w / size.h;
      const width = Math.min(slot.maxWidth, slot.maxHeight * aspect);
      const height = width / aspect;

      // Build: <a-entity art-frame> <a-image> </a-entity>
      const frame = document.createElement('a-entity');
      frame.setAttribute('position', slot.position.join(' '));
      frame.setAttribute('rotation', `0 ${slot.rotationY} 0`);
      frame.setAttribute('art-frame',
        `width: ${width.toFixed(3)}; height: ${height.toFixed(3)}; spot: ${slot.spot}; spotDistance: ${slot.spotDistance}`);
      frame.setAttribute('placard', `work: ${work.id}; placement: ${slot.placard}; artWidth: ${width.toFixed(3)}; artHeight: ${height.toFixed(3)}; wallZ: ${slot.wallZ}`);
      const image = document.createElement('a-image');
      image.classList.add('clickable');
      image.dataset.workId = work.id;
      image.setAttribute('src', work.type === 'video' ? work.poster : work.media);
      if (work.type === 'video') { image.dataset.video = work.media; image.setAttribute('video-screen', ''); }
      image.setAttribute('width', width.toFixed(3));
      image.setAttribute('height', height.toFixed(3));
      image.setAttribute('material', 'side: double');
      image.setAttribute('position', '0 0 0.006');   // a few millimetres clear of the backing board, so the two never flicker against each other from far away
      image.addEventListener('mouseenter', () => { document.body.style.cursor = 'pointer'; });
      image.addEventListener('mouseleave', () => { document.body.style.cursor = 'default'; });
      frame.appendChild(image);
      this.el.appendChild(frame);
      created.push(frame);
    }

    /* Empty slots get a quiet placeholder (a dark blank canvas with its number and "coming soon"), so the room looks finished and shows where the next works will hang.
       To fill one, give a work in data/exhibition.js that slot name. */
    if (order) {
      const usedObjs = new Set([...used].map(n => slots[n]));
      for (const name of order) {
        const slot = slots[name];
        if (!slot || usedObjs.has(slot)) continue;
        usedObjs.add(slot);
        const n = numberOf(name), label = String(n).padStart(2, '0');
        const ph = { id: 'placeholder-' + label, placeholder: true, number: n, title: 'Coming soon', creator: '', medium: '', type: 'image' };
        exhibition.placeholders.push(ph);
        const cw = 1200, chh = Math.round(cw * slot.maxHeight / slot.maxWidth);
        const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh;
        const g = cv.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, chh);
        grad.addColorStop(0, '#2a231b'); grad.addColorStop(1, '#1a1511');
        g.fillStyle = grad; g.fillRect(0, 0, cw, chh);
        g.strokeStyle = 'rgba(200,160,100,0.22)'; g.lineWidth = 3; g.strokeRect(36, 36, cw - 72, chh - 72);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(214,172,112,0.55)';
        g.font = `300 ${Math.round(chh * 0.34)}px Inter, "Helvetica Neue", Arial, sans-serif`; g.fillText(label, cw / 2, chh * 0.46);
        g.fillStyle = 'rgba(214,172,112,0.4)'; g.font = `500 ${Math.round(chh * 0.065)}px Inter, "Helvetica Neue", Arial, sans-serif`;
        if ('letterSpacing' in g) g.letterSpacing = Math.round(chh * 0.02) + 'px';
        g.fillText('COMING SOON', cw / 2, chh * 0.76);
        const src = cv.toDataURL('image/jpeg', 0.9);
        const frame = document.createElement('a-entity');
        frame.setAttribute('position', slot.position.join(' '));
        frame.setAttribute('rotation', `0 ${slot.rotationY} 0`);
        frame.setAttribute('art-frame', `width: ${slot.maxWidth.toFixed(3)}; height: ${slot.maxHeight.toFixed(3)}; spot: 0; spotDistance: ${slot.spotDistance}`);
        frame.setAttribute('placard', `work: ${ph.id}; placement: ${slot.placard}; artWidth: ${slot.maxWidth.toFixed(3)}; artHeight: ${slot.maxHeight.toFixed(3)}; wallZ: ${slot.wallZ}`);
        const image = document.createElement('a-image');
        image.setAttribute('src', src); image.setAttribute('width', slot.maxWidth.toFixed(3)); image.setAttribute('height', slot.maxHeight.toFixed(3)); image.setAttribute('material', 'side: double'); image.setAttribute('position', '0 0 0.006');
        frame.appendChild(image); this.el.appendChild(frame); created.push(frame);
      }
    }

    // Wait until every frame is ready, then tell the room it can build its floor reflection.
    await Promise.all(created.map(e => new Promise(r => (e.hasLoaded ? r() : e.addEventListener('loaded', r, { once: true })))));
    // Keep each artwork's colors exactly as the artist made them (no tone-mapping applied to the image).
    created.forEach(f => {
      const mesh = f.querySelector('a-image').getObject3D('mesh');
      if (mesh) { mesh.material.toneMapped = false; mesh.material.needsUpdate = true; }
    });
    setTimeout(() => sceneEl.emit('exhibition-ready'), 150);
  },
});


/* ---------- Video screens ----------
   A work of type 'video' shows its poster picture. Clicking it opens the floating film player (player.js).
   In a VR headset the film instead plays on the wall: the room's lights dim and the next click pauses it.
   Browsers only allow sound after a click, which is why nothing starts by itself. */
AFRAME.registerComponent('video-screen', {
  init: function () {
    const el = this.el, scene = el.sceneEl;
    this.playing = false;
    const vid = this.video = document.createElement('video');
    vid.src = el.dataset.video; vid.loop = true; vid.playsInline = true; vid.preload = 'none'; vid.crossOrigin = 'anonymous';
    vid.setAttribute('playsinline', ''); vid.setAttribute('webkit-playsinline', '');
    // a small "play" badge shown while paused
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(20,14,8,0.55)'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.strokeStyle = 'rgba(240,200,140,0.95)'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
    g.fillStyle = 'rgba(245,225,190,0.98)'; g.beginPath(); g.moveTo(104, 84); g.lineTo(180, 128); g.lineTo(104, 172); g.closePath(); g.fill();
    const badge = this.badge = document.createElement('a-entity');
    badge.setAttribute('geometry', 'primitive: plane; width: 0.9; height: 0.9');
    badge.setAttribute('position', '0 0 0.02');
    el.appendChild(badge);
    badge.addEventListener('loaded', () => {
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
      badge.getObject3D('mesh').material = m;
      badge.getObject3D('mesh').userData.noMirror = false;
    });
    el.addEventListener('click', () => {
      // On a normal screen the film opens in the floating player; in a headset it plays here on the wall.
      if (!scene.is('vr-mode') && window.VALENCE_PLAYER) window.VALENCE_PLAYER.open(el.dataset.workId);
      else this.toggle();
    });
    // clicking the placard or pressing Escape should never leave the room dark forever
    this.onHide = () => { if (document.hidden && this.playing) this.toggle(false); };
    document.addEventListener('visibilitychange', this.onHide);
  },
  toggle: function (force) {
    const want = force === undefined ? !this.playing : force;
    const scene = this.el.sceneEl, mesh = this.el.getObject3D('mesh');
    if (want) {
      // only one film at a time
      document.querySelectorAll('[video-screen]').forEach(o => { if (o !== this.el && o.components['video-screen'].playing) o.components['video-screen'].toggle(false); });
      if (!this.tex) {
        this.tex = new THREE.VideoTexture(this.video);
        this.tex.colorSpace = THREE.SRGBColorSpace;
        this.poster = mesh.material.map;
      }
      mesh.material.map = this.tex; mesh.material.toneMapped = false; mesh.material.needsUpdate = true;
      const p = this.video.play(); if (p && p.catch) p.catch(err => { console.warn('VALENCE: the film could not start:', err); this.toggle(false); });
    } else {
      this.video.pause();
    }
    this.playing = want;
    this.badge.object3D.visible = !want;
    scene.emit('valence-cinema', { on: want }, false);
  },
  remove: function () { this.video.pause(); document.removeEventListener('visibilitychange', this.onHide); },
});
