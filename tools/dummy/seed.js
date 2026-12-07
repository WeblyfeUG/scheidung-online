/* Beispieldaten für den Dummy über die echte API erzeugen (lokaler devserver). */
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:' + process.env.PORT;
const MAILS = process.env.MAILS;
let cookie = '';
async function api(method, p, body, extra = {}) {
  const headers = Object.assign({ cookie: extra.ohne ? '' : cookie }, extra.headers || {});
  let b = body;
  if (body && !Buffer.isBuffer(body)) { headers['content-type'] = 'application/json'; b = JSON.stringify(body); }
  const r = await fetch(B + p, { method, headers, body: b });
  const sc = r.headers.get('set-cookie');
  if (sc && !extra.ohne) cookie = sc.split(/,(?=\s*so_)/).map((c) => c.split(';')[0]).filter((c) => !/=$/.test(c)).join('; ');
  const ct = r.headers.get('content-type') || '';
  const out = ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer());
  if (r.status >= 400) throw new Error(method + ' ' + p + ' → ' + r.status + ' ' + JSON.stringify(out));
  return out;
}
const mails = () => fs.readdirSync(MAILS).sort().map((f) => JSON.parse(fs.readFileSync(path.join(MAILS, f), 'utf8')));
const token = (an, art) => { const m = mails().filter((x) => x.an === an).reverse().map((x) => new RegExp('/' + art + '/([A-Za-z0-9_-]{30,})').exec(x.text)).find(Boolean); return m && m[1]; };
function sig() {
  const zlib = require('zlib'); const w = 300, hh = 100; const raw = Buffer.alloc((w * 4 + 1) * hh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const o = y * (w * 4 + 1) + 1 + x * 4; raw[o] = 20; raw[o + 1] = 40; raw[o + 2] = 80; raw[o + 3] = Math.abs(y - 55 - 25 * Math.sin(x / 18) * Math.cos(x / 50)) < 2 ? 255 : 0; }
  const tab = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tab[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = tab[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(hh, 4); ih[8] = 8; ih[9] = 6;
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}
const GUARD = { hp: '', fill_ms: 9000 };
function antrag(p) {
  return {
    meta: { quelle: 'Online-Scheidung Formular', seite: 'https://scheidung-online.vercel.app/', guard: GUARD },
    kontakt: { vorname: p.vn, nachname: p.nn, email: p.mail, telefon: p.tel },
    situation: { mindestens_ein_jahr_getrennt: p.jahr || 'Ja', heiratsdatum: p.heirat, trennung_beginn: p.trennung, ehewohnung_plz: p.plz, ehewohnung_ort: p.ort },
    ehepartner: { name: p.ag, anschrift: p.ag_adr },
    kinder: p.kind ? { vorhanden: 'Ja', anzahl: '1', wohnort: 'Bei mir' } : { vorhanden: 'Nein' },
    scheidung: { einvernehmlich: p.einig || 'Ja' },
    ergaenzung: Object.assign({ anschrift: p.adr, nettoeinkommen_antragsteller: p.ek1, nettoeinkommen_antragsgegner: p.ek2, staatsangehoerigkeit: 'deutsch / deutsch' }, p.kind ? { kind_1: p.kind } : {}),
    nachricht: p.msg || '', dsgvo_zugestimmt: true
  };
}
const P = [
  { key: 'hoffmann', vn: 'Sabine', nn: 'Hoffmann', mail: 'sabine.hoffmann@example.de', tel: '0511 2345678', heirat: '2012-06-16', trennung: '2025-08-01', plz: '30161', ort: 'Hannover', ag: 'Jens Hoffmann', ag_adr: 'Podbielskistraße 120, 30177 Hannover', adr: 'Lister Meile 44, 30161 Hannover', ek1: '2400', ek2: '3800', kind: 'Mia Hoffmann, geb. am 14.03.2015', msg: 'Wir haben uns gütlich getrennt und möchten die Scheidung möglichst unkompliziert abwickeln.', ki: { ampel: 'gruen', vorschlag: 'mandat', zusammenfassung: 'Einvernehmliche Scheidung, Ehewohnung in Hannover, Trennungsjahr seit 01.08.2026 erreicht. Ein Kind lebt bei der Antragstellerin. Beide Einkommen angegeben, kein Ehevertrag.', begruendung: 'Trennungsjahr erreicht, Einvernehmen, Zuständigkeit Niedersachsen. Keine strittigen Folgesachen erkennbar.', punkte: ['Trennungsjahr erreicht (seit 01.08.2026)', 'Einvernehmen angegeben', 'Ein Kind, lebt bei der Antragstellerin', 'Kein Ehevertrag'] } },
  { key: 'schmidt', vn: 'Leonie', nn: 'Schmidt', mail: 'leonie.schmidt@example.de', tel: '0176 55512345', heirat: '2011-09-17', trennung: '2026-03-01', plz: '30539', ort: 'Hannover', ag: 'Franz Schmidt', ag_adr: 'Heimathafen 3, 30539 Hannover', adr: 'Kirchröder Straße 12, 30559 Hannover', ek1: '1300', ek2: '1500', kind: 'Ben Schmidt, geb. am 02.07.2014', msg: 'Ich möchte so schnell wie möglich geschieden werden, am besten ohne Kosten.', ki: { ampel: 'gelb', vorschlag: 'erstgespraech', zusammenfassung: 'Scheidungsantrag, Ehewohnung in Hannover. Einvernehmen angegeben, kein Ehevertrag. Trennung seit 01.03.2026, das Trennungsjahr ist noch nicht erreicht. Beide Einkommen niedrig.', begruendung: 'Die Angabe „mindestens ein Jahr getrennt“ widerspricht dem Trennungsdatum. Das Trennungsjahr endet am 01.03.2027. Gesprächsbedarf zu Zeitpunkt, Erwartungen und Verfahrenskostenhilfe.', punkte: ['Trennungsjahr erst am 01.03.2027 erreicht', 'Niedrige Einkommen: Verfahrenskostenhilfe prüfen', 'Erwartung „sofort und kostenlos“ klären'] } },
  { key: 'becker', vn: 'Andreas', nn: 'Becker', mail: 'andreas.becker@example.de', tel: '0511 9876543', heirat: '2016-05-21', trennung: '2025-06-15', plz: '30159', ort: 'Hannover', ag: 'Claudia Becker', ag_adr: 'Am Lindenhofe 8, 30519 Hannover', adr: 'Schiffgraben 30, 30159 Hannover', ek1: '3600', ek2: '2900', msg: 'Meine Frau ist mit der Scheidung einverstanden.' },
  { key: 'neumann', vn: 'Julia', nn: 'Neumann', mail: 'julia.neumann@example.de', tel: '0157 33344455', heirat: '2014-08-09', trennung: '2025-04-01', plz: '30625', ort: 'Hannover', ag: 'Tobias Neumann', ag_adr: 'Lange-Feld-Straße 61, 30559 Hannover', adr: 'Kleiner Hillen 3, 30625 Hannover', ek1: '2800', ek2: '3300', kind: 'Lina Neumann, geb. am 23.11.2016', msg: '' },
  { key: 'weber', vn: 'Markus', nn: 'Weber', mail: 'markus.weber@example.de', tel: '0511 4433221', heirat: '2009-07-04', trennung: '2025-01-10', plz: '30165', ort: 'Hannover', ag: 'Anja Weber', ag_adr: 'Engelbosteler Damm 70, 30167 Hannover', adr: 'Vahrenwalder Straße 200, 30165 Hannover', ek1: '4100', ek2: '2200', msg: 'Alles ist geklärt, wir brauchen nur noch den Antrag.' },
  { key: 'schulz', vn: 'Katrin', nn: 'Schulz', mail: 'katrin.schulz@example.de', tel: '0511 1122334', heirat: '2013-04-27', trennung: '2024-11-01', plz: '30449', ort: 'Hannover', ag: 'Michael Schulz', ag_adr: 'Falkenstraße 15, 30449 Hannover', adr: 'Limmerstraße 52, 30451 Hannover', ek1: '2500', ek2: '3000', kind: 'Noah Schulz, geb. am 05.02.2018', msg: '' },
  { key: 'lange', vn: 'Peter', nn: 'Lange', mail: 'peter.lange@example.de', tel: '0511 5566778', heirat: '2005-10-01', trennung: '2024-05-01', plz: '30171', ort: 'Hannover', ag: 'Birgit Lange', ag_adr: 'Hildesheimer Straße 90, 30169 Hannover', adr: 'Sallstraße 21, 30171 Hannover', ek1: '3900', ek2: '1800', msg: '' }
];
const FB = (p) => ({ as_vorname: p.vn, as_geburtsname: p.nn, as_geburtsdatum: '1987-03-12', ag_geburtsdatum: '1985-09-30', ehe_standesamt: 'Hannover', ehe_registernr: 'E ' + (100 + p.nn.length) + '/' + p.heirat.slice(0, 4),
  ehewhg_noch_bewohnt: 'Ja, ich', kinder_aufenthalt: 'Bei mir', zustimmung: 'Ja', fs_unterhalt: 'Ja', fs_hausrat: 'Ja', fs_sorge: 'Ja', anderweitig_anhaengig: 'Nein', ehevertrag: 'Nein',
  ek_as: p.ek1, ek_ag: p.ek2, anrechte: [{ art: 'gesetzlich', traeger: 'DRV Bund', nummer: '', inhaber: 'ich' }, { art: 'gesetzlich', traeger: 'DRV Braunschweig-Hannover', nummer: '', inhaber: 'ehepartner' }], vkh: 'Nein' });
const MINI_PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

(async () => {
  const links = [];
  await api('POST', '/api/hq/login', { name: 'kanzlei', passwort: 'Demo-2026' });
  await api('PUT', '/api/hq/einstellungen', { test: { mandat_ohne_texte: true }, mail: { empfaenger_intern: '' } });
  const ids = {};
  // Nebenformulare: Checkliste, Kontakt, Kostenrahmen
  await api('POST', '/api/lead', { type: 'checkliste_pdf', email: 'stefan.koch@example.de', dsgvo_zugestimmt: true, meta: { quelle: 'Checkliste', guard: GUARD } }, { ohne: true });
  await api('POST', '/api/lead', { type: 'nachricht', name: 'Monika Fischer', email: 'monika.fischer@example.de', nachricht: 'Kann ich die Scheidung auch einreichen, wenn mein Mann im Ausland lebt?', dsgvo_zugestimmt: true, meta: { quelle: 'Kontakt', guard: GUARD } }, { ohne: true });
  await api('POST', '/api/lead', { type: 'kostenrahmen', c_vorname: 'Thomas', c_nachname: 'Krüger', c_email: 'thomas.krueger@example.de', c_telefon: '0511 7788990', cost_dsgvo: true, meta: { quelle: 'Kostenrechner', guard: GUARD } }, { ohne: true }).catch((e) => console.log('kostenrahmen übersprungen:', e.message));
  for (const p of P) { const r = await api('POST', '/api/lead', antrag(p), { ohne: true }); ids[p.key] = (await api('GET', '/api/hq/anfragen')).anfragen.find((a) => a.nummer === r.nummer).id; }
  await api('POST', '/api/hq/aktion?id=' + ids.schmidt, { art: 'in_pruefung' });
  for (const k of ['becker', 'neumann', 'weber', 'schulz', 'lange']) await api('POST', '/api/hq/aktion?id=' + ids[k], { art: 'mandat_anbieten', text: 'ich habe mir Ihre Angaben angesehen. Ihre Situation eignet sich gut für den Weg über unsere Online-Scheidung, und ich übernehme Ihr Verfahren gern.' });
  links.push({ label: 'Mandat unterschreiben', person: 'Andreas Becker', url: 'mandant.html#m/' + token('andreas.becker@example.de', 'm') });
  for (const k of ['neumann', 'weber', 'schulz', 'lange']) {
    const p = P.find((x) => x.key === k); const t = token(p.mail, 'm');
    await api('POST', '/api/m/mandat?token=' + t, { bestaetigungen: { auftrag: true, widerruf: true, gebuehren: true, datenschutz: true }, sofort_taetig: true, ort: 'Hannover', unterschrift: sig() }, { ohne: true });
    if (k === 'neumann') { await api('PATCH', '/api/m/fragebogen?token=' + t, { schritt: 2, daten: { as_vorname: p.vn, as_geburtsdatum: '1990-05-14', ehe_standesamt: 'Hannover' } }, { ohne: true }); links.push({ label: 'Fragebogen ausfüllen', person: 'Julia Neumann', url: 'mandant.html#f/' + t }); continue; }
    await api('PATCH', '/api/m/fragebogen?token=' + t, { schritt: 6, pruefen: true, daten: FB(p) }, { ohne: true });
    await api('POST', `/api/m/upload?token=${t}&art=heiratsurkunde&upload=seed-${k}&teil=0&teile=1`, MINI_PDF, { ohne: true, headers: { 'content-type': 'application/pdf', 'x-dateiname': 'Heiratsurkunde.pdf' } });
    await api('POST', '/api/m/fragebogen?token=' + t, {}, { ohne: true });
    if (k === 'weber') continue;
    await api('GET', '/api/hq/dokument?id=' + ids[k] + '&typ=scheidungsantrag');
    await api('POST', '/api/hq/aktion?id=' + ids[k], { art: 'bea', az_gericht: k === 'schulz' ? '612 F 2381/26' : '612 F 1907/26' });
    if (k === 'schulz') {
      await api('POST', '/api/hq/termine?id=' + ids[k], { datum: '2027-01-19', uhrzeit: '10:30', ort: 'Amtsgericht Hannover, Volgersweg 1, Saal 112' });
      links.push({ label: 'Stand des Verfahrens', person: 'Katrin Schulz', url: 'mandant.html#s/' + token(p.mail, 's') });
    }
    if (k === 'lange') await api('POST', '/api/hq/aktion?id=' + ids[k], { art: 'abgeschlossen' });
  }
  // KI-Einordnungen direkt setzen (im Dummy ohne echte KI)
  const db = JSON.parse(fs.readFileSync(process.env.STORE, 'utf8'));
  for (const p of P) if (p.ki) { const a = db.anfragen.find((x) => x.id === ids[p.key]); a.ki = Object.assign({ modell: 'demo', pseudonymisiert: true, erstellt_am: a.created_at }, p.ki); }
  fs.writeFileSync(process.env.STORE, JSON.stringify(db, null, 1));
  fs.writeFileSync(process.env.LINKS, JSON.stringify(links, null, 1));
  console.log('SEED OK', Object.keys(ids).length, 'Akten,', links.length, 'Mandanten-Links');
})().catch((e) => { console.error(e); process.exit(1); });
