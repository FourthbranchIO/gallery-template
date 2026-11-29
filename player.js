// VALENCE — floating viewer for films and still images.
// Clicking an artwork in the gallery opens it in this window over the room (not in a headset,
// where a flat web page can't be seen; there films play on the in-room screen and stills open the 3D placard).
// Films use the browser's own video controls (play/pause, scrubbing, volume, full screen).
// Stills fit the window; click the picture to zoom in to full size and scroll around, click again to zoom out.
// PREV / NEXT (or the left and right arrow keys) step through the exhibition in label order without closing the viewer.
(function () {
  const { safeUrl } = window.VALENCE_LINKS;
  let box, video, img, titleEl, creatorEl, mediumEl, descEl, link, kickerEl, countEl, openId = null, pausedRoom = false;

  function build() {
    box = document.createElement('div');
    box.className = 'film-player';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Artwork viewer');
    box.innerHTML =
      '<div class="film-card">' +
        '<button class="film-close" type="button" aria-label="Close">&times;</button>' +
        '<div class="film-stage"><video playsinline controls controlsList="nodownload" preload="metadata"></video><img class="film-image" alt="" hidden></div>' +
        '<div class="film-info">' +
          '<div class="film-head"><div class="film-kicker"></div>' +
            '<div class="film-nav">' +
              '<button class="film-prev" type="button" aria-label="Previous work">&lsaquo; PREV</button>' +
              '<span class="film-count" aria-hidden="true"></span>' +
              '<button class="film-next" type="button" aria-label="Next work">NEXT &rsaquo;</button>' +
            '</div></div>' +
          '<h2 class="film-title"></h2>' +
          '<p class="film-creator"></p>' +
          '<p class="film-medium"></p>' +
          '<p class="film-desc"></p>' +
          '<a class="support-link film-support" target="_blank" rel="noopener noreferrer" hidden>Support the creator</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(box);
    video = box.querySelector('video');
    img = box.querySelector('.film-image');
    img.addEventListener('click', () => {
      const stage = img.parentElement, zoomed = stage.classList.toggle('is-zoomed');
      img.title = zoomed ? 'Click to zoom out' : 'Click to zoom in';
      if (zoomed) { stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2; stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2; }
    });
    titleEl = box.querySelector('.film-title');
    creatorEl = box.querySelector('.film-creator');
    mediumEl = box.querySelector('.film-medium');
    descEl = box.querySelector('.film-desc');
    kickerEl = box.querySelector('.film-kicker');
    link = box.querySelector('.film-support');
    countEl = box.querySelector('.film-count');
    box.querySelector('.film-prev').addEventListener('click', () => step(-1));
    box.querySelector('.film-next').addEventListener('click', () => step(1));
    box.querySelector('.film-close').addEventListener('click', close);
    box.addEventListener('mousedown', e => { if (e.target === box) close(); });
    // keep walking keys (WASD) from moving the visitor while the player is open
    ['keydown', 'keyup'].forEach(type => window.addEventListener(type, e => {
      if (!box || box.hidden) return;
      if (type === 'keydown' && e.key === 'Escape' && !document.fullscreenElement) { close(); }
      // left / right arrows: previous / next work. Not while the film has the keyboard (there the arrows
      // skip back and forward in the film), is full screen, or while a picture is zoomed in.
      if (type === 'keydown' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const filmFull = document.fullscreenElement && box.contains(document.fullscreenElement);
        const zoomed = img.parentElement.classList.contains('is-zoomed');
        if (!filmFull && !zoomed && document.activeElement !== video) { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
      }
      e.stopImmediatePropagation();
    }, true));
  }

  // In browser full screen only the full-screen element (the 3D scene) is shown, so the viewer is moved
  // inside it while it is open, and back to the page afterwards.
  function place() {
    if (!box) return;
    const fs = document.fullscreenElement;
    if (fs && box.contains(fs)) return;             // the film itself is full screen: leave the viewer alone
    const target = fs && fs.tagName === 'A-SCENE' ? fs : document.body;
    if (box.parentNode !== target) target.appendChild(box);
  }
  document.addEventListener('fullscreenchange', () => { if (box && !box.hidden) place(); });

  // Move to the previous (-1) or next (+1) work in label order, wrapping round at the ends.
  function step(dir) {
    const works = exhibition.works, i = works.findIndex(w => w.id === openId);
    if (i < 0 || works.length < 2) return;
    open(works[(i + dir + works.length) % works.length].id, true);
  }

  function open(id, stepping) {
    const index = exhibition.works.findIndex(w => w.id === id);
    const work = exhibition.works[index];
    if (!work) return;
    const isFilm = work.type === 'video';
    if (!box) build();
    // stop any film playing on a room screen
    document.querySelectorAll('[video-screen]').forEach(o => { const c = o.components['video-screen']; if (c && c.playing) c.toggle(false); });
    kickerEl.textContent = 'EXHIBIT ' + String(index + 1).padStart(2, '0');
    countEl.textContent = (index + 1) + ' / ' + exhibition.works.length;
    titleEl.textContent = work.title;
    creatorEl.textContent = work.creator;
    mediumEl.textContent = work.medium || '';
    mediumEl.hidden = !work.medium;
    const dtxt = work.description && work.description !== work.medium ? work.description : '';
    if (window.VALENCE_fillRich) window.VALENCE_fillRich(descEl, dtxt); else descEl.textContent = dtxt;
    descEl.hidden = !descEl.textContent;
    const href = safeUrl(work.supportUrl);
    link.hidden = !href;
    if (href) link.href = href;
    const stage = img.parentElement;
    stage.classList.remove('is-zoomed');
    stage.classList.toggle('is-still', !isFilm);
    video.hidden = !isFilm;
    img.hidden = isFilm;
    if (isFilm) {
      img.removeAttribute('src');
      video.poster = work.poster || '';
      video.src = work.media;
    } else {
      if (video.getAttribute('src')) { video.pause(); video.removeAttribute('src'); video.removeAttribute('poster'); video.load(); }
      if (stepping) img.removeAttribute('src'); // don't show the previous picture while the new one loads
      img.alt = work.title + ' by ' + work.creator;
      img.title = 'Click to zoom in';
      img.src = work.media;
    }
    openId = id;
    place();
    box.hidden = false;
    document.body.classList.add('player-open');
    // stop drawing the 3D room behind the player so the film gets the whole graphics chip
    const sc = document.querySelector('a-scene');
    if (sc && sc.isPlaying) { sc.pause(); pausedRoom = true; }
    const panel = document.getElementById('detail-panel'); if (panel) panel.hidden = true;
    if (isFilm) { const p = video.play(); if (p && p.catch) p.catch(() => {}); } // if sound is blocked, the visitor presses play
    if (!stepping) box.querySelector('.film-close').focus({ preventScroll: true });
    // fetch the neighbouring stills quietly so PREV / NEXT feel instant (films only load when opened)
    [-1, 1].forEach(d => { const w = exhibition.works[(index + d + exhibition.works.length) % exhibition.works.length]; if (w && w.type !== 'video') { const pre = new Image(); pre.src = w.media; } });
  }

  function close() {
    if (!box || box.hidden) return;
    if (document.fullscreenElement && box.contains(document.fullscreenElement)) document.exitFullscreen().catch(() => {});
    video.pause();
    video.removeAttribute('src');
    video.load();
    img.removeAttribute('src');
    img.parentElement.classList.remove('is-zoomed');
    box.hidden = true;
    if (box.parentNode !== document.body) document.body.appendChild(box);
    document.body.classList.remove('player-open');
    openId = null;
    const sc = document.querySelector('a-scene');
    if (pausedRoom && sc) sc.play();
    pausedRoom = false;
  }

  window.VALENCE_PLAYER = { open, close, get isOpen() { return !!box && !box.hidden; } };
})();
