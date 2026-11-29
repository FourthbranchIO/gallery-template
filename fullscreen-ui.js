// VALENCE — keep the on-screen text and buttons visible in full screen.
// In browser full screen only the full-screen element (the 3D scene) is shown, so the title, instructions,
// bottom bar, info panel and phone buttons are moved inside it while the page is full screen,
// and put back where they were when it ends. (The film viewer does the same for itself in player.js.)
(function () {
  // ---- Full screen button on computers ----
  // A-Frame's own button treats full screen as "VR mode" and full-screens only the 3D canvas, which hides the title,
  // the instructions and the floating viewer, and makes clicks on artworks act as if in a headset. On a computer
  // without a headset we take over the button and put the whole page full screen instead. Phones, tablets and real
  // headsets keep A-Frame's own behaviour.
  let headset = false;
  try { if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(ok => { headset = !!ok; }).catch(() => {}); } catch (e) {}
  const isPhoneOrTablet = () => (window.AFRAME && AFRAME.utils.device.isMobile && AFRAME.utils.device.isMobile()) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  document.addEventListener('click', e => {
    const btn = e.target.closest && e.target.closest('.a-enter-vr-button');
    if (!btn || headset || isPhoneOrTablet()) return;
    const root = document.documentElement;
    const req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) return;                                  // no full screen support: leave it to A-Frame
    e.stopImmediatePropagation(); e.preventDefault();
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else req.call(root);
  }, true);

  const PARTS = ['.site-header', '.instruction', '.bottom-bar', '#detail-panel', '.walk-pad', '.motion-toggle', '.hand-toggle', '.time-toggle'];
  const origin = new Map(); // element -> { parent, next }

  function sync() {
    const fs = document.fullscreenElement;
    const intoScene = fs && fs.tagName === 'A-SCENE' ? fs : null;
    PARTS.forEach(sel => {
      const el = document.querySelector(sel);
      if (!el) return;
      if (intoScene) {
        if (el.parentNode !== intoScene) {
          if (!origin.has(el)) origin.set(el, { parent: el.parentNode, next: el.nextSibling });
          intoScene.appendChild(el);
        }
      } else if (origin.has(el)) {
        const o = origin.get(el);
        if (el.parentNode !== o.parent) {
          if (o.next && o.next.parentNode === o.parent) o.parent.insertBefore(el, o.next); else o.parent.appendChild(el);
        }
        origin.delete(el);
      }
    });
  }
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
})();
