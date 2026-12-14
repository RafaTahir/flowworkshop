import { createElement as el } from 'react';
import { marketRegions, marketRegionPath } from '../data/marketRegions.ts';

export function RegionDownloads({ selected }: { selected?: string } = {}) {
  return el('div', { className: 'gl-reports', role: 'group', 'aria-label': 'Market research by region' },
    selected ? el('p', { role: 'status' }, 'Ready to download. Choose the highlighted file to save it.') :
      el('p', null, 'PDF for charts. Excel to filter opportunities. ZIP includes both, plus each city’s guide, 90-day plan and three business tests with trackers.'),
    ...marketRegions.map(region => el('div', { key: region.slug, className: 'gl-report-row' },
      el('div', null, el('strong', null, region.name),
        el('span', null, region.ids.length + (region.ids.length === 1 ? ' city' : ' cities'))),
      ...(['pdf', 'xlsx', 'zip'] as const).map(format => {
        const href = marketRegionPath(region, format);
        const label = format === 'xlsx' ? 'Excel' : format.toUpperCase();
        return el('a', { key: format, href, download: href.split('/').pop(),
          'data-selected': href === selected || undefined,
          'aria-label': 'Download ' + region.name + ' research (' + label + ')' }, label);
      }),
    )),
  );
}
