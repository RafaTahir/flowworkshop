import { zipSync } from 'fflate';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import type { Business } from './businessCatalog.ts';
import { sectorFileStem } from './sectorSelection.ts';

export type SectorFile = 'pdf' | 'xlsx' | 'zip';

export async function sectorFile(business: Business, ids: readonly ReleasedCityId[], format: SectorFile) {
  const [pdf, workbook] = await Promise.all([
    format !== 'xlsx' ? import('./sectorPdf.ts').then(module => module.buildSectorPdf(business, ids)) : null,
    format !== 'pdf' ? import('./sectorWorkbook.ts').then(module => module.buildSectorWorkbook(business, ids)) : null,
  ]);
  const stem = sectorFileStem(business, ids);
  if (pdf && workbook) return zipSync({ [stem + '.pdf']: pdf, [stem + '.xlsx']: workbook }, { level: 1 });
  if (pdf) return pdf;
  if (workbook) return workbook;
  throw new RangeError('Choose a file format.');
}
