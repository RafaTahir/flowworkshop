import { mkdir, writeFile } from 'node:fs/promises';
import { buildWorkbookSample } from '../server/market-workbook.ts';

const dir = new URL('../public/pricing/', import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL('flow-workbook-sample.xlsx', dir), await buildWorkbookSample());
