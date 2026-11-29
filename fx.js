/* ============================================================================
   VALENCE — fx.js : atmosphere (bloom, contact shadows, light shafts)

   Three effects that make the live room feel closer to a rendered photograph:

   1. BLOOM            bright things (skylight, bronze, light strips) bleed a soft glow.
   2. CONTACT SHADOWS  "ambient occlusion": soft darkening in corners and where
                       objects meet the floor or wall, which gives depth.
   4. LEAF SHADOWS    sunlit patches are dappled, as if the light passed through a tree.
   3. LIGHT SHAFTS     faint beams of daylight falling from the skylights, matching the
                       direction of the sun so they land where the sunlit patches are.

   The effects use the add-on in vendor/postfx.bundle.js (a few official three.js
   files packaged into one script, kept in this folder so nothing loads from outside).

   QUALITY: add ?fx=off, ?fx=low (bloom only) or ?fx=high to the page address to force a
   level. The default, "auto", starts at full quality and steps down by itself if the
   computer is struggling. In a VR headset the effects are switched off to protect
   frame rate (the light shafts stay; they are cheap).
   ========================================================================== */
(function () {
  const THREE = AFRAME.THREE;

  /* ---------- Light shafts ---------- */
  AFRAME.registerComponent('valence-shafts', {
    schema: { strength: { default: 0.055 }, color: { default: '#ffd9a0' } },
    init: function () {
      const ROOM = window.VALENCE_ROOM;
      if (!ROOM) return;
      const sunEl = document.querySelector('#sun'), tgtEl = document.querySelector('#sun-target');
      // (read the values written in index.html; the sun may not be set up yet when this runs)
      const read = (el, fallback) => {
        const v = el && el.getDOMAttribute && el.getDOMAttribute('position');
        return v && typeof v === 'object' ? v : fallback;
      };
      const sp = read(sunEl, { x: 6.6, y: 12, z: 6 });
      const tp = read(tgtEl, { x: 0, y: 0, z: -2 });
      let dir = new THREE.Vector3(tp.x - sp.x, tp.y - sp.y, tp.z - sp.z).normalize();
      if (!(dir.y < -0.1)) dir = new THREE.Vector3(-0.45, -0.75, -0.55).normalize();
      // how far the beam drifts sideways for each meter it falls
      const kx = dir.x / -dir.y, kz = dir.z / -dir.y;
      const topY = ROOM.height + ROOM.vaultRise; // crown of the vault, where the windows are
      const mat = this.makeMaterial();

      const shear = (geo, top = topY) => { // lean the beam along the sun direction (`top` = where the beam starts)
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const fall = top - p.getY(i);
          p.setX(i, p.getX(i) + kx * fall);
          p.setZ(i, p.getZ(i) + kz * fall);
        }
        geo.computeVertexNormals();
        return geo;
      };
      const group = new THREE.Group();
      // one beam under each skylight window (same rounded-rectangle outline as the glass)
      const roundedRect = (hw, hl, r) => {
        const sh = new THREE.Shape();
        sh.moveTo(-hw + r, -hl); sh.lineTo(hw - r, -hl); sh.absarc(hw - r, -hl + r, r, -Math.PI / 2, 0, false);
        sh.lineTo(hw, hl - r); sh.absarc(hw - r, hl - r, r, 0, Math.PI / 2, false);
        sh.lineTo(-hw + r, hl); sh.absarc(-hw + r, hl - r, r, Math.PI / 2, Math.PI, false);
        sh.lineTo(-hw, -hl + r); sh.absarc(-hw + r, -hl + r, r, Math.PI, Math.PI * 1.5, false);
        return sh;
      };
      ROOM.windowZ.forEach(cz => {
        const geo = new THREE.ExtrudeGeometry(roundedRect(ROOM.windowHalfW, ROOM.windowHalfL, ROOM.windowCorner), { depth: topY, bevelEnabled: false, curveSegments: 16, steps: 8 });
        geo.rotateX(-Math.PI / 2);       // shape's up becomes -z, extrusion becomes height
        geo.translate(0, 0, cz);
        // (after rotation the shape's y axis points to -z, and the outline is symmetric, so cz is just an offset)
        group.add(new THREE.Mesh(shear(geo), mat));
      });
      if (!ROOM.endGate) {
      const apseTop = (ROOM.apseWallH || ROOM.height) + (ROOM.apseRise || ROOM.vaultRise); // the apse's round opening is higher than the vault
      const cyl = new THREE.CylinderGeometry(ROOM.oculusRadius, ROOM.oculusRadius, apseTop, 48, 8, true);
      cyl.translate(0, apseTop / 2, ROOM.oculusZ);
      const am = mat.clone(); am.uniforms = { uColor: mat.uniforms.uColor, uStrength: mat.uniforms.uStrength, uTop: { value: apseTop } };
      group.add(new THREE.Mesh(shear(cyl, apseTop), am));
      }
      const RT = ROOM.rotunda;
      if (RT) { // the beam through the rotunda's oculus
        const rc = new THREE.CylinderGeometry(RT.oculusR, RT.oculusR, RT.crown, 48, 8, true);
        rc.translate(RT.cx, RT.crown / 2, RT.cz || 0);
        const rtop = RT.crown; // (same shear maths, but this beam starts at the rotunda's crown)
        const p = rc.attributes.position;
        for (let i = 0; i < p.count; i++) { const fall = rtop - p.getY(i); p.setX(i, p.getX(i) + kx * fall); p.setZ(i, p.getZ(i) + kz * fall); }
        rc.computeVertexNormals();
        const rm = mat.clone(); rm.uniforms = { uColor: mat.uniforms.uColor, uStrength: mat.uniforms.uStrength, uTop: { value: RT.crown } };
        group.add(new THREE.Mesh(rc, rm));
      }
      group.traverse(o => { o.userData.noAO = true; o.userData.noMirror = true; o.renderOrder = 5; o.frustumCulled = false; });
      this.el.setObject3D('shafts', group);
      this.mat = mat;
    },
    makeMaterial: function () {
      const col = new THREE.Color(this.data.color);
      return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
        uniforms: { uColor: { value: new THREE.Vector3(col.r, col.g, col.b) }, uStrength: { value: this.data.strength }, uTop: { value: window.VALENCE_ROOM.height + window.VALENCE_ROOM.vaultRise } },
        vertexShader: `
          varying vec3 vWorld; varying vec3 vN;
          void main(){
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWorld = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `
          uniform vec3 uColor; uniform float uStrength; uniform float uTop;
          varying vec3 vWorld; varying vec3 vN;
          void main(){
            vec3 V = normalize(cameraPosition - vWorld);
            float edge = pow(abs(dot(normalize(vN), V)), 2.4);     // soft edges: faces turned away fade out
            float h = clamp(vWorld.y / uTop, 0.0, 1.0);
            float fall = mix(0.30, 1.0, h);                       // brightest near the opening
            float floorFade = smoothstep(0.0, 0.5, vWorld.y);     // no hard line where it meets the floor
            float near = smoothstep(1.0, 6.0, distance(cameraPosition, vWorld)); // don't fog the lens
            float a = uStrength * edge * fall * floorFade * near;
            gl_FragColor = vec4(uColor * a, 1.0);
          }`,
      });
    },
    update: function () {
      if (!this.mat) return;
      this.mat.uniforms.uStrength.value = this.data.strength;
    },
  });


  /* ---------- Dappled leaf shadows ----------
     Light that has passed through the branches of a tree outside the skylight is broken into
     soft, moving-looking patches. We fake it with a second "sun" that projects a picture of
     leaves (a spotlight with a pattern, called a gobo). It takes over 45% of the sun's work, so
     the room keeps its overall brightness; sunlit areas just become dappled. */
  function makeLeafPattern() {
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);              // white = light gets through
    const leaf = (x, y, a, len, w, shade) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = `rgba(${shade},${shade},${shade},0.92)`;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -w, len, 0); g.quadraticCurveTo(len * 0.5, w, 0, 0); g.fill();
      g.restore();
    };
    // a few big branches, each carrying many leaves
    for (let b = 0; b < 26; b++) {
      let x = rnd() * S, y = rnd() * S, a = rnd() * 6.28;
      const steps = 10 + Math.floor(rnd() * 14);
      for (let i = 0; i < steps; i++) {
        a += (rnd() - 0.5) * 0.8; x += Math.cos(a) * 74; y += Math.sin(a) * 74;
        g.strokeStyle = 'rgba(40,40,40,.9)'; g.lineWidth = 11;
        g.beginPath(); g.moveTo(x - Math.cos(a) * 74, y - Math.sin(a) * 74); g.lineTo(x, y); g.stroke();
        for (let l = 0; l < 6; l++) leaf(x, y, a + (rnd() - 0.5) * 3.2, 60 + rnd() * 60, 12 + rnd() * 10, 20 + Math.floor(rnd() * 40));
      }
    }
    // loose clusters, so there is never a large flat patch
    for (let i = 0; i < 380; i++) leaf(rnd() * S, rnd() * S, rnd() * 6.28, 50 + rnd() * 70, 11 + rnd() * 10, 30 + Math.floor(rnd() * 50));
    // soften: shrink and enlarge (a cheap blur that works in every browser)
    const small = document.createElement('canvas'); small.width = small.height = 340;
    const sg = small.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(c, 0, 0, 340, 340);
    const out = document.createElement('canvas'); out.width = out.height = 1024;
    const og = out.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(small, 0, 0, 1024, 1024);
    // lift the darkest areas a little: shade, not black holes. Warm tint in the light.
    const id = og.getImageData(0, 0, 1024, 1024), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i] / 255, m = 0.16 + 0.84 * v;
      d[i] = 255 * m; d[i + 1] = 255 * m * 0.985; d[i + 2] = 255 * m * 0.96;
    }
    og.putImageData(id, 0, 0);
    const t = new THREE.CanvasTexture(out); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  AFRAME.registerComponent('valence-dapple', {
    schema: { share: { default: 0.65 }, strength: { default: 1 } },
    init: function () {
      const el = this.el;
      this.dimmables = [];   // lights that the "lights down" mode may dim
      const start = () => {
        const sunEl = document.querySelector('#sun'), tgtEl = document.querySelector('#sun-target');
        const sun = sunEl && sunEl.getObject3D('light');
        if (!sun) { setTimeout(start, 200); return; }
        const sp = sunEl.object3D.position.clone(), target = tgtEl.object3D.position.clone();
        const dir = target.clone().sub(sp).normalize();
        const dist = sp.distanceTo(target);
        const k = this.data.share * this.data.strength;
        const full = sun.intensity;
        const makeSpot = (tgt, reach, map) => { // a spotlight standing as far from `tgt` as the sun is from the hall
          const spot = new THREE.SpotLight(0xffe2b0, full * k / (map ? 0.62 : 1), 0, Math.atan(reach / dist), 0.12, 0); // distance 0, decay 0: no fade, like a sun
          spot.position.copy(tgt).addScaledVector(dir, -dist);
          spot.target.position.copy(tgt);
          if (map) spot.map = map;
          spot.castShadow = true;
          spot.shadow.mapSize.set(2048, 2048);
          spot.shadow.camera.near = Math.max(1, dist - 24); spot.shadow.camera.far = dist + 26;
          spot.shadow.bias = -0.0003;
          el.object3D.add(spot); el.object3D.add(spot.target);
          spot.updateMatrixWorld(true);
          return spot;
        };
        // 1. the main hall: sun through the leaf pattern
        const Q = new URLSearchParams(location.search);   // these three are OFF by default to keep the room light on the computer; add ?dapple=on (leaf-pattern sun in the hall), ?sunpatch=on (sun circle in the rotunda) or ?sunshadow=on (cast shadows from the sun) to bring them back
        if (Q.get('dapple') === 'on') { this.spot = makeSpot(target, 7.0, makeLeafPattern()); this.dimmables.push(this.spot); }
        if (Q.get('sunshadow') !== 'on') sun.castShadow = false;
        // 2. the rotunda: a plain sunbeam through the oculus (if the rotunda exists)
        const RT = window.VALENCE_ROOM && window.VALENCE_ROOM.rotunda;
        if (RT && Q.get('sunpatch') === 'on') { this.spot2 = makeSpot(new THREE.Vector3(RT.cx, 0, RT.cz || 0), RT.R * 1.3, null); this.dimmables.push(this.spot2); }
        sun.intensity *= (1 - this.data.share);
        this.dimmables.push(sun);
        const hemi = document.querySelector('a-entity[light*="hemisphere"]');
        if (hemi && hemi.getObject3D('light')) this.dimmables.push(hemi.getObject3D('light'));
        this.dimmables.forEach(l => { l.userData.baseIntensity = l.intensity; });
        this.sunEl = sunEl;
        el.sceneEl.emit('valence-sun-ready');
      };
      if (el.sceneEl.hasLoaded) start(); else el.sceneEl.addEventListener('loaded', start);

      /* "Lights down" for films: the sun and the room light fade to a fraction while a video plays. */
      this.cinema = { target: 1, now: 1 };
      el.sceneEl.addEventListener('valence-cinema', e => { this.cinema.target = e.detail && e.detail.on ? 0.22 : 1; });
    },
    tick: function (t, dt) {
      const c = this.cinema, N = window.VALENCE_NIGHT, nt = N ? N.now : 0; // N.now: 0 = day, 1 = night (see daynight.js)
      if (Math.abs(c.now - c.target) > 0.002 && dt) c.now += (c.target - c.now) * Math.min(1, dt / 700);
      if (c.now === this._c && nt === this._n && this.dimmables.length === this._len) return;
      this._c = c.now; this._n = nt; this._len = this.dimmables.length;
      const NL = (N && N.levels) || { sun: 0.1, hemi: 0.3, shaft: 0.3 }, moon = (N && N.moonColor) || new THREE.Color(0x9db8ff);
      this.dimmables.forEach(l => {
        if (l.userData.baseIntensity === undefined) return;
        const hemi = l.isHemisphereLight, dayK = hemi ? 0.35 + 0.65 * c.now : c.now;
        l.intensity = l.userData.baseIntensity * dayK * (1 - nt * (1 - (hemi ? NL.hemi : NL.sun)));
        if (!l.userData.baseColor) { l.userData.baseColor = l.color.clone(); if (hemi) l.userData.baseGround = l.groundColor.clone(); }
        l.color.copy(l.userData.baseColor).lerp(moon, nt);                         // daylight turns to cool moonlight
        if (hemi) l.groundColor.copy(l.userData.baseGround).lerp(new THREE.Color(0x1a2036), nt);
      });
      const shafts = document.querySelector('[valence-shafts]'), sc = shafts && shafts.components['valence-shafts'];
      if (sc && sc.mat) {
        if (!sc.baseCol) sc.baseCol = sc.mat.uniforms.uColor.value.clone();
        sc.mat.uniforms.uStrength.value = sc.data.strength * c.now * (1 - nt * (1 - NL.shaft));
        sc.mat.uniforms.uColor.value.set(sc.baseCol.x + (moon.r - sc.baseCol.x) * nt, sc.baseCol.y + (moon.g - sc.baseCol.y) * nt, sc.baseCol.z + (moon.b - sc.baseCol.z) * nt);
      }
    },
  });

  /* ---------- Bloom + contact shadows ---------- */
  AFRAME.registerComponent('valence-fx', {
    schema: {
      bloom: { default: 0.3 },
      bloomRadius: { default: 0.75 },
      bloomThreshold: { default: 1.7 },
      aoRadius: { default: 0.55 },
      aoStrength: { default: 1.0 },
      exposure: { default: 1.0 },
    },
    init: function () {
      const q = (new URLSearchParams(location.search).get('fx') || 'auto').toLowerCase();
      this.mode = q;
      this.active = false;
      this.busy = false;
      this.slow = 0; this.frames = 0; this.avg = 16;
      if (q === 'off' || !window.VALENCE_FX_LIB) return;
      if (this.el.renderStarted) this.setup(); else this.el.addEventListener('renderstart', () => this.setup());
    },
    setup: function () {
      const L = window.VALENCE_FX_LIB, el = this.el, renderer = el.renderer, d = this.data;
      this.renderer = renderer;
      this.size = new THREE.Vector2();
      renderer.getSize(this.size);
      // Keep the same film-like tone curve the room was tuned with.
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = d.exposure;

      const composer = new L.EffectComposer(renderer);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(this.size.x, this.size.y);
      const renderPass = new L.RenderPass(el.object3D, el.camera);
      composer.addPass(renderPass);

      let gtao = null;
      if (this.mode !== 'low') {
        gtao = new L.GTAOPass(el.object3D, el.camera, this.size.x, this.size.y);
        gtao.updateGtaoMaterial({ radius: d.aoRadius, distanceExponent: 1, thickness: 1.5, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
        gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 1, rings: 2, samples: 12 });
        gtao.blendIntensity = d.aoStrength;
        // The shading pass draws its own copy of the room. Let it draw both sides of every surface, like the real
        // render does; otherwise it skips the hall's ceiling and the rotunda dome behind it shows through as faint lines.
        gtao.normalMaterial.side = THREE.DoubleSide;
        const hide = gtao._overrideVisibility.bind(gtao); // keep light beams and halos out of the shadow pass
        gtao._overrideVisibility = function () {
          hide();
          this.scene.traverse(o => { if (o.userData && o.userData.noAO && o.visible) { o.visible = false; this._visibilityCache.push(o); } });
        };
        composer.addPass(gtao);
      }
      const bloom = new L.UnrealBloomPass(new THREE.Vector2(this.size.x, this.size.y), d.bloom, d.bloomRadius, d.bloomThreshold);
      composer.addPass(bloom);
      composer.addPass(new L.OutputPass());

      Object.assign(this, { composer, renderPass, gtao, bloom });
      this.orig = renderer.render.bind(renderer);
      renderer.render = (scene, camera) => {
        if (this.busy || !this.active || scene !== el.object3D || renderer.xr.isPresenting) return this.orig(scene, camera);
        this.busy = true;
        try {
          renderPass.camera = camera; if (this.gtao) this.gtao.camera = camera;
          this.composer.render();
        } finally { this.busy = false; }
      };
      this.active = true;
    },
    tick: function (t, dt) {
      if (!this.composer) return;
      this.renderer.getSize(this.size);
      const pr = this.renderer.getPixelRatio();
      if (this.size.x !== this.lastW || this.size.y !== this.lastH || pr !== this.lastPR) {
        this.lastW = this.size.x; this.lastH = this.size.y; this.lastPR = pr;
        this.composer.setPixelRatio(pr);
        this.composer.setSize(this.size.x, this.size.y);
      }
      // "auto": if the computer is struggling, give up contact shadows first, then bloom.
      if (this.mode === 'auto' && dt && dt < 250) { // (ignore the long gap after the room was paused behind the film viewer)
        this.avg = this.avg * 0.95 + dt * 0.05;
        if (++this.frames > 150 && this.frames % 90 === 0 && this.avg > 38) {
          if (this.gtao && this.gtao.enabled) { this.gtao.enabled = false; }
          else if (this.bloom.enabled) { this.bloom.enabled = false; }
        }
      }
    },
  });
})();
