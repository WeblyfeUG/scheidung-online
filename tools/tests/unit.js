/* KI-Einordnung (simulierte API) und Erinnerungslauf (zurückdatierte Fälle) ohne Server. Aufruf: node tools/tests/unit.js */
const os = require('os');
process.env.SO_STORE_FILE = os.tmpdir() + '/so-unit.json'; process.env.MAIL_PROVIDER = 'log'; process.env.SO_MAIL_DIR = os.tmpdir() + '/so-unit-mails';
require('fs').rmSync(process.env.SO_STORE_FILE, { force: true }); require('fs').rmSync(process.env.SO_MAIL_DIR, { recursive: true, force: true });
const R = require('path').join(__dirname, '..', '..', 'api') + '/';
const { getStore } = require(R + '_lib/store'); const ki = require(R + '_lib/ki'); const cron = require(R + 'cron/erinnerungen');
const ablauf = require(R + '_lib/ablauf');
let f = 0; const ok = (b, t) => { console.log((b ? '  ✓ ' : '  ✗ ') + t); if (!b) f++; };
(async () => {
  const store = getStore();
  const a = await store.insertAnfrage({ typ: 'antrag', vorname: 'Maria', nachname: 'Muster', email: 'maria@example.de', telefon: '0511 123', daten: { nachricht: 'Ruf mich an: 0171 1234567 oder maria@example.de', ehepartner: { name: 'Max Muster', anschrift: 'Weg 1, 30159 Hannover' }, situation: { trennung_beginn: '2025-01-01' } } });
  // KI: Pseudonymisierung
  const e = ki.eingabe(a, true);
  const s = JSON.stringify(e);
  ok(!/Maria|Muster|maria@|0171|Weg 1/.test(s), 'KI-Eingabe pseudonymisiert: ' + s.slice(0, 160));
  // KI: simulierte API
  process.env.ANTHROPIC_API_KEY = 'test';
  let gesendet = null;
  global.fetch = async (url, opt) => { gesendet = JSON.parse(opt.body); return { ok: true, json: async () => ({ model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ ampel: 'gruen', zusammenfassung: 'Einvernehmlich, Trennungsjahr erreicht.', begruendung: 'Alle Kriterien erfüllt.', punkte: ['Trennung seit 01/2025'], vorschlag: 'mandat' }) }] }) }; };
  let r = await ki.einordnen(store, a);
  ok(r.ki && r.ki.ampel === 'gruen' && (await store.getAnfrage(a.id)).ki.ampel === 'gruen', 'KI: Ergebnis gespeichert');
  ok(gesendet.output_config.format.type === 'json_schema' && gesendet.model === 'claude-opus-5-5', 'KI: Request mit JSON-Schema und Modell');
  global.fetch = async () => ({ ok: true, json: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"ampel":"lila"}' }] }) });
  r = await ki.einordnen(store, a);
  ok(r.fehler === 'ki_invalid', 'KI: ungültige Antwort verworfen');
  global.fetch = async () => ({ ok: true, json: async () => ({ stop_reason: 'refusal', content: [] }) });
  ok((await ki.einordnen(store, a)).fehler === 'ki_refusal', 'KI: refusal behandelt');
  // Cron: Mandat vor 8 Tagen angeboten → 1. Erinnerung; nochmal → keine; nach 15 Tagen → 2.; später → keine Reaktion
  await ablauf.setStatus(store, a, 'mandat_angeboten', 'test');
  const db = () => JSON.parse(require('fs').readFileSync(process.env.SO_STORE_FILE));
  const zurueck = (tage) => { const d = db(); d.tabellen.so_ereignisse.forEach((x) => { if (x.art === 'status') x.zeit = new Date(Date.now() - tage * 864e5).toISOString(); }); (d.tabellen.so_mails || []).forEach((m) => { m.created_at = new Date(Date.now() - (tage - 1) * 864e5).toISOString(); }); require('fs').writeFileSync(process.env.SO_STORE_FILE, JSON.stringify(d)); };
  const req = { headers: { host: 'localhost' } };
  zurueck(5); ok((await cron.lauf(store, req)).erinnert === 0, 'Cron: nach 5 Tagen keine Erinnerung');
  zurueck(8); ok((await cron.lauf(store, req)).erinnert === 1, 'Cron: nach 8 Tagen 1. Erinnerung');
  ok((await cron.lauf(store, req)).erinnert === 0, 'Cron: gleicher Tag – keine doppelte Erinnerung');
  zurueck(15); ok((await cron.lauf(store, req)).erinnert === 1, 'Cron: nach 15 Tagen 2. Erinnerung');
  zurueck(22); const x = await cron.lauf(store, req); ok(x.erinnert === 0 && x.keine_reaktion === 1, 'Cron: danach Notiz „keine Reaktion“');
  ok((await cron.lauf(store, req)).keine_reaktion === 0, 'Cron: Notiz nur einmal');
  const m = require('fs').readdirSync(process.env.SO_MAIL_DIR).map((n) => JSON.parse(require('fs').readFileSync(process.env.SO_MAIL_DIR + '/' + n)));
  ok(m.filter((y) => /Es fehlt noch etwas/.test(y.betreff)).length === 2 && /Unterschrift/.test(m[0].text) && /\/m\//.test(m[0].text), 'Cron: A1.4 mit Fehlliste und Link');
  // Anrede, Gruß und Signatur: nie doppelt; alle persönlichen Links funktionieren
  const mailLib = require('../../api/_lib/mail');
  const links = require('../../api/_lib/links');
  const vl = require('../../api/_lib/vorlagen');
  const zahl = (t, re) => (t.match(re) || []).length;
  const alleMails = () => require('fs').readdirSync(process.env.SO_MAIL_DIR).sort().map((n) => JSON.parse(require('fs').readFileSync(process.env.SO_MAIL_DIR + '/' + n)));
  const eigen = 'Sehr geehrter Herr Muster,\n\nvielen Dank für Ihre Anfrage.\n\nMit freundlichen Grüßen\n\nJanine D. Wagner\nRechtsanwältin';
  const link = 'https://x.de/m/' + 'a'.repeat(43);
  const senden = async (text) => { const vor = new Set(alleMails().map((y) => y.text + y.html)); await mailLib.senden(store, { anfrage: await store.getAnfrage(a.id), vorlageId: 'A1.2', werte: { persoenlicher_text: text, link_mandat: link }, req, erzwingen: true }); return alleMails().find((y) => !vor.has(y.text + y.html)); };
  let mm = await senden(eigen);
  ok(mm && mm.text.startsWith('Sehr geehrter Herr Muster,') && !/Guten Tag/.test(mm.text + mm.html), 'Mail: eigene Anrede ersetzt „Guten Tag“');
  ok(zahl(mm.text, /Mit freundlichen Grüßen/g) === 1 && zahl(mm.html, /Mit freundlichen Grüßen/g) === 1 && zahl(mm.html, /<b>Janine D. Wagner<\/b>/g) === 1, 'Mail: Gruß und Signatur genau einmal');
  ok(mm.html.includes('href="' + link + '"') && mm.html.indexOf(link) < mm.html.indexOf('Mit freundlichen'), 'Mail: Link-Button vor dem Gruß');
  mm = await senden('ich übernehme Ihr Verfahren gern.');
  ok(mm && /^Guten Tag /.test(mm.text) && zahl(mm.text, /Mit freundlichen Grüßen/g) === 1, 'Mail: ohne eigene Anrede wie bisher');
  ok(vl.ohneGruss('Text\n\nMit freundlichen Grüßen\nJanine D. Wagner\nPS: Bitte Unterlagen mitbringen.').includes('PS: Bitte'), 'Mail: Text nach dem Gruß geht nicht verloren');
  ok(vl.STANDARD.every((s) => vl.ohneGruss(s.text) === s.text), 'Mail: Standardvorlagen bleiben unverändert');
  const vs = await mailLib.vorschau(store, { anfrage: a, vorlageId: 'A1.2', werte: { persoenlicher_text: eigen } });
  ok(vs.text.startsWith('Sehr geehrter Herr Muster,') && !/Grüßen/.test(vs.text) && vs.text.includes('{{link_mandat}}'), 'Mail: Vorschau zeigt denselben Text');
  const roh = await store.insert('so_mails', { anfrage_id: a.id, vorlage: 'A1.2', an: 'x@example.de', betreff: 'Erneut', text: 'Guten Tag,\n\nMandat & Fragebogen öffnen: ' + link + '\n\nMit freundlichen Grüßen\nJanine D. Wagner\n\nFuß', status: 'fehler' });
  await mailLib.erneut(store, roh, a, 'test', req);
  ok(alleMails().find((y) => y.betreff === 'Erneut').html.includes('<a href="' + link + '"'), 'Mail: erneut gesendet → Link bleibt Button');
  const lb = process.env.LINK_BASE_URL, ve = process.env.VERCEL_ENV; delete process.env.LINK_BASE_URL; process.env.VERCEL_ENV = 'production';
  ok(mailLib.basisUrl({ headers: { host: 'scheidung-online-abc-weblyfe-ug.vercel.app' } }) === 'https://www.scheidung-online-direkt.de', 'Link: Erinnerungslauf nutzt die Live-Domain');
  ok(mailLib.basisUrl({ headers: { host: 'www.scheidung-online-direkt.de', 'x-forwarded-proto': 'https' } }) === 'https://www.scheidung-online-direkt.de', 'Link: HQ nutzt die Live-Domain');
  if (lb === undefined) delete process.env.LINK_BASE_URL; else process.env.LINK_BASE_URL = lb;
  if (ve === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = ve;
  for (const zweck of links.ZWECKE) {
    const t = await links.erzeugen(store, a.id, zweck);
    ok(!(await links.pruefen(store, t, [zweck])).fehler, 'Link ' + zweck + ': gültig');
  }
  const alt = await links.erzeugen(store, a.id, 'mandat'); const neuT = await links.erzeugen(store, a.id, 'mandat');
  ok((await links.pruefen(store, alt, ['mandat'])).fehler === 'link_revoked' && !(await links.pruefen(store, neuT, ['mandat'])).fehler, 'Link: neuer ersetzt alten');
  await store.deleteAnfrage(a.id);
  ok((await links.pruefen(store, neuT, ['mandat'])).fehler === 'link_invalid', 'Link: Anfrage gelöscht → ungültig');
  console.log(f ? f + ' FEHLER' : 'UNIT OK');
})();
