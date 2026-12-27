/* ============================================================
   Tracking — Google Tag Manager (GA4 + Google Ads) mit Consent Mode v2.
   Google wird erst nach „Akzeptieren“ geladen. Ohne Einwilligung
   oder nach „Ablehnen“ geht keine Anfrage an Google.

   Zwei Betriebsarten:
   - CFG.gtm gesetzt  → der Container lädt; jedes Ereignis steht als
     „so.<name>“ im dataLayer. GA4- und Ads-Tags liegen im Container
     (Import-Datei: tools/gtm/container.json).
   - CFG.gtm leer     → Google-Tag direkt wie bisher.

   Datenschutz: Antworten, Beträge, Namen, E-Mail und Telefon gehen nie
   in den dataLayer, nur DASS ein Feld benutzt wurde. Scheidung ist bei
   Google eine sensible Kategorie: keine erweiterten Conversions, keine
   personalisierte Werbung (support.google.com/adspolicy/answer/7475709).
   ============================================================ */
(function () {
  'use strict';

  /* ---- Konfiguration: hier die IDs eintragen ---- */
  var CFG = {
    gtm: 'GTM-NBW8K5NJ', /* Google-Tag-Manager-Container, z. B. 'GTM-ABC1234' */
    ga4: 'G-ENE3X8ECZ1',     /* GA4-Property 568572269 „scheidung-online – Web“ */
    ads: 'AW-809174302',     /* Google-Ads-Konto 336-571-5592 */
    labels: {                /* Conversion-Labels aus Google Ads (Ziele → Conversions) */
      antrag: '5T9PCIW3zsgdEJ6K7IED',         /* Hauptziel: Online-Antrag abgeschickt */
      kostenrahmen: 'oMTvCI63zsgdEJ6K7IED',   /* Kostenübersicht angefragt */
      nachricht: 'aBu0CIi3zsgdEJ6K7IED',      /* Nachricht / Rückruf */
      checkliste_pdf: 'rg4ECIu3zsgdEJ6K7IED', /* Checkliste angefordert */
      anruf: 'Dc2oCKHW0MgdEJ6K7IED'           /* Klick auf Telefonnummer */
    }
  };
  var CK = 'so-v3-consent';
  var ATTR_KEY = 'so-attr';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  function consent() { try { return localStorage.getItem(CK); } catch (e) { return null; } }
  var granted = consent() === 'accepted';

  /* Externer Referrer, den adaptive.js bei der Mobil-Weiterleitung mitgibt.
     Danach aus der Adresszeile entfernen; gclid/UTM bleiben stehen. */
  var herkunft = document.referrer || '', umgeleitet = false;
  try {
    var u = new URL(location.href), mit = u.searchParams.get('so_ref');
    if (mit !== null) {
      if (/^https?:\/\/[^\s\/]+\/$/.test(mit)) { herkunft = mit; umgeleitet = true; }
      var rest = u.search.slice(1).split('&').filter(function (t) { return t.indexOf('so_ref=') !== 0; }).join('&');
      history.replaceState(history.state, '', u.pathname + (rest ? '?' + rest : '') + u.hash);
    }
  } catch (e) {}

  /* Google-Tag wird ERST nach Einwilligung geladen. Vorher (und nach
     „Ablehnen“) geht keine einzige Anfrage an Google-Dienste. */
  var geladen = false;
  function ladeGoogle() {
    if (geladen || !(CFG.gtm || CFG.ga4 || CFG.ads)) return;
    geladen = true;
    gtag('consent', 'default', {
      ad_storage: 'granted', ad_user_data: 'granted',
      ad_personalization: 'denied', analytics_storage: 'granted'
    });
    gtag('set', 'ads_data_redaction', true);
    gtag('set', 'url_passthrough', false);
    if (CFG.gtm) {
      window.dataLayer.push({ so_referrer: umgeleitet ? herkunft : undefined });
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      var g = document.createElement('script');
      g.async = true;
      g.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(CFG.gtm);
      document.head.appendChild(g);
      return;
    }
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4 || CFG.ads);
    document.head.appendChild(s);
    gtag('js', new Date());
    if (umgeleitet) gtag('set', 'page_referrer', herkunft);
    if (CFG.ga4) gtag('config', CFG.ga4, { anonymize_ip: true });
    if (CFG.ads) gtag('config', CFG.ads);
  }
  if (granted) ladeGoogle();

  /* ---- Herkunft (gclid/UTM) erfassen: im Speicher, persistent nur mit Einwilligung ---- */
  var attr = null;
  (function () {
    var q = new URLSearchParams(location.search), a = {};
    ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) {
      var v = q.get(k); if (v) a[k] = v.slice(0, 200);
    });
    if (Object.keys(a).length) {
      a.landing = (location.pathname + location.search).slice(0, 300);
      a.referrer = herkunft.slice(0, 300);
      a.zeit = new Date().toISOString();
      attr = a;
      if (granted) { try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(a)); } catch (e) {} }
    } else if (granted) {
      try { attr = JSON.parse(sessionStorage.getItem(ATTR_KEY) || 'null'); } catch (e) {}
    }
  })();

  function onConsent(wert) {
    granted = wert === 'accepted';
    if (granted) {
      if (attr) { try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr)); } catch (e) {} }
      if (geladen) gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied', analytics_storage: 'granted' });
      else ladeGoogle();
      track('consent_choice', { wahl: wert });
    } else {
      try { sessionStorage.removeItem(ATTR_KEY); } catch (e) {}
      /* Bereits geladenes Tag (Widerruf auf derselben Seite): auf verweigert stellen,
         ab jetzt keine Ereignisse mehr; ab dem nächsten Seitenaufruf lädt es gar nicht. */
      if (geladen) gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-consent]');
    if (b) setTimeout(function () { onConsent(b.getAttribute('data-consent')); }, 0);
  }, true);

  /* ---- Ereignisse ---- */
  function bereich(el) {
    var s = el.closest && el.closest('[data-screen-label]');
    return s ? s.getAttribute('data-screen-label') : '';
  }
  /* Alle Parameter, die der Container kennt. Sie werden bei jedem Ereignis
     vollständig gesetzt, sonst blieben im dataLayer Werte des vorigen stehen. */
  var PARAMS = ['bereich', 'ziel', 'link_text', 'link_ziel', 'frage', 'ansicht', 'formular',
    'feld', 'schritt', 'schritt_name', 'gesamt', 'prozent', 'sekunden', 'wahl', 'lead_id', 'seite'];
  function track(name, params) {
    if (!granted || !geladen) return;
    params = params || {};
    params.seite = location.pathname;
    if (!CFG.gtm) { gtag('event', name, params); return; }
    var e = { event: 'so.' + name };
    PARAMS.forEach(function (k) { e[k] = params[k] === undefined ? undefined : params[k]; });
    window.dataLayer.push(e);
  }
  /* Nur ohne Tag Manager; im Container lösen so.generate_lead und so.phone_click die Conversions aus */
  function conversion(art, extra) {
    if (CFG.gtm || !granted || !geladen) return;
    var label = CFG.labels[art];
    if (CFG.ads && label) gtag('event', 'conversion', Object.assign({ send_to: CFG.ads + '/' + label }, extra || {}));
  }
  window.SOTrack = { track: track, conversion: conversion, config: CFG };

  function kurz(s, n) { return (s || '').replace(/\s+/g, ' ').trim().slice(0, n || 60); }
  function formularVon(el) {
    var f = el && el.closest && el.closest('form');
    if (!f) return '';
    if (f.id === 'wz-form') return 'antrag';
    if (f.closest('[data-callback]')) return 'nachricht';
    if (f.querySelector('#dl-email')) return 'checkliste_pdf';
    return 'kostenrahmen';
  }

  /* ---- Klicks: jeder Link und jeder Button ergibt genau ein Ereignis ---- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a, button');
    if (!a || a.hasAttribute('data-consent')) return;
    var href = a.getAttribute('href') || '';
    var text = kurz(a.textContent);
    var wo = bereich(a);
    if (href.indexOf('tel:') === 0) {
      track('phone_click', { bereich: wo, link_text: text });
      conversion('anruf');
    } else if (href.indexOf('mailto:') === 0) {
      track('email_click', { bereich: wo });
    } else if (a.closest('.sq-q')) {
      /* Schnell-Check: nur welche Frage, nie die Antwort */
      track('schnellcheck_antwort', { frage: 'Frage ' + (Number(a.closest('.sq-q').getAttribute('data-q')) + 1), bereich: wo });
      setTimeout(schnellcheckErgebnis, 60);
    } else if (a.closest('.ks-chips')) {
      rechnerStart(a);
    } else if (a.id === 'btn-next' || a.id === 'btn-back') {
      track('antrag_button', { ziel: a.id === 'btn-next' ? 'weiter' : 'zurueck', schritt: aktuellerSchritt() });
      if (a.id === 'btn-next') { var vor = aktuellerSchritt(); setTimeout(function () { fehlerImAntrag(vor); }, 80); }
    } else if (/vorbereiten|#antrag|hero-start/.test(href) || a.id === 'hero-start') {
      track('cta_click', { ziel: 'online_antrag', bereich: wo, link_text: text });
    } else if (/kontakt|rueckruf/.test(href)) {
      track('cta_click', { ziel: 'kontakt', bereich: wo, link_text: text });
    } else if (/rechner|kosten/i.test(href)) {
      track('cta_click', { ziel: 'kosten', bereich: wo, link_text: text });
    } else if (a.classList.contains('faq-q')) {
      track('faq_open', { frage: text });
    } else if (a.classList.contains('cl-check')) {
      var karte = a.closest('.cl-card');
      track('checkliste_haken', { feld: karte ? karte.getAttribute('data-id') : '', bereich: wo });
    } else if (href) {
      track('link_click', { bereich: wo, link_text: text, link_ziel: href.split('?')[0].slice(0, 100) });
    } else if (!a.closest('form')) {
      track('button_click', { bereich: wo, link_text: kurz(a.getAttribute('aria-label') || text) });
    }
  }, true);

  /* Schnell-Check abgeschlossen: einmal melden, ohne das Ergebnis */
  var checkFertig = false;
  function schnellcheckErgebnis() {
    var ok = document.getElementById('sq-ok'), talk = document.getElementById('sq-talk');
    if (checkFertig || !((ok && !ok.hidden) || (talk && !talk.hidden))) return;
    checkFertig = true;
    track('schnellcheck_fertig', {});
  }

  /* ---- Kostenrechner: erste Eingabe und erstes Ergebnis (ohne Beträge) ---- */
  var rechnerGenutzt = false, rechnerErgebnis = false;
  function rechnerStart(el) {
    if (!rechnerGenutzt) { rechnerGenutzt = true; track('calculator_use', { bereich: bereich(el) }); }
    setTimeout(function () {
      var r = document.getElementById('ks-range');
      if (!rechnerErgebnis && r && !r.classList.contains('muted')) { rechnerErgebnis = true; track('calculator_result', { bereich: bereich(r) }); }
    }, 400);
  }
  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('.ks, [data-kostenspanne]')) rechnerStart(e.target);
  }, true);

  /* ---- Formulare: Start, benutzte Felder, Fehler (nur Feldnamen) ---- */
  var gestartet = {}, felder = {}, gesendet = {};
  document.addEventListener('focusin', function (e) {
    var art = formularVon(e.target);
    if (!art || gestartet[art] || !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    gestartet[art] = true;
    if (art === 'antrag') track('antrag_start', { formular: art }); else track('form_start', { formular: art });
  });
  document.addEventListener('change', function (e) {
    var art = formularVon(e.target), n = e.target.name || e.target.id;
    if (!art || !n || felder[art + n]) return;
    felder[art + n] = true;
    track('formular_feld', { formular: art, feld: n, schritt: art === 'antrag' ? aktuellerSchritt() : undefined });
  }, true);
  document.addEventListener('submit', function (e) {
    var art = formularVon(e.target.querySelector('input'));
    if (!art || art === 'antrag') return;
    var f = e.target;
    setTimeout(function () {
      var b = f.querySelector('.fld.bad input, .fld.bad textarea, .wz-field .invalid, .invalid');
      if (b) track('formular_fehler', { formular: art, feld: b.name || b.id || 'einwilligung' });
    }, 80);
  }, true);

  /* ---- Online-Antrag: Schrittwechsel, Fehler, Abbruch ---- */
  function aktiverSchritt() { return document.querySelector('.wz-step.active[data-step]'); }
  function aktuellerSchritt() { var s = aktiverSchritt(); return s ? Number(s.getAttribute('data-step')) : undefined; }
  function schrittName() {
    var s = aktiverSchritt(), n = s && s.querySelector('.wz-step-num');
    return n ? kurz(n.textContent.split('·').pop()) : '';
  }
  function fehlerImAntrag(vor) {
    if (aktuellerSchritt() !== vor || gesendet.antrag) return;
    var s = aktiverSchritt(), f = s && s.querySelector('.invalid, .wz-err.show');
    if (!f) return;
    var feld = f.closest('.wz-field'), inp = f.name ? f : feld && feld.querySelector('[name]');
    track('formular_fehler', { formular: 'antrag', schritt: vor, feld: inp ? inp.name : (f.id || '') });
  }
  function beobachteSchritte() {
    var steps = document.querySelectorAll('.wz-step[data-step]');
    if (!steps.length || !window.MutationObserver) return;
    var zuletzt = aktuellerSchritt() || 1;
    var mo = new MutationObserver(function () {
      var n = aktuellerSchritt();
      if (!n || n === zuletzt) return;
      track(n > zuletzt ? 'antrag_step' : 'antrag_step_zurueck', { schritt: n, schritt_name: schrittName(), gesamt: steps.length });
      zuletzt = n;
    });
    steps.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
    window.addEventListener('pagehide', function () {
      if (gestartet.antrag && !gesendet.antrag) track('antrag_abbruch', { schritt: zuletzt, schritt_name: schrittName() });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', beobachteSchritte); else beobachteSchritte();

  /* ---- Ansichten der Ein-Seiten-Navigation (#vorbereiten, #rechner …) ---- */
  window.addEventListener('hashchange', function () {
    track('ansicht', { ansicht: location.hash.slice(1, 60) || 'start' });
  });

  /* ---- Lesetiefe und aktive Zeit ---- */
  var tiefen = [25, 50, 75, 90], scrollBereit = true;
  window.addEventListener('scroll', function () {
    if (!scrollBereit || !tiefen.length) return;
    scrollBereit = false;
    setTimeout(function () {
      scrollBereit = true;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      if (h < 200) return;
      var p = window.pageYOffset / h * 100;
      while (tiefen.length && p >= tiefen[0]) track('scroll_tiefe', { prozent: tiefen.shift() });
    }, 250);
  }, { passive: true });
  var aktiv = 0, marken = [15, 30, 60, 120, 300];
  setInterval(function () {
    if (document.visibilityState !== 'visible' || !marken.length) return;
    if (++aktiv >= marken[0]) track('aktive_zeit', { sekunden: marken.shift() });
  }, 1000);

  /* ---- Lead-Versand: Herkunft anhängen, Erfolg als Conversion melden ---- */
  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function (url, opts) {
      var istLead = typeof url === 'string' && url.indexOf('/api/lead') !== -1 && opts && opts.method === 'POST' && typeof opts.body === 'string';
      var body = null;
      /* Zufällige Kennung: verhindert doppelt gezählte Conversions */
      var leadId = istLead ? 'so-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) : '';
      if (istLead) {
        try {
          body = JSON.parse(opts.body);
          if (attr) { body.meta = body.meta || {}; body.meta.attribution = attr; opts = Object.assign({}, opts, { body: JSON.stringify(body) }); }
        } catch (e) { body = null; }
      }
      var p = origFetch.call(this, url, opts);
      if (istLead && body) {
        p.then(function (res) {
          if (!res.ok) return;
          var typ = body.type || 'antrag';
          /* Ein Widerruf ist keine Anfrage: nie an Google melden */
          if (typ === 'widerruf') return;
          var email = body.email || body.c_email || (body.kontakt && body.kontakt.email) || '';
          /* Testmodus: Anfragen von der Test-Adresse lösen keine Conversion aus */
          if (String(email).trim().toLowerCase() === 'test@scheidung-online-direkt.de') return;
          gesendet[typ] = true;
          track('generate_lead', { formular: typ, lead_id: leadId });
          conversion(typ, { transaction_id: leadId });
        }).catch(function () {});
      }
      return p;
    };
  }
})();
