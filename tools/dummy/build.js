const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const SRC = __dirname, R = path.resolve(__dirname, '..', '..');
const dirnamePlugin = { name: 'dirname', setup(b) {
  b.onLoad({ filter: /[\\/](api[\\/].*|form-guard)\.js$/ }, async (a) => {
    const rel = '/' + path.relative(R, path.dirname(a.path));
    return { contents: 'var __dirname = ' + JSON.stringify(rel === '/.' ? '/' : rel) + ';\n' + fs.readFileSync(a.path, 'utf8'), loader: 'js', resolveDir: path.dirname(a.path) };
  });
} };
esbuild.build({
  entryPoints: [path.join(SRC, 'backend.js')], bundle: true, format: 'iife', globalName: 'SO_BACKEND', platform: 'browser', target: 'es2020', minify: true,
  outfile: process.argv[2], inject: [path.join(SRC, 'env.js')], loader: { '.docx': 'binary', '.pdf': 'binary' },
  alias: { crypto: path.join(SRC, 'shim-crypto.js'), fs: path.join(SRC, 'shim-fs.js'), zlib: path.join(SRC, 'shim-zlib.js'), path: 'path-browserify', buffer: path.join(SRC, 'shim-buffer.js') },
  nodePaths: [path.join(SRC, 'node_modules'), path.join(R, 'node_modules')],
  plugins: [dirnamePlugin], logLevel: 'warning'
}).then(() => console.log('bundle ok', (fs.statSync(process.argv[2]).size / 1024).toFixed(0) + ' KB'));
