// VALENCE — detail panel.
// What hangs in the gallery is defined in data/exhibition.js. This file only
// controls the information panel that opens when a visitor clicks an artwork.

const panel = document.getElementById('detail-panel');
const kicker = document.getElementById('detail-kicker');
const title = document.getElementById('detail-title');
const creator = document.getElementById('detail-creator');
const medium = document.getElementById('detail-medium');
const description = document.getElementById('detail-description');
const supportLink = document.getElementById('support-link');
const supportNotice = document.getElementById('support-notice');
const extraLinks = document.getElementById('extra-links');
const closePanel = document.getElementById('close-panel');

// Link checks live in placards.js (window.VALENCE_LINKS) so the panel and the 3D placards agree.
const { safeUrl, xUrl } = window.VALENCE_LINKS;

function addExtraLink(label, href) {
  const a = document.createElement('a');
  a.className = 'extra-link';
  a.textContent = label;
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  extraLinks.appendChild(a);
}

function showWork(id) {
  const index = exhibition.works.findIndex(w => w.id === id);
  const work = exhibition.works[index];
  if (!work) return;

  kicker.textContent = `EXHIBIT ${String(index + 1).padStart(2, '0')}`;
  title.textContent = work.title;
  creator.textContent = work.creator;
  medium.textContent = work.medium || '';
  medium.hidden = !work.medium;
  if (window.VALENCE_fillRich) window.VALENCE_fillRich(description, work.description); else description.textContent = work.description;

  // Main support button: only active once the creator has approved a link.
  const support = safeUrl(work.supportUrl);
  supportLink.hidden = !support;
  supportNotice.hidden = Boolean(support);
  if (support) supportLink.href = support;
  else supportLink.removeAttribute('href');

  // Optional extras
  extraLinks.replaceChildren();
  const x = xUrl(work.xHandle);
  if (x) addExtraLink(`${work.xHandle.startsWith('@') ? work.xHandle : '@' + work.xHandle} on X ↗`, x);
  const collect = safeUrl(work.collectibleUrl);
  if (collect) addExtraLink('Collect this work ↗', collect);

  panel.hidden = false;
  closePanel.focus();
}

// Artworks are created by gallery.js after the page loads, so listen on the whole scene
// and react when the clicked thing is an artwork.
const scene = document.querySelector('a-scene');
scene.addEventListener('click', event => {
  const target = event.target;
  // A film screen opens the floating player when clicked (see gallery.js); its details open from its placard.
  if (target && target.dataset && target.dataset.video) return;
  if (target && target.classList && target.classList.contains('clickable') && target.dataset.workId) {
    // In a headset the web panel can't be seen, so open the 3D placard card instead.
    if (scene.is('vr-mode') && target.parentEl) target.parentEl.emit('placard-open', null, false);
    // On a normal screen the picture opens in the floating viewer (player.js); details open from the placard's ABOUT button.
    else if (window.VALENCE_PLAYER) window.VALENCE_PLAYER.open(target.dataset.workId);
    else showWork(target.dataset.workId);
  }
});

closePanel.addEventListener('click', () => { panel.hidden = true; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') panel.hidden = true;
});
