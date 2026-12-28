/* crypto-Ersatz für den Browser (nur was die API nutzt) */
const { Buffer } = require('buffer');
const { sha256 } = require('@noble/hashes/sha256');
const { sha1 } = require('@noble/hashes/sha1');
const { hmac } = require('@noble/hashes/hmac');
const { scrypt } = require('@noble/hashes/scrypt');
const ALG = { sha256, sha1 };
const bytes = (x) => (typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x));
const aus = (u8, enc) => { const b = Buffer.from(u8); return enc ? b.toString(enc) : b; };
function createHash(alg) { const teile = []; const o = { update(x) { teile.push(bytes(x)); return o; }, digest(enc) { return aus(ALG[alg](Buffer.concat(teile)), enc); } }; return o; }
function createHmac(alg, key) { const teile = []; const o = { update(x) { teile.push(bytes(x)); return o; }, digest(enc) { return aus(hmac(ALG[alg], bytes(key), Buffer.concat(teile)), enc); } }; return o; }
function randomBytes(n) { const u = new Uint8Array(n); globalThis.crypto.getRandomValues(u); return Buffer.from(u); }
function randomUUID() { return globalThis.crypto.randomUUID(); }
function scryptSync(pw, salt, len, o) { o = o || {}; return Buffer.from(scrypt(bytes(pw), bytes(salt), { N: o.N || 16384, r: o.r || 8, p: o.p || 1, dkLen: len })); }
function timingSafeEqual(a, b) { if (a.length !== b.length) throw new RangeError('Input buffers must have the same byte length'); let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
module.exports = { createHash, createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual };
