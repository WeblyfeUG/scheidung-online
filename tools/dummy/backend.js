/* Echter API-Code von scheidung-online, im Browser ausgeführt (Dummy). */
const fs = require('fs');
const { Buffer } = require('buffer');
fs.writeFileSync('/api/_templates/antragsentwurf.docx', require('../../api/_templates/antragsentwurf.docx'));
fs.writeFileSync('/api/_templates/vollmacht.docx', require('../../api/_templates/vollmacht.docx'));
fs.writeFileSync('/downloads/scheidungsunterlagen-checkliste.pdf', require('../../downloads/scheidungsunterlagen-checkliste.pdf'));

/* KI-Einordnung im Dummy: einfache Regeln statt API-Aufruf */
const echtFetch = globalThis.fetch;
function kiDemo(opt) {
  let a = {}; try { a = JSON.parse(JSON.parse(opt.body).messages[0].content.replace(/^[^{]*/, '')); } catch (e) {}
  const s = JSON.stringify(a);
  const tr = /"trennung_beginn":"(\d{4}-\d{2}-\d{2})"/.exec(s);
  const monate = tr ? (Date.now() - new Date(tr[1])) / (30.44 * 864e5) : 13;
  const streit = /"einvernehmlich":"Nein"/.test(s);
  const ampel = monate < 10 ? 'rot' : (monate < 12 || streit) ? 'gelb' : 'gruen';
  const punkte = [tr ? 'Trennung seit ' + tr[1].split('-').reverse().join('.') + ' (' + Math.floor(monate) + ' Monate)' : 'Trennungsdatum fehlt', streit ? 'Kein Einvernehmen angegeben' : 'Einvernehmen angegeben', /"vorhanden":"Ja"/.test(s) ? 'Gemeinsame Kinder' : 'Keine gemeinsamen Kinder'];
  const out = { ampel, vorschlag: ampel === 'gruen' ? 'mandat' : 'erstgespraech',
    zusammenfassung: 'Demo-Einordnung: ' + (ampel === 'gruen' ? 'Trennungsjahr erreicht, Voraussetzungen für die Online-Scheidung erfüllt.' : 'Gesprächsbedarf vor einem Mandat.'),
    begruendung: 'Im Dummy wird keine echte KI aufgerufen; die Einordnung folgt einfachen Regeln zu Trennungsdauer und Einvernehmen.', punkte };
  return Promise.resolve({ ok: true, status: 200, json: async () => ({ model: 'demo', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(out) }] }) });
}
globalThis.fetch = (u, o) => (String(u).includes('api.anthropic.com') ? kiDemo(o) : echtFetch(u, o));

const lead = require('../../api/lead.js');
const hq = require('../../api/hq/[route].js');
const m = require('../../api/m/[route].js');

async function handle({ method, url, headers, body }) {
  const u = new URL(url, 'https://demo.local');
  const teile = u.pathname.split('/').filter(Boolean);
  let fn = null; const query = Object.fromEntries(u.searchParams);
  if (u.pathname === '/api/lead') fn = lead;
  else if (teile[1] === 'hq' && teile.length === 3) { fn = hq; query.route = teile[2]; }
  else if (teile[1] === 'm' && teile.length === 3) { fn = m; query.route = teile[2]; }
  const res = { statusCode: 200, _h: {}, _body: null, headersSent: false, writableEnded: false,
    setHeader(k, v) { this._h[k.toLowerCase()] = v; return this; }, getHeader(k) { return this._h[k.toLowerCase()]; },
    status(c) { this.statusCode = c; return this; },
    json(o) { if (!this._h['content-type']) this._h['content-type'] = 'application/json; charset=utf-8'; return this.end(JSON.stringify(o)); },
    send(b) { return this.end(b); },
    end(b) { if (b !== undefined && b !== null) this._body = b; this.headersSent = true; this.writableEnded = true; return this; } };
  if (!fn) { res.status(404).json({ ok: false, error: 'not_found' }); return res; }
  const h = Object.assign({ host: 'demo.local', 'x-forwarded-for': '127.0.0.1' }, headers);
  let b = body;
  if (b && String(h['content-type'] || '').startsWith('application/json')) { const t = Buffer.from(b).toString('utf8'); try { b = t ? JSON.parse(t) : {}; } catch (e) { b = t; } }
  else if (b) b = Buffer.from(b);
  const req = { method, url: u.pathname + u.search, headers: h, query, body: b, socket: { remoteAddress: '127.0.0.1' }, on() {}, destroy() {} };
  try { await fn(req, res); } catch (e) { console.error('[dummy]', e); if (!res.headersSent) res.status(500).json({ ok: false, error: 'dummy_exception' }); }
  return res;
}
module.exports = { handle, fs, Buffer };
