/* ==========================================================================
   VALENCE — room.js
   "Transcendent Futurism": the architecture of the first room.

   WHY THIS FILE EXISTS
   A-Frame lets you place simple shapes with HTML tags, which is how the
   starter room was built. Arches, curved walls and openings in a ceiling need
   shapes that tags can't describe, so this file draws them with a few lines of
   JavaScript instead. index.html still decides WHERE things go; this file
   decides what the building itself looks like.

   HOW TO CHANGE THINGS
   • Room size and proportions: edit the ROOM numbers just below.
   • Colors: edit the COLORS list.
   • Everything is measured in meters.

   COMPASS (as you stand at the entrance looking at the far, curved end):
   • The entrance wall is behind you (z = +20).
   • The curved apse, with the hero artwork, is far ahead (z = -8 to -14).
   • The left wall (x = -6) carries two artworks.
   • The right wall (x = +6) has two arched openings to future rooms.
   ========================================================================== */

(function () {
  const THREE = AFRAME.THREE;

  /* ---------- Room dimensions (meters) ---------- */
  const ROOM = {
    halfWidth: 6,        // the room is 12 m wide
    height: 7.2,         // height where the walls end and the arched ceiling begins
    zEntrance: 20,       // entrance wall (the hall was 12 at first; it was lengthened by 8 m, two more bays, at this end)
    zApseStart: -8,      // straight walls end here; the semicircle begins
    wallDepth: 0.5,      // wall thickness (so arches have real depth)
    // Arched skylight windows set into the crown of the vault, one between each pair of ribs.
    // (z = centre of each window; the others set its size and how rounded its corners are)
    windowZ: [16, 12, 8, 4, 0, -4],
    windowHalfW: 2.6,    // half-width (sideways): wide, so each skylight is a long strip across the room
    windowHalfL: 1.05,   // half-length (along the room)
    windowCorner: 0.22,  // corner roundness (almost square; keep above the 0.18 m frame width so the frame corners stay clean)
    vaultRise: 2.8,      // how far the arched ceiling rises above the wall tops (the walls end at `height`)
    skyTop: 10.9,        // height of the tops of the skylight wells (height + vaultRise + 0.9)
    oculusZ: -10.8,      // round skylight in the apse dome: set back from the hall's end arch so the whole circle lies inside the dome
    oculusRadius: 2.0,
    // The curved end wall (the apse) is taller than the hall: its own dome starts up at `apseWallH`, and a round
    // stained-glass window is set into the wall above the end artwork.
    apseWallH: 13.6,     // height where the apse's wall ends and its dome begins (the hall's own walls end at `height`)
    apseRise: 2.8,       // how far the apse's dome rises above that
    roseRadius: 2.0,     // radius of the round window, in meters
    roseY: 9.55,         // height of the middle of the window (its stone surround rests on the ledge below it)
    roseWindow: 'entrance', // where the round window goes: 'entrance' (the wall above the oak door), 'apse' (above the artwork at the far end) or 'off' (blank walls). Try each with ?window=apse in the page address.
    roseEntranceRadius: 1.5, // the entrance window's radius, in meters (the same window as the apse one, scaled to fit the shorter wall above the door; the apse one is 2.0)
    roseEntranceY: 8.0,      // height of the entrance window's middle
    roseGlass: 'clear',  // which look the window has: 'amber' (warm stained glass), 'clear' (a plain window of stone tracery and daylight) or 'jewel' (rich colours). Try each with ?glass=clear in the page address.
    archWidth: 10.0,     // the opening on the right wall into the rotunda: one grand, wide arch (10 m = the width of the old two doors from outer edge to outer edge)
    archHeight: 5.2,     // its peak height (the same as the old doors)
    archRise: 2.4,       // how much the top curves up above its straight sides (a shallow, wide arch). Leave out for a full half-round top.
    archZ: [6],          // where it sits along the wall (the middle of the old two doors). Try ?gate=two in the page address to see the old pair of doors again.
    floorOpacity: 0.94,  // lower = stronger reflections in the floor (0.6–0.9 works well)

    // WALL SLOTS: named places where an artwork can hang. data/exhibition.js
    // assigns each work to a slot by name. An artwork is scaled to fit its slot
    // (keeping its own proportions). position = [x, y, z] of the artwork's center,
    // rotationY = which way it faces, placard = which side of the work its interactive
    // placard sits on: 'below' (default), 'right' or 'left' (as you face the work).
    // wallZ = how far behind the artwork the wall surface is (leave as is for these walls).
    slots: {
      'apse':   { position: [0, 2.85, -12.88], rotationY: 0,  maxWidth: 4.5, maxHeight: 3.3, placard: 'below', wallZ: -0.02, spot: 90, spotDistance: 3.6 },
      'left-1': { position: [-5.94, 2.6, -4.5], rotationY: 90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 },
      'left-2': { position: [-5.94, 2.6, 2.5],  rotationY: 90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 },
      'left-4': { position: [-5.94, 2.6, 16.5], rotationY: 90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 },
      'right-1': { position: [5.94, 2.6, -4.5], rotationY: -90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 },
      'right-2': { position: [5.94, 2.6, 16.5], rotationY: -90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 },
      'left-3': { position: [-5.94, 2.6, 9.5], rotationY: 90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 }, // near the entrance
    },
  };
  { // WHERE THE ROTUNDA OPENS: 'end' (one grand arch in the end wall, where the apse was; the default), 'side' (one grand arch in the right wall) or 'two' (the original pair of 3 m doors in the right wall).
    // Try them with ?gate=end, ?gate=side or ?gate=two in the page address.
    const q = new URLSearchParams(location.search).get('gate');
    ROOM.gate = q === 'side' || q === 'two' ? q : 'end';
    if (ROOM.gate === 'two') { ROOM.archWidth = 3.0; ROOM.archZ = [9.5, 2.5]; ROOM.archRise = 0; }
    ROOM.passZ = ROOM.archZ.slice();                 // where the passage meets the hall wall, as rotunda.js reads it
    if (ROOM.gate === 'end') { ROOM.endGate = true; ROOM.archZ = []; ROOM.passZ = [6];
      ROOM.zApseStart = -8.5; ROOM.windowZ = [16, 12, 8, 4, 0, -4];   // the hall is three artworks long plus a short bay before the arch for the exhibition statement (end wall at z = -8.5; skylights match)
    }   // (the right wall is then plain)
  }
  window.VALENCE_ROOM = ROOM; // lets other files (movement limits) read these
  if (ROOM.endGate) { // the right wall is plain, so it gets the same four slots as the left; the end-wall artwork moves onto it
    ROOM.slots['right-3'] = { position: [5.94, 2.6, 2.5], rotationY: -90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 };
    ROOM.slots['right-4'] = { position: [5.94, 2.6, 9.5], rotationY: -90, maxWidth: 3.4, maxHeight: 2.5, placard: 'below', wallZ: -0.06, spot: 55, spotDistance: 3.0 };
    ROOM.slots['apse'] = ROOM.slots['right-3'];
    // three artwork bays per wall (z = 16.5, 9.5, 2.5): the left works move up to fill them, and the fourth bay at the far end is gone
    ROOM.slots['left-3'].position[2] = 16.5; ROOM.slots['left-2'].position[2] = 9.5; ROOM.slots['left-1'].position[2] = 2.5;
    delete ROOM.slots['left-4']; delete ROOM.slots['right-1'];
  }
  ROOM.extensions = [];  // other files (like rotunda.js) add extra rooms here; each gets the room's group
  ROOM.floorMats = [];   // every polished floor material, so they all share the same reflection

  /* ---------- Colors ---------- */
  const COLORS = {
    glow: 0xffcf94,      // warm recessed light strips
    accent: 0x9fe3ff,    // the single "restrained futuristic" line of cool light
    bronze: 0x74552f,
    walnut: 0x5b3a23,
    sunlitSky: '#8fbbea',
  };

  /* ======================================================================
     TEXTURES — drawn in code so the project needs no image files.
     ====================================================================== */
  function seeded(seed) { // small repeatable random-number generator
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Draw something at a position AND at its wrapped copies so tiles repeat seamlessly.
  function wrapped(S, x, y, r, fn) {
    for (let dx = -S; dx <= S; dx += S) {
      for (let dy = -S; dy <= S; dy += S) {
        if (x + dx + r < 0 || x + dx - r > S || y + dy + r < 0 || y + dy - r > S) continue;
        fn(x + dx, y + dy);
      }
    }
  }

  /* Limestone. One tile = two 1 m courses of blocks: the upper course is one long block, the lower
     course is two shorter blocks (so the joints are staggered). Two pictures are drawn:
     the COLOUR and a matching HEIGHT map (pits, joints and strata) that gives the stone real relief. */
  const BLOCKS = (S) => [[0, 0, S, S / 2], [0, S / 2, S / 2, S / 2], [S / 2, S / 2, S / 2, S / 2]];

  function makeStoneCanvases() {
    const S = 2048, k = S / 1024;
    const col = document.createElement('canvas'), hgt = document.createElement('canvas');
    col.width = col.height = hgt.width = hgt.height = S;
    const g = col.getContext('2d'), h = hgt.getContext('2d'), rnd = seeded(11);
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, S, S);
    h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);

    // 1. every block gets its own tone, and a slight slope of light across it
    const tones = [[255, 246, 226, 0.16], [205, 178, 132, 0.12], [240, 228, 205, 0.13], [196, 168, 122, 0.10], [250, 238, 214, 0.12]];
    BLOCKS(S).forEach(([x, y, w, hh]) => {
      const t = tones[Math.floor(rnd() * tones.length)];
      g.fillStyle = `rgba(${t[0]},${t[1]},${t[2]},${t[3]})`; g.fillRect(x, y, w, hh);
      const lg = g.createLinearGradient(x, y, x + w * (rnd() - 0.3), y + hh);
      lg.addColorStop(0, 'rgba(255,250,236,.07)'); lg.addColorStop(1, 'rgba(150,120,80,.07)');
      g.fillStyle = lg; g.fillRect(x, y, w, hh);
    });
    // 2. cloudy mottling
    for (let i = 0; i < 420; i++) {
      const x = rnd() * S, y = rnd() * S, r = (22 + rnd() * 120) * k, warm = rnd() > 0.5;
      wrapped(S, x, y, r, (px, py) => {
        const gr = g.createRadialGradient(px, py, 0, px, py, r), c = warm ? '186,154,106' : '255,249,235';
        gr.addColorStop(0, `rgba(${c},${0.05 + rnd() * 0.06})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
    // 3. sedimentary strata — wavy bands, drawn in colour AND as faint ridges in the height map
    for (let i = 0; i < 90; i++) {
      const y0 = rnd() * S, amp = (2 + rnd() * 7) * k, ph = rnd() * 6.28, fr = (0.004 + rnd() * 0.012) / k;
      const a = 0.04 + rnd() * 0.08, lw = (1 + rnd() * 3.5) * k;
      for (const [ctx, style] of [[g, `rgba(160,132,90,${a})`], [h, `rgba(100,100,100,${a * 2.2})`]]) {
        ctx.beginPath();
        for (let x = 0; x <= S; x += 16) { const y = y0 + Math.sin(x * fr + ph) * amp; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.strokeStyle = style; ctx.lineWidth = lw; ctx.stroke();
      }
    }
    // 4. travertine pits: long, thin, horizontal hollows with a dark inside and a pale lip
    for (let i = 0; i < 1500; i++) {
      const x = rnd() * S, y = rnd() * S, len = (3 + rnd() * rnd() * 46) * k, th = (0.8 + rnd() * 2.2) * k;
      wrapped(S, x, y, len, (px, py) => {
        g.fillStyle = `rgba(112,88,58,${0.09 + rnd() * 0.12})`;
        g.beginPath(); g.ellipse(px, py, len, th, 0, 0, 6.28); g.fill();
        g.fillStyle = 'rgba(255,252,240,.2)';
        g.beginPath(); g.ellipse(px, py - th * 1.3, len * 0.9, th * 0.5, 0, 0, 6.28); g.fill();
        h.fillStyle = 'rgba(30,30,30,.55)';
        h.beginPath(); h.ellipse(px, py, len, th * 1.2, 0, 0, 6.28); h.fill();
      });
    }
    // 5. fine grain
    for (let i = 0; i < 26000; i++) {
      const x = rnd() * S, y = rnd() * S, r = (0.5 + rnd() * 1.3) * k, dark = rnd() > 0.38;
      g.fillStyle = dark ? 'rgba(118,94,60,.09)' : 'rgba(255,255,250,.2)';
      g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill();
      h.fillStyle = dark ? 'rgba(70,70,70,.3)' : 'rgba(170,170,170,.2)';
      h.beginPath(); h.arc(x, y, r, 0, 6.28); h.fill();
    }
    // 6. joints between blocks: a dark groove, a pale chipped edge, and a deep line in the height map
    function joint(x1, y1, x2, y2) {
      const along = (ctx, style, w, o) => { ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1 + o, y1 + o); ctx.lineTo(x2 + o, y2 + o); ctx.stroke(); };
      along(h, 'rgba(60,60,60,.5)', 14 * k, 0);
      along(h, 'rgba(10,10,10,.95)', 5 * k, 0);
      along(g, 'rgba(110,88,58,.45)', 4.5 * k, 0);
      along(g, 'rgba(255,250,236,.38)', 2.4 * k, 3.5 * k);
    }
    joint(0, 1, S, 1); joint(0, S / 2, S, S / 2);
    joint(1, 0, 1, S / 2); joint(S / 2, S / 2, S / 2, S);
    return { color: col, height: hgt };
  }

  /* Polished dark stone floor: four slabs per tile, each a different shade, with fine pale veining and
     crystal flecks. A second picture says where the polish is a little duller, which softens the
     reflection in patches (like real honed stone) instead of a perfect mirror. */
  function makeFloorCanvases() {
    const S = 2048, k = S / 1024;
    const col = document.createElement('canvas'), pol = document.createElement('canvas');
    col.width = col.height = pol.width = pol.height = S;
    const g = col.getContext('2d'), p = pol.getContext('2d'), rnd = seeded(23);
    g.fillStyle = '#3d3630'; g.fillRect(0, 0, S, S);
    [[0, 0], [S / 2, 0], [0, S / 2], [S / 2, S / 2]].forEach(([x, y]) => {
      const warm = rnd() > 0.5;
      g.fillStyle = warm ? `rgba(120,92,64,${0.05 + rnd() * 0.06})` : `rgba(10,9,8,${0.08 + rnd() * 0.1})`;
      g.fillRect(x, y, S / 2, S / 2);
    });
    for (let i = 0; i < 360; i++) {
      const x = rnd() * S, y = rnd() * S, r = (30 + rnd() * 150) * k, dark = rnd() > 0.5;
      wrapped(S, x, y, r, (px, py) => {
        const gr = g.createRadialGradient(px, py, 0, px, py, r), c = dark ? '14,11,9' : '118,98,76';
        gr.addColorStop(0, `rgba(${c},${0.05 + rnd() * 0.06})`); gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
    // veins: a main wandering line with thin branches
    function vein(x0, y0, a, steps, w, alpha, depth) {
      let x = x0, y = y0;
      g.beginPath(); g.moveTo(x, y);
      const pts = [];
      for (let i = 0; i < steps; i++) {
        a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * 22 * k; y += Math.sin(a) * 22 * k;
        g.lineTo(x, y); pts.push([x, y, a]);
      }
      g.strokeStyle = `rgba(214,194,164,${alpha})`; g.lineWidth = w; g.stroke();
      if (depth < 2) pts.forEach(([px, py, pa], i) => { if (i % 4 === 2 && rnd() > 0.35) vein(px, py, pa + (rnd() > 0.5 ? 1 : -1) * (0.5 + rnd() * 0.7), 5 + Math.floor(rnd() * 8), w * 0.55, alpha * 0.8, depth + 1); });
    }
    for (let i = 0; i < 26; i++) vein(rnd() * S, rnd() * S, rnd() * 6.28, 16 + Math.floor(rnd() * 14), (1 + rnd() * 1.8) * k, 0.05 + rnd() * 0.07, 0);
    for (let i = 0; i < 9000; i++) { // crystal flecks
      const x = rnd() * S, y = rnd() * S;
      g.fillStyle = rnd() > 0.5 ? `rgba(230,214,190,${0.05 + rnd() * 0.12})` : `rgba(8,7,6,${0.1 + rnd() * 0.15})`;
      g.fillRect(x, y, (0.6 + rnd() * 1.4) * k, (0.6 + rnd() * 1.2) * k);
    }
    // slab joints: thin dark groove with a faint warm edge
    for (const q of [0, S / 2]) {
      g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(q - 1.6 * k, 0, 3.2 * k, S); g.fillRect(0, q - 1.6 * k, S, 3.2 * k);
      g.fillStyle = 'rgba(255,225,185,.08)'; g.fillRect(q + 2 * k, 0, k, S); g.fillRect(0, q + 2 * k, S, k);
    }
    // polish map: mid-grey base, soft duller clouds, and tiny scuffs
    p.fillStyle = '#f1f1f1'; p.fillRect(0, 0, S, S);
    for (let i = 0; i < 220; i++) {
      const x = rnd() * S, y = rnd() * S, r = (40 + rnd() * 170) * k;
      wrapped(S, x, y, r, (px, py) => {
        const gr = p.createRadialGradient(px, py, 0, px, py, r);
        gr.addColorStop(0, `rgba(120,120,120,${0.1 + rnd() * 0.16})`); gr.addColorStop(1, 'rgba(128,128,128,0)');
        p.fillStyle = gr; p.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 500; i++) {
      const x = rnd() * S, y = rnd() * S, a = rnd() * 3.14, l = (8 + rnd() * 40) * k;
      p.strokeStyle = 'rgba(110,110,110,.25)'; p.lineWidth = k; p.beginPath(); p.moveTo(x, y); p.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); p.stroke();
    }
    return { color: col, polish: pol };
  }

  function makeWoodCanvas() {
    const W = 512, H = 128, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d'), rnd = seeded(5);
    g.fillStyle = '#5f3d25'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      const y = rnd() * H;
      g.strokeStyle = rnd() > 0.5 ? `rgba(30,15,6,${0.08 + rnd() * 0.15})` : `rgba(150,100,60,${0.06 + rnd() * 0.1})`;
      g.lineWidth = 0.6 + rnd() * 2;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 2.5);
      g.stroke();
    }
    return c;
  }

  /* The rose window in the end wall: painted here in code (nothing is downloaded).
     Three looks are built in. Add ?glass=amber, ?glass=clear or ?glass=jewel to the page address to try each;
     `roseGlass` at the top of this file picks the one visitors see. To retune a look, edit its entry below. */
  const ROSE_STYLES = {
    // warm stained glass: honey, copper, smoky bronze and olive, in dark bronze leading
    amber: { stone: '#2a2016', lead: '#1c130b', fieldBase: '#6d4a22', fieldLine: 'rgba(255,208,140,0.42)', glow: 0.24, gain: 1.25, grain: 0.5,
      colors: { ruby: ['#8a3a12', '#e08a3a'], blue: ['#4a3012', '#bf9650'], amber: ['#c98314', '#ffd47a'], green: ['#665f1e', '#c9bb5e'], violet: ['#4a2d1a', '#b07c4e'], magenta: ['#8c4c34', '#f0b08a'] } },
    // a plain window: pale limestone tracery with the openings cut through it, daylight beyond, diamond leading
    clear: { plate: true, stone: '#cdbfa5', stoneDark: '#b2a387', lead: '#4a3826', leadLine: 'rgba(104,80,50,0.5)', gain: 1.1, grain: 0.35,
      skyTop: '#b3cff0', skyMid: '#e1ecf7', skyLow: '#fff3dc' },
    // the first look: jewel colours
    jewel: { stone: '#231b26', lead: '#120e17', fieldBase: '#6b1b74', fieldLine: 'rgba(255,140,220,0.55)', glow: 0.30, gain: 1.3, grain: 0.4,
      colors: { ruby: ['#b8132b', '#ff5a48'], blue: ['#1a3cb4', '#5a8dff'], amber: ['#d9921a', '#ffe38f'], green: ['#12804a', '#6fe6a0'], violet: ['#5b2590', '#c68aff'], magenta: ['#8e1a66', '#ff78bd'] } },
  };
  const ROSE_GEOM = { NP: 16, NM: 24, r1: 168, r2: 338, medR: 424, medOpen: 47, cloverR: 116, cloverOpen: 21, hubOpen: 60 }; // sizes in texture pixels (the texture is 1024 wide)
  function makeRoseTexture(P) {
    const S = 1024, M = S / 2, TAU = Math.PI * 2, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'), STONE = P.stone, LEAD = P.lead, { NP, NM, r1, r2, medR, medOpen, cloverR, cloverOpen, hubOpen } = ROSE_GEOM;
    let sd = 20260; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
    const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); return 'rgb(' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.min(255, v * f) | 0).join(',') + ')'; };
    // each piece of glass is a little lighter or darker than its neighbours, as real glass is
    const glass = (name, x, y, r) => { const f = 0.88 + rnd() * 0.24, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, shade(P.colors[name][1], f)); gr.addColorStop(1, shade(P.colors[name][0], f)); return gr; };
    const at = (r, a) => [M + r * Math.cos(a), M + r * Math.sin(a)];
    const disc = (x, y, r, fill, line = 5) => {
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill();
      if (line) { g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 5; g.lineWidth = line; g.strokeStyle = LEAD; g.stroke(); g.restore(); }
    };
    const ring = (r, w, col = STONE) => { g.beginPath(); g.arc(M, M, r, 0, TAU); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    // soft mottling over everything, so nothing looks flat or vector-clean
    const grain = alpha => {
      const n = document.createElement('canvas'); n.width = n.height = S; const ng = n.getContext('2d');
      ng.fillStyle = '#808080'; ng.fillRect(0, 0, S, S); ng.imageSmoothingEnabled = true; ng.imageSmoothingQuality = 'high';
      [[6, 0.5], [18, 0.4], [64, 0.35], [256, 0.22]].forEach(([cells, a]) => {
        const t = document.createElement('canvas'); t.width = t.height = cells; const tg = t.getContext('2d'), id = tg.createImageData(cells, cells);
        for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (rnd() - 0.5) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
        tg.putImageData(id, 0, 0); ng.globalAlpha = a; ng.drawImage(t, 0, 0, S, S);
      });
      g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = alpha; g.drawImage(n, 0, 0); g.restore();
    };

    if (P.plate) {
      // a limestone plate with the openings cut through it, and daylight in the openings
      disc(M, M, M - 2, STONE, 0);
      const openings = () => { // outline of every opening, added to the current path
        g.beginPath();
        for (let k = 0; k < NP; k++) { // sixteen long petals
          const a = (k + 0.5) * TAU / NP - Math.PI / 2;
          g.save(); g.translate(M, M); g.rotate(a);
          g.moveTo(r1, 0); g.bezierCurveTo(r1 + 40, -62, r2 - 60, -62, r2, 0); g.bezierCurveTo(r2 - 60, 62, r1 + 40, 62, r1, 0); g.closePath(); g.restore();
        }
        for (let k = 0; k < NM; k++) { const [x, y] = at(medR, k * TAU / NM - Math.PI / 2); g.moveTo(x + medOpen, y); g.arc(x, y, medOpen, 0, TAU); } // twenty-four round openings
        for (let k = 0; k < NP; k++) { const [x, y] = at(cloverR, (k + 0.5) * TAU / NP - Math.PI / 2); g.moveTo(x + cloverOpen, y); g.arc(x, y, cloverOpen, 0, TAU); } // sixteen small round ones
        g.moveTo(M + hubOpen, M); g.arc(M, M, hubOpen, 0, TAU); // the middle
      };
      // bands of the tracery: slightly darker stone along the spokes and rings
      g.save(); g.translate(M, M);
      for (let k = 0; k < NP; k++) { g.rotate(TAU / NP); g.fillStyle = P.stoneDark; g.fillRect(70, -6, M - 78, 12); }
      g.restore();
      ring(r1 - 4, 12, P.stoneDark); ring(r2 + 4, 14, P.stoneDark); ring(M - 12, 24, P.stoneDark);
      g.save(); openings(); g.clip();
      const sky = g.createLinearGradient(0, M - 420, 0, M + 420);
      sky.addColorStop(0, P.skyTop); sky.addColorStop(0.55, P.skyMid); sky.addColorStop(1, P.skyLow);
      g.fillStyle = sky; g.fillRect(0, 0, S, S);
      g.strokeStyle = P.leadLine; g.lineWidth = 2.2; // diamond-shaped panes held in thin lead
      for (let i = -S; i < 2 * S; i += 30) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S * 0.62, S); g.moveTo(i + S * 0.62, 0); g.lineTo(i, S); g.stroke(); }
      g.restore();
      openings(); g.lineWidth = 7; g.strokeStyle = 'rgba(70,52,34,0.78)'; g.stroke(); // the dark edge where glass meets stone
      grain(P.grain);
    } else {
      // stained glass: lattice glass between the shapes, coloured glass in the shapes, stone tracery over it
      disc(M, M, M - 2, STONE, 0);
      g.save(); g.beginPath(); g.arc(M, M, M - 14, 0, TAU); g.clip();
      g.fillStyle = P.fieldBase; g.fillRect(0, 0, S, S);
      g.strokeStyle = P.fieldLine; g.lineWidth = 2;
      for (let i = -S; i < 2 * S; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.moveTo(i, S); g.lineTo(i + S, 0); g.stroke(); }
      g.restore();
      const kinds = ['blue', 'ruby'];
      for (let k = 0; k < NP; k++) { // sixteen long petals (lancets) between the spokes
        const a = (k + 0.5) * TAU / NP - Math.PI / 2;
        g.save(); g.translate(M, M); g.rotate(a);
        g.beginPath(); g.moveTo(r1, 0); g.bezierCurveTo(r1 + 40, -62, r2 - 60, -62, r2, 0); g.bezierCurveTo(r2 - 60, 62, r1 + 40, 62, r1, 0); g.closePath();
        g.fillStyle = glass(kinds[k % 2], (r1 + r2) / 2, 0, 130); g.fill(); g.save(); g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 5; g.lineWidth = 6; g.strokeStyle = LEAD; g.stroke(); g.restore();
        g.clip();
        g.beginPath(); g.moveTo(r1, 0); g.lineTo(r2, 0); g.lineWidth = 3; g.strokeStyle = LEAD; g.stroke();
        [[0.30, 'amber', 15], [0.50, 'green', 17], [0.72, 'amber', 14]].forEach(([t, c, rr]) => {
          const x = r1 + (r2 - r1) * t; disc(x, 0, rr + 7, STONE, 0); disc(x, 0, rr, glass(c, x, 0, rr), 3);
          for (let j = 0; j < 4; j++) { const q = j * Math.PI / 2 + Math.PI / 4; disc(x + 30 * Math.cos(q), 30 * Math.sin(q), 6, glass(k % 2 ? 'amber' : 'magenta', 0, 0, 6), 2); }
        });
        g.restore();
      }
      for (let k = 0; k < NP; k++) { // inner ring: sixteen small clover shapes
        const a = (k + 0.5) * TAU / NP - Math.PI / 2, [cx0, cy0] = at(116, a), col = k % 2 ? 'amber' : 'ruby';
        for (let j = 0; j < 3; j++) { const q = a + j * TAU / 3 + Math.PI / 2; disc(cx0 + 17 * Math.cos(q), cy0 + 17 * Math.sin(q), 21, glass(col, cx0, cy0, 36), 4); }
        disc(cx0, cy0, 10, glass('green', cx0, cy0, 10), 3);
      }
      for (let k = 0; k < NM; k++) { // outer ring: twenty-four round medallions, each with a little six-lobed frame
        const a = k * TAU / NM - Math.PI / 2, [x, y] = at(medR, a), c1 = ['blue', 'ruby', 'amber', 'green'][k % 4], c2 = ['amber', 'green', 'ruby', 'blue'][k % 4];
        disc(x, y, 64, STONE, 0);
        for (let j = 0; j < 6; j++) { const q = j * TAU / 6 + a; disc(x + 50 * Math.cos(q), y + 50 * Math.sin(q), 17, glass(c2, x, y, 20), 4); }
        disc(x, y, 46, glass(c1, x, y, 46), 5);
        disc(x, y, 26, glass(c2, x, y, 26), 4);
        disc(x, y, 9, glass('amber', x, y, 9), 3);
      }
      g.save(); g.translate(M, M); // stone tracery: spokes and rings
      for (let k = 0; k < NP; k++) { g.rotate(TAU / NP); g.fillStyle = STONE; g.fillRect(70, -7, M - 78, 14); g.fillStyle = 'rgba(255,230,190,0.16)'; g.fillRect(70, -7, M - 78, 3); }
      g.restore();
      ring(r1 - 4, 14); ring(r2 + 4, 16); ring(M - 12, 26); ring(496, 6, 'rgba(255,230,190,0.28)');
      disc(M, M, 76, STONE, 0); // the centre
      disc(M, M, 62, glass('amber', M, M, 62), 6);
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8, [x, y] = at(38, a); disc(x, y, 14, glass(k % 2 ? 'ruby' : 'blue', x, y, 14), 3); }
      disc(M, M, 16, glass('amber', M, M, 16), 3);
      grain(P.grain);
      g.save(); g.globalCompositeOperation = 'lighter'; // a soft glow so it reads as light coming through
      const gl = g.createRadialGradient(M, M, 0, M, M, M); gl.addColorStop(0, 'rgba(255,225,170,' + P.glow + ')'); gl.addColorStop(0.6, 'rgba(255,200,140,' + (P.glow * 0.27) + ')'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl; g.fillRect(0, 0, S, S); g.restore();
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
  }

  // A ribbon with thickness, laid along a path. Each sample gives the two edges of the ribbon (A and B) and how far each
  // edge is pushed out toward the viewer (dA, dB), so a ribbon can follow a curved surface. Used for tracery and dome ribs.
  function bandMesh(strips, material) { // `strips` = one list of samples, or a list of such lists (many ribbons in one mesh = fewer draw calls)
    if (strips.length && !Array.isArray(strips[0])) strips = [strips];
    const pos = [], uv = [], idx = [];
    let base = 0;
    strips.forEach(samples => {
      let run = 0;
      samples.forEach((s, i) => {
        if (i) run += s.A.distanceTo(samples[i - 1].A);
        const A2 = s.A.clone().add(s.dA), B2 = s.B.clone().add(s.dB), w = s.A.distanceTo(s.B);
        [A2, B2, s.A, A2, s.B, B2].forEach((v, k) => { pos.push(v.x, v.y, v.z); uv.push(run, [0, w, 0, 0, w, 0][k]); });
      });
      for (let i = 0; i < samples.length - 1; i++) {
        const p = base + i * 6, q = p + 6;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
        idx.push(p + 2, q + 2, p + 3, p + 3, q + 2, q + 3);
        idx.push(p + 4, q + 4, p + 5, p + 5, q + 4, q + 5);
      }
      base += samples.length * 6;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true; m.userData.noMirror = true;
    return m;
  }

  function makeSkyTexture() {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#6aa2e0'); gr.addColorStop(0.5, '#b9d6f1'); gr.addColorStop(1, '#6aa2e0'); // same above and below the horizon, so the floor reflects blue sky
    g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // Soft rectangular glow (used as the warm halo behind each artwork)
  function makeHaloTexture() {
    const S = 512, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.shadowColor = 'rgba(255,196,120,1)'; g.shadowBlur = 90;
    g.fillStyle = 'rgba(255,196,120,1)';
    g.fillRect(S * 0.28, S * 0.28, S * 0.44, S * 0.44);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // Night-time backlight: a tight bright rim hugging the frame, fading softly into the wall (as if the work floats on a light box)
  function makeBacklightTexture() {
    const S = 512, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d'), a = S * 0.17, b = S * 0.66;
    g.fillStyle = 'rgba(255,190,115,1)';
    g.shadowColor = 'rgba(255,170,90,0.9)'; g.shadowBlur = 70; g.fillRect(a, a, b, b);   // wide soft falloff
    g.shadowColor = 'rgba(255,214,150,1)'; g.shadowBlur = 16; g.fillRect(a, a, b, b);    // tight bright rim
    g.shadowBlur = 16; g.fillRect(a, a, b, b);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  /* ---------- Reusable texture / material helpers ---------- */
  const stoneC = makeStoneCanvases(), floorC = makeFloorCanvases();
  const base = {
    stone: new THREE.CanvasTexture(stoneC.color),
    stoneHeight: new THREE.CanvasTexture(stoneC.height),
    floor: new THREE.CanvasTexture(floorC.color),
    floorPolish: new THREE.CanvasTexture(floorC.polish),
    wood: new THREE.CanvasTexture(makeWoodCanvas()),
  };
  for (const k in base) {
    base[k].wrapS = base[k].wrapT = THREE.RepeatWrapping;
    base[k].anisotropy = 8;
  }
  base.stone.colorSpace = base.floor.colorSpace = base.wood.colorSpace = THREE.SRGBColorSpace;

  // Texture "cards" repeat per meter: repeat 0.5 means one picture every 2 m.
  function tiled(key, rx, ry) {
    const t = base[key].clone();
    t.needsUpdate = true;
    t.repeat.set(rx, ry);
    return t;
  }
  // The polished floor material (the hall and the rotunda share this recipe)
  function makeFloorMat() {
    const m = new THREE.MeshStandardMaterial({
      map: tiled('floor', 0.25, 0.25), color: 0xffffff,
      roughnessMap: tiled('floorPolish', 0.25, 0.25), alphaMap: tiled('floorPolish', 0.25, 0.25),
      roughness: 0.2, metalness: 0.15, envMapIntensity: 0.55,
    });
    m.transparent = true; m.opacity = 1; // reflection strength comes from the polish map (about 0.9 on average)
    ROOM.floorMats.push(m);
    return m;
  }
  /* The floor's mirrored copy is fully lit by default. Add ?mirror=cheap to draw it with plain unlit materials instead: it looks almost the same
     (a touch flatter) and is noticeably cheaper on the computer, since lit stone with a dozen spotlights on it costs a lot. */
  const CHEAP_MIRROR = new URLSearchParams(location.search).get('mirror') === 'cheap';
  const mirrorMatCache = new Map();
  function cheapMirrorMat(m) {
    if (Array.isArray(m)) return m.map(cheapMirrorMat);
    if (!m.isMeshStandardMaterial) return m;
    let c = mirrorMatCache.get(m);
    if (!c) {
      c = new THREE.MeshBasicMaterial({ map: m.map || null, color: m.color ? m.color.clone().multiplyScalar(0.72) : 0xffffff, side: m.side, transparent: m.transparent, opacity: m.opacity,
        alphaMap: m.alphaMap || null, alphaTest: m.alphaTest, vertexColors: m.vertexColors, toneMapped: m.toneMapped });
      if (m.emissive && m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) c.color.add(m.emissive.clone().multiplyScalar(m.emissiveIntensity * 0.5));
      mirrorMatCache.set(m, c);
    }
    return c;
  }
  /* Cove lighting. Add ?cove=off to the page address to hide it (handy for comparing). */
  const COVE_ON = new URLSearchParams(location.search).get('cove') !== 'off';
  const COVE_WASH = Math.max(0, parseFloat(new URLSearchParams(location.search).get('wash')) || 1); // strength of the light on the wall (?wash=0.6 for softer)
  // A soft fade of warm light, brightest at the top edge and dying away downward: it is laid over a wall just
  // below a light strip so the stone looks lit by it. It adds light on top of what is behind it (no real lights needed).
  function washMat(opacity = 0.5, color = COLORS.glow) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
    [[0, 1], [0.08, 0.62], [0.22, 0.3], [0.45, 0.1], [0.75, 0.025], [1, 0]].forEach(([t, a]) => grad.addColorStop(t, 'rgba(255,255,255,' + a + ')'));
    g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const wm = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    return wm;
  }
  function stoneMat(rx = 0.5, ry = 0.5, extra = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({
      map: tiled('stone', rx, ry), bumpMap: tiled('stoneHeight', rx, ry), bumpScale: 1.3,
      roughness: 0.93, metalness: 0,
    }, extra));
  }
  const bronzeMat = () => new THREE.MeshStandardMaterial({ color: COLORS.bronze, metalness: 1, roughness: 0.34 });
  const glowMat = (color = COLORS.glow) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); return m; };
  const darkMat = (c = 0x1b1511) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });

  // Boxes come with a 0–1 texture mapping; this re-maps them to real meters so stone joints stay true.
  function metricUV(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
      if (ny >= nx && ny >= nz) uv.setXY(i, p.getX(i), p.getZ(i));
      else if (nx >= nz) uv.setXY(i, p.getZ(i), p.getY(i));
      else uv.setXY(i, p.getX(i), p.getY(i));
    }
    return geo;
  }

  function mesh(geo, mat, x = 0, y = 0, z = 0, opts = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.cast) m.castShadow = true;
    if (opts.receive !== false) m.receiveShadow = true;
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotX) m.rotation.x = opts.rotX;
    return m;
  }
  function stoneBox(w, h, d, x, y, z, opts = {}) {
    return mesh(metricUV(new THREE.BoxGeometry(w, h, d)), stoneMat(0.5, 0.5), x, y, z, opts);
  }
  function glowBox(w, h, d, x, y, z, color) {
    return mesh(new THREE.BoxGeometry(w, h, d), glowMat(color), x, y, z, { receive: false });
  }

  /* ======================================================================
     SHAPES — arches and outlines
     ====================================================================== */
  // An arched opening: straight sides, round top. cx = center, bottom = floor.
  /* A pointed (lancet) arch: two arcs meeting at a point. r = half the width, R = the arcs' radius
     (a bit larger than the width gives a tall, slender point), spring = height where the curves start. */
  function lancetPath(path, cx, r, R, spring, bottom = 0) {
    const off = R - r, rise = Math.sqrt(R * R - off * off), a = Math.atan2(rise, off);
    path.moveTo(cx - r, bottom);
    path.lineTo(cx + r, bottom);
    path.lineTo(cx + r, spring);
    path.absarc(cx - off, spring, R, 0, a, false);
    path.absarc(cx + off, spring, R, Math.PI - a, Math.PI, false);
    path.lineTo(cx - r, bottom);
    return path;
  }
  function lancetSpring(a) { const r = a.w / 2, R = a.w * 1.1, off = R - r; return a.h - Math.sqrt(R * R - off * off); }

  function archPath(path, cx, width, height, bottom = 0, arch) {
    if (arch && arch.pointed) { // the trim passes a grown width/height; the arcs stay concentric with the opening
      const r0 = arch.w / 2, R0 = arch.w * 1.1, grow = (width - arch.w) / 2;
      return lancetPath(path, cx, r0 + grow, R0 + grow, lancetSpring(arch), bottom);
    }
    if (arch && arch.rise && arch.rise < arch.w / 2) { // a wide, shallow arch: straight sides and a flatter curve (the trim passes a grown width/height; the curve stays concentric)
      const hw0 = arch.w / 2, Rr0 = (hw0 * hw0 + arch.rise * arch.rise) / (2 * arch.rise);
      const grow = (width - arch.w) / 2, hw = hw0 + grow, Rr = Rr0 + grow, c0 = arch.h - Rr0;   // centre height of the curve
      const ys = c0 + Math.sqrt(Rr * Rr - hw * hw), a = Math.atan2(ys - c0, hw);
      path.moveTo(cx - hw, bottom); path.lineTo(cx + hw, bottom); path.lineTo(cx + hw, ys);
      path.absarc(cx, c0, Rr, a, Math.PI - a, false); path.lineTo(cx - hw, bottom);
      return path;
    }
    const r = width / 2;
    path.moveTo(cx - r, bottom);
    path.lineTo(cx + r, bottom);
    path.lineTo(cx + r, height - r);
    path.absarc(cx, height - r, r, 0, Math.PI, false);
    path.lineTo(cx - r, bottom);
    return path;
  }

  /* A solid wall of a given length, with optional arched openings.
     Built in a flat local frame, then rotated into place:
       local +Z = the face you see from inside the room; thickness goes backward. */
  function solidWall(length, arches, material, bite) { // `bite` = { y, r }: a round window whose lower part cuts into the wall's top edge
    const s = new THREE.Shape();
    // The wall extends 0.3 m below the floor so arched openings never touch its edge.
    s.moveTo(-length / 2, -0.3); s.lineTo(length / 2, -0.3);
    s.lineTo(length / 2, ROOM.height);
    if (bite) { const x0 = Math.sqrt(bite.r * bite.r - (ROOM.height - bite.y) ** 2), t1 = Math.atan2(ROOM.height - bite.y, x0);
      s.lineTo(x0, ROOM.height); s.absarc(0, bite.y, bite.r, t1, Math.PI - t1, true); s.lineTo(-x0, ROOM.height); }
    s.lineTo(-length / 2, ROOM.height); s.lineTo(-length / 2, -0.3);
    (arches || []).forEach(a => s.holes.push(archPath(new THREE.Path(), a.cx, a.w, a.h, a.bottom || 0, a)));   // (a.bottom: open the doorway right down below the floor, so no strip of wall is left lying in it)
    const geo = new THREE.ExtrudeGeometry(s, { depth: ROOM.wallDepth, bevelEnabled: false, curveSegments: 40 });
    geo.translate(0, 0, -ROOM.wallDepth);
    return mesh(geo, material, 0, 0, 0, { cast: true });
  }

  // A glowing "next room" seen through an arch: dim walls, warm light at the far end.
  function chamber(group, a, glowColor, depth = 5) {
    const w = a.w + 1.4, h = ROOM.height - 0.8, d = depth;
    const box = mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: 0x2e251e, roughness: 0.92, side: THREE.BackSide }),
      a.cx, h / 2, -ROOM.wallDepth - d / 2, { receive: true });
    group.add(box);
    // Far wall glows, so the opening reads as a lit space beyond
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, glowColor[0]); gr.addColorStop(1, glowColor[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const far = mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
      a.cx, h / 2, -ROOM.wallDepth - d + 0.02, { rotY: 0, receive: false });
    far.rotation.y = 0; // faces +Z, i.e. back toward the opening
    group.add(far);
    const light = new THREE.PointLight(0xffc98a, 14, 10, 2);
    light.position.set(a.cx, 3.4, -ROOM.wallDepth - 1.8);
    group.add(light);
  }

  // Bronze frame hugging the edge of an arch, standing slightly proud of the wall.
  function archTrim(a) {
    if (a.horseshoe && a.rise && a.rise < a.w / 2) { // a frame with no bar along the floor: just the two legs and the curve, standing on the floor
      const hw0 = a.w / 2, Rr0 = (hw0 * hw0 + a.rise * a.rise) / (2 * a.rise), c0 = a.h - Rr0;
      const edge = (grow, ccw) => { const hw = hw0 + grow, Rr = Rr0 + grow, ys = c0 + Math.sqrt(Rr * Rr - hw * hw), al = Math.atan2(ys - c0, hw), pts = [[a.cx + hw, 0], [a.cx + hw, ys]];
        for (let i = 1; i < 40; i++) { const t = al + (Math.PI - 2 * al) * i / 40; pts.push([a.cx + Rr * Math.cos(t), c0 + Rr * Math.sin(t)]); }
        pts.push([a.cx - hw, ys], [a.cx - hw, 0]); return pts; };
      const out = edge(0.15), inn = edge(0).reverse(), sh = new THREE.Shape();
      out.forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); inn.forEach(q => sh.lineTo(q[0], q[1])); sh.lineTo(out[0][0], out[0][1]);
      return mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false }), bronzeMat(), 0, 0.001, 0, { cast: true });
    }
    const s = new THREE.Shape();
    archPath(s, a.cx, a.w + 0.3, a.h + 0.15, -0.2, a);
    s.holes.push(archPath(new THREE.Path(), a.cx, a.w, a.h, 0, a));
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 40 });
    return mesh(geo, bronzeMat(), 0, 0.001, 0, { cast: true });
  }


  /* ENTRANCE DOOR
     Double walnut doors in the round arch of the entrance wall (the arch helpers also support a pointed top: set pointed: true): a panelled slab, raised frames
     around each panel, slim bronze pulls and small bronze studs. It is closed and purely visual. */
  function makeEntranceDoor(a) {
    const g = new THREE.Group();
    const r = a.w / 2, R = a.pointed ? a.w * 1.1 : r, off = R - r, spring = a.pointed ? lancetSpring(a) : a.h - r;
    const edgeX = y => y <= spring ? r : Math.sqrt(Math.max(0, R * R - (y - spring) * (y - spring))) - off; // half-width of the opening at height y (works for round and pointed tops)
    const z0 = -ROOM.wallDepth + 0.14;                      // the door sits back inside the wall's thickness
    const wood = (tint, rep) => { const t = tiled('wood', rep, rep); return new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.55, metalness: 0.05 }); };
    const slabMat = wood(0xc09672, 1), frameMat = wood(0xd9ad82, 1), panelMat = wood(0xa07a58, 1);
    // slab: the full opening, slightly smaller
    const slabShape = a.pointed ? lancetPath(new THREE.Shape(), 0, r - 0.01, R - 0.01, spring, 0.02) : archPath(new THREE.Shape(), 0, a.w - 0.02, a.h - 0.01, 0.02);
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(slabShape, { depth: 0.1, bevelEnabled: false, curveSegments: 40 }), slabMat);
    slab.position.z = z0 - 0.1; slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    // centre seam between the two leaves
    g.add(mesh(new THREE.BoxGeometry(0.03, a.h - 0.1, 0.03), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1 }), 0, (a.h - 0.1) / 2 + 0.02, z0 + 0.012, { receive: false }));
    // grid of panels (4 columns, up to 5 rows); upper rows are trimmed to fit under the point
    const cols = [-r + 0.2, -r / 2, -0.06, 0.06, r / 2, r - 0.2], rows = [0.35, 1.45, 2.55, 3.65, 4.6, 5.4];
    const fw = 0.055, fz = 0.03, gap = 0.04;
    const box = (w, h, d, x, y, z, mat) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, { cast: true }); g.add(m); return m; };
    const colPairs = [[cols[0], cols[1]], [cols[1], cols[2]], [cols[3], cols[4]], [cols[4], cols[5]]];
    colPairs.forEach(([xa, xb]) => {
      const x0 = Math.min(xa, xb) + (xa < xb ? gap : gap), x1 = Math.max(xa, xb) - gap, xm = (x0 + x1) / 2, w = x1 - x0;
      const xo = Math.max(Math.abs(x0), Math.abs(x1));
      for (let i = 0; i < rows.length - 1; i++) {
        const y0 = rows[i] + gap;
        let y1 = rows[i + 1] - gap;
        // keep the panel's top corners inside the arch (with a margin for the frame)
        let guard = 0; while (y1 > y0 + 0.35 && edgeX(y1) < xo + 0.2 && guard++ < 60) y1 -= 0.03;
        if (y1 - y0 < 0.45 || edgeX(y1) < xo + 0.2) continue;
        const h = y1 - y0, ym = (y0 + y1) / 2;
        box(w, h, 0.012, xm, ym, z0 + 0.006, panelMat).castShadow = false;                         // recessed-looking centre
        box(w, fw, fz, xm, y0 + fw / 2, z0 + fz / 2, frameMat);                                     // bottom
        box(w, fw, fz, xm, y1 - fw / 2, z0 + fz / 2, frameMat);                                     // top
        box(fw, h, fz, x0 + fw / 2, ym, z0 + fz / 2, frameMat);                                     // left
        box(fw, h, fz, x1 - fw / 2, ym, z0 + fz / 2, frameMat);                                     // right
      }
    });
    // bronze: slim vertical pulls beside the seam, and small studs at the crossings of the frame
    const bronze = bronzeMat();
    [-1, 1].forEach(sd => {
      box(0.035, 0.9, 0.04, sd * 0.2, 1.35, z0 + 0.075, bronze);
      box(0.05, 0.05, 0.06, sd * 0.2, 1.85, z0 + 0.05, bronze); box(0.05, 0.05, 0.06, sd * 0.2, 0.85, z0 + 0.05, bronze);
    });
    [cols[0], cols[1], cols[4], cols[5]].forEach(x => [rows[1], rows[2], rows[3]].forEach(y => {
      const st = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12), bronze, x, y, z0 + 0.035, { cast: true }); st.rotation.x = Math.PI / 2; g.add(st);
    }));
    // a stone threshold and a soft light so the door reads from across the hall
    g.add(mesh(new THREE.BoxGeometry(a.w + 0.3, 0.05, ROOM.wallDepth + 0.2), new THREE.MeshStandardMaterial({ color: 0x2b2118, roughness: 0.6, metalness: 0.4 }), 0, 0.025, -ROOM.wallDepth / 2 + 0.1, { cast: false }));
    const wash = new THREE.PointLight(0xffc98a, 14, 9, 2); wash.position.set(0, 3.2, 2.2); g.add(wash);
    return g;
  }

  /* ======================================================================
     THE COMPONENT: builds the whole room
     ====================================================================== */

  /* OLIVE TREES
     A gnarled trunk (a tube bent along a curve) plus a canopy of a few hundred small silver-green leaf
     clusters, all in one "instanced" mesh so it stays cheap to draw. Each tree is a stone planter. */
  function makeOliveTree(seed, scale) {
    const rnd = seeded(seed);
    const g = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.97, metalness: 0 });
    // planter: stone drum, dark soil, bronze rim
    g.add(mesh(metricUV(new THREE.CylinderGeometry(0.62, 0.55, 0.7, 40)), stoneMat(0.5, 0.5), 0, 0.35, 0, { cast: true }));
    g.add(mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.045, 40), new THREE.MeshStandardMaterial({ color: COLORS.bronze || 0xa5743a, roughness: 0.35, metalness: 0.8 }), 0, 0.7, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.03, 32), new THREE.MeshStandardMaterial({ color: 0x2a211a, roughness: 1 }), 0, 0.69, 0));
    // trunk and limbs: tapered tubes along curves
    const limb = (pts, r0, r1, seg = 16) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      const geo = new THREE.TubeGeometry(curve, seg, r0, 8, false);
      const pos = geo.attributes.position, rad = 8 + 1;
      for (let i = 0; i <= seg; i++) {
        const k = 1 - (1 - r1 / r0) * (i / seg), c = curve.getPoint(i / seg);
        for (let j = 0; j < rad; j++) {
          const idx = i * rad + j;
          // a little irregularity makes the bark look gnarled
          const w = 1 + 0.12 * Math.sin(i * 1.7 + j * 0.9 + r0 * 40);
          pos.setXYZ(idx, c.x + (pos.getX(idx) - c.x) * k * w, c.y + (pos.getY(idx) - c.y) * k, c.z + (pos.getZ(idx) - c.z) * k * w);
        }
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, bark); m.castShadow = true; g.add(m);
      return curve;
    };
    // an old olive trunk: two strands that twist around each other, parting near the top
    const strand = (phase, lean) => {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, ang = phase + t * 3.2, rr = 0.075 * (1 - t * 0.5);
        pts.push([Math.cos(ang) * rr + lean[0] * t * t, 0.66 + t * 1.15, Math.sin(ang) * rr + lean[1] * t * t]);
      }
      return limb(pts, 0.1, 0.06);
    };
    const lean = [(rnd() - 0.5) * 0.18, (rnd() - 0.5) * 0.18];
    strand(0, lean); strand(Math.PI, lean);
    // main limbs part from the top of the trunk, then fork once more into branchlets
    const branches = [];
    const topX = lean[0], topZ = lean[1], baseA = rnd() * 6.28;
    const nMain = 4;
    for (let b = 0; b < nMain; b++) {
      const a = baseA + b * (6.28 / nMain) + (rnd() - 0.5) * 0.5, reach = 0.5 + rnd() * 0.35, up = 2.35 + rnd() * 0.35;
      const mid = [topX + Math.cos(a) * reach * 0.45, 1.95 + (up - 1.95) * 0.45, topZ + Math.sin(a) * reach * 0.45];
      const end = [topX + Math.cos(a) * reach, up, topZ + Math.sin(a) * reach];
      branches.push(limb([[topX, 1.8, topZ], mid, end], 0.05, 0.022, 10));
      for (let k = 0; k < 2; k++) {
        const a2 = a + (k ? 0.7 : -0.7) + (rnd() - 0.5) * 0.4, r2 = 0.35 + rnd() * 0.3;
        const e2 = [end[0] + Math.cos(a2) * r2, end[1] + 0.3 + rnd() * 0.35, end[2] + Math.sin(a2) * r2];
        branches.push(limb([end, [(end[0] + e2[0]) / 2 + (rnd() - 0.5) * 0.1, (end[1] + e2[1]) / 2 + 0.05, (end[2] + e2[2]) / 2], e2], 0.022, 0.01, 6));
      }
    }
    // canopy: thousands of small narrow silver-green leaves, each a flat sliver, pointing outward along its branch
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.5, 0.2, 1, 0); leafShape.quadraticCurveTo(0.5, -0.2, 0, 0);
    const N = 3200;
    const leaf = new THREE.InstancedMesh(new THREE.ShapeGeometry(leafShape, 3),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.08, side: THREE.DoubleSide }), N);
    leaf.castShadow = true;
    const d = new THREE.Object3D(), col = new THREE.Color(), X = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(), off = new THREE.Vector3(), roll = new THREE.Quaternion();
    for (let i = 0; i < N; i++) {
      const c = branches[Math.floor(rnd() * branches.length)], p = c.getPoint(0.3 + rnd() * 0.7);
      const rr = 0.08 + Math.cbrt(rnd()) * 0.34;
      off.set(rnd() - 0.5, (rnd() - 0.5) * 0.7, rnd() - 0.5).normalize().multiplyScalar(rr);
      d.position.set(p.x + off.x, p.y + off.y * 0.8 + 0.04, p.z + off.z);
      dir.copy(off).multiplyScalar(2.2).add(new THREE.Vector3((rnd() - 0.5) * 0.6, 0.12 + rnd() * 0.25, (rnd() - 0.5) * 0.6)).normalize();
      d.quaternion.setFromUnitVectors(X, dir);
      roll.setFromAxisAngle(dir, rnd() * 6.28); d.quaternion.premultiply(roll);
      const len = 0.15 + rnd() * 0.1; d.scale.set(len, len * (0.8 + rnd() * 0.4), len);
      d.updateMatrix(); leaf.setMatrixAt(i, d.matrix);
      // olive leaves are grey-green above and silver below: mix both tones
      const silver = rnd() < 0.38;
      col.setHSL(0.2 + rnd() * 0.06, silver ? 0.1 + rnd() * 0.08 : 0.22 + rnd() * 0.16, silver ? 0.5 + rnd() * 0.14 : 0.26 + rnd() * 0.16);
      leaf.setColorAt(i, col);
    }
    g.add(leaf);
    g.scale.setScalar(scale || 1);
    return g;
  }

  /* The rose window's glass, tracery, stone surround and glow, built around the point (0, ry0) on a wall.
     `wallZ(x)` is where the wall's face is at sideways position x, `inward(x)` points from the wall into the room, and `zG` is where the glass is
     (behind the wall's face). Used on the curved apse wall and, scaled down, on the flat entrance wall. */
  function buildRose(parent, rwR, ry0, zG, wallZ, inward, haloOut) {
    const noMir = o => { o.userData.noMirror = true; return o; };
    // 3. the painted glass, flat, at the back of the tunnel
    const glassName = new URLSearchParams(location.search).get('glass') || ROOM.roseGlass, RS = ROSE_STYLES[glassName] || ROSE_STYLES.amber;
    const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(rwR, 128), new THREE.MeshBasicMaterial({ map: makeRoseTexture(RS), side: THREE.DoubleSide, toneMapped: false }));
    roseGlass.material.color.setRGB(RS.gain, RS.gain, RS.gain); // a touch brighter than painted: it is lit from behind by the sky
    roseGlass.userData.roseGlass = true; // (daynight.js tints it at night)
    roseGlass.position.set(0, ry0, zG); roseGlass.userData.noAO = true; parent.add(noMir(roseGlass));

    // 4. tracery in front of the glass (matches the lines painted on it)
    const traceMat = stoneMat(0.5, 0.5, { color: 0xe3d9c4, side: THREE.DoubleSide, emissive: 0xffe3bb, emissiveIntensity: 0.16 });
    const zT = zG + 0.015, push = depth => new THREE.Vector3(0, 0, depth), traceStrips = [];
    const glassRing = (rc, w, depth) => {
      const smp = [];
      for (let i = 0; i <= 96; i++) { const th = 2 * Math.PI * i / 96, c = Math.cos(th), sn = Math.sin(th);
        smp.push({ A: new THREE.Vector3((rc - w / 2) * c, ry0 + (rc - w / 2) * sn, zT), B: new THREE.Vector3((rc + w / 2) * c, ry0 + (rc + w / 2) * sn, zT), dA: push(depth), dB: push(depth) }); }
      traceStrips.push(smp);
    };
    const glassSpoke = (th, r0, r1, w, depth) => {
      const c = Math.cos(th), sn = Math.sin(th), smp = [];
      [r0, r1].forEach(r => smp.push({ A: new THREE.Vector3(r * c + sn * w / 2, ry0 + r * sn - c * w / 2, zT), B: new THREE.Vector3(r * c - sn * w / 2, ry0 + r * sn + c * w / 2, zT), dA: push(depth), dB: push(depth) }));
      traceStrips.push(smp);
    };
    glassRing(rwR - 0.08, 0.16, 0.16);     // the outer ring
    glassRing(rwR * 0.668, 0.1, 0.12);     // the ring between the petals and the medallions
    glassRing(rwR * 0.32, 0.09, 0.12);     // the ring around the inner clovers
    glassRing(rwR * 0.15, 0.07, 0.12);     // the ring around the centre
    for (let k = 0; k < 16; k++) glassSpoke(k * Math.PI / 8, rwR * 0.15, rwR - 0.1, 0.08, 0.1); // sixteen spokes
    parent.add(noMir(bandMesh(traceStrips, traceMat)));

    // 5. the stone surround on the wall (it also hides the edge of the hole), and a thin bronze lip
    const wallRing = (rIn, rOut, depth, mat) => {
      const smp = [];
      for (let i = 0; i <= 160; i++) {
        const th = 2 * Math.PI * i / 160, c = Math.cos(th), sn = Math.sin(th);
        const A = new THREE.Vector3(rIn * c, ry0 + rIn * sn, wallZ(rIn * c)), B = new THREE.Vector3(rOut * c, ry0 + rOut * sn, wallZ(rOut * c));
        smp.push({ A, B, dA: inward(A.x).multiplyScalar(depth), dB: inward(B.x).multiplyScalar(depth) });
      }
      parent.add(noMir(bandMesh(smp, mat)));
    };
    wallRing(rwR - 0.07, rwR + 0.30, 0.16, stoneMat(0.5, 0.5, { color: 0xece3cf, side: THREE.DoubleSide, emissive: 0xffe3bb, emissiveIntensity: 0.1 }));
    wallRing(rwR - 0.1, rwR - 0.02, 0.22, new THREE.MeshStandardMaterial({ color: COLORS.bronze, metalness: 1, roughness: 0.34, side: THREE.DoubleSide }));

    // 6. a soft glow on the wall around the window, as if the coloured light spilled out
    { const hc = document.createElement('canvas'); hc.width = 4; hc.height = 128;
      const hg = hc.getContext('2d'), gr = hg.createLinearGradient(0, 0, 0, 128);
      [[0, 1], [0.2, 0.55], [0.5, 0.18], [0.8, 0.04], [1, 0]].forEach(([t, a]) => gr.addColorStop(t, 'rgba(255,255,255,' + a + ')'));
      hg.fillStyle = gr; hg.fillRect(0, 0, 4, 128);
      const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace;
      const rIn = rwR + 0.28, rOut = rwR + haloOut, hp = [], hu = [], hi = [], NS = 96, NR = 10;
      for (let i = 0; i <= NR; i++) for (let j = 0; j <= NS; j++) {
        const r = rIn + (rOut - rIn) * i / NR, th = 2 * Math.PI * j / NS, x = r * Math.cos(th), p = inward(x);
        hp.push(x + p.x * 0.03, ry0 + r * Math.sin(th), wallZ(x) + p.z * 0.03); hu.push(j / NS, 1 - i / NR);
      }
      for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const p = i * (NS + 1) + j; hi.push(p, p + NS + 1, p + 1, p + 1, p + NS + 1, p + NS + 2); }
      const hgm = new THREE.BufferGeometry();
      hgm.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hgm.setAttribute('uv', new THREE.Float32BufferAttribute(hu, 2)); hgm.setIndex(hi);
      const halo = new THREE.Mesh(hgm, new THREE.MeshBasicMaterial({ map: ht, color: 0xffcfa6, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      halo.renderOrder = 2; halo.userData.noAO = true; halo.userData.nightGlow = 0.5; parent.add(noMir(halo)); }
  }

  AFRAME.registerComponent('valence-room', {
    init: function () {
      const group = new THREE.Group();
      const H = ROOM.height, HW = ROOM.halfWidth;
      const zA = ROOM.zApseStart, zE = ROOM.zEntrance, END = !!ROOM.endGate;
      const ROSE_AT = (() => { const v = new URLSearchParams(location.search).get('window') || ROOM.roseWindow; return END && (v === true || v === 'apse') ? 'off' : v === true ? 'apse' : (v === 'apse' || v === 'entrance') ? v : 'off'; })(); // where the round window is
      const len = zE - zA; // straight section length (28 m)
      const cz = (zE + zA) / 2;

      /* ---- Floor: polished dark stone, plus a bronze line down the axis ---- */
      const outline = new THREE.Shape(); // in the floor's flat frame: (x, -z)
      outline.moveTo(-HW, -zE); outline.lineTo(HW, -zE); outline.lineTo(HW, -zA);
      if (END) outline.lineTo(-HW, -zA); else outline.absarc(0, -zA, HW, 0, Math.PI, false);
      outline.lineTo(-HW, -zE);
      const floorMat = this.floorMat = makeFloorMat(); // slightly see-through: beneath it sits a mirrored copy of the room (see buildReflection)
      const floorMesh = mesh(new THREE.ShapeGeometry(outline, 64), floorMat, 0, 0, 0, { rotX: -Math.PI / 2 });
      floorMesh.userData.noMirror = true;
      group.add(floorMesh);

      if (END) group.add(mesh(new THREE.BoxGeometry(0.04, 0.008, zE - 0.8 - zA), bronzeMat(), 0, 0.005, (zE - 0.8 + zA) / 2, { receive: false })); // axis line (stops at the end wall)
      else group.add(mesh(new THREE.BoxGeometry(0.04, 0.008, 31.2), bronzeMat(), 0, 0.005, 2.6, { receive: false })); // axis line
      if (!END) group.add(mesh(new THREE.RingGeometry(ROOM.oculusRadius - 0.03, ROOM.oculusRadius + 0.03, 96), bronzeMat(), 0, 0.006, ROOM.oculusZ, { rotX: -Math.PI / 2, receive: false })); // echo of the round skylight

      /* ---- Ceiling: a barrel vault (a long rounded arch) with a half-dome over the apse ----
         The walls end at height H. From there the ceiling curves up like half an ellipse (HW wide,
         `vaultRise` tall). A long skylight is cut along the crown of the vault, a round one at the
         top of the dome. Stone ribs (arches) cross the vault, like in your reference images. */
      const R = ROOM.vaultRise;
      const vaultY = x => H + R * Math.sqrt(Math.max(0, 1 - (x / HW) * (x / HW)));  // ceiling height at sideways position x
      const AH = ROOM.apseWallH, AR = ROOM.apseRise; // the taller end: its wall height and how far its dome rises above that
      const domeY = (x, z) => AH + AR * Math.sqrt(Math.max(0, 1 - (x * x + (z - zA) * (z - zA)) / (HW * HW))); // height of the apse dome above a spot on the floor plan
      const vaultMat = stoneMat(0.5, 0.5, { side: THREE.DoubleSide, emissive: 0xffe9cc, emissiveIntensity: 0.3 });
      vaultMat.shadowSide = THREE.DoubleSide;
      const gridMesh = (positions, uvs, index) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(index); geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, vaultMat); m.castShadow = true; m.receiveShadow = true; m.userData.noMirror = true;
        return m;
      };
      // Skylight windows: rounded rectangles in plan, lying in the curved vault
      const WIN = ROOM.windowZ.map(cz => ({ cz, hw: ROOM.windowHalfW, hl: ROOM.windowHalfL, r: Math.min(ROOM.windowCorner, 0.06), rf: ROOM.windowCorner }));
      // r = the corner of the opening cut in the stone (kept nearly square so its edge follows the mesh grid cleanly);
      // rf = the softer corner of the bronze frame laid over it, which hides the cut
      const insideWin = (x, z, w, grow = 0) => { // is (x,z) inside this window's outline?
        const qx = Math.abs(x) - (w.hw - w.r), qz = Math.abs(z - w.cz) - (w.hl - w.r);
        return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - w.r < grow;
      };
      const winOutline = (w, step = 0.09) => { // points around a window's edge, close enough to follow the curve
        const pts = [], corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
        corners.forEach(([sx, sz], ci) => {
          const cx = sx * (w.hw - w.rf), cz = w.cz + sz * (w.hl - w.rf);
          const base = [0, Math.PI / 2, Math.PI, Math.PI * 1.5][ci];
          // each corner is a quarter circle, walked counter-clockwise
          const n = 10;
          for (let k = 0; k <= n; k++) { const t = base + (Math.PI / 2) * k / n; pts.push([cx + w.rf * Math.cos(t), cz + w.rf * Math.sin(t)]); }
        });
        // fill in the straight edges (corner arcs end where the next one begins)
        const out = [];
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], q = pts[(i + 1) % pts.length];
          out.push(p);
          const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (d > step * 1.6) for (let k = 1; k < Math.floor(d / step); k++) out.push([p[0] + (q[0] - p[0]) * k * step / d, p[1] + (q[1] - p[1]) * k * step / d]);
        }
        return out;
      };
      { // the straight part of the vault (finely divided near the windows so the openings are neat)
        const NT = 220, thetas = [];
        for (let i = 0; i <= NT; i++) thetas.push(Math.PI * i / NT);
        // add a grid line exactly where each window's side edge falls, so the opening's sides are clean and straight
        WIN.forEach(w => { const t = Math.acos(w.hw / HW); thetas.push(t, Math.PI - t); });
        thetas.sort((a, b) => a - b);
        for (let i = thetas.length - 1; i > 0; i--) if (thetas[i] - thetas[i - 1] < 1e-6) thetas.splice(i, 1);
        const arc = [0];
        for (let i = 1; i < thetas.length; i++) {
          let d = 0; const t0 = thetas[i - 1], t1 = thetas[i];
          for (let k = 0; k < 6; k++) { const t = t0 + (t1 - t0) * (k + 0.5) / 6; d += Math.hypot(HW * Math.sin(t), R * Math.cos(t)) * (t1 - t0) / 6; }
          arc.push(arc[i - 1] + d);
        }
        const fine = z => WIN.some(w => Math.abs(z - w.cz) < w.hl + 0.25);
        const zs = [zE];
        while (zs[zs.length - 1] > zA + 1e-6) {
          const z = zs[zs.length - 1], step = fine(z - 0.05) ? 0.07 : 0.5;
          let nz = Math.max(zA, z - step);
          // land exactly on each window's front and back edge so the opening's ends are clean and straight
          WIN.forEach(w => [w.cz + w.hl, w.cz - w.hl].forEach(e => { if (e < z - 1e-6 && e > nz + 1e-6) nz = e; }));
          zs.push(nz);
        }
        const pos = [], uv = [], idx = [], nt = thetas.length;
        zs.forEach(z => thetas.forEach((t, i) => { pos.push(HW * Math.cos(t), H + R * Math.sin(t), z); uv.push(arc[i], z); }));
        for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nt - 1; i++) {
          const zm = (zs[j] + zs[j + 1]) / 2, xm = HW * (Math.cos(thetas[i]) + Math.cos(thetas[i + 1])) / 2;
          if (WIN.some(w => insideWin(xm, zm, w))) continue;
          const p = j * nt + i;
          idx.push(p, p + nt, p + 1, p + 1, p + nt, p + nt + 1);
        }
        group.add(gridMesh(pos, uv, idx));
      }
      // Window frames, glass and bars
      const glass = new THREE.MeshStandardMaterial({ color: 0xcfe4ff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide });
      const frameBronze = bronzeMat();
      WIN.forEach(w => {
        const pts = winOutline(w), n = pts.length, pos = [], idx = [];
        // frame: a bronze band, 0.2 m wide, centred on the edge of the opening (it also hides the stepped edge of the vault mesh)
        pts.forEach((p, i) => {
          const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
          let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          const nx = tz, nz = -tx; // outward (the outline runs counter-clockwise)
          [-0.09, 0.18].forEach(d => { const x = p[0] + nx * d, z = p[1] + nz * d; pos.push(x, vaultY(x) + 0.03, z); });
        });
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1); }
        const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setIndex(idx); fg.computeVertexNormals();
        const frame = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: COLORS.bronze, metalness: 1, roughness: 0.34, side: THREE.DoubleSide }));
        frame.castShadow = true; frame.userData.noMirror = true; group.add(frame);
        // a hairline of warm light just inside the frame
        const gpos = [];
        pts.forEach((p, i) => {
          const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
          let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          [-0.13, -0.09].forEach(d => { const x = p[0] + tz * d, z = p[1] - tx * d; gpos.push(x, vaultY(x) + 0.03, z); });
        });
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
        const glowStrip = new THREE.Mesh(gg, glowMat()); glowStrip.material.side = THREE.DoubleSide; glowStrip.userData.noMirror = true; group.add(glowStrip);
        // glass: a thin pane that follows the vault
        const gp = [], gi = [], nx = 28, nz = 30, w0 = w.hw + 0.05, l0 = w.hl + 0.05;
        for (let zi = 0; zi <= nz; zi++) for (let xi = 0; xi <= nx; xi++) { const x = -w0 + 2 * w0 * xi / nx, z = w.cz - l0 + 2 * l0 * zi / nz; gp.push(x, vaultY(x) + 0.012, z); }
        for (let zi = 0; zi < nz; zi++) for (let xi = 0; xi < nx; xi++) {
          const cx = -w0 + 2 * w0 * (xi + 0.5) / nx, cz = w.cz - l0 + 2 * l0 * (zi + 0.5) / nz;
          if (!insideWin(cx, cz, w, 0.04)) continue;
          const p = zi * (nx + 1) + xi; gi.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2);
        }
        const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gl.setIndex(gi); gl.computeVertexNormals();
        const pane = new THREE.Mesh(gl, glass); pane.userData.noMirror = true; pane.userData.noAO = true; pane.renderOrder = 3; group.add(pane);
        // bronze bars: five lengthwise, and crosswise every ~0.75 m, kept inside the opening
        const bar = (line) => {
          let run = [];
          const flush = () => { if (run.length > 1) { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run, false, 'catmullrom', 0), Math.max(2, run.length * 2), 0.017, 5, false), frameBronze); t.castShadow = true; t.userData.noMirror = true; group.add(t); } run = []; };
          line.forEach(([x, z]) => { if (insideWin(x, z, w, -0.07)) run.push(new THREE.Vector3(x, vaultY(x) + 0.03, z)); else flush(); });
          flush();
        };
        [-2 * w.hw / 3, -w.hw / 3, 0, w.hw / 3, 2 * w.hw / 3].forEach(x0 => bar(Array.from({ length: 61 }, (_, k) => [x0, w.cz - w.hl + 2 * w.hl * k / 60])));
        const nb = Math.round(2 * w.hl / 0.75);
        for (let b = 1; b < nb; b++) { const z0 = w.cz - w.hl + 2 * w.hl * b / nb; bar(Array.from({ length: 121 }, (_, k) => [-w.hw + 2 * w.hw * k / 120, z0])); }
      });
      if (!END) { // the half-dome over the apse: smooth and plain, with a round opening set back from the arch so the whole circle lies inside the dome
        const r0 = ROOM.oculusRadius, zc = ROOM.oculusZ, e = zc - zA, NR = 18, NP = 96, pos = [], uv = [], idx = [];
        // the mesh is laid out in rings around the opening's centre, out to the dome's edge (the curved wall, or the straight line under the arch)
        const reach = th => { const sn = Math.sin(th), cs = Math.cos(th), tArc = -e * sn + Math.sqrt(HW * HW - e * e * cs * cs); return sn > 1e-6 ? Math.min(tArc, -e / sn) : tArc; };
        const angs = Array.from({ length: NP }, (_, j) => 2 * Math.PI * j / NP);
        [Math.atan2(-e, HW), Math.atan2(-e, -HW)].forEach(c => { // make sure the two corners where wall meets arch get a vertex of their own
          const ct = (c + 2 * Math.PI) % (2 * Math.PI); let k = 0, best = 9;
          angs.forEach((q, j) => { const d = Math.abs(q - ct); if (d < best) { best = d; k = j; } });
          angs[k] = ct;
        });
        angs.sort((p, q) => p - q);
        for (let i = 0; i <= NR; i++) for (let j = 0; j < NP; j++) {
          const th = angs[j], t = r0 + (reach(th) - r0) * i / NR, x = t * Math.cos(th), z = zc + t * Math.sin(th);
          pos.push(x, domeY(x, z), z); uv.push(x, z);
        }
        for (let i = 0; i < NR; i++) for (let j = 0; j < NP; j++) {
          const p = i * NP + j, p1 = i * NP + (j + 1) % NP, q = (i + 1) * NP + j, q1 = (i + 1) * NP + (j + 1) % NP;
          idx.push(p, q, p1, p1, q, q1);
        }
        group.add(gridMesh(pos, uv, idx));
      }
      { // the gable: the flat arched wall that closes the vault at the entrance end
        const gs = new THREE.Shape();
        gs.moveTo(HW, 0); gs.absellipse(0, 0, HW, R, 0, Math.PI, false);
        if (ROSE_AT === 'entrance') { const cy = ROOM.roseEntranceY - H, rr = ROOM.roseEntranceRadius, x0 = Math.sqrt(rr * rr - cy * cy), p1 = Math.atan2(-cy, x0); // the upper part of the round window cuts into the gable's bottom edge
          gs.lineTo(-x0, 0); gs.absarc(0, cy, rr, Math.PI - p1, p1, true); }
        gs.lineTo(HW, 0);
        const gm = mesh(new THREE.ExtrudeGeometry(gs, { depth: ROOM.wallDepth, bevelEnabled: false, curveSegments: 48 }), stoneMat(0.5, 0.5), 0, H, zE, { cast: true });
        gm.userData.noMirror = true; group.add(gm);
      }
      // Stone ribs: arches that cross the vault every 4 m
      const ribShape = new THREE.Shape(), rt = 0.42;
      ribShape.moveTo(HW, 0); ribShape.absellipse(0, 0, HW, R, 0, Math.PI, false);
      ribShape.lineTo(-(HW - rt), 0); ribShape.absellipse(0, 0, HW - rt, R - rt, Math.PI, 0, true); ribShape.lineTo(HW, 0);
      const ribGeo = new THREE.ExtrudeGeometry(ribShape, { depth: 0.6, bevelEnabled: false, curveSegments: 56 });
      const edgeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
        new THREE.EllipseCurve(0, 0, HW - rt, R - rt, 0, Math.PI, false).getPoints(60).map(p => new THREE.Vector3(p.x, p.y, 0))), 80, 0.022, 6, false);
      (ROOM.endGate ? [18, 14, 10, 6, 2] : [18, 14, 10, 6, 2, -2]).forEach(zz => { // (no rib at -6: the heavy arch at the apse is only 2 m further on, and the two read as a double arch)
        const rib = mesh(ribGeo, stoneMat(0.5, 0.5, { emissive: 0xffe3bb, emissiveIntensity: 0.1 }), 0, H, zz - 0.3, { cast: true });
        rib.userData.noMirror = true; group.add(rib);
        // a thin bronze edge on the underside of each rib
        const edge = new THREE.Mesh(edgeGeo, bronzeMat());
        edge.position.set(0, H, zz + 0.3); edge.userData.noMirror = true; group.add(edge);
      });

      { // where the vault meets the taller apse: a heavy stone arch, and the flat wall that fills the space above it
        const rt2 = 0.34, archShape = new THREE.Shape();
        archShape.moveTo(HW, 0); archShape.absellipse(0, 0, HW, R, 0, Math.PI, false);
        archShape.lineTo(-(HW - rt2), 0); archShape.absellipse(0, 0, HW - rt2, R - rt2, Math.PI, 0, true); archShape.lineTo(HW, 0);
        const arch = mesh(new THREE.ExtrudeGeometry(archShape, { depth: 1.0, bevelEnabled: false, curveSegments: 56 }),
          stoneMat(0.5, 0.5, { emissive: 0xffe3bb, emissiveIntensity: 0.1 }), 0, H, zA - 0.5, { cast: true });
        arch.userData.noMirror = true; group.add(arch);
        const archEdge = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(
          new THREE.EllipseCurve(0, 0, HW - rt2, R - rt2, 0, Math.PI, false).getPoints(60).map(p => new THREE.Vector3(p.x, p.y, 0))), 80, 0.022, 6, false);
        [zA + 0.5, zA - 0.5].forEach(zz => { const e = new THREE.Mesh(archEdge, bronzeMat()); e.position.set(0, H, zz); e.userData.noMirror = true; group.add(e); });
        if (!END) {
        const tw = new THREE.Shape(); // between the vault's curve and the apse's own curve
        tw.moveTo(HW, 0); tw.lineTo(HW, AH - H); tw.absellipse(0, AH - H, HW, AR, 0, Math.PI, false); tw.lineTo(-HW, 0);
        tw.absellipse(0, 0, HW, R, Math.PI, 0, true); tw.lineTo(HW, 0);
        const tymp = mesh(new THREE.ExtrudeGeometry(tw, { depth: 0.5, bevelEnabled: false, curveSegments: 56 }),
          stoneMat(0.5, 0.5, { side: THREE.DoubleSide, emissive: 0xffe3bb, emissiveIntensity: 0.12 }), 0, H, zA - 0.5, { cast: true });
        tymp.userData.noMirror = true; tymp.material.shadowSide = THREE.DoubleSide; group.add(tymp);
        }
      }

      if (!END) { // the short shaft above the round opening, and the glowing ring around its lower edge (both follow the slope of the dome)
        const r0 = ROOM.oculusRadius, zc = ROOM.oculusZ, NW = 72, topY = AH + AR + 0.9, wp = [], wi = [], rim = [];
        for (let j = 0; j <= NW; j++) {
          const th = 2 * Math.PI * j / NW, x = r0 * Math.cos(th), z = zc + r0 * Math.sin(th), y = domeY(x, z);
          wp.push(x, y - 0.02, z, x, topY, z);
          if (j < NW) rim.push(new THREE.Vector3((r0 + 0.08) * Math.cos(th), domeY((r0 + 0.08) * Math.cos(th), zc + (r0 + 0.08) * Math.sin(th)) - 0.03, zc + (r0 + 0.08) * Math.sin(th)));
        }
        for (let j = 0; j < NW; j++) { const p = j * 2; wi.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
        const wg = new THREE.BufferGeometry();
        wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.computeVertexNormals();
        group.add(mesh(wg, stoneMat(1.2, 0.5, { side: THREE.DoubleSide }), 0, 0, 0));
        group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 96, 0.03, 8, true), glowMat()));
      }

      // The sky, visible through the openings
      const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16),
        new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false, toneMapped: false }));
      group.add(sky); ROOM.sky = sky; // (daynight.js swaps this sky for a night sky)

      /* ---- Left wall (artworks live here) ---- */
      const left = solidWall(len, null, stoneMat(0.5, 0.5));
      left.rotation.y = Math.PI / 2; left.position.set(-HW, 0, cz);
      group.add(left);

      /* ---- Right wall with two arched openings to future rooms ---- */
      const archesLocal = ROOM.archZ.map(z => ({ cx: z - cz, w: ROOM.archWidth, h: ROOM.archHeight, rise: ROOM.archRise }));
      const right = solidWall(len, archesLocal, stoneMat(0.5, 0.5));
      right.rotation.y = -Math.PI / 2; right.position.set(HW, 0, cz);
      group.add(right);
      const rightFrame = new THREE.Group(); // holds trims and chambers in the wall's own frame
      rightFrame.rotation.y = -Math.PI / 2; rightFrame.position.set(HW, 0, cz);
      archesLocal.forEach(a => rightFrame.add(archTrim(a))); // the arches now open onto passages to the rotunda (rotunda.js)
      group.add(rightFrame);

      /* ---- Entrance wall with a large central arch ---- */
      const entA = { cx: 0, w: 3.6, h: 5.8 };
      const entrance = solidWall(HW * 2, [entA], stoneMat(0.5, 0.5), ROSE_AT === 'entrance' ? { y: ROOM.roseEntranceY, r: ROOM.roseEntranceRadius } : null);
      entrance.rotation.y = Math.PI; entrance.position.set(0, 0, zE);
      group.add(entrance);
      const entFrame = new THREE.Group();
      entFrame.rotation.y = Math.PI; entFrame.position.set(0, 0, zE);
      entFrame.add(archTrim(entA)); entFrame.add(makeEntranceDoor(entA));
      group.add(entFrame);
      if (ROSE_AT === 'entrance') { // the same rose window, scaled down, in the wall above the oak door (built in a frame facing the hall, like the entrance frame)
        const sc = ROOM.roseEntranceRadius / ROOM.roseRadius, rg = new THREE.Group();
        rg.rotation.y = Math.PI; rg.position.set(0, 0, zE); rg.scale.setScalar(sc);
        buildRose(rg, ROOM.roseRadius, ROOM.roseEntranceY / sc, -0.55, () => 0, () => new THREE.Vector3(0, 0, 1), 0.9);
        group.add(rg);
      }

      if (END) { const old = document.getElementById('apse-inscription'); if (old && old.parentNode) old.parentNode.removeChild(old); }   // the apse's 'VALENCE' lettering would float inside the rotunda; the end wall has its own engraving
      if (END) { /* ---- The end wall: one grand arch into the rotunda (rotunda.js builds the room beyond), with the vault's gable above ---- */
        const ea = { cx: 0, w: ROOM.archWidth, h: ROOM.archHeight, rise: ROOM.archRise, bottom: -0.29, horseshoe: true };
        const endWall = solidWall(HW * 2, [ea], stoneMat(0.5, 0.5));
        endWall.position.set(0, 0, zA); endWall.userData.noMirror = true; group.add(endWall);
        [-1, 1].forEach(sd => { // stand-ins for the wall's reflection beside the doorway: hidden inside the wall, so only the floor's mirror copy shows them
          const st = mesh(new THREE.BoxGeometry(HW - ROOM.archWidth / 2 - 0.02, ROOM.height, ROOM.wallDepth - 0.1), stoneMat(0.5, 0.5), sd * (HW + ROOM.archWidth / 2) / 2, ROOM.height / 2, zA - ROOM.wallDepth / 2, { cast: false });
          st.receiveShadow = false; group.add(st); });   // (noMirror: its reflection would lie under the doorway and show through the floor there as a pale band)
        const endFrame = new THREE.Group(); endFrame.position.set(0, 0, zA); endFrame.add(archTrim(ea)); group.add(endFrame);
        const gs2 = new THREE.Shape(); gs2.moveTo(HW, 0); gs2.absellipse(0, 0, HW, R, 0, Math.PI, false); gs2.lineTo(HW, 0);
        const gm2 = mesh(new THREE.ExtrudeGeometry(gs2, { depth: ROOM.wallDepth, bevelEnabled: false, curveSegments: 48 }), stoneMat(0.5, 0.5), 0, H, zA - ROOM.wallDepth, { cast: true });
        gm2.userData.noMirror = true; group.add(gm2);
        { // the gallery's name engraved in the stone above the arch: a dark cut with a pale lower edge catching the light (the name is site.name in data/exhibition.js)
          const NAME = String((typeof exhibition !== 'undefined' && exhibition.site && exhibition.site.name) || 'MY GALLERY').toUpperCase();
          const mk = (color, dy, dx) => { const t = textMesh({ lines: [NAME], sizes: [290], width: 9, height: 1.5, color, tracking: 0.5, weights: ['500'], fit: true });
            t.material.toneMapped = true; t.position.set(dx, 6.3 + dy, zA + 0.014); t.renderOrder = 1; return t; };
          group.add(mk('rgba(255,248,232,0.85)', -0.012, 0.006));   // the lit lower edge
          group.add(mk('#6e5434', 0, 0));                           // the engraved letters
        }
      }

      if (!END) {
      /* ---- The curved apse (half-cylinder) ---- */
      const arcLen = Math.PI * HW;
      const apse = mesh(
        new THREE.CylinderGeometry(HW, HW, H, 72, 1, true, Math.PI / 2, Math.PI),
        stoneMat(1, 1, { side: THREE.BackSide }),
        0, H / 2, zA, { cast: true });
      // Cylinder UVs run 0–1 around the curve, so scale the repeat to the arc length.
      apse.material.map.repeat.set(arcLen / 2, H / 2);
      apse.material.bumpMap.repeat.set(arcLen / 2, H / 2);
      group.add(apse);

      // A flat limestone slab inside the apse gives the hero artwork a true flat plane to hang on.
      const slabW = 5.8, slabH = 5.5;
      group.add(stoneBox(slabW, slabH, 0.4, 0, slabH / 2, -13.1, { cast: true }));
      group.add(glowBox(slabW, 0.03, 0.03, 0, slabH + 0.015, -12.9)); // warm line on top of the slab
      }

      /* ---- The upper end wall: the apse rises on above the ledge, with a round stained-glass window above the artwork ----
         The window is a round tunnel drilled straight back through the curved wall, closed at the far end by a flat disc of
         painted glass. Pale stone tracery (rings and spokes) stands just in front of the glass, and a stone surround
         frames the opening on the wall. */
      if (!END) {
        const ROSE_ON = ROSE_AT === 'apse';
        const rwR = ROOM.roseRadius, ry0 = ROOM.roseY, zG = zA - HW - 0.55;      // zG = where the glass is
        const wallZ = x => zA - Math.sqrt(HW * HW - x * x);                       // where the curved wall is, at sideways position x
        const inward = x => new THREE.Vector3(-x / HW, 0, Math.sqrt(HW * HW - x * x) / HW); // from the wall toward the middle of the apse
        const noMir = o => { o.userData.noMirror = true; return o; };
        const upperMat = stoneMat(0.5, 0.5, { side: THREE.DoubleSide, emissive: 0xffe3bb, emissiveIntensity: 0.12 });
        upperMat.shadowSide = THREE.DoubleSide;

        // 1. the wall itself: a grid with a round hole (finely divided around the hole so its edge stays smooth)
        const lin = (a, b, step) => { const n = Math.max(1, Math.round((b - a) / step)), out = []; for (let i = 0; i < n; i++) out.push(a + (b - a) * i / n); return out; };
        const uMax = Math.PI * HW / 2, fu = rwR + 0.35, y1 = ry0 - rwR - 0.15, y2 = ry0 + rwR + 0.15;
        const us = [...lin(-uMax, -fu, 0.45), ...lin(-fu, fu, 0.05), ...lin(fu, uMax, 0.45), uMax];
        const ys = [...lin(H, y1, 0.45), ...lin(y1, y2, 0.05), ...lin(y2, AH, 0.45), AH];
        const wp = [], wu = [], wi = [], nu = us.length;
        ys.forEach(y => us.forEach(u => { wp.push(HW * Math.sin(u / HW), y, zA - HW * Math.cos(u / HW)); wu.push(u, y); }));
        for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
          const xc = HW * Math.sin((us[i] + us[i + 1]) / 2 / HW), yc = (ys[j] + ys[j + 1]) / 2;
          if (ROSE_ON && Math.hypot(xc, yc - ry0) < rwR + 0.02) continue;                    // the hole
          const p = j * nu + i; wi.push(p, p + nu, p + 1, p + 1, p + nu, p + nu + 1);
        }
        const wg = new THREE.BufferGeometry();
        wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2));
        wg.setIndex(wi); wg.computeVertexNormals();
        const upper = new THREE.Mesh(wg, upperMat); upper.castShadow = true; upper.receiveShadow = true; group.add(noMir(upper));

        if (ROSE_ON) {
        // 2. the tunnel through the wall, from the wall's face back to the glass
        { const N = 128, tp = [], tu = [], ti = [];
          for (let i = 0; i <= N; i++) {
            const th = 2 * Math.PI * i / N, x = rwR * Math.cos(th), y = ry0 + rwR * Math.sin(th), d = zG - wallZ(x);
            tp.push(x, y, wallZ(x), x, y, zG); tu.push(rwR * th, 0, rwR * th, -d);
          }
          for (let i = 0; i < N; i++) { const p = i * 2; ti.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
          const tg = new THREE.BufferGeometry();
          tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2));
          tg.setIndex(ti); tg.computeVertexNormals();
          const tunnel = new THREE.Mesh(tg, upperMat); tunnel.castShadow = true; tunnel.receiveShadow = true; group.add(noMir(tunnel)); }

        buildRose(group, rwR, ry0, zG, wallZ, inward, 2.1);
        ROOM.rose = { x: 0, y: ry0, z: zG, r: rwR };

        }

        // 7. a stone cornice and a line of warm light where the tall wall meets its dome
        const cprof = [[-0.02, AH - 0.5], [0.32, AH - 0.5], [0.32, AH - 0.2], [0.16, AH - 0.05], [0.16, AH + 0.04], [-0.02, AH + 0.04]].map(([u, y]) => new THREE.Vector2(HW - u, y));
        const cgeo = new THREE.LatheGeometry(cprof, 80, Math.PI / 2, Math.PI);
        const cuv = cgeo.attributes.uv; for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * Math.PI * HW, cuv.getY(i));
        const cornice2 = new THREE.Mesh(cgeo, stoneMat(0.5, 0.5, { color: 0xe9e0cc, side: THREE.DoubleSide })); cornice2.position.set(0, 0, zA); cornice2.receiveShadow = true; cornice2.castShadow = true; group.add(noMir(cornice2));
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(HW - 0.34, 0.02, 8, 90, Math.PI), glowMat());
        ring2.rotation.x = -Math.PI / 2; ring2.position.set(0, AH - 0.52, zA); group.add(noMir(ring2));
      }

      /* ---- Bronze pilasters + vertical slits of light on both long walls ---- */
      // Right wall: pilasters frame the two arches (centred on the hall) with one work on each side of them. Left wall: the same pilaster spacing, with its four works facing the right wall's two works and two arches (z = -4.5, 2.5, 9.5, 16.5).
      [[1, [19.5, 13.5, 6, -1.5, -7.5]], [-1, [19.5, 13.5, 6, -1.5, -7.5]]].forEach(([sd, zs]) => zs.forEach(zz => {
        if (END && zz < zA + 0.6) return;   // (that one would stand beyond the end wall)
        if (sd === 1 && ROOM.archZ.some(z => Math.abs(zz - z) < ROOM.archWidth / 2 + 0.3)) return;   // no pilaster standing in the doorway
        const x = sd * (HW - 0.07);
        group.add(mesh(new THREE.BoxGeometry(0.16, H - 1.0, 0.4), bronzeMat(), x, (H - 1.0) / 2 + 0.2, zz, { cast: true }));
        [-0.27, 0.27].forEach(off => group.add(glowBox(0.03, H - 1.6, 0.025, sd * (HW - 0.02), (H - 1.6) / 2 + 0.5, zz + off)));
      }));

      /* ---- Cornice: a shadow reveal and a line of warm light under the ceiling ---- */
      if (!COVE_ON) [-1, 1].forEach(sd => {
        group.add(glowBox(0.05, 0.035, len, sd * (HW - 0.03), H - 0.5, cz));
        group.add(mesh(new THREE.BoxGeometry(0.1, 0.1, len), darkMat(0x3a2d22), sd * (HW - 0.04), H - 0.36, cz));
      });
      if (COVE_ON) { // a stepped stone ledge where the walls meet the vault, with a line of warm light under it and a soft wash on the wall
        // profile measured inward from the wall face: (distance in, height)
        const prof = [[-0.02, H - 0.5], [0.32, H - 0.5], [0.32, H - 0.2], [0.16, H - 0.05], [0.16, H + 0.04], [-0.02, H + 0.04]];
        const ledgeMat = () => { const m = stoneMat(0.5, 0.5, { color: 0xe9e0cc }); m.side = THREE.DoubleSide; return m; };
        [-1, 1].forEach(sd => { // the two long walls
          const shape = new THREE.Shape();
          prof.forEach(([u, y], i) => { const x = sd * (HW - u); if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y); });
          const ledge = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false }), ledgeMat());
          ledge.position.z = zA; ledge.receiveShadow = true; group.add(ledge);
          group.add(glowBox(0.04, 0.035, len, sd * (HW - 0.34), H - 0.52, cz)); // the line of light
          const wash = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), washMat(COVE_WASH));
          wash.position.set(sd * (HW - 0.012), H - 0.52 - 0.8, cz); wash.rotation.y = -sd * Math.PI / 2; wash.userData.noMirror = true; wash.renderOrder = 2; group.add(wash);
        });
        if (!END) { // around the curved apse
          const lp = prof.map(([u, y]) => new THREE.Vector2(HW - u, y));
          const geo = new THREE.LatheGeometry(lp, 80, Math.PI / 2, Math.PI);
          const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * HW, uv.getY(i));
          const ledge = new THREE.Mesh(geo, ledgeMat()); ledge.position.set(0, 0, zA); ledge.receiveShadow = true; group.add(ledge);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(HW - 0.34, 0.02, 8, 90, Math.PI), glowMat());
          ring.rotation.x = -Math.PI / 2; ring.position.set(0, H - 0.52, zA); group.add(ring);
          const wash = new THREE.Mesh(new THREE.CylinderGeometry(HW - 0.012, HW - 0.012, 1.6, 90, 1, true, Math.PI / 2, Math.PI), washMat(COVE_WASH));
          wash.position.set(0, H - 0.52 - 0.8, zA); wash.userData.noMirror = true; wash.renderOrder = 2; group.add(wash);
        }
      }
      // Skirting shadow-gap along the base of the walls
      [-1, 1].forEach(sd => group.add(mesh(new THREE.BoxGeometry(0.05, 0.12, len), darkMat(0x241b14), sd * (HW - 0.02), 0.06, cz)));
      // Warm toe light and one cool "future" line following the curve of the apse
      if (!END) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(HW - 0.04, HW - 0.04, 0.025, 72, 1, true, Math.PI / 2, Math.PI), glowMat());
      toe.material.side = THREE.DoubleSide; toe.position.set(0, 0.14, zA); group.add(toe);
      const cool = new THREE.Mesh(new THREE.TorusGeometry(HW - 0.55, 0.012, 6, 90, Math.PI), glowMat(COLORS.accent));
      cool.rotation.x = -Math.PI / 2; cool.position.set(0, 0.012, zA); group.add(cool);
      }

      /* ---- Furniture: walnut-and-stone benches, one in front of each artwork on the long walls ---- */
      (END ? [[-3.5, 2.5], [-3.5, 9.5], [-3.5, 16.5], [3.5, 2.5], [3.5, 9.5], [3.5, 16.5]] : [[-3.5, -4.5], [-3.5, 2.5], [-3.5, 9.5], [-3.5, 16.5], [3.5, -4.5], [3.5, 16.5]]).forEach(([bx, zz]) => {
        const bench = new THREE.Group();
        const woodTex = tiled('wood', 1, 1);
        const seat = mesh(new THREE.BoxGeometry(0.6, 0.1, 2.6),
          new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.5, metalness: 0.05 }), 0, 0.47, 0, { cast: true });
        bench.add(seat);
        [-0.95, 0.95].forEach(o => bench.add(stoneBox(0.5, 0.42, 0.5, 0, 0.21, o, { cast: true })));
        bench.position.set(bx, 0, zz);
        group.add(bench);
      });

      /* ---- Olive trees in stone planters ---- */
      // Two olive trees flank the artwork at the end of the hall. Add ?trees=off to the page address to hide them.
      const showTrees = new URLSearchParams(location.search).get('trees') !== 'off';
      (showTrees ? (END ? [[-5.0, zA + 1.7, 11, 1.25], [5.0, zA + 1.7, 37, 1.25]] : [[-4.8, -10.0, 11, 1.25], [4.8, -10.0, 37, 1.25]]) : []).forEach(([x, z, seed, sc]) => {
        const tree = makeOliveTree(seed, sc);
        tree.position.set(x, 0, z);
        group.add(tree);
      });

      ROOM.extensions.forEach(fn => fn(group)); // extra rooms (rotunda.js) add themselves here
      this.el.setObject3D('architecture', group);
      this.architecture = group;
      this.setupReflections();
      // gallery.js announces 'exhibition-ready' once the artworks exist; then we mirror everything.
      this.el.sceneEl.addEventListener('exhibition-ready', () => this.buildReflection());
    },

    /* FLOOR REFLECTIONS
       A mirrored copy of the room and artworks is placed under the floor (flipped upside down).
       The floor is slightly see-through, so you see the copy as a reflection.
       Mirrored copies don't cast shadows and carry no lights of their own. */
    buildReflection: function () {
      const sceneEl = this.el.sceneEl;
      if (this.mirrorRoot) sceneEl.object3D.remove(this.mirrorRoot);
      const root = new THREE.Group();
      root.scale.set(1, -1, 1);
      const sources = [];
      this.architecture.updateMatrixWorld(true);
      const bb = new THREE.Box3();
      this.architecture.children.forEach(c => {
        if (c.userData.noMirror) return;
        bb.setFromObject(c);
        if (bb.min.y > ROOM.height - 0.4) return; // skylight wells and ribs up at the ceiling stay out of the reflection
        sources.push(c);
      });
      sceneEl.querySelectorAll('[art-frame]').forEach(e => { e.object3D.updateMatrixWorld(true); sources.push(e.object3D); });
      // Walls reach 30 cm below the floor so no gap shows. Flipped, that part would stick 30 cm up out of the floor, on exactly
      // the same surface as the real wall, and the two would flicker against each other (pale, blocky patches along the base of
      // the walls). So in the copy, anything that dips below the floor gets its own copy of its shape with those points raised
      // to floor level. Materials stay shared, so the reflection looks exactly as before.
      const flatten = o => {
        const g = o.geometry.clone(), pos = g.attributes.position, m = o.matrixWorld, inv = m.clone().invert(), v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m);
          if (v.y < 0) { v.y = 0; v.applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); }
        }
        pos.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
        o.geometry = g;
      };
      const obb = new THREE.Box3();
      sources.forEach(src => {
        const c = src.clone(true);
        c.matrixAutoUpdate = false;
        c.matrix.copy(src.matrixWorld);
        c.matrixWorldNeedsUpdate = true;
        c.updateMatrixWorld(true);   // c has no parent yet, so this gives each part its real position in the room
        const drop = [];
        c.traverse(o => {
          if (o.isLight || o.userData.noMirror) drop.push(o);
          if (o.isMesh) {
            o.castShadow = false; o.receiveShadow = false;
            if (CHEAP_MIRROR && o.material) o.material = cheapMirrorMat(o.material);
            if (o.geometry && obb.setFromObject(o).min.y < -0.005) flatten(o);
          }
        });
        drop.forEach(o => o.parent && o.parent.remove(o));
        root.add(c);
      });
      sceneEl.object3D.add(root);
      this.mirrorRoot = root;
    },

    /* The floor and bronze look "real" because they reflect a simple pretend-environment:
       a warm gradient dome with a bright skylight strip. */
    setupReflections: function () {
      const sceneEl = this.el.sceneEl;
      const build = () => {
        const renderer = sceneEl.renderer;
        if (!renderer) return;
        renderer.shadowMap.enabled = true; // lets the sun cast real shadows (the stripes and patches of light)
        renderer.shadowMap.needsUpdate = true;
        // Nothing that casts a shadow ever moves, so the shadows are drawn once and then kept, instead of being
        // redrawn every frame (a big saving on laptops and phones). Add ?shadows=live to the page address for the old behaviour.
        if (new URLSearchParams(location.search).get('shadows') !== 'live') {
          renderer.shadowMap.autoUpdate = false;
          const refresh = ROOM.refreshShadows = () => { renderer.shadowMap.needsUpdate = true; };
          [300, 1000, 2500, 5000, 9000].forEach(ms => setTimeout(refresh, ms)); // a few redraws while the room finishes building
          ['exhibition-ready', 'valence-sun-ready', 'enter-vr', 'exit-vr'].forEach(ev => sceneEl.addEventListener(ev, () => { refresh(); setTimeout(refresh, 500); }));
          if (sceneEl.canvas) sceneEl.canvas.addEventListener('webglcontextrestored', () => setTimeout(refresh, 300));
        }
        const env = new THREE.Scene();
        const geo = new THREE.SphereGeometry(50, 32, 16);
        const cols = [], p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i) / 50;
          let r, g, b;
          if (y > 0) { const t = Math.min(1, y * 1.4); r = 0.78 + 0.55 * t; g = 0.66 + 0.5 * t; b = 0.5 + 0.38 * t; }
          else { const t = Math.min(1, -y * 2); r = 0.55 - 0.42 * t; g = 0.43 - 0.34 * t; b = 0.3 - 0.24 * t; }
          cols.push(r, g, b);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
        env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(8, 40), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
        strip.material.color.setRGB(9, 8, 6.5); strip.rotation.x = Math.PI / 2; strip.position.y = 20;
        env.add(strip);
        const pm = new THREE.PMREMGenerator(renderer);
        const rt = pm.fromScene(env, 0.02);
        sceneEl.object3D.environment = rt.texture;
        sceneEl.object3D.environmentIntensity = 0.5;
        // The floor gets its own, weaker, reflection so it reads dark and polished rather than pale.
        ROOM.floorMats.forEach(m => { m.envMap = rt.texture; m.envMapIntensity = 0.42; m.needsUpdate = true; });
        pm.dispose();
      };
      if (sceneEl.hasLoaded) build(); else sceneEl.addEventListener('loaded', build, { once: true });
    },
  });

  /* ======================================================================
     TEXT drawn onto the walls (self-hosted: no font downloads)
     ====================================================================== */
  const FONT_STACK = "'Cormorant Garamond', 'Palatino Linotype', Palatino, Optima, Georgia, 'Times New Roman', serif";
  window.VALENCE_FONT = FONT_STACK;
  ROOM.helpers = { THREE, COLORS, COVE_ON, COVE_WASH, washMat, tiled, stoneMat, bronzeMat, glowMat, darkMat, mesh, stoneBox, glowBox, metricUV, seeded, makeFloorMat };

  // lines: array of strings; sizes: font size in pixels per line (at 400 px per meter)
  function textMesh(opts) {
    const ppm = 400, W = Math.round(opts.width * ppm), H = Math.round(opts.height * ppm);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.textBaseline = 'alphabetic';
    const lines = opts.lines, sizes = opts.sizes, track = opts.tracking || 0;
    const gap = opts.gap || 1.35;
    const total = sizes.reduce((a, s) => a + s * gap, 0);
    let y = (H - total) / 2 + sizes[0] * 0.95;
    lines.forEach((line, i) => {
      let size = sizes[i];
      const measure = () => {
        g.font = `${opts.weights ? opts.weights[i] : '400'} ${size}px ${FONT_STACK}`;
        const tr = (opts.trackings ? opts.trackings[i] : track) * size;
        const widths = [...line].map(ch => g.measureText(ch).width + tr);
        return { tr, widths, lineW: widths.reduce((a, b) => a + b, 0) - tr };
      };
      let { tr, widths, lineW } = measure();
      if (opts.fit && lineW > W * 0.96) { size = Math.floor(size * W * 0.96 / lineW); ({ tr, widths, lineW } = measure()); }   // long text: shrink to fit
      g.fillStyle = opts.colors ? opts.colors[i] : opts.color;
      let x = opts.align === 'left' ? 4 : (W - lineW) / 2;
      [...line].forEach((ch, k) => { g.fillText(ch, x, y); x += widths[k]; });
      y += size * gap;
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(opts.width, opts.height),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    m.renderOrder = 2;
    m.userData.noMirror = true;
    return m;
  }

  // Use in HTML:  <a-entity canvas-text="lines: VALENCE; sizes: 150; width: 4; height: 0.8"></a-entity>
  AFRAME.registerComponent('canvas-text', {
    schema: {
      lines: { type: 'string', default: 'TEXT' },        // separate lines with |
      sizes: { type: 'string', default: '100' },          // font size per line, separated by commas
      width: { default: 4 }, height: { default: 1 },
      color: { default: '#5b4630' },
      tracking: { default: 0.25 },                        // letter spacing, in "em"
      align: { default: 'center' },
    },
    init: function () {
      const d = this.data;
      this.el.setObject3D('mesh', textMesh({
        lines: d.lines.split('|'), sizes: d.sizes.split(',').map(Number),
        width: d.width, height: d.height, color: d.color, tracking: d.tracking, align: d.align,
      }));
    },
  });

  /* ======================================================================
     ART FRAME: wraps an <a-image> with a bronze frame, a warm halo of light,
     and a gallery spotlight. (Its interactive placard is added by placards.js.)
     ====================================================================== */
  AFRAME.registerComponent('art-frame', {
    schema: {
      width: { default: 3.4 }, height: { default: 2.34 },
      spot: { default: 55 },           // spotlight strength
      spotDistance: { default: 3.0 },  // how far in front of the work the lamp sits
    },
    init: function () {
      const d = this.data, w = d.width, h = d.height, g = new THREE.Group();

      // Dark backing board, a little larger than the work
      g.add(mesh(new THREE.BoxGeometry(w + 0.34, h + 0.34, 0.06), darkMat(0x15110e), 0, 0, -0.04, { receive: false }));
      // Slim bronze frame
      const t = 0.045, depth = 0.05;
      g.add(mesh(new THREE.BoxGeometry(w + t * 2, t, depth), bronzeMat(), 0, h / 2 + t / 2, 0.005, { receive: false }));
      g.add(mesh(new THREE.BoxGeometry(w + t * 2, t, depth), bronzeMat(), 0, -h / 2 - t / 2, 0.005, { receive: false }));
      g.add(mesh(new THREE.BoxGeometry(t, h, depth), bronzeMat(), -w / 2 - t / 2, 0, 0.005, { receive: false }));
      g.add(mesh(new THREE.BoxGeometry(t, h, depth), bronzeMat(), w / 2 + t / 2, 0, 0.005, { receive: false }));
      // Thin line of warm light just outside the backing
      const ow = w + 0.62, oh = h + 0.62, lt = 0.022;
      [[ow, lt, 0, oh / 2], [ow, lt, 0, -oh / 2], [lt, oh, -ow / 2, 0], [lt, oh, ow / 2, 0]].forEach(s =>
        g.add(glowBox(s[0], s[1], 0.02, s[2], s[3], -0.05)));
      // Soft glow on the stone around the work
      const halo = new THREE.Mesh(new THREE.PlaneGeometry((w + 0.34) / 0.44, (h + 0.34) / 0.44),
        new THREE.MeshBasicMaterial({ map: makeHaloTexture(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      halo.position.z = -0.055; halo.renderOrder = 1; halo.userData.noMirror = true; halo.userData.nightGlow = 0.35; g.add(halo);
      // Night-only backlight round the frame (invisible by day; daynight.js fades it in)
      const back = new THREE.Mesh(new THREE.PlaneGeometry((w + 0.34) / 0.66, (h + 0.34) / 0.66),
        new THREE.MeshBasicMaterial({ map: makeBacklightTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      back.position.z = -0.013; back.renderOrder = 1; back.userData.noMirror = true; back.userData.nightBack = 1; g.add(back); // (nightGlow: how much stronger daynight.js makes it at night)

      // Gallery spotlight from above and in front
      if (d.spot > 0) { // (spot: 0 = no light, used by the empty-slot placeholders; every light costs frame rate)
      const spot = new THREE.SpotLight(0xffe0b5, d.spot, 16, THREE.MathUtils.degToRad(36), 0.9, 2);
      spot.position.set(0, h / 2 + 3.2, d.spotDistance);
      spot.target.position.set(0, 0, 0);
      g.add(spot); g.add(spot.target); }

      this.el.setObject3D('frame', g);

    },
  });

  /* ======================================================================
     WALKING LIMITS: stops visitors from passing through walls.
     ====================================================================== */
  AFRAME.registerComponent('room-bounds', {
    schema: { margin: { default: 0.7 } },
    tick: function () { ROOM.clampToWalkable(this.el.object3D.position, this.data.margin); },
  });
  // The wall rule, shared with the headset walking (vr.js): pushes position p back inside the walkable space.
  ROOM.clampToWalkable = function (p, m) {
    {
      if (ROOM.extraWalkable && ROOM.extraWalkable(p, m)) return; // inside a passage or the rotunda
      const xMax = ROOM.halfWidth - m;
      if (p.x > xMax) p.x = xMax;
      if (p.x < -xMax) p.x = -xMax;
      if (p.z > ROOM.zEntrance - m) p.z = ROOM.zEntrance - m;
      if (ROOM.endGate) { if (p.z < ROOM.zApseStart + m) p.z = ROOM.zApseStart + m; return; }   // a flat end wall
      if (p.z < ROOM.zApseStart) { // inside the curved end: stay within the circle
        const dz = p.z - ROOM.zApseStart, dist = Math.hypot(p.x, dz), max = ROOM.halfWidth - m;
        if (dist > max) { p.x *= max / dist; p.z = ROOM.zApseStart + dz * max / dist; }
      }
    }
  };
})();
