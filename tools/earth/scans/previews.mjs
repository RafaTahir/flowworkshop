// Offline only. Render the three multi-view previews with Flow's own cameras.
// For a still, read the original colour plane directly, without inferred depth.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildSync } from 'esbuild';
import { sites } from '../../../src/features/street/splatSites.ts';

const root = new URL('../../../public/earth/scans/', import.meta.url);
const previews = new URL('previews/', root);
const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const code = buildSync({
  stdin: {
    contents: `
      export { readGrid } from './landmarkGrid';
      export { createTower } from './saintJacques';
      export { createShibuya } from './shibuya';
      export { createPassage, fetchScene } from './passageRenderer';
    `, resolveDir: 'src/features/street',
  },
  write: false, format: 'iife', globalName: 'renderers', bundle: true,
}).outputFiles[0].text;

async function preview(id) {
  const { readGrid, createTower, createShibuya, createPassage, fetchScene } = window.renderers;
  const target = document.createElement('canvas');
  const w = target.width = 288, h = target.height = 180;
  const ctx = target.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const signal = new AbortController().signal;
  if (['artillery', 'saint-jacques', 'shibuya'].includes(id)) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:800px;height:500px';
    document.body.append(canvas);
    const scene = id === 'artillery' ? createPassage(canvas, await fetchScene(false, signal), false) :
      await (id === 'shibuya' ? createShibuya : createTower)(canvas, false, signal);
    scene.resize();
    scene.draw({ progress: id === 'saint-jacques' ? .48 : .12, pitch: id === 'artillery' ? -.06 : 0, yaw: 0, zoom: 1 });
    if (canvas.getContext('webgl2').getError()) throw Error('Could not draw ' + id);
    const bg = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w*.58);
    bg.addColorStop(0, '#789187');
    bg.addColorStop(1, '#071d19');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // The tower's desktop camera leaves room at left for the controls.
    ctx.drawImage(canvas, id === 'saint-jacques' ? -w*.115 : 0, 0, w, h);
    scene.dispose();
    canvas.remove();
  } else {
    const response = await fetch('/earth/scans/landmarks/' + id + '.bin');
    const { colour } = readGrid(await response.arrayBuffer());
    const image = await createImageBitmap(new Blob([colour], { type: 'image/webp' }));
    const scale = Math.max(w/image.width, h/image.height);
    const width = image.width*scale, height = image.height*scale;
    // Preserve crowns and spires in tall photographs. Nairobi's roof is
    // lower in the frame and the One World Trade Center shot is facade only.
    const top = image.height > image.width && !['new-york', 'nairobi'].includes(id);
    const y = top || id === 'st-pancras' ? 0 : id === 'berlin' ? .15 : .5;
    ctx.drawImage(image, (w-width)*.5, (h-height)*y, width, height);
    image.close();
  }
  const pixels = ctx.getImageData(0, 0, w, h).data;
  if (new Set(pixels).size < 64) throw Error('Blank preview for ' + id);
  for (const quality of [.72, .60, .48, .36, .24]) {
    const data = target.toDataURL('image/webp', quality).split(',')[1];
    if (data.length <= 12000) return data;
  }
  throw Error('Preview exceeds 9 kB for ' + id);
}

const browser = await chromium.launch({
  channel: process.env.FLOW_BROWSER_CHANNEL || undefined, args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<body></body>' });
    if (!pathname.startsWith('/earth/scans/')) return route.abort();
    const file = new URL(pathname.slice('/earth/scans/'.length), root);
    return route.fulfill({ body: readFileSync(file), contentType: pathname.endsWith('.webp') ? 'image/webp' : 'application/octet-stream' });
  });
  await page.goto('http://flow.invalid/');
  await page.addScriptTag({ content: code });
  mkdirSync(previews, { recursive: true });
  const totals = {};
  for (const { id, city } of sites) {
    const data = Buffer.from(await page.evaluate(preview, id), 'base64');
    writeFileSync(new URL(id + '.webp', previews), data);
    totals[city] = (totals[city] || 0) + data.length;
  }
  console.log(sites.length, 'previews', totals);
} finally { await browser.close(); }
