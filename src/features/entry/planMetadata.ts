export const allIndustriesOption = { id: 'all', label: 'All industries' } as const;
export const actionStepIds = ['customers', 'alternatives', 'requirements', 'pilot', 'results', 'decision'] as const;
export type ActionStepId = typeof actionStepIds[number];

export function actionPlanFilename(cityId: string, industry: string) {
  return 'flow-' + cityId + '-' + industry.replace(/[^a-zA-Z0-9-]/g, '-') + '-plan.txt';
}

const textFilename = actionPlanFilename('new-york', allIndustriesOption.id);
const filename = textFilename.replace(/\.txt$/, '.pdf');
export const nycStarterChecklist = {
  filename,
  path: '/nyc/' + filename,
  textPath: '/nyc/' + textFilename,
  label: 'Download the unfilled citywide NYC checklist (PDF)',
} as const;
