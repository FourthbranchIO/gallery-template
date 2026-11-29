// Puts the gallery's name and labels (the `site` block at the top of data/exhibition.js) into the page.
(function () {
  function apply() {
    if (typeof exhibition === 'undefined' || !exhibition.site) return;
    const s = exhibition.site;
    document.querySelectorAll('[data-site]').forEach(el => {
      const v = s[el.getAttribute('data-site')];
      if (v) el.textContent = v;
    });
    if (s.pageTitle) document.title = s.pageTitle;
    if (s.name) { const l = document.getElementById('loader'); if (l) l.setAttribute('aria-label', 'Loading ' + s.name); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();
