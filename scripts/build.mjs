// Bundles src/ into web/app.js (a single classic script, so the sandboxed page
// needs no module loader) and verifies that every tool of the metadata is registered.

import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeNotices } from './notices.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Node built-ins that browser bundles may still reference; the sandbox has none of them. */
const stubs = {
  name: 'node-stubs',
  setup(builder) {
    const empty = ['fs', 'path', 'os', 'util', 'assert', 'stream', 'buffer', 'events', 'url', 'zlib', 'process', 'child_process', 'worker_threads'];
    builder.onResolve({ filter: new RegExp(`^(node:)?(${empty.join('|')})$`) }, (args) => ({ path: args.path, namespace: 'node-stub' }));
    builder.onLoad({ filter: /.*/, namespace: 'node-stub' }, () => ({
      contents: 'const unavailable = () => { throw new Error("not available in the plugin sandbox"); };\nexport default {};\nexport const readFileSync = unavailable;\nexport const existsSync = () => false;\nexport const join = (...parts) => parts.join("/");\nexport const resolve = (...parts) => parts.join("/");\nexport const dirname = () => "";\nexport const basename = (p) => String(p).split("/").pop();\n',
      loader: 'js',
    }));
    builder.onResolve({ filter: /^(node:)?crypto$/ }, () => ({ path: path.join(root, 'src/shims/node-crypto.js') }));
  },
};

const result = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  outfile: path.join(root, 'web/app.js'),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  legalComments: 'none',
  logLevel: 'warning',
  metafile: true,
  loader: { '.html': 'text' },
  plugins: [stubs],
});

const out = result.metafile.outputs[path.relative(root, path.join(root, 'web/app.js'))];
console.log(`web/app.js  ${(out.bytes / 1024 / 1024).toFixed(2)} MiB`);

// The notices must ship with the bundle they describe.
const version = fs
  .readFileSync(path.join(root, 'plugin.toml'), 'utf8')
  .match(/^version\s*=\s*"([^"]+)"/m)?.[1];
const notices = writeNotices(root, result.metafile, { tag: `v${version}` });
console.log(
  `THIRD-PARTY-NOTICES.txt  ${notices.packages} components, ${(notices.bytes / 1024).toFixed(0)} KiB`,
);

// Completeness check: every tool in the metadata must be registered.
const { missingTools, allTools } = await import(path.join(root, 'src/tools/index.js'));
const { EXCLUDED } = await import(path.join(root, 'src/excluded.js'));
const missing = missingTools(EXCLUDED);
if (missing.length) {
  console.error('Tools in tools-meta.json without an implementation:', missing.join(', '));
  process.exit(1);
}
console.log(`tools registered: ${allTools().length} (excluded: ${EXCLUDED.join(', ')})`);
if (!fs.existsSync(path.join(root, 'web/app.css'))) {
  console.error('web/app.css is missing');
  process.exit(1);
}
