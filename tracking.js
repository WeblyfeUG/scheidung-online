/* ============================================================
   Tracking — Google Analytics 4 + Google Ads mit Consent Mode v2.
   Solange unten keine IDs eingetragen sind, wird KEIN Google-Skript
   geladen; Ereignisse landen nur im lokalen dataLayer (wirkungslos).
   Ohne Einwilligung („Akzeptieren“ im Banner) bleiben alle Google-
   Speicher verweigert und es werden keine Cookies gesetzt.
   ============================================================ */
(function () {
  'use strict';

  /* ---- Konfiguration: hier die IDs eintragen ---- */
  var CFG = {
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

  /* Consent Mode v2: Standard verweigert, vor jedem anderen Aufruf */
  gtag('consent', 'default', {
    ad_storage: granted ? 'granted' : 'denied',
    ad_user_data: granted ? 'granted' : 'denied',
    ad_personalization: granted ? 'granted' : 'denied',
    analytics_storage: granted ? 'granted' : 'denied',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', false);

  var aktiv = !!(CFG.ga4 || CFG.ads);
  if (aktiv) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4 || CFG.ads);
    document.head.appendChild(s);
    gtag('js', new Date());
    if (CFG.ga4) gtag('config', CFG.ga4, { anonymize_ip: true });
    if (CFG.ads) gtag('config', CFG.ads, { allow_enhanced_conversions: true });
  }

  /* ---- Herkunft (gclid/UTM) erfassen: im Speicher, persistent nur mit Einwilligung ---- */
  var attr = null;
  (function () {
    var q = new URLSearchParams(location.search), a = {};
    ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) {
      var v = q.get(k); if (v) a[k] = v.slice(0, 200);
    });
    if (Object.keys(a).length) {
      a.landing = (location.pathname + location.search).slice(0, 300);
      a.referrer = (document.referrer || '').slice(0, 300);
      a.zeit = new Date().toISOString();
      attr = a;
      if (granted) { try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(a)); } catch (e) {} }
    } else if (granted) {
      try { attr = JSON.parse(sessionStorage.getItem(ATTR_KEY) || 'null'); } catch (e) {}
    }
  })();

  function onConsent(wert) {
    granted = wert === 'accepted';
    var g = granted ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: g, ad_user_data: g, ad_personalization: g, analytics_storage: g });
    if (granted && attr) { try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(attr)); } catch (e) {} }
    if (!granted) { try { sessionStorage.removeItem(ATTR_KEY); } catch (e) {} }
    track('consent_choice', { wahl: wert });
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
  function track(name, params) {
    params = params || {};
    params.seite = location.pathname;
    gtag('event', name, params);
  }
  function conversion(art, extra) {
    var label = CFG.labels[art];
    if (CFG.ads && label) gtag('event', 'conversion', Object.assign({ send_to: CFG.ads + '/' + label }, extra || {}));
  }
  window.SOTrack = { track: track, conversion: conversion, config: CFG };

  /* Klicks: Starten-Buttons, Telefon, E-Mail, Kosten, Kontakt */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a, button');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var text = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    var wo = bereich(a);
    if (href.indexOf('tel:') === 0) {
      track('phone_click', { bereich: wo, link_text: text });
      conversion('anruf');
    } else if (href.indexOf('mailto:') === 0) {
      track('email_click', { bereich: wo });
    } else if (/vorbereiten|#antrag|hero-start/.test(href) || a.id === 'hero-start') {
      track('cta_click', { ziel: 'online_antrag', bereich: wo, link_text: text });
    } else if (/rechner|kosten/i.test(href)) {
      track('cta_click', { ziel: 'kosten', bereich: wo, link_text: text });
    } else if (/kontakt|rueckruf/.test(href)) {
      track('cta_click', { ziel: 'kontakt', bereich: wo, link_text: text });
    } else if (a.classList.contains('faq-q')) {
      track('faq_open', { frage: text });
    }
  }, true);

  /* Kostenrechner: erste Eingabe */
  var rechnerGenutzt = false;
  document.addEventListener('input', function (e) {
    if (rechnerGenutzt || !e.target.closest) return;
    if (e.target.closest('.ks, [data-kostenspanne]')) { rechnerGenutzt = true; track('calculator_use', { bereich: bereich(e.target) }); }
  }, true);

  /* Online-Antrag: Schrittwechsel und Formularstart */
  function beobachteSchritte() {
    var steps = document.querySelectorAll('.wz-step[data-step]');
    if (!steps.length || !window.MutationObserver) return;
    var zuletzt = 0, gestartet = false;
    var mo = new MutationObserver(function () {
      var aktivEl = document.querySelector('.wz-step.active[data-step]');
      var n = aktivEl ? Number(aktivEl.getAttribute('data-step')) : 0;
      if (n && n !== zuletzt) {
        if (n > zuletzt && zuletzt) track('antrag_step', { schritt: n, gesamt: steps.length });
        zuletzt = n;
      }
    });
    steps.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
    document.addEventListener('focusin', function (e) {
      if (!gestartet && e.target.closest && e.target.closest('.wz-step')) { gestartet = true; track('antrag_start', {}); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', beobachteSchritte); else beobachteSchritte();

  /* ---- Lead-Versand: Herkunft anhängen, Erfolg als Conversion melden ---- */
  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function (url, opts) {
      var istLead = typeof url === 'string' && url.indexOf('/api/lead') !== -1 && opts && opts.method === 'POST' && typeof opts.body === 'string';
      var body = null;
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
          var email = body.email || body.c_email || (body.kontakt && body.kontakt.email) || '';
          var tel = body.c_telefon || (body.kontakt && body.kontakt.telefon) || '';
          if (granted && CFG.ads && email) {
            var ud = { email: email.trim().toLowerCase() };
            if (tel) ud.phone_number = tel.replace(/[^\d+]/g, '').replace(/^0/, '+49');
            gtag('set', 'user_data', ud);
          }
          track('generate_lead', { formular: typ });
          conversion(typ);
        }).catch(function () {});
      }
      return p;
    };
  }
})();
