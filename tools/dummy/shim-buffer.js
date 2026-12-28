/* buffer-Paket + base64url (fehlt in buffer@6) */
const echt = require('buffer6');
const B = echt.Buffer;
const toStr = B.prototype.toString;
B.prototype.toString = function (enc, s, e) {
  if (enc === 'base64url') return toStr.call(this, 'base64', s, e).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return toStr.apply(this, arguments);
};
const from = B.from;
B.from = function (v, enc, len) {
  if (typeof v === 'string' && enc === 'base64url') return from.call(B, v.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  return from.apply(B, arguments);
};
const isEnc = B.isEncoding;
B.isEncoding = (e) => e === 'base64url' || isEnc(e);
module.exports = echt;
