import { createRequire } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { cpSync, readFile } from 'node:fs';
import type { Plugin } from 'vite';

// The prebuilt ES module creates its own workers relative to CESIUM_BASE_URL.
// Keep it out of the application bundle and off all guide/download routes.
export function earthRuntime(): Plugin {
  const pkg = dirname(createRequire(import.meta.url).resolve('cesium/package.json'));
  const root = join(pkg, 'Build', 'Cesium');
  const entries = ['index.js', 'Workers', 'ThirdParty', 'Assets'];
  const available = (path: string) => {
    const parts = relative(root, path).split(sep);
    // Cesium requests a date-specific IAU table even with the sky box disabled.
    return entries.includes(parts[0]) && !parts.some(p => ['NaturalEarthII', 'SkyBox'].includes(p));
  };
  return {
    name: 'flow-earth-runtime',
    configureServer(server) {
      server.middlewares.use('/earth/cesium', (req, res, next) => {
        const path = resolve(root, '.' + (req.url ?? '').split('?')[0]);
        if (!available(path)) return next();
        readFile(path, (error, bytes) => {
          if (error) return next();
          if (path.endsWith('.js')) res.setHeader('Content-Type', 'text/javascript');
          if (path.endsWith('.json')) res.setHeader('Content-Type', 'application/json');
          if (path.endsWith('.wasm')) res.setHeader('Content-Type', 'application/wasm');
          res.end(bytes);
        });
      });
    },
    writeBundle(options) {
      if (!options.dir) return;
      const dest = join(options.dir, 'earth', 'cesium');
      for (const entry of entries) cpSync(join(root, entry), join(dest, entry), { recursive: true, filter: available });
      cpSync(join(pkg, 'LICENSE.md'), join(dest, 'LICENSE.md'));
    },
  };
}
