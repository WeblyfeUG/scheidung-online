/* Hinweis Trennungsjahr im Online-Antrag (Abstimmung 02./03.12.2026).
   Erscheint, wenn „Nein“ gewählt ist oder der Trennungsbeginn weniger als ein Jahr zurückliegt.
   Das Absenden bleibt möglich – die Kanzlei prüft persönlich und meldet sich. */
(function () {
  'use strict';
  var TEXT = '<strong>Gut zu wissen:</strong> Ein Scheidungsantrag ist in der Regel erst nach Ablauf des Trennungsjahres möglich. ' +
    'Sie können Ihre Angaben trotzdem schon jetzt senden – wir prüfen Ihre Situation persönlich, melden uns bei Ihnen und sagen Ihnen, ab wann ein Antrag möglich ist.';
  var ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';

  function monateSeit(wert) {
    var b = new Date(wert), h = new Date();
    if (!wert || isNaN(b) || b > h) return null;
    var m = (h.getFullYear() - b.getFullYear()) * 12 + (h.getMonth() - b.getMonth());
    if (h.getDate() < b.getDate()) m -= 1;
    return m;
  }

  function init(form) {
    var radio = form.querySelector('input[name="t_jahr_getrennt"]');
    if (!radio) return;
    var feld = radio.closest('.wz-field');
    var box = document.createElement('div');
    box.className = 'wz-legal-note tj-hinweis';
    box.setAttribute('role', 'status');
    box.hidden = true;
    box.innerHTML = ICON + '<span>' + TEXT + '</span>';
    feld.appendChild(box);
    var beginn = form.querySelector('#t_beginn');

    /* Hinweis, wenn Antwort und Datum nicht zusammenpassen (blockiert nicht) */
    var widerspruch = document.createElement('div');
    widerspruch.className = 'wz-legal-note tj-widerspruch';
    widerspruch.setAttribute('role', 'status');
    widerspruch.hidden = true;
    widerspruch.innerHTML = ICON + '<span><strong>Bitte kurz prüfen:</strong> Ihre Antwort und der angegebene Trennungsbeginn passen nicht ganz zusammen. Eine ungefähre Angabe genügt — wir klären die Einzelheiten persönlich mit Ihnen.</span>';
    feld.appendChild(widerspruch);

    function pruefen() {
      var gewaehlt = form.querySelector('input[name="t_jahr_getrennt"]:checked');
      var nein = gewaehlt && gewaehlt.value === 'Nein';
      var ja = gewaehlt && gewaehlt.value === 'Ja';
      var m = beginn ? monateSeit(beginn.value) : null;
      box.hidden = !(nein || (m !== null && m < 12));
      widerspruch.hidden = !(m !== null && ((nein && m >= 12) || (ja && m < 12)));
    }
    form.addEventListener('change', function (e) {
      if (e.target && (e.target.name === 't_jahr_getrennt' || e.target.id === 't_beginn')) pruefen();
    });
    if (beginn) beginn.addEventListener('input', pruefen);
    pruefen();
  }

  function start() { Array.prototype.forEach.call(document.querySelectorAll('#wz-form'), init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
