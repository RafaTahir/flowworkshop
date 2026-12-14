import { createElement as el } from 'react';
import { marketRegions, marketRegionPath } from '../data/marketRegions.ts';

export function RegionDownloads() {
  return el('div', { className: 'gl-reports', role: 'group', 'aria-label': 'Market research by region' },
    el('p', null, 'Read the charts in PDF. Use Excel to compare competitors and track local tests.'),
    ...marketRegions.map(region => el('div', { key: region.slug, className: 'gl-report-row' },
      el('div', null, el('strong', null, region.name),
        el('span', null, region.ids.length + (region.ids.length === 1 ? ' city' : ' cities'))),
      ...(['pdf', 'xlsx'] as const).map(format => {
        const href = marketRegionPath(region, format);
        const label = format === 'pdf' ? 'PDF' : 'Excel';
        return el('a', { key: format, href, download: href.split('/').pop(),
          'aria-label': 'Download ' + region.name + ' research (' + label + ')' }, label);
      }),
    )),
  );
}
