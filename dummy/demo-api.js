/* Klickbarer Dummy: fängt /api/* ab und beantwortet es mit dem echten
   Server-Code (demo-backend.js) auf Beispieldaten im Browser. */
(function () {
  'use strict';
  var KEY = 'so-dummy-v1', CKEY = 'so-dummy-cookies-v1';
  var echtFetch = window.fetch.bind(window);
  var laden = null, B = null, seedLinks = [], speicherVoll = false;
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var lsDel = function (k) { try { localStorage.removeItem(k); } catch (e) {} };

  function b64ToBytes(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function bytesToB64(u) { var s = '', i, n = 0x8000; for (i = 0; i < u.length; i += n) s += String.fromCharCode.apply(null, u.subarray(i, i + n)); return btoa(s); }

  function skript(src) { return new Promise(function (ok, nein) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = nein; document.head.appendChild(s); }); }
  function backend() {
    if (laden) return laden;
    laden = Promise.all([skript('demo-backend.js'), echtFetch('demo-seed.json').then(function (r) { return r.json(); })]).then(function (x) {
      B = window.SO_BACKEND; var seed = x[1]; seedLinks = seed.links || [];
      var stand = null; try { stand = JSON.parse(lsGet(KEY) || 'null'); } catch (e) { stand = null; }
      var dateien = stand && stand.version === seed.version ? stand.files : seed.files;
      Object.keys(dateien).forEach(function (p) { B.fs.writeFileSync(p, b64ToBytes(dateien[p])); });
      var t = null;
      B.fs.onWrite = function () { clearTimeout(t); t = setTimeout(sichern, 150); };
      return B;
    });
    return laden;
  }
  function sichern() {
    var out = {};
    B.fs._files.forEach(function (v, p) { if (p.indexOf('/demo/') === 0) out[p] = bytesToB64(v); });
    speicherVoll = !lsSet(KEY, JSON.stringify({ version: 1, files: out }));
  }

  /* Cookies der HQ-Sitzung (HttpOnly im Original) */
  function jar() { try { return JSON.parse(lsGet(CKEY) || '{}'); } catch (e) { return {}; } }
  function cookiesSetzen(sc) {
    var j = jar();
    [].concat(sc).forEach(function (c) { var kv = c.split(';')[0], i = kv.indexOf('='), n = kv.slice(0, i), v = kv.slice(i + 1); if (!v || /max-age=0/i.test(c)) delete j[n]; else j[n] = v; });
    lsSet(CKEY, JSON.stringify(j));
  }
  function cookieHeader() { var j = jar(); return Object.keys(j).map(function (k) { return k + '=' + j[k]; }).join('; '); }

  function bodyBytes(b) {
    if (b === undefined || b === null) return Promise.resolve(null);
    if (typeof b === 'string') return Promise.resolve(new TextEncoder().encode(b));
    if (b instanceof Blob) return b.arrayBuffer().then(function (a) { return new Uint8Array(a); });
    if (b instanceof ArrayBuffer) return Promise.resolve(new Uint8Array(b));
    if (ArrayBuffer.isView(b)) return Promise.resolve(new Uint8Array(b.buffer, b.byteOffset, b.byteLength));
    return Promise.resolve(new TextEncoder().encode(String(b)));
  }
  function apiPfad(input) { var u = typeof input === 'string' ? input : (input && input.url) || ''; try { var x = new URL(u, location.href); return x.pathname.indexOf('/api/') >= 0 ? x.pathname.slice(x.pathname.indexOf('/api/')) + x.search : null; } catch (e) { return null; } }

  function anfrage(pfad, init) {
    init = init || {};
    var h = {}; var hs = init.headers || {};
    if (typeof Headers !== 'undefined' && hs instanceof Headers) hs.forEach(function (v, k) { h[k.toLowerCase()] = v; });
    else Object.keys(hs).forEach(function (k) { h[k.toLowerCase()] = hs[k]; });
    h.cookie = cookieHeader();
    return Promise.all([backend(), bodyBytes(init.body)]).then(function (x) {
      return x[0].handle({ method: (init.method || 'GET').toUpperCase(), url: pfad, headers: h, body: x[1] });
    }).then(function (res) {
      var kopf = new Headers();
      Object.keys(res._h).forEach(function (k) { if (k === 'set-cookie') cookiesSetzen(res._h[k]); else kopf.set(k, String(res._h[k])); });
      var b = res._body; if (b && typeof b !== 'string') b = new Uint8Array(b);
      if (bar) setTimeout(barAktualisieren, 200);
      return new Response(res.statusCode === 204 ? null : b, { status: res.statusCode, headers: kopf });
    });
  }
  window.fetch = function (input, init) {
    var pfad = apiPfad(input);
    if (!pfad) return echtFetch(input, init);
    return anfrage(pfad, init);
  };

  /* Bilder/Links auf /api/… (Dokumentvorschau im HQ) */
  function bildLaden(img) {
    var pfad = img.getAttribute('src'); if (!pfad || pfad.indexOf('/api/') !== 0) return;
    img.removeAttribute('src');
    anfrage(pfad).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { if (b) img.src = URL.createObjectURL(b); });
  }
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') bildLaden(n); else if (n.querySelectorAll) n.querySelectorAll('img[src^="/api/"]').forEach(bildLaden); }); }); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href');
    if (href.indexOf('/api/') === 0) { e.preventDefault(); hinweis('Dateien öffnen ist im Dummy nicht möglich. Im echten HQ öffnet sich hier das Dokument.'); return; }
    var m = /^(?:https:\/\/demo\.local)?\/([mfs])\/([A-Za-z0-9_-]+)$/.exec(href);
    if (m) { e.preventDefault(); location.href = 'mandant.html#' + m[1] + '/' + m[2]; return; }
    if (/^(?:https:\/\/demo\.local)?\/hq\/?$/.test(href)) { e.preventDefault(); location.href = 'hq.html'; }
  }, true);

  /* ---------- Dummy-Leiste ---------- */
  var bar = null, panel = null, liste = null, meldung = null;
  function el(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }
  function link(text, href, cls) { var a = el('a', cls, text); a.href = href; return a; }
  function hinweis(t) { if (!meldung) return; meldung.textContent = t; meldung.hidden = false; clearTimeout(hinweis.t); hinweis.t = setTimeout(function () { meldung.hidden = true; }, 5000); }
  function mailLink(u) { var m = /https:\/\/demo\.local\/([mfs])\/([A-Za-z0-9_-]+)/.exec(u); if (m) return 'mandant.html#' + m[1] + '/' + m[2]; if (/demo\.local\/hq/.test(u)) return 'hq.html'; return null; }
  function mails() {
    if (!B) return [];
    return B.fs.readdirSync('/demo/mails').sort().reverse().map(function (f) { try { return JSON.parse(B.fs.readFileSync('/demo/mails/' + f, 'utf8')); } catch (e) { return null; } }).filter(Boolean);
  }
  function mailAnsicht(m) {
    var box = el('div', 'dm-mail');
    box.appendChild(el('div', 'dm-mail-kopf', 'An ' + m.an));
    box.appendChild(el('b', null, m.betreff));
    String(m.text || '').split(/(https:\/\/demo\.local\/[^\s)]+)/).forEach(function (t) {
      var ziel = mailLink(t);
      box.appendChild(ziel ? link(ziel.indexOf('mandant') === 0 ? 'Link öffnen (Mandantenbereich)' : 'HQ öffnen', ziel, 'dm-inline') : document.createTextNode(t));
    });
    if (m.anhaenge && m.anhaenge.length) box.appendChild(el('div', 'dm-mail-kopf', 'Anhang: ' + m.anhaenge.map(function (x) { return x.name; }).join(', ')));
    return box;
  }
  function barAktualisieren() {
    if (!liste) return;
    while (liste.firstChild) liste.removeChild(liste.firstChild);
    var ms = mails();
    if (!ms.length) { liste.appendChild(el('p', 'dm-leer', 'Noch keine E-Mails.')); return; }
    ms.slice(0, 25).forEach(function (m) {
      var d = el('details', 'dm-eintrag'); var s = el('summary'); s.appendChild(el('span', 'dm-betreff', m.betreff)); s.appendChild(el('span', 'dm-an', m.an)); d.appendChild(s);
      d.addEventListener('toggle', function () { if (d.open && d.childNodes.length === 1) d.appendChild(mailAnsicht(m)); });
      liste.appendChild(d);
    });
    if (speicherVoll) hinweis('Der Browser-Speicher ist voll: Änderungen gelten nur bis zum Neuladen.');
  }
  function leiste() {
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'demo-bar.css'; document.head.appendChild(css);
    bar = el('div', 'dm-bar');
    var knopf = el('button', 'dm-knopf', 'Dummy'); knopf.type = 'button'; knopf.setAttribute('aria-expanded', 'false');
    panel = el('div', 'dm-panel'); panel.hidden = true;
    knopf.addEventListener('click', function () { panel.hidden = !panel.hidden; knopf.setAttribute('aria-expanded', String(!panel.hidden)); if (!panel.hidden) backend().then(barAktualisieren); });
    panel.appendChild(el('p', 'dm-titel', 'Klickbarer Dummy · Beispieldaten'));
    var nav = el('div', 'dm-nav');
    [['Übersicht', 'index.html'], ['Website', 'start.html'], ['Kanzlei-HQ', 'hq.html']].forEach(function (x) { nav.appendChild(link(x[0], x[1], 'dm-btn')); });
    panel.appendChild(nav);
    panel.appendChild(el('p', 'dm-klein', 'HQ-Anmeldung: kanzlei · Passwort Demo-2026'));
    var ml = el('div', 'dm-nav'); panel.appendChild(el('p', 'dm-zwischen', 'Mandantenbereich'));
    backend().then(function () { seedLinks.forEach(function (l) { ml.appendChild(link(l.label + ' · ' + l.person, l.url, 'dm-btn dm-zweit')); }); });
    panel.appendChild(ml);
    panel.appendChild(el('p', 'dm-zwischen', 'Postausgang (E-Mails, die das System verschickt hätte)'));
    liste = el('div', 'dm-liste'); panel.appendChild(liste);
    meldung = el('p', 'dm-meldung'); meldung.hidden = true; meldung.setAttribute('role', 'status'); bar.appendChild(meldung);
    var reset = el('button', 'dm-reset', 'Dummy zurücksetzen'); reset.type = 'button';
    reset.addEventListener('click', function () { if (reset.dataset.sicher) { lsDel(KEY); lsDel(CKEY); location.reload(); } else { reset.dataset.sicher = '1'; reset.textContent = 'Wirklich zurücksetzen? Nochmal klicken'; } });
    panel.appendChild(reset);
    bar.appendChild(panel); bar.appendChild(knopf);
    document.body.appendChild(bar);
    // HQ: Zugangsdaten vorbelegen
    var n = document.getElementById('login-name'), p = document.getElementById('login-pw');
    if (n && p && !n.value) { n.value = 'kanzlei'; p.value = 'Demo-2026'; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', leiste); else leiste();
  window.SO_DUMMY = { backend: backend, hinweis: hinweis };
})();
