import type { ReleasedCityId } from '../../data/cityReleases.ts';
import type { SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { cityHubContent, type CityHubEvidence, type CityHubLink } from './cityHubContent.ts';
import { cityHubPriorityEvidence } from './cityHubPresentation.ts';
import { cityMarketEvidence, marketTopics } from './evidence/index.ts';
import type { MarketFinding } from './evidence/types.ts';

function publicUrl(url: string) {
  return url.startsWith('/') ? new URL(url, 'https://flowworkshop.vercel.app').href : url;
}

export function addCityEvidenceSheets(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet[] {
  const guide = cityHubContent[city];
  const market = cityMarketEvidence[city];
  const cited = new Set<string>();

  function cite(finding: string, link: CityHubLink) {
    const hyperlink = publicUrl(link.url);
    const key = finding + '\n' + hyperlink;
    if (cited.has(key)) return;
    cited.add(key);
    sources.rows.push([finding, { text: link.title, hyperlink }]);
  }

  function findingCells(item: MarketFinding | CityHubEvidence) {
    for (const source of item.sources) cite(item.title, source);
    const detail = 'detail' in item ? item.detail : [item.reading, item.limit].filter(Boolean).join(' ');
    return [item.title, detail, item.period, item.scope, null];
  }

  const findings: SelectionSheet = {
    name: 'Local evidence',
    description: guide.boundary,
    columns: ['Topic', 'Finding', 'Details and limits', 'Period', 'Coverage', 'Your notes'],
    widths: [21, 31, 53, 23, 28, 25],
    editableColumns: [5],
    rows: [
      ...marketTopics.flatMap(({ key, label }) => market[key].map(item => [label, ...findingCells(item)])),
      ...guide.overview.map(item => ['City overview', ...findingCells(item)]),
    ],
  };
  const sheets = [findings];

  if (guide.priorities.length) {
    const priorities: SelectionSheet = {
      name: 'Industry priorities',
      description: 'Filter by industry to review demand, competition, costs and rules. Record the results of each proposed test in your notes.',
      columns: ['Industry', ...findings.columns],
      widths: [24, 19, 29, 51, 22, 28, 25],
      editableColumns: [6],
      rows: [],
    };
    for (const priority of guide.priorities) {
      for (const { label, evidence } of cityHubPriorityEvidence(priority)) {
        priorities.rows.push([priority.title, label, ...findingCells(evidence)]);
      }
      priorities.rows.push([priority.title, 'First test', null, priority.test, null, priority.scope, null]);
    }
    sheets.push(priorities);
  }

  const { industries } = guide;
  if (industries.categories.length) {
    if (industries.source) cite(industries.heading, industries.source);
    if (industries.directory) cite(industries.heading, industries.directory);
    const hasCodes = industries.categories.some(category => category.code);
    sheets.push({
      name: 'Industries',
      title: industries.heading,
      description: industries.classification + '. ' + industries.scope,
      columns: hasCodes ? ['Code', 'Industry', 'Your notes'] : ['Industry', 'Your notes'],
      widths: hasCodes ? [15, 72, 45] : [62, 54],
      editableColumns: [hasCodes ? 2 : 1],
      rows: industries.categories.map(({ code, name, url }) => {
        const label = url ? { text: name, hyperlink: publicUrl(url) } : name;
        return hasCodes ? [code ?? null, label, null] : [label, null];
      }),
    });
  }
  return sheets;
}
