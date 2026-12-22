const fs = require('fs'), path = require('path');
const [S, OUT] = process.argv.slice(2);
const files = {};
const walk = (dir, ziel) => fs.readdirSync(dir).forEach((f) => { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p, ziel + '/' + f); else files[ziel + '/' + f] = fs.readFileSync(p).toString('base64'); });
files['/demo/store.json'] = fs.readFileSync(path.join(S, 'store.json')).toString('base64');
walk(path.join(S, 'store.json.files'), '/demo/store.json.files');
walk(path.join(S, 'mails'), '/demo/mails');
fs.writeFileSync(OUT, JSON.stringify({ version: 1, links: JSON.parse(fs.readFileSync(path.join(S, 'links.json'))), files }));
console.log('seed', Object.keys(files).length, 'Dateien', (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
