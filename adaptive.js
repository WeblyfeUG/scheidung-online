/* ============================================================
   Adaptive Auslieferung (v2.1): kleine Viewports (<768px) erhalten
   die dedizierte Mobile-Ansicht der jeweiligen Seite. Hash UND
   URL-Parameter (gclid, UTM) bleiben erhalten, sonst verlieren
   Google Ads und Analytics die Herkunft. Der externe Referrer geht
   bei location.replace verloren und wird deshalb als so_ref (nur
   Origin) mitgegeben; tracking.js liest ihn und entfernt ihn wieder.
   Override: ?desktop=1 erzwingt Desktop (Sitzung).
   Funktioniert mit und ohne .html in der URL (Clean URLs).
   ============================================================ */
(function () {
  'use strict';
  var wantDesktop = false;
  try { wantDesktop = new URLSearchParams(location.search).get('desktop') === '1'; } catch (e) {}
  try {
    if (wantDesktop) sessionStorage.setItem('prefer-desktop', '1');
    else if (sessionStorage.getItem('prefer-desktop') === '1') wantDesktop = true;
  } catch (e) { /* Storage gesperrt → expliziter Parameter zählt trotzdem */ }
  if (wantDesktop) return;
  if (window.innerWidth >= 768) return;

  var MAP = {
    '': '/mobil',
    'index': '/mobil',
    'Startseite': '/mobil',
    'scheidungsunterlagen': '/scheidungsunterlagen-mobil',
    'scheidungskosten': '/scheidungskosten-mobil',
    'anwaeltin-hannover': '/anwaeltin-hannover-mobil'
  };
  var file = decodeURIComponent(location.pathname.split('/').pop()).replace(/\.html$/, '');
  var target = MAP[file];
  if (!target) return;
  var query = location.search;
  try {
    var ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && /^https?:$/.test(ref.protocol) && ref.host !== location.host) {
      query += (query ? '&' : '?') + 'so_ref=' + encodeURIComponent(ref.origin + '/');
    }
  } catch (e) {}
  location.replace(target + query + location.hash);
})();
