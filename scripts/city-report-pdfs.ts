import type { Plugin } from 'vite';
import { releasedCities, type ReleasedCityId } from '../src/data/cityReleases.ts';
import { cityReportPdfFilename, cityReportPdfPath } from '../src/features/cities/cityReportSections.ts';

export function cityReportPdfs(): Plugin {
  const cities = new Map(releasedCities.map(({ id }) => [cityReportPdfPath(id), id]));
  const workbooks = new Map(releasedCities.map(({ id }) => ['/cities/' + id + '/data.xlsx', id]));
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
    },
  };
}

async function cityWorkbook(id: ReleasedCityId) {
  const { cityDataWorkbook } = await import('../src/features/cities/cityDataWorkbook.ts');
  const { buildSelectionWorkbook } = await import('../src/lib/selectionWorkbook.ts');
  return buildSelectionWorkbook(cityDataWorkbook(id, ['demand', 'spending', 'competition']));
}
