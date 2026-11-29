// VALENCE — phone and tablet controls, and the fading instruction box.
//
// 1. On a touch screen there is no keyboard, so a round WALK pad appears in the bottom-left
//    corner. Push it in the direction you want to go. Drag anywhere else on the picture to look.
//    (The pad simply "holds down" W, A, S or D for you, so walls and doorways behave the same.)
// 2. The "Explore the room" box fades away once the visitor has walked a little.
(function () {
  const scene = document.querySelector('a-scene');
  const viewer = document.getElementById('viewer');
  const box = document.querySelector('.instruction');
  if (!scene || !viewer) return;

  let touchMode = false, pad = null, knob = null;
  let padId = null, padCx = 0, padCy = 0;       // the finger on the walk pad
  let lookId = null, lookX = 0, lookY = 0;      // the finger that is looking around
  const REACH = 42;      // how far the knob can travel, in pixels
  const DEADZONE = 0.3;  // ignore tiny pushes
  const MAX_PITCH = 0.7; // how far up/down a drag can tilt the view (radians)

  function hold(right, forward) {
    const wasd = viewer.components['wasd-controls'];
    if (!wasd) return;
    const set = (code, on) => { if (on) wasd.keys[code] = true; else delete wasd.keys[code]; };
    set('KeyW', forward > DEADZONE); set('KeyS', forward < -DEADZONE);
    set('KeyD', right > DEADZONE);   set('KeyA', right < -DEADZONE);
  }
  function findTouch(list, id) { for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i]; return null; }

  function buildPad() {
    pad = document.createElement('div');
    pad.className = 'walk-pad';
    pad.setAttribute('role', 'application');
    pad.setAttribute('aria-label', 'Walk pad: push in the direction you want to walk');
    knob = document.createElement('div');
    knob.className = 'walk-knob';
    knob.textContent = 'WALK';
    pad.appendChild(knob);
    document.body.appendChild(pad);

    const move = t => {
      let dx = t.clientX - padCx, dy = t.clientY - padCy;
      const d = Math.hypot(dx, dy);
      if (d > REACH) { dx *= REACH / d; dy *= REACH / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      hold(dx / REACH, -dy / REACH);
    };
    const release = () => { padId = null; knob.style.transform = ''; pad.classList.remove('is-active'); hold(0, 0); };

    pad.addEventListener('touchstart', e => {
      e.preventDefault();
      if (padId !== null) return;
      const t = e.changedTouches[0], r = pad.getBoundingClientRect();
      padId = t.identifier; padCx = r.left + r.width / 2; padCy = r.top + r.height / 2;
      pad.classList.add('is-active');
      move(t);
    }, { passive: false });
    pad.addEventListener('touchmove', e => {
      e.preventDefault();
      const t = findTouch(e.changedTouches, padId);
      if (t) move(t);
    }, { passive: false });
    ['touchend', 'touchcancel'].forEach(type => pad.addEventListener(type, e => {
      if (findTouch(e.changedTouches, padId)) release();
    }));
    window.addEventListener('blur', release);
    scene.addEventListener('enter-vr', () => { release(); pad.hidden = true; });
    scene.addEventListener('exit-vr', () => { pad.hidden = false; });
  }

  // A small button for people who find the "move your phone to look around" effect tiring.
  // Off: the phone's motion sensors are ignored and you look by dragging only. The choice is remembered.
  function buildMotionToggle() {
    let on = true;
    try { on = localStorage.getItem('valence-motion') !== 'off'; } catch (e) {}
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'motion-toggle';
    const apply = () => {
      viewer.setAttribute('look-controls', 'magicWindowTrackingEnabled', on);
      btn.textContent = on ? 'MOTION ON' : 'MOTION OFF';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? 'Motion look-around is on. Tap to turn off.' : 'Motion look-around is off. Tap to turn on.');
      btn.classList.toggle('is-off', !on);
    };
    btn.addEventListener('click', () => { on = !on; try { localStorage.setItem('valence-motion', on ? 'on' : 'off'); } catch (e) {} apply(); });
    apply();
    document.body.appendChild(btn);
    scene.addEventListener('enter-vr', () => { btn.hidden = true; });
    scene.addEventListener('exit-vr', () => { btn.hidden = false; });
  }

  // A small button that swaps the two sides: walk pad on the right (the default, easiest with the right thumb) or on the left.
  // The choice is remembered on that phone.
  function buildHandToggle() {
    let left = false;
    try { left = localStorage.getItem('valence-hand') === 'left'; } catch (e) {}
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hand-toggle';
    const apply = () => {
      document.body.classList.toggle('hand-left', left);
      btn.textContent = left ? '\u21C4 RIGHT-HANDED' : '\u21C4 LEFT-HANDED';
      btn.setAttribute('aria-label', left ? 'Controls are set for the left hand. Tap to put the walk pad on the right again.' : 'Controls are set for the right hand. Tap to put the walk pad on the left.');
    };
    btn.addEventListener('click', () => { left = !left; try { localStorage.setItem('valence-hand', left ? 'left' : 'right'); } catch (e) {} apply(); });
    apply();
    document.body.appendChild(btn);
    scene.addEventListener('enter-vr', () => { btn.hidden = true; });
    scene.addEventListener('exit-vr', () => { btn.hidden = false; });
  }

  function enableTouch() {
    if (touchMode) return;
    touchMode = true;
    document.body.classList.add('touch');
    // A-Frame's own touch-look only understands one finger, so with a thumb on the walk pad it
    // would stop working. We switch it off and do the looking ourselves (below).
    viewer.setAttribute('look-controls', 'touchEnabled', false);
    buildPad();
    buildMotionToggle();
    buildHandToggle();
    if (box) {
      const lines = box.querySelectorAll('span');
      if (lines[0]) lines[0].textContent = 'Drag to look around.';
      if (lines[1]) lines[1].textContent = 'Push the WALK pad to move.';
      if (lines[2]) lines[2].textContent = 'Tap an artwork or its placard.';
    }
  }

  function startLook(e) {
    enableTouch();
    if (lookId !== null || scene.is('vr-mode')) return;
    const t = e.changedTouches[0];
    lookId = t.identifier; lookX = t.pageX; lookY = t.pageY;
  }
  function moveLook(e) {
    if (lookId === null) return;
    const t = findTouch(e.touches, lookId), lc = viewer.components['look-controls'];
    if (!t || !lc) return;
    const w = (scene.canvas && scene.canvas.clientWidth) || window.innerWidth;
    lc.yawObject.rotation.y += Math.PI * (t.pageX - lookX) / w;
    const pitch = lc.pitchObject.rotation.x + 0.6 * Math.PI * (t.pageY - lookY) / w;
    lc.pitchObject.rotation.x = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
    lookX = t.pageX; lookY = t.pageY;
  }
  function endLook(e) { if (findTouch(e.changedTouches, lookId)) lookId = null; }

  function ready() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enableTouch();
    /* Touch listening. All four touch events are listened for at the very top (the window, capture phase) instead of on the
       picture itself. On iPhones, listening only on the canvas let drags go missing: with the troubleshooting panel on (which
       listens this way) dragging worked, without it, it didn't. We still only start a look-drag when the finger lands on the picture. */
    const opts = { capture: true, passive: true };
    const onCanvas = e => { const cv = scene.canvas || document.querySelector('canvas.a-canvas'); return !!cv && (e.target === cv || cv.contains(e.target)); };
    window.addEventListener('touchstart', e => { if (onCanvas(e)) startLook(e); }, opts);
    window.addEventListener('touchmove', moveLook, opts);
    window.addEventListener('touchend', endLook, opts);
    window.addEventListener('touchcancel', endLook, opts);
    /* The iPhone fix that was found by testing: asking the page "what is at this spot?" a few times a second keeps iOS's
       touch handling awake, and without it drags on the picture were being dropped. It costs next to nothing.
       (Add ?touch=off to the address to switch it off for comparison.) */
    if (!/[?&]touch=off\b/.test(location.search)) setInterval(() => { document.elementFromPoint(0, 0); }, 250);

    // Fade the instruction box once the visitor has walked about a step and a half.
    if (box) {
      const start = viewer.object3D.position.clone();
      const timer = setInterval(() => {
        if (viewer.object3D.position.distanceTo(start) < 1.2 || scene.is('vr-mode')) return;
        box.classList.add('is-faded');
        clearInterval(timer);
      }, 300);
    }
  }
  /* iPhone / iPad fix. A-Frame's look-controls (what turns your finger drags and phone motion into looking) asks the
     scene's "device orientation permission" part whether motion access was granted, the moment it starts. If it starts
     before that part exists (which depends on load timing), it crashes on iOS and looking stops working in every browser,
     while walking keeps working. So the look-controls are not in index.html any more: they are added here, once the scene
     has fully loaded and everything they depend on exists. (An old index.html that still has them is handled too: they
     are removed and added again.) */
  function addLookControls() {
    if (viewer.hasAttribute('look-controls')) viewer.removeAttribute('look-controls');
    viewer.setAttribute('look-controls', 'pointerLockEnabled: false');
  }
  /* Troubleshooting panel: add ?debug=1 to the page address (for example your-website.com/?debug=1) and a small green
     panel appears with what the touch controls are doing. Nothing shows unless you ask for it. */
  if (/[?&]debug\b/.test(location.search)) {
    const o = document.createElement('pre');
    o.style.cssText = 'position:fixed;top:64px;left:6px;right:6px;z-index:1000000;margin:0;padding:6px 8px;font:10.5px/1.35 ui-monospace,Menlo,monospace;color:#7dff9a;background:rgba(0,0,0,.78);pointer-events:none;white-space:pre-wrap;max-height:55vh;overflow:hidden;border-radius:6px';
    document.body.appendChild(o);
    const c = { start: 0, move: 0, end: 0, cancel: 0 }, errs = []; let lastStart = '-', lastMove = '-';
    const desc = el => el ? (el.tagName + (el.id ? '#' + el.id : '') + (el.className && el.className.baseVal === undefined ? '.' + String(el.className).split(' ')[0] : '')) : 'none';
    window.addEventListener('error', e => errs.push(String(e.message).slice(0, 90)));
    window.addEventListener('unhandledrejection', e => errs.push('promise: ' + String(e.reason).slice(0, 80)));
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(t => window.addEventListener(t, e => {
      const k = t.slice(5); c[k]++;
      if (t === 'touchstart') { const p = e.changedTouches[0]; lastStart = desc(e.target) + ' top=' + desc(document.elementFromPoint(p.clientX, p.clientY)); }
      if (t === 'touchmove' && e.cancelable === false) lastMove = 'not cancelable';
    }, { capture: true, passive: true }));
    setInterval(() => {
      const lc = viewer.components['look-controls'], cam = viewer.object3D.rotation, cvs = scene.canvas;
      const perm = scene.components['device-orientation-permission-ui'];
      let mo = '?'; try { mo = localStorage.getItem('valence-motion'); } catch (e) { mo = 'storage blocked'; }
      o.textContent = [
        'touch events (window): start ' + c.start + ' move ' + c.move + ' end ' + c.end + ' cancel ' + c.cancel,
        'last touchstart: ' + lastStart,
        'our lookId: ' + lookId + '   touchMode: ' + touchMode + '   vr-mode: ' + scene.is('vr-mode'),
        'look-controls: ' + (lc ? 'yes' : 'NO') + '  touchEnabled ' + (lc && lc.data.touchEnabled) + '  enabled ' + (lc && lc.data.enabled) + '  magicWindow ' + (lc && lc.data.magicWindowTrackingEnabled),
        'yaw ' + (lc && lc.yawObject ? lc.yawObject.rotation.y.toFixed(2) : '-') + '  pitch ' + (lc && lc.pitchObject ? lc.pitchObject.rotation.x.toFixed(2) : '-') + '   camera y ' + cam.y.toFixed(2) + ' x ' + cam.x.toFixed(2),
        'canvas: ' + (cvs ? cvs.clientWidth + 'x' + cvs.clientHeight + ' touch-action ' + getComputedStyle(cvs).touchAction : 'NONE') + '   loader: ' + (document.getElementById('loader') ? (document.getElementById('loader').hidden ? 'gone' : 'present') : 'none'),
        'motion saved: ' + mo + '   permission asked: ' + (typeof DeviceOrientationEvent !== 'undefined' && !!DeviceOrientationEvent.requestPermission) + '  granted: ' + (perm ? perm.permissionGranted : 'n/a'),
        'errors: ' + (errs.length ? errs.slice(-4).join(' | ') : 'none')
      ].join('\n');
    }, 250);
  }
  if (scene.hasLoaded) { addLookControls(); ready(); }
  else { scene.addEventListener('loaded', addLookControls, { once: true }); scene.addEventListener('loaded', ready, { once: true }); }
})();
