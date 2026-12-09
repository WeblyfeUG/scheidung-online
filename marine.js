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
