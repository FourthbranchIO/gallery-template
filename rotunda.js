/* ============================================================================
   VALENCE — rotunda.js : the second room, a round hall with a coffered dome

   A circular room east of the main hall, reached through the hall's two right-hand
   arches by two short passages. It is inspired by the Pantheon: a domed ceiling
   made of sunken square panels ("coffers") with a round opening (the oculus) at the top.
   The sun falls through the oculus and paints a bright disc on the wall.

   It is built for moving images: a large screen on a flat limestone panel opposite the
   entrance, and smaller panels around the wall. The curved wall also has niches with
   small sculptures, and a bench stands in front of each screen and artwork.

   Everything here is plain geometry (no outside files). The room's size is at the top
   of this file. To change what hangs where, edit data/exhibition.js ("slot" names are at
   the bottom of this file).
   ========================================================================== */
(function () {
  const ROOM = window.VALENCE_ROOM, H = ROOM.helpers, THREE = H.THREE, COLORS = H.COLORS;
  if (!ROOM || !H) return;

  /* ---------- Size and position (meters) ---------- */
  const RT = ROOM.rotunda = {
    R: 15,           // radius of the round wall: 15 = 30 m across (the VERSION 2.0 size). Other sizes: ?rotunda=small (24 m), medium (30 m), large (36 m), grand (42 m), or ?rotundaR=15 (10 to 24)
    cx: 0,           // centre of the rotunda (x): worked out below so the passages stay the same length whatever the radius. The hall's right wall is at x = 6.
    wallH: 8.2,      // height where the wall ends and the dome begins
    rise: 7.0,       // how far the dome rises above that
    oculusR: 2.4,    // radius of the round opening at the top
  };
  { // try other sizes in the page address: ?rotunda=medium (30 m across), large (36 m), grand (42 m), or any radius with ?rotundaR=15 (10 to 24); no switch = the size above
    const P = new URLSearchParams(location.search), NAMED = { small: 12, medium: 15, large: 18, grand: 21 };
    const q = NAMED[P.get('rotunda')] || parseFloat(P.get('rotundaR'));
    if (q >= 10 && q <= 24) RT.R = q;
  }
  { // how tall the room is. The wall keeps its original height (?rotundaH=1.4 makes it taller); the dome rises higher on the big sizes (?rotundaD=1 is the old dome, up to 3)
    const P = new URLSearchParams(location.search), h = parseFloat(P.get('rotundaH')), d = parseFloat(P.get('rotundaD'));
    RT.hScale = h >= 0.8 && h <= 2.2 ? h : 1;
    RT.dScale = d >= 0.5 && d <= 3 ? d : (RT.R >= 14 ? 1.5 : 1);
    RT.wallH = +(RT.wallH * RT.hScale).toFixed(2); RT.rise = +(RT.rise * RT.dScale).toFixed(2);
  }
  RT.cx = 8.5 + RT.R;  // the round wall's nearest point to the hall stays at x = 8.5
  RT.crown = RT.wallH + RT.rise;
  RT.skyTop = RT.crown + 0.9;
  const R = RT.R, cx = RT.cx, Hw = RT.wallH, rise = RT.rise, oR = RT.oculusR;
  const PASS_Z = ROOM.passZ || ROOM.archZ;                // where the passages join the hall (room.js decides: two arches, centred on the hall)
  const cz = RT.cz = PASS_Z.reduce((a, b) => a + b, 0) / PASS_Z.length; // the rotunda sits so its centre lines up with the middle of the two arches
  const PASS_HW = ROOM.archWidth / 2, PASS_H = ROOM.archHeight;   // the passage matches the hall's opening (room.js): one wide arch, or the original pair of 3 m doors
  const PASS_RISE = ROOM.archRise || PASS_HW;                      // how much the top curves up above the straight sides
  const PASS_SPRING = PASS_H - PASS_RISE;
  const END = !!ROOM.endGate;                                      // the rotunda sits beyond the hall's end wall (it is built in the old side-on frame and turned into place)
  const toWorld = (x, z) => [z - cz, ROOM.zApseStart + ROOM.halfWidth - x];   // a spot in that frame -> where it is in the hall's world (x across, z along)
  const GRAND = PASS_Z.length === 1;                               // one grand entrance (no wall panel between doors)
  const xEnd = z => cx - Math.sqrt(R * R - (z - cz) * (z - cz)); // where the round wall crosses a line at height z
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;

  /* ---------- Helpers ---------- */
  const stone = (extra) => H.stoneMat(0.5, 0.5, Object.assign({ side: THREE.DoubleSide }, extra || {}));
  const mark = (o, flags) => { Object.assign(o.userData, flags || {}); return o; };

  // outline of an arched opening: straight sides and a round top. Points are [sideways, height].
  function archProfile(hw, bottom, spring, n = 26, rise = hw) {
    const pts = [], Rr = (hw * hw + rise * rise) / (2 * rise), cy = spring + rise - Rr, a = Math.atan2(spring - cy, hw);
    for (let i = 0; i <= 6; i++) pts.push([-hw, bottom + (spring - bottom) * i / 6]);
    for (let i = 1; i < n; i++) { const t = (Math.PI - a) + (2 * a - Math.PI) * i / n; pts.push([Rr * Math.cos(t), cy + Rr * Math.sin(t)]); }
    for (let i = 6; i >= 0; i--) pts.push([hw, bottom + (spring - bottom) * i / 6]);
    return pts;
  }
  const insideArch = (u, y, hw, bottom, spring, rise = hw) => {
    const Rr = (hw * hw + rise * rise) / (2 * rise), cy = spring + rise - Rr;
    return y > bottom && ((y <= spring && Math.abs(u) < hw) || (y > spring && u * u + (y - cy) * (y - cy) < Rr * Rr));
  };

  // a tube-shaped passage along an arched outline: from startFn(u) to endFn(u), both give [x, z]
  function tunnel(profile, startFn, endFn, steps = 8, cap = false) {
    const pos = [], uv = [], idx = [], np = profile.length;
    let len = 0; const arc = [0];
    for (let i = 1; i < np; i++) { len += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]); arc.push(len); }
    for (let s = 0; s <= steps; s++) profile.forEach(([u, y], i) => {
      const a = startFn(u), b = endFn(u), t = s / steps;
      pos.push(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t);
      uv.push(arc[i], t * 3);
    });
    for (let s = 0; s < steps; s++) for (let i = 0; i < np - 1; i++) {
      const p = s * np + i; idx.push(p, p + np, p + 1, p + 1, p + np, p + np + 1);
    }
    if (cap) { // flat back wall
      const base = pos.length / 3, last = steps * np;
      let cxp = 0, cyp = 0, czp = 0;
      for (let i = 0; i < np; i++) { cxp += pos[(last + i) * 3]; cyp += pos[(last + i) * 3 + 1]; czp += pos[(last + i) * 3 + 2]; }
      pos.push(cxp / np, cyp / np, czp / np); uv.push(0, 0);
      for (let i = 0; i < np - 1; i++) idx.push(last + i, last + i + 1, base);
      idx.push(last + np - 1, last, base);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // a slim bronze moulding along a list of 3D points
  function moulding(points, radius = 0.07) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, points.length * 2), radius, 6, false), H.bronzeMat());
    m.castShadow = true; return m;
  }

  // a ribbon with thickness, used for the dome's ribs. path = [{p, across, inward, w}, ...]
  function rib(path, depth, material) {
    const pos = [], uv = [], idx = [];
    let run = 0;
    path.forEach((s, i) => {
      if (i) run += s.p.distanceTo(path[i - 1].p);
      const A = s.p.clone().addScaledVector(s.across, -s.w / 2), B = s.p.clone().addScaledVector(s.across, s.w / 2);
      const A2 = A.clone().addScaledVector(s.inward, depth), B2 = B.clone().addScaledVector(s.inward, depth);
      // six corners per step so each face keeps its own crisp edge
      [A2, B2, A, A2, B, B2].forEach((v, k) => { pos.push(v.x, v.y, v.z); uv.push(run, [0, s.w, 0, 0, s.w, 0][k]); });
    });
    for (let i = 0; i < path.length - 1; i++) {
      const p = i * 6, q = p + 6;
      idx.push(p, q, p + 1, p + 1, q, q + 1);          // underside (the face you see)
      idx.push(p + 2, q + 2, p + 3, p + 3, q + 2, q + 3); // one side
      idx.push(p + 4, q + 4, p + 5, p + 5, q + 4, q + 5); // other side
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /* ---------- Layout: panels, niches, passages ---------- */
  // Panels are flat limestone slabs standing proud of the curved wall, one per slot.
  // angle: 0 = the far (east) side, 180 = the entrance (west) side; increases toward +z.
  const PANELS_ALL = [
    { name: 'rotunda-main',  angle: 0,    w: 8.2, h: 6.4, art: [7.2, 4.1], y: 3.5, spot: 100, dist: 5.5 }, // the big screen, opposite the entrance
    { name: 'rotunda-1',     angle: 40,   w: 5.6, h: 4.8, art: [4.4, 2.6], y: 2.9, spot: 75,  dist: 4.2 },
    { name: 'rotunda-2',     angle: 80,   w: 5.6, h: 4.8, art: [4.4, 2.6], y: 2.9, spot: 75,  dist: 4.2 },
    { name: 'rotunda-3',     angle: 118,  w: 5.0, h: 4.6, art: [4.0, 2.4], y: 2.8, spot: 70,  dist: 4.0 },
    { name: 'rotunda-4',     angle: 242,  w: 5.0, h: 4.6, art: [4.0, 2.4], y: 2.8, spot: 70,  dist: 4.0 },
    { name: 'rotunda-5',     angle: 280,  w: 5.6, h: 4.8, art: [4.4, 2.6], y: 2.9, spot: 75,  dist: 4.2 },
    { name: 'rotunda-6',     angle: 320,  w: 5.6, h: 4.8, art: [4.4, 2.6], y: 2.9, spot: 75,  dist: 4.2 },
    { name: 'rotunda-west',  angle: 180,  w: 3.2, h: 4.2, art: [2.6, 2.0], y: 2.7, spot: 60,  dist: 3.4 }, // between the two passages
  ];
  let PANELS = PANELS_ALL.filter(p => !(GRAND && p.name === 'rotunda-west'));   // the grand entrance takes the wall where that panel stood
  if (GRAND) ROOM.slots['rotunda-west'] = ROOM.slots['right-2'];                  // its work hangs on the hall's right wall instead

  // Niches: arched recesses in the wall, each holding a small sculpture on a plinth.
  let NICHES = [
    { angle: 60, w: 1.8 }, { angle: 99, w: 1.6 }, { angle: 142.5, w: 2.4 },
    { angle: 217.5, w: 2.4 }, { angle: 261, w: 1.6 }, { angle: 300, w: 1.8 },
  ];
  if (GRAND && R >= 14) {
    /* A big round with the grand entrance has room for five (36 m and up) or four (30 m) panels and as many niches on each side of the big screen, in an alternating row
       (panel, niche, panel, niche ...), every step the same distance along the wall, and the two sides exact mirrors of each other.
       The row starts just clear of the big screen and ends just clear of the entrance. */
    const mainEdge = 4.1 + 0.6, first = (mainEdge + 2.8 + 1.0) / R;                     // metres along the wall -> radians
    const last = Math.PI - Math.asin(PASS_HW / R) - (0.8 + 0.9 + 0.6) / R;             // the last niche's centre: clear of the entrance's stone jamb
    const NPER = R >= 16 ? 5 : 4, step = (last - first) / (2 * NPER - 1), deg = x => x * 180 / Math.PI;
    const A = { w: 5.6, h: 4.8, art: [4.4, 2.6], y: 2.9, spot: 75, dist: 4.2 }, B = { w: 5.0, h: 4.6, art: [4.0, 2.4], y: 2.8, spot: 70, dist: 4.0 };
    const sizes = [A, A, B, B, B].slice(0, NPER), nicheW = (NPER === 5 ? [1.8, 1.6, 1.6, 1.8, 2.2] : [1.8, 1.6, 1.8, 2.2]);
    const namesLeft = ['rotunda-1', 'rotunda-2', 'rotunda-3', 'rotunda-7', 'rotunda-8'].slice(0, NPER), namesRight = ['rotunda-6', 'rotunda-5', 'rotunda-4', 'rotunda-9', 'rotunda-10'].slice(0, NPER);
    ROOM.slotOrder = ['left-3', 'left-2', 'left-1', ...namesRight.slice().reverse(), 'rotunda-main', ...namesLeft, 'right-3', 'right-4', 'right-2'];   // exhibit numbers 01-17: down the hall's left wall, round the rotunda from the piece just left of the entrance (as you face the main screen), back up the right wall
    PANELS = [PANELS_ALL[0]]; NICHES = [];
    for (let i = 0; i < NPER; i++) {
      const aP = deg(first + 2 * i * step), aN = deg(first + (2 * i + 1) * step);
      PANELS.push({ name: namesLeft[i], angle: aP, ...sizes[i] }, { name: namesRight[i], angle: 360 - aP, ...sizes[i] });
      NICHES.push({ angle: aN, w: nicheW[i], kind: i % 2 }, { angle: 360 - aN, w: nicheW[i], kind: i % 2 });
    }
  }
  NICHES.forEach(n => { n.hw = n.w / 2; n.bottom = 0.9; n.top = 5.4; n.spring = n.top - n.hw; n.depth = 1.1; });

  /* Register the slots so gallery.js can hang works in them (positions are in world meters). */
  PANELS.forEach(p => {
    const th = rad(p.angle), f = Math.sqrt(R * R - (p.w / 2) * (p.w / 2));   // distance from the centre to the panel's face
    const d = f - 0.02;
    const lx = cx + d * Math.cos(th), lz = cz + d * Math.sin(th), wp = END ? toWorld(lx, lz) : [lx, lz];
    ROOM.slots[p.name] = {
      position: [wp[0], p.y, wp[1]],
      rotationY: Math.atan2(-Math.cos(th), -Math.sin(th)) * 180 / Math.PI + (END ? 90 : 0),
      maxWidth: p.art[0], maxHeight: p.art[1], placard: 'below', wallZ: -0.02, spot: p.spot, spotDistance: p.dist,
    };
  });

  /* ---------- Build ---------- */
  function build(parent) {
    let group = parent;
    if (END) { group = new THREE.Group(); group.rotation.y = Math.PI / 2; group.position.set(-cz, 0, ROOM.zApseStart + ROOM.halfWidth); parent.add(group); }   // (turns the side-on rotunda to open off the end wall)
    const rot = new THREE.Group();              // everything round lives here, centred on the rotunda
    rot.position.set(cx, 0, cz);
    group.add(rot);

    /* Floor: a polished disc and two short floors under the passages */
    const floorMat = H.makeFloorMat();
    const disc = new THREE.CircleGeometry(R, 120);
    { const p = disc.attributes.position, uv = disc.attributes.uv; for (let i = 0; i < p.count; i++) {
      if (END) { const w = toWorld(p.getX(i) + cx, cz - p.getY(i)); uv.setXY(i, w[0], -w[1]); }   // lay the tiles out on the same grid as the hall floor, so the pattern runs straight through
      else uv.setXY(i, p.getX(i) + cx, p.getY(i) - cz); } }
    const floor = H.mesh(disc, floorMat, 0, 0, 0, { rotX: -Math.PI / 2 });
    mark(floor, { noMirror: true }); rot.add(floor);
    PASS_Z.forEach(z0 => {
      const sh = new THREE.Shape(), zlo = z0 - PASS_HW, zhi = z0 + PASS_HW;
      sh.moveTo(ROOM.halfWidth, -zlo); sh.lineTo(xEnd(zlo), -zlo);
      for (let i = 1; i < 12; i++) { const z = zlo + (zhi - zlo) * i / 12; sh.lineTo(xEnd(z), -z); }
      sh.lineTo(xEnd(zhi), -zhi); sh.lineTo(ROOM.halfWidth, -zhi); sh.lineTo(ROOM.halfWidth, -zlo);
      const g = new THREE.ShapeGeometry(sh);
      const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { if (END) { const w = toWorld(p.getX(i), -p.getY(i)); uv.setXY(i, w[0], -w[1]); } else uv.setXY(i, p.getX(i), p.getY(i)); }
      const pf = H.mesh(g, floorMat, 0, 0, 0, { rotX: -Math.PI / 2 }); mark(pf, { noMirror: true }); group.add(pf);
    });
    // floor inlay: bronze rings, a cross, and a thin cool line (like the hall's)
    [[oR - 0.03, oR + 0.03], [4.8, 4.85], [8.2, 8.25]].forEach(([a, b]) => rot.add(H.mesh(new THREE.RingGeometry(a, b, 128), H.bronzeMat(), 0, 0.006, 0, { rotX: -Math.PI / 2, receive: false })));
    rot.add(H.mesh(new THREE.BoxGeometry(0.035, 0.008, 2 * (R - 0.9)), H.bronzeMat(), 0, 0.005, 0, { receive: false }));
    rot.add(H.mesh(new THREE.BoxGeometry(2 * (R - 0.9), 0.008, 0.035), H.bronzeMat(), 0, 0.005, 0, { receive: false }));
    if (END) { // the hall's bronze centre line carries on through the doorway to meet the rotunda's, so the floor reads as one
      const x0 = ROOM.halfWidth - 0.02, x1 = cx - (R - 0.9) + 0.02;
      if (x1 > x0) group.add(H.mesh(new THREE.BoxGeometry(x1 - x0, 0.008, 0.035), H.bronzeMat(), (x0 + x1) / 2, 0.005, cz, { receive: false }));
    }
    const arcMesh = (radius, h, a1, a2, mat) => { // an arc of a cylinder, angles in our convention
      const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, h, 90, 1, true, Math.PI / 2 - rad(a2), rad(a2 - a1)), mat);
      m.material.side = THREE.DoubleSide; return m;
    };
    // glowing toe-line along the base of the wall (broken where the passages are)
    [[180 + deg(Math.asin(5 / R)), 540 - deg(Math.asin(5 / R))], ...(GRAND ? [] : [[180 - deg(Math.asin(2 / R)), 180 + deg(Math.asin(2 / R))]])].forEach(([a1, a2]) => { const t = arcMesh(R - 0.04, 0.025, a1, a2, H.glowMat()); t.position.y = 0.14; rot.add(t); });
    { const cool = new THREE.Mesh(new THREE.TorusGeometry(R - 0.55, 0.012, 6, 160, 2 * Math.PI - 2 * Math.asin(5 / R)), H.glowMat(COLORS.accent));
      cool.rotation.x = -Math.PI / 2; cool.rotation.z = -(Math.PI - Math.asin(5 / R)); cool.position.y = 0.012; rot.add(cool); }

    /* Wall: a cylinder made of small cells, with the openings left out */
    const wallMat = stone({ color: 0xe6dcc8 });
    wallMat.shadowSide = THREE.DoubleSide;
    const openings = [
      ...PASS_Z.map(z0 => ({ kind: 'pass', z0 })),
      ...NICHES.map(n => ({ kind: 'niche', n })),
    ];
    const inOpening = (th, y) => {
      const x = R * Math.cos(th), z = R * Math.sin(th);
      for (const o of openings) {
        if (o.kind === 'pass') { if (x < 0 && insideArch(z - (o.z0 - cz), y, PASS_HW, 0, PASS_SPRING, PASS_RISE)) return true; }
        else {
          let d = th - rad(o.n.angle); d = Math.atan2(Math.sin(d), Math.cos(d));
          if (Math.abs(d) < Math.PI / 2 && insideArch(R * Math.sin(d), y, o.n.hw, o.n.bottom, o.n.spring)) return true;
        }
      }
      return false;
    };
    {
      const NT = 720, ys = [];
      const yFine = Math.min(Hw, 5.8);                       // fine rows only as high as the niches and the doorway reach; above that the wall is plain, so a few tall rows do
      for (let y = -0.3; y < yFine - 1e-6; y += 0.1) ys.push(y);
      { const n = Math.max(1, Math.ceil((Hw - yFine) / 0.8)); for (let k = 0; k < n; k++) ys.push(yFine + (Hw - yFine) * k / n); }
      ys.push(Hw);
      const pos = [], uv = [], idx = [], nt = NT + 1;
      ys.forEach(y => { for (let i = 0; i <= NT; i++) { const th = 2 * Math.PI * i / NT; pos.push(R * Math.cos(th), y, R * Math.sin(th)); uv.push(th * R, y); } });
      for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < NT; i++) {
        const thm = 2 * Math.PI * (i + 0.5) / NT, ym = (ys[j] + ys[j + 1]) / 2;
        if (inOpening(thm, ym)) continue;
        const p = j * nt + i; idx.push(p, p + nt, p + 1, p + 1, p + nt, p + nt + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const wall = new THREE.Mesh(g, wallMat); wall.castShadow = true; wall.receiveShadow = true;
      rot.add(wall);
    }

    /* Passages: arched tunnels from the hall's wall to the rotunda's wall */
    const profile = archProfile(PASS_HW, 0, PASS_SPRING, 40, PASS_RISE);
    PASS_Z.forEach(z0 => {
      const t = new THREE.Mesh(tunnel(profile, u => [ROOM.halfWidth, z0 + u], u => [xEnd(z0 + u), z0 + u], 10), stone());
      t.castShadow = true; t.receiveShadow = true; group.add(t);
      const edge = profile.map(([u, y]) => new THREE.Vector3(xEnd(z0 + u) - 0.03, y, z0 + u));
      group.add(moulding(edge));
      const nl = Math.max(1, Math.round(PASS_HW / 1.6));   // a wide passage gets a few lights along its width
      for (let k = 0; k < nl; k++) { const zl = z0 + (nl === 1 ? 0 : (k / (nl - 1) - 0.5) * (PASS_HW * 2 - 2.4));
        const light = new THREE.PointLight(0xffc98a, 7, 9, 2); light.position.set((ROOM.halfWidth + xEnd(zl)) / 2, Math.min(3.4, PASS_SPRING + 0.4), zl); group.add(light); }
    });

    /* Niches: arched recesses with a plinth and a small bronze sculpture */
    NICHES.forEach((n, i) => {
      const th = rad(n.angle), radial = [Math.cos(th), Math.sin(th)], lateral = [-Math.sin(th), Math.cos(th)];
      const prof = archProfile(n.hw, n.bottom, n.spring, 20);
      const start = u => { const r = Math.sqrt(R * R - u * u); return [radial[0] * r + lateral[0] * u, radial[1] * r + lateral[1] * u]; };
      const end = u => [radial[0] * (R + n.depth) + lateral[0] * u, radial[1] * (R + n.depth) + lateral[1] * u];
      const nm = stone({ color: 0xd8cbb0, emissive: 0xffc98a, emissiveIntensity: 0.3 });
      const shell = new THREE.Mesh(tunnel(prof, start, end, 4, true), nm); shell.receiveShadow = true; rot.add(shell);
      rot.add(moulding(prof.map(([u, y]) => { const s = start(u); return new THREE.Vector3(s[0] * (R - 0.03) / R, y, s[1] * (R - 0.03) / R); })));
      // plinth + sculpture
      const mid = R + n.depth * 0.45, px = radial[0] * mid, pz = radial[1] * mid;
      const floorG = new THREE.BufferGeometry(); // the niche's own floor, so the plinth has something to stand on
      const fa = start(-n.hw), fb = start(n.hw), fc = end(n.hw), fd = end(-n.hw), by = n.bottom;
      floorG.setAttribute('position', new THREE.Float32BufferAttribute([fa[0], by, fa[1], fb[0], by, fb[1], fc[0], by, fc[1], fd[0], by, fd[1]], 3));
      floorG.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      floorG.setIndex([0, 1, 2, 0, 2, 3]); floorG.computeVertexNormals();
      const nf = new THREE.Mesh(floorG, nm); nf.receiveShadow = true; rot.add(nf);
      const plinth = H.stoneBox(0.8, 0.9, 0.8, px, n.bottom + 0.45, pz, { cast: true }); plinth.rotation.y = -th; rot.add(plinth);
      const kind = n.kind !== undefined ? n.kind : i % 2;
      const sculpt = new THREE.Mesh(kind ? new THREE.TorusKnotGeometry(0.22, 0.065, 120, 14) : new THREE.IcosahedronGeometry(0.3, 1),
        new THREE.MeshStandardMaterial({ color: COLORS.bronze, metalness: 1, roughness: 0.28, flatShading: !!kind === false }));
      sculpt.position.set(px, n.bottom + 0.9 + 0.32, pz); sculpt.castShadow = true; rot.add(sculpt);
    });

    /* Panels for the screens and artworks */
    PANELS.forEach(p => {
      const th = rad(p.angle), f = Math.sqrt(R * R - (p.w / 2) * (p.w / 2)), t = 0.6;
      const g = new THREE.Group();
      g.position.set((f + t / 2) * Math.cos(th), 0, (f + t / 2) * Math.sin(th));
      g.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th));
      g.add(H.stoneBox(p.w, p.h, t, 0, p.h / 2, 0, { cast: true }));
      g.add(H.glowBox(p.w, 0.03, 0.03, 0, p.h + 0.015, t / 2 - 0.01));               // warm line along the top edge
      g.add(H.glowBox(p.w - 0.3, 0.03, 0.03, 0, 0.06, t / 2 + 0.01));                // and a hairline at the foot
      rot.add(g);
    });

    /* Cornice: a stepped stone ring where the wall meets the dome, with a ring of warm light under it */
    {
      const prof = [[R + 0.02, Hw - 0.5], [R - 0.32, Hw - 0.5], [R - 0.32, Hw - 0.2], [R - 0.16, Hw - 0.05], [R - 0.16, Hw + 0.04], [R + 0.02, Hw + 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
      const geo = new THREE.LatheGeometry(prof, 160);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * R, uv.getY(i) * 1.0);
      const cornice = new THREE.Mesh(geo, stone({ color: 0xe9e0cc })); cornice.castShadow = true; cornice.receiveShadow = true; rot.add(cornice);
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(R - 0.34, 0.022, 8, 160), H.glowMat());
      glowRing.rotation.x = Math.PI / 2; glowRing.position.y = Hw - 0.52; rot.add(glowRing);
      if (H.COVE_ON) { // soft warm light washing down the wall from under the cornice
        const wash = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.012, R - 0.012, 1.8, 160, 1, true), H.washMat(H.COVE_WASH));
        wash.position.y = Hw - 0.52 - 0.9; wash.userData.noMirror = true; wash.renderOrder = 2; rot.add(wash);
      }
    }

    /* Dome: a smooth shell plus coffer ribs (36 meridians, like the Pantheon) */
    const domePoint = (alpha, phi) => new THREE.Vector3(R * Math.sin(alpha) * Math.cos(phi), Hw + rise * Math.cos(alpha), R * Math.sin(alpha) * Math.sin(phi));
    const domeInward = (alpha, phi) => { // unit vector pointing from the shell toward the middle of the room
      const p = domePoint(alpha, phi), n = new THREE.Vector3(p.x / (R * R), (p.y - Hw) / (rise * rise), p.z / (R * R)).normalize();
      return n.negate();
    };
    const a0 = Math.asin(oR / R);
    const domeMat = stone({ color: 0xd9cdb6, emissive: 0xffe3bb, emissiveIntensity: 0.14 });
    domeMat.shadowSide = THREE.DoubleSide;
    {
      const NR = 44, NP = 160, pos = [], uv = [], idx = [];
      for (let i = 0; i <= NR; i++) {
        const al = a0 + (Math.PI / 2 - a0) * i / NR;
        for (let j = 0; j <= NP; j++) { const p = domePoint(al, 2 * Math.PI * j / NP); pos.push(p.x, p.y, p.z); uv.push(p.x, p.z); }
      }
      for (let i = 0; i < NR; i++) for (let j = 0; j < NP; j++) { const p = i * (NP + 1) + j; idx.push(p, p + NP + 1, p + 1, p + 1, p + NP + 1, p + NP + 2); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const shell = new THREE.Mesh(g, domeMat); shell.castShadow = true; shell.receiveShadow = true; mark(shell, { noMirror: true });
      rot.add(shell);
    }
    {
      const ribMat = stone({ color: 0xece3cf, emissive: 0xffe3bb, emissiveIntensity: 0.1 });
      const ringAlpha = [Math.asin(oR / R) + 0.22, 0.62, 0.87, 1.09, 1.28, 1.45];
      const aTop = ringAlpha[0], aBot = ringAlpha[ringAlpha.length - 1], depth = 0.3;
      const wMer = a => 0.14 + 0.2 * Math.sin(a), wRing = a => 0.14 + 0.18 * Math.sin(a);
      for (let k = 0; k < 36; k++) {
        const phi = 2 * Math.PI * k / 36, path = [];
        for (let i = 0; i <= 36; i++) {
          const a = aTop + (aBot - aTop) * i / 36;
          path.push({ p: domePoint(a, phi), across: new THREE.Vector3(-Math.sin(phi), 0, Math.cos(phi)), inward: domeInward(a, phi), w: wMer(a) });
        }
        const m = rib(path, depth, ribMat); mark(m, { noMirror: true }); rot.add(m);
      }
      ringAlpha.forEach(a => {
        const path = [];
        for (let j = 0; j <= 168; j++) {
          const phi = 2 * Math.PI * j / 168, p = domePoint(a, phi), p2 = domePoint(a + 0.01, phi);
          path.push({ p, across: p2.sub(p).normalize(), inward: domeInward(a, phi), w: wRing(a) });
        }
        const m = rib(path, depth, ribMat); mark(m, { noMirror: true }); rot.add(m);
      });
    }
    /* Oculus: a short stone well, a bronze ring, and a glow ring */
    {
      const baseY = Hw + rise * Math.cos(a0), wellH = RT.skyTop - baseY;
      const well = H.mesh(new THREE.CylinderGeometry(oR, oR, wellH, 64, 1, true), stone(), 0, baseY + wellH / 2 - 0.02, 0);
      mark(well, { noMirror: true }); well.castShadow = true; rot.add(well);
      const bronze = new THREE.Mesh(new THREE.TorusGeometry(oR + 0.05, 0.06, 10, 96), H.bronzeMat());
      bronze.rotation.x = Math.PI / 2; bronze.position.y = baseY - 0.02; mark(bronze, { noMirror: true }); rot.add(bronze);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(oR + 0.14, 0.022, 8, 96), H.glowMat());
      glow.rotation.x = Math.PI / 2; glow.position.y = baseY - 0.08; mark(glow, { noMirror: true }); rot.add(glow);
    }

    /* A bench in front of each screen and artwork, parallel to the wall (none in the middle of the room, so the floor stays open) */
    const benchWood = new THREE.MeshStandardMaterial({ map: H.tiled('wood', 1, 1), roughness: 0.5, metalness: 0.05 });
    PANELS.forEach(p => {
      const th = rad(p.angle), len = p === PANELS_ALL[0] ? 4.2 : Math.min(3.2, Math.max(2.4, p.w * 0.58)), r = R - 2.6;
      const bench = new THREE.Group();
      bench.add(H.mesh(new THREE.BoxGeometry(0.62, 0.1, len), benchWood, 0, 0.47, 0, { cast: true }));
      [-1, 1].forEach(sd => bench.add(H.stoneBox(0.5, 0.42, 0.5, 0, 0.21, sd * (len / 2 - 0.45), { cast: true })));
      bench.position.set(r * Math.cos(th), 0, r * Math.sin(th)); bench.rotation.y = -th; rot.add(bench);
    });
  }

  ROOM.extensions.push(build);

  /* ---------- Where visitors may walk: the passages and the round room ---------- */
  const walkLocal = function (p, m) {
    if (p.x <= ROOM.halfWidth - m) return false;                 // still in the hall: the hall's own limits apply
    const inDisc = Math.hypot(p.x - cx, p.z - cz) <= R - m;
    const inPass = PASS_Z.some(z0 => Math.abs(p.z - z0) <= PASS_HW - m && p.x <= cx);
    if (inDisc || inPass) return true;
    // outside everything: slide back to the nearest allowed spot
    const cands = [];
    cands.push([ROOM.halfWidth - m, p.z]);
    PASS_Z.forEach(z0 => cands.push([Math.min(cx, Math.max(ROOM.halfWidth - m, p.x)), Math.min(z0 + PASS_HW - m, Math.max(z0 - PASS_HW + m, p.z))]));
    const dx = p.x - cx, dz = p.z - cz, dd = Math.hypot(dx, dz) || 1;
    cands.push([cx + dx * (R - m) / dd, cz + dz * (R - m) / dd]);
    let best = null, bd = 1e9;
    cands.forEach(c => { const d = Math.hypot(c[0] - p.x, c[1] - p.z); if (d < bd) { bd = d; best = c; } });
    p.x = best[0]; p.z = best[1];
    return true;
  };
  ROOM.extraWalkable = !END ? walkLocal : function (p, m) {   // same rules, with the position turned into the rotunda's own frame and back
    const q = { x: ROOM.halfWidth + (ROOM.zApseStart - p.z), z: p.x + cz };
    const res = walkLocal(q, m);
    if (res) { const w = toWorld(q.x, q.z); p.x = w[0]; p.z = w[1]; }
    return res;
  };
  if (END) { const w = toWorld(cx, cz); RT.cx = w[0]; RT.cz = w[1]; }   // for fx.js: where the rotunda's light beam stands in the hall's world
})();
