/* Online-Widerrufsfunktion: Schritt 1 „Vertrag widerrufen“, Schritt 2 „Widerruf bestätigen“,
   danach Eingangsbestätigung mit Datum/Uhrzeit (Mail kommt vom Server). */
(function () {
  'use strict';
  var form = document.getElementById('wr-form');
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var pruefen = $('wr-pruefen'), fertig = $('wr-fertig'), fehler = $('wr-fehler'), senden = $('wr-senden');
  if (window.SOGuard) SOGuard.protect(form);
  var daten = null;
  function wert(id) { return $(id).value.trim(); }
  function feld(id, bad) { var f = $(id).closest('.fld'); if (f) f.classList.toggle('bad', bad); }
  function erklaerung(d) {
    return 'Hiermit widerrufe ich den von mir abgeschlossenen Vertrag über die Erbringung der folgenden Dienstleistung: Durchführung der Ehescheidung.\n\n' +
      'Scheidungsmandat vom: ' + (d.mandat_datum || '–') + '\nAktenzeichen: ' + (d.aktenzeichen || '–') + '\nName: ' + d.name +
      '\nAnschrift: ' + (d.anschrift || '–') + '\nE-Mail: ' + d.email;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = wert('wr-name'), email = wert('wr-email');
    var nameFehler = !name || (window.SOGuard && SOGuard.check('name', name));
    var mailFehler = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    feld('wr-name', !!nameFehler); feld('wr-email', mailFehler);
    if (nameFehler) { $('wr-name').focus(); return; }
    if (mailFehler) { $('wr-email').focus(); return; }
    daten = { name: name, email: email, anschrift: wert('wr-anschrift'), mandat_datum: wert('wr-datum'), aktenzeichen: wert('wr-az') };
    $('wr-text').textContent = erklaerung(daten);
    form.hidden = true; pruefen.hidden = false; fehler.innerHTML = '';
    pruefen.scrollIntoView({ behavior: 'smooth', block: 'start' });
    senden.focus({ preventScroll: true });
  });
  $('wr-zurueck').addEventListener('click', function () { pruefen.hidden = true; form.hidden = false; $('wr-name').focus(); });
  senden.addEventListener('click', function () {
    if (!daten || senden.disabled) return;
    senden.disabled = true; senden.textContent = 'Wird übermittelt …'; fehler.innerHTML = '';
    var body = Object.assign({ type: 'widerruf', meta: { quelle: 'Online-Widerruf', seite: location.href, gesendet_am: new Date().toISOString(), guard: window.SOGuard ? SOGuard.meta(form) : null } }, daten);
    fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .then(function (j) {
        if (!j.ok) throw new Error(j.error || 'fehler');
        $('wr-eingang').textContent = j.eingang ? 'Eingegangen am ' + j.eingang + (j.nummer ? ' · Vorgang ' + j.nummer : '') + '.' : '';
        $('wr-text2').textContent = erklaerung(daten);
        $('wr-mailinfo').textContent = j.bestaetigung_gesendet === false
          ? 'Die automatische Eingangsbestätigung per E-Mail konnte gerade nicht versendet werden. Ihr Widerruf ist trotzdem eingegangen; die Kanzlei bestätigt ihn Ihnen gesondert. Bitte speichern Sie diese Seite als Nachweis.'
          : 'Eine Eingangsbestätigung mit diesem Inhalt sowie Datum und Uhrzeit des Eingangs haben wir an ' + daten.email + ' gesendet.';
        pruefen.hidden = true; fertig.hidden = false; fertig.focus();
      })
      .catch(function (e) {
        senden.disabled = false; senden.textContent = 'Widerruf bestätigen';
        var t = e.message === 'rate_limited' ? 'Zu viele Versuche. Bitte warten Sie eine Minute und versuchen Sie es erneut.'
          : e.message === 'reload_required' ? 'Bitte laden Sie die Seite neu und versuchen Sie es erneut.'
          : 'Der Widerruf konnte nicht übermittelt werden. Bitte versuchen Sie es erneut oder widerrufen Sie per E-Mail an kontakt@jdwagner.de.';
        fehler.innerHTML = ''; var d = document.createElement('div'); d.className = 'banner'; d.setAttribute('role', 'alert'); d.textContent = t; fehler.appendChild(d);
      });
  });
})();
