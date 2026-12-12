import { downloadReportPdf } from '../../lib/textReportPdf.ts';
import { formatActionPlan, type buildActionPlan } from './actionPlan.ts';
import type { ActionStepId } from './planMetadata.ts';

export function downloadPlanPdf(
  filename: string,
  plan: ReturnType<typeof buildActionPlan>,
  completed: readonly ActionStepId[],
  title: string,
) {
  return downloadReportPdf(filename, {
    title,
    subtitle: plan.city + ' · ' + plan.industry,
    lines: formatActionPlan(plan, completed).split('\n').slice(2),
    headings: ['CHECKLIST PROGRESS', 'MARKET EVIDENCE', /^DAY \d+ · /, ...plan.findings.map(item => item.title.toUpperCase())],
    table: {
      title: '90-day milestones',
      columns: ['By day', 'Milestone', 'Completed'],
      rows: plan.phases.map(phase => [
        String(phase.day),
        phase.title,
        phase.steps.filter(step => completed.includes(step.id)).length + ' / ' + phase.steps.length,
      ]),
      widths: [0.17, 0.61, 0.22],
    },
  });
}
