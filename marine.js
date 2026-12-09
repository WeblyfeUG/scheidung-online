/* Hero: sanfte Parallaxe (nur Desktop, nur ohne reduzierte Bewegung) */
(function () {
  var hero = document.querySelector('.hero--photo');
  if (!hero || !window.matchMedia) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !window.matchMedia('(hover: hover) and (min-width: 981px)').matches) return;
  var layers = hero.querySelectorAll('[data-depth], .mh-orbit, .mh-card, .mh-cut');
  var depth = { 'mh-orbit': 14, 'mh-card': -18, 'mh-cut': 6 };
  var raf = 0, tx = 0, ty = 0;
  hero.addEventListener('mousemove', function (e) {
    var r = hero.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    if (!raf) raf = requestAnimationFrame(apply);
  });
  hero.addEventListener('mouseleave', function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(apply); });
  function apply() {
    raf = 0;
    layers.forEach(function (el) {
      var d = depth[el.classList[0]] || depth[el.classList[el.classList.length - 1]] || 8;
      el.style.translate = (tx * d).toFixed(1) + 'px ' + (ty * d).toFixed(1) + 'px';
    });
  }
})();

/* Online-Antrag (Desktop): mitlaufende Schritt-Leiste links */
(function () {
  var grid = document.querySelector('#antrag .wz-grid');
  if (!grid) return;
  var steps = [].slice.call(grid.querySelectorAll('.wz-step[data-step]'));
  if (!steps.length) return;
  var rail = document.createElement('nav');
  rail.className = 'mz-rail';
  rail.setAttribute('aria-label', 'Fortschritt im Online-Antrag');
  var html = '<p class="mz-rail-k">Ihr Online-Antrag</p><ol class="mz-steps">';
  steps.forEach(function (s, i) {
    var t = (s.querySelector('.wz-step-num') || {}).textContent || ('Schritt ' + (i + 1));
    t = t.replace(/^Schritt\s*\d+\s*·\s*/, '');
    html += '<li data-n="' + s.getAttribute('data-step') + '"><span class="mz-n">' + (i + 1) + '</span><span class="mz-t">' + t + '</span></li>';
  });
  html += '</ol><p class="mz-rail-time"><span id="mz-time"></span></p>' +
    '<div class="mz-rail-note"><strong>Unverbindlich.</strong> Ihre Angaben werden erst nach Ihrer Bestätigung übermittelt und persönlich geprüft.</div>';
  rail.innerHTML = html;
  grid.insertBefore(rail, grid.firstChild);
  var items = rail.querySelectorAll('li');
  var pct = document.querySelector('#antrag .wz-pct');
  var success = document.getElementById('success');
  function sync() {
    var active = grid.querySelector('.wz-step.active');
    var n = active ? parseInt(active.getAttribute('data-step'), 10) : 0;
    var done = success && (success.classList.contains('show') || success.classList.contains('active') || getComputedStyle(success).display !== 'none');
    items.forEach(function (li) {
      var k = parseInt(li.getAttribute('data-n'), 10);
      var c = done || k < n ? 'done' : k === n ? 'on' : '';
      if (li.className !== c) li.className = c;
      if (k === n && !done) { if (!li.hasAttribute('aria-current')) li.setAttribute('aria-current', 'step'); } else if (li.hasAttribute('aria-current')) li.removeAttribute('aria-current');
    });
    var t = document.getElementById('mz-time');
    var txt = done ? 'Geschafft — vielen Dank!' : (pct ? pct.textContent.trim() : '');
    if (t && t.textContent !== txt) t.textContent = txt;
  }
  var mo = new MutationObserver(sync);
  steps.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  if (pct) mo.observe(pct, { childList: true, characterData: true, subtree: true });
  if (success) mo.observe(success, { attributes: true, attributeFilter: ['class', 'style'] });
  sync();
})();

/* Schnell-Check am Desktop (gleiche Logik wie mobil) */
(function () {
  var quiz = document.querySelector('.sq-desk');
  if (!quiz) return;
  var ans = {};
  quiz.querySelectorAll('.sq-q').forEach(function (q) {
    q.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        q.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
        ans[q.getAttribute('data-q')] = b.getAttribute('data-v');
        if (Object.keys(ans).length === 3) {
          var gut = ans['0'] === 'ja' && ans['1'] === 'ja' && ans['2'] === 'nein';
          quiz.querySelector('#sq-ok').hidden = !gut;
          quiz.querySelector('#sq-talk').hidden = gut;
        }
      });
    });
  });
})();

/* Menü-Knopf: Beschriftung folgt dem Zustand (öffnen / schließen) */
(function () {
  ['m-burger', 'nav-toggle'].forEach(function (id) {
    var b = document.getElementById(id);
    if (!b || !window.MutationObserver) return;
    var set = function () { b.setAttribute('aria-label', b.getAttribute('aria-expanded') === 'true' ? 'Menü schließen' : 'Menü öffnen'); };
    new MutationObserver(set).observe(b, { attributes: true, attributeFilter: ['aria-expanded'] });
    set();
  });
})();
