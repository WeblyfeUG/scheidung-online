/* Virtuelles Dateisystem: eingebettete Dateien + Schreibzugriffe im Speicher.
   Persistenz übernimmt demo-api.js (FS.export/import). */
const { Buffer } = require('buffer');
const files = new Map();
const norm = (p) => String(p).replace(/\\/g, '/').replace(/\/+/g, '/');
function enoent(p) { const e = new Error('ENOENT: ' + p); e.code = 'ENOENT'; return e; }
const fs = {
  _files: files,
  readFileSync(p, enc) { const f = files.get(norm(p)); if (!f) throw enoent(p); const b = Buffer.from(f); return enc ? b.toString(enc) : b; },
  writeFileSync(p, data) { files.set(norm(p), typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data)); if (fs.onWrite) fs.onWrite(norm(p)); },
  existsSync(p) { return files.has(norm(p)); },
  mkdirSync() {},
  unlinkSync(p) { files.delete(norm(p)); if (fs.onWrite) fs.onWrite(norm(p)); },
  readdirSync(dir) { const d = norm(dir).replace(/\/$/, '') + '/'; return [...files.keys()].filter((k) => k.startsWith(d)).map((k) => k.slice(d.length).split('/')[0]); },
  onWrite: null
};
module.exports = fs;
