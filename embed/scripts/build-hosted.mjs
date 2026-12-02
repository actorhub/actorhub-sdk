// Builds the hosted script (https://actorhub.ai/embed/v1.js) from src/global.ts
// into the web app's public folder. Run after any change to src/index.ts: the
// web test tests/embed/hosted-script.test.ts fails when the two drift apart.
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

await build({
  entryPoints: [resolve(root, 'src/global.ts')],
  // The repository layout by default; a path argument when built elsewhere.
  outfile: resolve(process.argv[2] ?? resolve(root, '../../apps/web/public/embed/v1.js')),
  bundle: true,
  format: 'iife',
  target: 'es2019',
  minify: true,
  legalComments: 'none',
  define: { __EMBED_VERSION__: JSON.stringify(version) },
  banner: { js: `/* @actorhubai/embed ${version} (hosted) */` },
});
