/* Edel — ruhige Einblendung beim Scrollen und Kopfzeilen-Zustand.
   Ohne Bewegung bei prefers-reduced-motion; ohne JS bleibt alles sichtbar. */
(function () {
  'use strict';
  var reduziert = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function kopf() { document.body.classList.toggle('e-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', kopf, { passive: true });

  function start() {
    kopf();
    if (reduziert || !('IntersectionObserver' in window)) return;
    var ziele = document.querySelectorAll(
      '.section .center, .entry-card, .process-step, .suit-card, .security-point, .security-visual, .faq-wrap, .final-cta .container,' +
      '.m-section .center, .m-entry-card, .m-timeline li, .m-suit-card, .m-security-point, .m-finalcta > *, .ks'
    );
    var io = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('e-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(ziele, function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) return; /* bereits sichtbar: nicht verstecken */
      el.classList.add('e-reveal');
      el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      io.observe(el);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
