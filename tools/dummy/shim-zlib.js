const { Buffer } = require('buffer');
const { inflateSync, deflateSync } = require('fflate');
module.exports = {
  inflateRawSync: (b) => Buffer.from(inflateSync(new Uint8Array(b))),
  deflateRawSync: (b, o) => Buffer.from(deflateSync(new Uint8Array(b), { level: (o && o.level) || 6 }))
};
