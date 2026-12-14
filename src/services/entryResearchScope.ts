import { CITIES, FACTORS, METHODOLOGY, evaluateCity, type CityId, type PlannerState } from './entryPlanner.ts';

export type EntryResearchScope = 'both' | CityId;

export const entryGeography: Record<CityId, string> = {
  jakarta: 'Jakarta province, excluding Greater Jakarta',
  manila: 'City of Manila, excluding the rest of Metro Manila',
};

export function entryResearchCities(scope: EntryResearchScope) {
  const selected = CITIES.filter(city => scope === 'both' || city.id === scope);
  if (!selected.length) throw new RangeError('Choose a supported notebook city.');
  return selected;
}

export const notebookOptions = [{ id: 'both', name: 'Both cities' }, ...CITIES] as const;

export function spokenNotebookScope(text: string) {
  const value = text.toLowerCase().trim().replace(/[.!?]+$/, '').replace(/\s+/g, ' ')
    .replace(/^please /, '').replace(/^(?:select|choose|include|use|export) /, '')
    .replace(/^only /, '').replace(/ please$/, '').replace(/ only$/, '');
  if (/^(?:both(?: cities)?|all(?: cities)?|jakarta and manila|manila and jakarta)$/.test(value)) return notebookOptions[0];
  return CITIES.find(city => value === city.name.toLowerCase()) ?? null;
}

export function entryResearchJson(state: PlannerState, today: string, scope: EntryResearchScope) {
  const cities = entryResearchCities(scope);
  return {
    methodologyVersion: 'entry-preparation-v1', methodology: METHODOLOGY, factors: FACTORS,
    assessmentDate: today, geography: Object.fromEntries(cities.map(({ id }) => [id, entryGeography[id]])),
    exportedAt: new Date().toISOString(), limitation: 'User-entered research and heuristic preparation indicators. Sources have not been independently verified. No survival probability or legal advice.',
    workspace: { ...state, evidence: Object.fromEntries(cities.map(({ id }) => [id, state.evidence[id]])) },
    assessments: cities.map(city => ({ city: city.name, ...evaluateCity(state, city.id, today) })),
  };
}
