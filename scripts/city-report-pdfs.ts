import type { Plugin } from 'vite';
import { releasedCities, type ReleasedCityId } from '../src/data/cityReleases.ts';
import { marketRegionPath, marketRegions } from '../src/data/marketRegions.ts';
import { cityDataSections, cityReportPdfFilename, cityReportPdfPath } from '../src/features/cities/cityReportSections.ts';

export function cityReportPdfs(): Plugin {
  const cities = new Map(releasedCities.map(({ id }) => [cityReportPdfPath(id), id]));
  const workbooks = new Map(releasedCities.map(({ id }) => ['/cities/' + id + '/data.xlsx', id]));
  const regional = new Map(marketRegions.flatMap(region => (['pdf', 'xlsx'] as const).map(format => [
    marketRegionPath(region, format), async () => format === 'pdf'
      ? (await import('../src/features/entry/shortlistPdf.ts')).buildShortlistPdf(region.ids, region.name)
      : (await import('../src/features/entry/shortlistWorkbook.ts')).buildShortlistWorkbook(region.ids, region.name),
  ] as const)));
  const reports = new Map<ReleasedCityId, Promise<Uint8Array>>();
  async function report(id: ReleasedCityId): Promise<Uint8Array> {
    let pending = reports.get(id);
    if (!pending) {
      pending = import('../src/features/cities/cityReportPdf.ts').then(module => module.buildCityReportPdf(id));
      reports.set(id, pending);
      pending.catch(() => reports.delete(id));
    }
    return pending;
  }

  return {
    name: 'flow-city-report-pdfs',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?', 1)[0] ?? '';
        const regionalReport = regional.get(path);
        if (regionalReport && (request.method === 'GET' || request.method === 'HEAD')) {
          void regionalReport().then(bytes => {
            response.setHeader('Content-Type', path.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            response.setHeader('Content-Disposition', 'attachment; filename="' + path.split('/').pop() + '"');
            response.setHeader('Content-Length', bytes.byteLength);
            response.end(request.method === 'HEAD' ? undefined : bytes);
          }, next);
          return;
        }
        const workbookCity = workbooks.get(path);
        if (workbookCity && (request.method === 'GET' || request.method === 'HEAD')) {
          void cityWorkbook(workbookCity).then(bytes => {
            response.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            response.setHeader('Content-Length', bytes.byteLength);
            response.end(request.method === 'HEAD' ? undefined : bytes);
          }, next);
          return;
        }
        const city = cities.get(path);
        if (!city || (request.method !== 'GET' && request.method !== 'HEAD')) return next();
        void report(city).then(bytes => {
          response.setHeader('Content-Type', 'application/pdf');
          response.setHeader('Content-Length', bytes.byteLength);
          response.setHeader('Content-Disposition', 'attachment; filename="' + cityReportPdfFilename(city) + '"');
          response.end(request.method === 'HEAD' ? undefined : bytes);
        }, next);
      });
    },
    async generateBundle() {
      for (const [path, city] of cities) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source: await report(city) });
      }
      for (const [path, city] of workbooks) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source: await cityWorkbook(city) });
      }
      for (const [path, regionalReport] of regional) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source: await regionalReport() });
      }
    },
  };
}

async function cityWorkbook(id: ReleasedCityId) {
  const { buildCityDataWorkbook } = await import('../src/features/cities/cityDataWorkbook.ts');
  return buildCityDataWorkbook(id, cityDataSections);
}
