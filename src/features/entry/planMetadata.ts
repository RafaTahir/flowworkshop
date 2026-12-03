export const allIndustriesOption = { id: 'all', label: 'All industries' } as const;
export const actionStepIds = ['customers', 'alternatives', 'requirements', 'pilot', 'results', 'decision'] as const;
export type ActionStepId = typeof actionStepIds[number];

export function actionPlanFilename(cityId: string, industry: string) {
  return 'flow-' + cityId + '-' + industry.replace(/[^a-zA-Z0-9-]/g, '-') + '-plan.txt';
}

const filename = actionPlanFilename('new-york', allIndustriesOption.id);
export const nycStarterChecklist = {
  filename,
  path: '/nyc/' + filename,
  label: 'Download the unfilled citywide NYC checklist',
} as const;
