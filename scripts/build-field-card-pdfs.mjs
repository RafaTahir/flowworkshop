import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { renderScreeningFieldCard } from './nyc-research-pages.ts';
import { boroughGeography } from '../src/features/nyc/boroughAtlasRoute.ts';
import { screeningCardLanguages, screeningFieldCardFor } from '../src/features/pilot/screeningFieldCards.ts';

// Localized field cards use the browser's language shaping and print layout.
const { chromium } = createRequire(import.meta.url)(process.env.FLOW_PLAYWRIGHT || 'playwright');
const browser = await chromium.launch({ headless: true, channel: process.env.FLOW_BROWSER_CHANNEL });
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: 'print' });
  for (const language of screeningCardLanguages) {
    for (const borough of [undefined, ...boroughGeography.map(row => row.id)]) {
      const path = screeningFieldCardFor(borough, language).path.replace(/\.html$/, '.pdf');
      await page.setContent(renderScreeningFieldCard(borough, language));
      await page.addStyleTag({ content: `
        @page { size: A4; margin: 14mm 16mm; }
        @media print {
          html { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          body { color:#17392f; font-size:10.5pt; }
          .context { color:#23694e; border-top:4pt solid #a8874a; padding-top:6pt; }
          h1 { color:#163b30; }
          .flow-screening-offer-print { border-color:#cabb9a; background:#faf6eb; border-radius:4pt; }
          .options { border-color:#486b5a; } .options li + li { border-color:#c8d3c9; }
          .tally { border-color:#a8874a; }
        }` });
      await page.evaluate(() => document.fonts.ready);
      const destination = join('public', path.slice(1));
      await mkdir(dirname(destination), { recursive: true });
      await writeFile(destination, await page.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true }));
    }
  }
} finally {
  await browser.close();
}
