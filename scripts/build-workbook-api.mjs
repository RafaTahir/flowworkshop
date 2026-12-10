import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

await build({
  absWorkingDir: root,
  entryPoints: ['server/workbookApi.ts'],
  outdir: 'server/generated/workbook',
  outExtension: { '.js': '.mjs' },
  platform: 'node',
  target: 'node22',
  format: 'esm',
  bundle: true,
  splitting: true,
  packages: 'external',
  minify: true,
  legalComments: 'inline',
  logLevel: 'warning',
});
