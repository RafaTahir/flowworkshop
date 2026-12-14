import type { Plugin } from 'vite';
import { releasedCities, type ReleasedCityId } from '../src/data/cityReleases.ts';
import { marketRegionPath, marketRegions } from '../src/data/marketRegions.ts';
import { businessDownload, cityDataSections, cityReportDownloads, type CityReportSection } from '../src/features/cities/cityReportSections.ts';
import { cityHubContent } from '../src/features/cities/cityHubContent.ts';
import { businessKitName } from '../src/features/cities/businessCatalog.ts';

type Load<T> = () => Promise<T>;

// Reuse every generated city document across its own route, its regional
// archive and the world archive. A failed development request can be retried.
function once<T>(load: Load<T>): Load<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= load().catch(error => { pending = undefined; throw error; });
    return pending;
  };
}

const mime = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  zip: 'application/zip',
};

function cityPair(id: ReleasedCityId, sections: readonly CityReportSection[]) {
  return {
    pdf: once(async () => (await import('../src/features/cities/cityReportPdf.ts')).buildCityReportPdf(id, sections)),
    xlsx: once(async () => (await import('../src/features/cities/cityDataWorkbook.ts')).buildCityDataWorkbook(id, sections)),
  };
}

export function cityReportPdfs(): Plugin {
  const assets = new Map<string, { format: keyof typeof mime; filename: string; load: Load<Uint8Array> }>();
  const folders = new Map<ReleasedCityId, Load<Record<string, Uint8Array>>>();
  for (const { id } of releasedCities) {
    const { paths, names } = cityReportDownloads(id);
    const full = cityPair(id, cityDataSections);
    const opportunities = new Map<string, Load<Uint8Array>>();
    for (const format of ['pdf', 'xlsx'] as const) {
      assets.set(paths[format], { format, filename: names[format], load: full[format] });
      for (const item of cityHubContent[id].priorities) {
        const { path, filename } = businessDownload(id, item.id, format);
        const load = format === 'pdf'
          ? async () => (await import('../src/features/cities/cityReportPdf.ts')).buildBusinessPdf(id, item.id)
          : async () => (await import('../src/features/cities/businessWorkbook.ts')).buildBusinessWorkbook(id, item.id);
        const cached = once(load);
        assets.set(path, { format, filename, load: cached });
        opportunities.set(businessKitName(item.id, format), cached);
      }
    }
    folders.set(id, once(async () => {
      const pilot = cityPair(id, ['competition', 'opportunity']);
      const plan = cityPair(id, ['plan']);
      const businessFiles: Record<string, Uint8Array> = {};
      for (const [name, load] of opportunities) businessFiles[name] = await load();
      return {
        '01 City guide.pdf': await full.pdf(),
        '02 City data.xlsx': await full.xlsx(),
        '03 Test an offer.pdf': await pilot.pdf(),
        '04 Test results.xlsx': await pilot.xlsx(),
        '05 Launch plan.pdf': await plan.pdf(),
        '06 Launch tracker.xlsx': await plan.xlsx(),
        ...businessFiles,
      };
    }));
  }

  for (const region of marketRegions) {
    const pair = {
      pdf: once(async () => (await import('../src/features/entry/shortlistPdf.ts')).buildShortlistPdf(region.ids, region.name)),
      xlsx: once(async () => (await import('../src/features/entry/shortlistWorkbook.ts')).buildShortlistWorkbook(region.ids, region.name)),
    };
    const kit = once(async () => (await import('./market-kit.ts')).buildMarketKit(region, {
      regionReport: format => pair[format](),
      cityFiles: id => folders.get(id)!(),
    }));
    for (const format of ['pdf', 'xlsx', 'zip'] as const) {
      const path = marketRegionPath(region, format);
      assets.set(path, { format, filename: path.split('/').at(-1)!, load: format === 'zip' ? kit : pair[format] });
    }
  }

  return {
    name: 'flow-city-report-pdfs',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const asset = assets.get(request.url?.split('?', 1)[0] ?? '');
        if (!asset || (request.method !== 'GET' && request.method !== 'HEAD')) return next();
        void asset.load().then(bytes => {
          response.setHeader('Content-Type', mime[asset.format]);
          response.setHeader('Content-Disposition', 'attachment; filename="' + asset.filename + '"');
          response.setHeader('Content-Length', bytes.byteLength);
          response.end(request.method === 'HEAD' ? undefined : bytes);
        }, next);
      });
    },
    async generateBundle() {
      for (const [path, asset] of assets) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source: await asset.load() });
      }
    },
  };
}
