import {
  selectionFirstDataRow, type SelectionWorkbook, type WorkbookValue,
} from '../../lib/selectionWorkbook.ts';
import { checklistStatus, type buildActionPlan } from './actionPlan.ts';
import type { ActionStepId } from './planMetadata.ts';

type Plan = ReturnType<typeof buildActionPlan> & { tools?: { title: string; url: string }[] };

export function actionPlanWorkbook(plan: Plan, completed: readonly ActionStepId[], publicLink: string): SelectionWorkbook {
  const status = checklistStatus(plan.phases, completed);
  const first = selectionFirstDataRow;
  const last = first + status.total - 1;
  const days = `Tasks!$A$${first}:$A$${last}`;
  const states = `Tasks!$F$${first}:$F$${last}`;
  const milestones = plan.phases.map((phase, i) => {
    const row = first + i;
    const done = phase.steps.filter(step => completed.includes(step.id)).length;
    const count = phase.steps.length;
    // Match the day on this row instead of assuming that either sheet stays in order.
    return [
      phase.day, phase.title,
      { formula: `COUNTIFS(${days},A${row},${states},"Done")`, result: done },
      { formula: `COUNTIF(${days},A${row})`, result: count },
      { formula: `IF(D${row}=0,0,C${row}/D${row})`, result: done / count },
      phase.deliverable,
    ];
  });
  const overall = [
    'Plan', 'All tasks',
    { formula: `COUNTIF(${states},"Done")`, result: status.done },
    { formula: `ROWS(${states})`, result: status.total },
    { formula: `COUNTIF(${states},"Done")/ROWS(${states})`, result: status.done / status.total },
    { text: 'Open the plan in Flow', hyperlink: publicLink },
  ];
  const findings = [...plan.findings, ...plan.phases.flatMap(phase => phase.buyerEvidence ?? [])];
  const sources: WorkbookValue[][] = [
    ['Your plan', { text: 'Open the public plan', hyperlink: publicLink }, 'Your checked tasks stay on your device.'],
    ...findings.flatMap(item => [
      [item.title, { text: item.source, hyperlink: item.url }, item.period],
      ...(item.relatedSources ?? []).map(source => [item.title, { text: source.title, hyperlink: source.url }, 'Related source']),
    ]),
  ];
  for (const line of plan.contextCredits) {
    const credit = line.match(/^(.+)(?:: | · )(https?:\/\/\S+)$/);
    sources.push(credit ? ['Credit', { text: credit[1], hyperlink: credit[2] }, 'Market data'] : ['Credit', line, 'Market data']);
  }
  for (const tool of plan.tools ?? []) {
    sources.push(['Pilot tool', { text: tool.title, hyperlink: tool.url.replace(/\.html$/, '.pdf') }, plan.city]);
  }
  const selection = plan.city + ' · ' + plan.industry;
  return {
    title: 'Flow  /  ' + selection,
    subtitle: '90-day launch plan',
    sheets: [
      {
        name: 'Milestones', title: 'Your first 90 days',
        description: 'Update the gold cells on Tasks. These bars show how many tasks are done. Edits stay in this workbook.',
        columns: ['By day', 'Milestone', 'Done', 'Tasks', 'Progress', 'What you’ll produce'],
        rows: [...milestones, overall], hasTotalRow: true, barColumn: 4, barMax: 1,
        widths: [12, 34, 12, 12, 24, 57], numberFormats: [undefined, undefined, '0', '0', '0%'],
      },
      {
        name: 'Tasks', title: 'Launch checklist',
        description: 'Assign an owner, set a due date and choose a status from the list. Mark a task Done to update Milestones.',
        columns: ['By day', 'Task', 'What to do', 'Owner', 'Due date', 'Status', 'Notes'],
        rows: plan.phases.flatMap(phase => phase.steps.map(step => [
          phase.day, step.title, step.detail, null, null, completed.includes(step.id) ? 'Done' : 'Not started', null,
        ])),
        editableColumns: [3, 4, 5, 6], choices: { 5: ['Not started', 'In progress', 'Blocked', 'Done'] },
        widths: [12, 31, 54, 19, 19, 19, 33], numberFormats: [undefined, undefined, undefined, undefined, 'dd mmm yyyy'],
      },
      {
        name: 'Evidence', title: 'What to verify locally',
        description: 'Check the dates and geography before using these figures. Record what you learn in the gold column.',
        columns: ['Topic', 'Finding', 'Period', 'Open question', 'Next step', 'Field notes'],
        rows: findings.map(item => [item.title, item.reading, item.period, item.gap, item.action, null]),
        editableColumns: [5], widths: [26, 49, 25, 36, 39, 27],
      },
      {
        name: 'Sources', title: 'Sources and credits',
        description: 'Open an underlined title to check the source or return to the plan.',
        columns: ['Topic', 'Source', 'Period or scope'], rows: sources, widths: [34, 68, 41],
      },
    ],
  };
}
