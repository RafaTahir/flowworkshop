import type { ReleasedCityId } from '../../data/cityReleases.ts';
import type { SelectionSheet } from '../../lib/selectionWorkbook.ts';
import { cityHubContent } from './cityHubContent.ts';
import { cityHubPlanPath } from './cityHubPresentation.ts';
import { pilotResultSheet } from './pilotResultSheet.ts';
import { marketSignals } from './marketSignals/index.ts';

const publicOrigin = 'https://flowworkshop.vercel.app';

export function opportunitySheet(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet {
  const { demand, spending, rivals, focus } = marketSignals[city];
  const evidence = [...demand.sources, ...spending.sources, ...rivals.map(rival => rival.source)];
  for (const { title, url } of new Map(evidence.map(source => [source.url, source])).values()) {
    sources.rows.push(['Opportunity · ' + focus, { text: title, hyperlink: url }]);
  }
  return pilotResultSheet(city);
}

export function launchPlanSheet(city: ReleasedCityId, sources: SelectionSheet): SelectionSheet {
  const guide = cityHubContent[city];
  const pilot = guide.research?.pilot;
  const plan = (day?: number) => new URL(cityHubPlanPath(city, day), publicOrigin).href;
  sources.rows.push(['90-day plan', { text: 'Open the interactive plan for ' + guide.name, hyperlink: plan() }]);
  for (const { title, url } of guide.research?.sources ?? []) {
    sources.rows.push(['90-day plan', { text: title, hyperlink: new URL(url, publicOrigin).href }]);
  }
  return {
    name: '90-day plan',
    title: pilot?.title ?? 'Launch milestones for ' + guide.name,
    description: (pilot ? pilot.introduction + ' ' + pilot.action + ' ' + pilot.measure + ' ' : '') +
      'Open a day to see its checklist. Use the gold cells to assign work, update status and record decisions.',
    columns: ['Checklist', 'Milestone', 'Action', 'Expected outcome', 'Owner', 'Status', 'Decision or next step'],
    widths: [16, 27, 42, 34, 18, 21, 30],
    editableColumns: [4, 5, 6],
    choices: { 5: ['Not started', 'In progress', 'Blocked', 'Done'] },
    rows: guide.phases.map(phase => [
      { text: 'Day ' + phase.day, hyperlink: plan(phase.day) },
      phase.title, phase.action, phase.outcome, null, 'Not started', null,
    ]),
  };
}
