import { createElement as el } from 'react';
import { marketRegions, marketRegionPath } from '../data/marketRegions.ts';

export function RegionDownloads() {
  return el('div', { className: 'gl-reports', role: 'group', 'aria-label': 'Market research by region' },
    el('p', null, 'PDF for charts, Excel for tracking. ZIP includes both plus each city’s guide, pilot and 90-day plan.'),
    ...marketRegions.map(region => el('div', { key: region.slug, className: 'gl-report-row' },
      el('div', null, el('strong', null, region.name),
        el('span', null, region.ids.length + (region.ids.length === 1 ? ' city' : ' cities'))),
      ...(['pdf', 'xlsx', 'zip'] as const).map(format => {
        const href = marketRegionPath(region, format);
        const label = format === 'xlsx' ? 'Excel' : format.toUpperCase();
        return el('a', { key: format, href, download: href.split('/').pop(),
          'aria-label': 'Download ' + region.name + ' research (' + label + ')' }, label);
      }),
    )),
  );
}
