import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { selectionFirstDataRow, summaryFirstDataRow, type SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { homeInvestingPlanLink } from '../entry/boroughInvestingRoute.ts';
import { cityHubContent } from './cityHubContent.ts';
import { pilotRules } from './evidence/pilotRules.ts';
import { cityHubPlanPath } from './cityHubPresentation.ts';
import { pilotResultSheet } from './pilotResultSheet.ts';
import { marketSignals, pilotSources } from './marketSignals/index.ts';

const publicOrigin = 'https://flowworkshop.vercel.app';

export function opportunitySheet(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet {
  const { focus } = marketSignals[city];
  for (const { title, url } of pilotSources(city)) {
    sources.rows.push(['Opportunity · ' + focus, { text: title, hyperlink: url }]);
  }
  return pilotResultSheet(city);
}

export function launchPlanSheet(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet {
  const guide = cityHubContent[city];
  const pilot = guide.research?.pilot;
  const check = pilotRules[city];
  const length = guide.phases.length;
  const status = '$F$' + selectionFirstDataRow + ':$F$' + (selectionFirstDataRow + length - 1);
  const line = summaryFirstDataRow(length);
  const count = (value: string) => ({
    formula: 'COUNTIF(' + status + ',"' + value + '")',
    result: value === 'Not started' ? length : 0,
  });
  const plan = (day?: number) => new URL(cityHubPlanPath(city, day), publicOrigin).href;
  sources.rows.push(['90-day plan', { text: 'Open the interactive plan for ' + guide.name, hyperlink: plan() }]);
  if (city === 'new-york') {
    sources.rows.push(['Investing', { text: homeInvestingPlanLink.title, hyperlink: new URL(homeInvestingPlanLink.url, publicOrigin).href }]);
  }
  for (const source of check.sources) {
    sources.rows.push(['90-day plan · ' + check.title, { text: source.title, hyperlink: source.url }]);
  }
  for (const { title, url } of guide.research?.sources ?? []) {
    sources.rows.push(['90-day plan', { text: title, hyperlink: new URL(url, publicOrigin).href }]);
  }
  return {
    name: '90-day plan',
    title: pilot?.title ?? 'Launch milestones for ' + guide.name,
    description: (pilot ? pilot.introduction + ' ' : '') +
      'Open a day to see its checklist. Use the gold cells to assign work, update status and record decisions.',
    columns: ['Checklist', 'Milestone', 'Action', 'Expected outcome', 'Owner', 'Status', 'Decision or next step'],
    widths: [16, 27, 42, 34, 18, 21, 30],
    editableColumns: [4, 5, 6],
    choices: { 5: ['Not started', 'In progress', 'Blocked', 'Done'] },
    rows: guide.phases.map(phase => [
      { text: 'Day ' + phase.day, hyperlink: plan(phase.day) },
      phase.title, phase.action, phase.outcome, null, 'Not started', null,
    ]),
    summary: {
      title: 'Pilot check · ' + marketSignals[city].focus,
      description: check.detail + ' ' + check.period + '. See Sources for the original guidance.',
      columns: ['Done', 'In progress', 'Not started', 'Blocked', 'Unclear', 'Progress', 'Next step'],
      barColumn: 5,
      numberFormats: [undefined, undefined, undefined, undefined, undefined, '0%'],
      rows: [[count('Done'), count('In progress'), count('Not started'), count('Blocked'),
        { formula: length + '-SUM(A' + line + ':D' + line + ')', result: 0 },
        { formula: 'A' + line + '/' + length, result: 0 },
        {
          formula: `IF(D${line}>0,"Resolve blockers",IF(E${line}>0,"Check missing statuses",IF(F${line}=1,"Review results","Open the next checklist")))`,
          result: 'Open the next checklist',
        },
      ]],
    },
  };
}
