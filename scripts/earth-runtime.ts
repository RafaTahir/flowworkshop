import { createRequire } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { cpSync, readFile } from 'node:fs';
import { readFile as read, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import type { Plugin } from 'vite';
import { engineEntry, hemisphere } from '../src/lib/earthAssets';

// Bundle the globe API only. The complete Cesium distribution also includes
// the viewer, inspectors, controls and unrelated widgets. Use the installed
// release's license banner, workers and third-party decoders unchanged.
const exportsUsed = `
  Axis, BoundingSphere, Cartesian2, Cartesian3, Cartesian4, Cartographic,
  Cesium3DTileset, CesiumWidget, Color, Credit, CreditDisplay, CustomShader,
  CustomShaderMode, DiscardEmptyTileImagePolicy, Ellipsoid, EllipsoidTerrainProvider,
  GeographicTilingScheme, HeadingPitchRange, ImageBasedLighting, Intersect,
  LightingModel, Math, Matrix4, Model, PixelFormat, SceneTransforms, SingleTileImageryProvider,
  SkyAtmosphere, TextureMinificationFilter, TextureUniform, Transforms, UniformType,
  UrlTemplateImageryProvider
`;
async function globeModule(pkg: string, root: string) {
  const original = await read(join(root, 'index.js'), 'utf8');
  const banner = original.slice(0, original.indexOf('*/') + 2);
  const output = await build({
    stdin: { resolveDir: pkg, contents: 'export { ' + exportsUsed + ' } from "./Source/Cesium.js";' },
    target: 'es2020', platform: 'browser', format: 'esm', bundle: true, write: false,
    minify: true, legalComments: 'inline', banner: { js: banner },
    plugins: [{
      name: 'cesium-release',
      setup(plugin) {
        // Match Cesium's production pragmas. Keep the transform local to the
        // upstream source packages, including on Windows junctions.
        plugin.onLoad({ filter: /[\\/]@cesium[\\/].*\.js$/ }, async ({ path }) => {
          const source = await read(path, 'utf8');
          return { contents: source.replace(/^\s*\/\/>>includeStart\(['"]debug['"], pragmas\.debug\);[\s\S]*?\/\/>>includeEnd\(['"]debug['"]\);/gm, '') };
        });
      },
    }],
  });
  return output.outputFiles[0].contents;
}

export function earthRuntime(): Plugin {
  const pkg = dirname(createRequire(import.meta.url).resolve('cesium/package.json'));
  const root = join(pkg, 'Build', 'Cesium');
  const entries = ['Workers', 'ThirdParty', 'Assets'];
  const available = (path: string) => {
    const parts = relative(root, path).split(sep);
    // Cesium requests a date-specific IAU table even with the sky box disabled.
    return entries.includes(parts[0]) && !parts.some(p => ['NaturalEarthII', 'SkyBox'].includes(p));
  };
  return {
    name: 'flow-earth-runtime',
    transformIndexHtml() {
      if (process.env.VITE_FLOW_EARTH === 'false') return;
      // The same document shell also serves deep links. Start fetching the
      // engine only for the globe, before React loads the route.
      return [{ tag: 'script', injectTo: 'head-prepend' as const, children: `
        if (location.pathname === '/' && ['','#/','#/globe','#city-directory'].includes(location.hash)
            && typeof WebGL2RenderingContext !== 'undefined') {
          for (const url of ${JSON.stringify([engineEntry, hemisphere(0), hemisphere(1)])}) {
            const link = document.createElement('link');
            link.href = url;
            link.rel = url.includes('index.js') ? 'modulepreload' : 'preload';
            if (link.rel === 'preload') link.as = 'image';
            else link.crossOrigin = 'anonymous';
            document.head.append(link);
          }
        }` }];
    },
    configureServer(server) {
      let module: ReturnType<typeof globeModule> | undefined;
      server.middlewares.use('/earth/cesium', (req, res, next) => {
        const path = resolve(root, '.' + (req.url ?? '').split('?')[0]);
        if (path === join(root, 'index.js')) {
          module ??= globeModule(pkg, root);
          res.setHeader('Content-Type', 'text/javascript');
          void module.then(bytes => res.end(bytes), next);
          return;
        }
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
    async writeBundle(options) {
      if (!options.dir) return;
      const dest = join(options.dir, 'earth', 'cesium');
      for (const entry of entries) cpSync(join(root, entry), join(dest, entry), { recursive: true, filter: available });
      cpSync(join(pkg, 'LICENSE.md'), join(dest, 'LICENSE.md'));
      await writeFile(join(dest, 'index.js'), await globeModule(pkg, root));
    },
  };
}
