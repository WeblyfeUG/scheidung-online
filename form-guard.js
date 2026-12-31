/* ============================================================
   Formular-Schutz (Feedback 12.10.): Plausibilitätsprüfung gegen
   Fantasie-Eingaben + unsichtbares Fangfeld + Mindest-Ausfüllzeit.
   Kein Captcha, keine Cookies. Die Route /api/lead prüft dieselben
   Regeln serverseitig noch einmal (dort ist die eigentliche Sperre).
   ============================================================ */
(function () {
  'use strict';
  var T0 = Date.now();
  var VOWELS = /[aeiouyäöüàáâéèêíìîóòôúùûæøå]/;
  var KEYBOARD = ['qwer', 'wert', 'ertz', 'rtzu', 'tzui', 'zuio', 'uiop', 'asdf', 'sdfg', 'dfgh', 'fghj', 'ghjk', 'hjkl', 'yxcv', 'zxcv', 'xcvb', 'cvbn', 'vbnm'];
  var JUNK = ['test', 'asd', 'abc', 'xxx', 'bla', 'blabla', 'dummy', 'fake', 'spam', 'keine', 'nichts', 'egal'];

  var TEST_EMAIL = 'test@scheidung-online-direkt.de';
  var L = 'a-zäöüßàáâéèêíìîóòôúùûæøåçñ';

  /* true = sieht nach Tastatur-Geklimper aus.
     Bewusst KEINE Regeln mehr für „drei gleiche Buchstaben“ über Wortgrenzen
     (Ann Neumann, Schlossstraße, Schifffahrt) oder „6 Konsonanten in Folge“
     (Marktstraße, Herbststraße, Goldschmidt) — beides trifft echte Namen. */
  function gibberish(v) {
    var s = String(v || '').toLowerCase();
    var letters = s.replace(new RegExp('[^' + L + ']', 'g'), '');
    if (!letters) return true;
    if (JUNK.indexOf(s.trim()) !== -1) return true;
    for (var i = 0; i < KEYBOARD.length; i++) if (letters.indexOf(KEYBOARD[i]) !== -1) return true;
    var words = s.split(/[\s.,'’\/()-]+/);
    for (var j = 0; j < words.length; j++) {
      var w = words[j].replace(new RegExp('[^' + L + ']', 'g'), '');
      if (w.length >= 3 && /^(.)\1+$/.test(w)) return true;   /* „xxx“, „aaaa“ */
      if (w.length >= 4 && !VOWELS.test(w)) return true;     /* „bcdfg“ */
    }
    return false;
  }

  /* Testmodus: E-Mail genau test@scheidung-online-direkt.de → Vorname „TEST“ sowie Ziffern
     und Doppelpunkt im Namen erlaubt (z. B. „E2E Antrag 14:32“). */
  function isTest(email) {
    return String(email || '').trim().toLowerCase() === TEST_EMAIL;
  }
  function testName(v) {
    return v.length >= 2 && v.length <= 80 && /^[\p{L}\p{N}][\p{L}\p{N}'’ .:-]*$/u.test(v);
  }

  /* „Anna Maria Muster“ → Vorname „Anna Maria“, Nachname „Muster“ */
  function teileName(v) {
    var s = String(v || '').trim().replace(/\s+/g, ' '), i = s.lastIndexOf(' ');
    return i > 0 ? { vorname: s.slice(0, i), nachname: s.slice(i + 1) } : { vorname: s, nachname: '' };
  }

  var NAME_CHARS = /^[\p{L}][\p{L}'’ .-]*$/u;
  var ORT_CHARS = /^[\p{L}][\p{L}'’ .()\/-]*$/u;
  var RULES = {
    name: function (v) {
      return v.length >= 2 && v.length <= 80 && NAME_CHARS.test(v) && !gibberish(v);
    },
    /* Vor- und Nachname in einem Feld: jeder der beiden Teile muss für sich gültig sein */
    fullname: function (v) {
      var t = teileName(v);
      return !!t.nachname && RULES.name(t.vorname) && RULES.name(t.nachname);
    },
    ort: function (v) {
      return v.length >= 2 && v.length <= 60 && ORT_CHARS.test(v) && !gibberish(v);
    },
    plz: function (v) {
      return /^\d{5}$/.test(v) && v !== '00000';
    },
    phone: function (v) {
      var d = v.replace(/\D/g, '');
      return /^[+0-9 ()\/-]{6,25}$/.test(v) && d.length >= 6 && d.length <= 15 && !/^(\d)\1+$/.test(d);
    },
    email: function (v) {
      /* keine ? & = # / < > " ' und keine Leerzeichen — Umlaut-/IDN-Adressen bleiben erlaubt */
      return v.length <= 254 && /^[\p{L}\p{N}._%+\-]+@[\p{L}\p{N}\-]+(\.[\p{L}\p{N}\-]+)*\.[\p{L}]{2,}$/u.test(v);
    },
    address: function (v) {
      return v.length >= 5 && v.length <= 200 && /\p{L}{2,}/u.test(v) && !gibberish(v.replace(/[0-9]/g, ' '));
    }
  };

  var MSG = {
    name: 'Bitte prüfen Sie den Namen — er wirkt unvollständig oder zufällig.',
    name_chars: 'Bitte nur Buchstaben, Leerzeichen, Apostroph und Bindestriche verwenden.',
    fullname: 'Bitte geben Sie Ihren Vor- und Nachnamen an.',
    ort: 'Bitte geben Sie einen gültigen Ort an.',
    plz: 'Bitte geben Sie eine fünfstellige Postleitzahl an.',
    phone: 'Bitte geben Sie eine gültige Telefonnummer an (Ziffern, + und Leerzeichen).',
    email: 'Bitte geben Sie eine gültige E-Mail-Adresse an.',
    address: 'Bitte prüfen Sie die Anschrift (Straße, Hausnummer, PLZ, Ort).'
  };

  /* Im Browser: Testmodus, wenn im selben Formular/auf der Seite die Test-Adresse steht */
  function testImBrowser() {
    if (typeof document === 'undefined') return false;
    var f = document.querySelectorAll('input[type="email"]');
    for (var i = 0; i < f.length; i++) if (isTest(f[i].value)) return true;
    return false;
  }

  /* '' = in Ordnung, sonst Fehlermeldung. opts.test erzwingt/verbietet den Testmodus. */
  function check(type, value, opts) {
    var v = String(value || '').trim();
    if (!v || !RULES[type]) return '';
    var test = opts && typeof opts.test === 'boolean' ? opts.test : testImBrowser();
    if (type === 'name') {
      if (test && testName(v)) return '';
      if (!NAME_CHARS.test(v)) return MSG.name_chars;
    }
    if (type === 'fullname' && test) {
      var t = teileName(v);
      if (testName(t.vorname) && testName(t.nachname)) return '';
    }
    return RULES[type](v) ? '' : MSG[type];
  }

  /* Unsichtbares Fangfeld (ohne name → wird nie gespeichert/übertragen) */
  function protect(form) {
    if (!form || form.querySelector('.so-hp')) return;
    var w = document.createElement('div');
    w.setAttribute('aria-hidden', 'true');
    w.style.cssText = 'position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;';
    w.innerHTML = '<label>Website<input class="so-hp" type="text" tabindex="-1" autocomplete="off"></label>';
    form.appendChild(w);
  }

  function meta(form) {
    var hp = form && form.querySelector('.so-hp');
    return { hp: hp ? hp.value : '', fill_ms: Date.now() - T0 };
  }

  /* ---- Tippfehler in der E-Mail-Adresse (z. B. „t-online.dr“) ----
     Nur ein Hinweis zum Antippen, nie eine Sperre: die Adresse kann ja stimmen. */
  var DOMAINS = ['gmail.com', 'googlemail.com', 'gmx.de', 'gmx.net', 'web.de', 't-online.de', 'outlook.de', 'outlook.com',
    'hotmail.de', 'hotmail.com', 'yahoo.de', 'yahoo.com', 'icloud.com', 'freenet.de', 'arcor.de', 'aol.com', 'posteo.de', 'mailbox.org'];
  /* Echte Anbieter, die einem der obigen ähnlich sehen: kein Hinweis */
  var ECHT = ['gmx.at', 'gmx.ch', 'gmx.com', 'gmx.org', 'gmx.info', 'gmx.eu', 'mail.de', 'mail.com', 'email.de', 'email.com', 'online.de',
    'ymail.com', 'aol.de', 'live.de', 'live.com', 'me.com', 'mac.com', 'outlook.at', 'hotmail.at', 'hotmail.ch', 'yahoo.at', 'yahoo.fr', 'yahoo.it', 'hotmail.fr', 'hotmail.it', 'icloud.de'];
  var FEST = { 'gmail.de': 'gmail.com', 'googlemail.de': 'googlemail.com' };
  function abstand(a, b) {
    var i, j, v2 = [], v1 = [], v0;
    for (j = 0; j <= b.length; j++) v1[j] = j;
    for (i = 1; i <= a.length; i++) {
      v0 = [i];
      for (j = 1; j <= b.length; j++) {
        v0[j] = Math.min(v1[j] + 1, v0[j - 1] + 1, v1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        /* vertauschte Nachbarn („gmial“) zählen als ein Fehler */
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v0[j] = Math.min(v0[j], v2[j - 2] + 1);
      }
      v2 = v1; v1 = v0;
    }
    return v1[b.length];
  }
  /* Liefert die vermutlich gemeinte Adresse oder '' */
  function emailTipp(value) {
    var v = String(value || '').trim(), at = v.lastIndexOf('@');
    if (at < 1) return '';
    var dom = v.slice(at + 1).toLowerCase();
    if (!dom || DOMAINS.indexOf(dom) !== -1 || ECHT.indexOf(dom) !== -1) return '';
    var ziel = FEST[dom] || '';
    for (var i = 0; !ziel && i < DOMAINS.length; i++) if (abstand(dom, DOMAINS[i]) === 1) ziel = DOMAINS[i];
    return ziel ? v.slice(0, at + 1) + ziel : '';
  }
  function zeigeTipp(inp) {
    var alt = inp.nextElementSibling;
    if (alt && alt.classList.contains('so-tipp')) alt.parentNode.removeChild(alt);
    var tipp = emailTipp(inp.value);
    if (!tipp) return;
    inp.__tippFuer = inp.value;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'so-tipp';
    b.setAttribute('aria-live', 'polite');
    b.style.cssText = 'display:block;width:100%;margin:8px 0 0;padding:11px 14px;min-height:44px;border:1px solid #C99A51;border-radius:10px;background:#FFF6E6;color:#172D4C;font:600 14px/1.4 inherit;font-family:inherit;text-align:left;cursor:pointer;overflow-wrap:anywhere;';
    b.textContent = 'Meinten Sie ' + tipp + '? Zum Übernehmen antippen.';
    b.addEventListener('click', function () {
      inp.value = tipp;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      if (b.parentNode) b.parentNode.removeChild(b);
      inp.focus();
    });
    inp.insertAdjacentElement('afterend', b);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('change', function (e) {
      var inp = e.target;
      /* Verzögert: sonst verschiebt der Hinweis den Senden-Knopf mitten im Klick */
      if (inp && inp.type === 'email') setTimeout(function () { if (inp.__tippFuer !== inp.value || !emailTipp(inp.value)) zeigeTipp(inp); }, 350);
    });
  }
  /* Vor dem Absenden: beim ersten Mal anhalten und nachfragen; danach gilt die Adresse als bestätigt */
  function tippVorSenden(form) {
    var inp = form.querySelector('input[type="email"]');
    if (!inp || !emailTipp(inp.value) || inp.__tippFuer === inp.value) return null;
    zeigeTipp(inp);
    return inp;
  }

  var api = { check: check, teileName: teileName, emailTipp: emailTipp, tippVorSenden: tippVorSenden, gibberish: gibberish, protect: protect, meta: meta, isTest: isTest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; /* api/lead.js */
  else window.SOGuard = api;
})();
