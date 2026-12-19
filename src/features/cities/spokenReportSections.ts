import { cityDataSections, cityReportPresets, cityReportSections, householdNames, reachNames, type CityReportSection } from './cityReportSections.ts';

const sectionNames = new Map<string, CityReportSection>(cityReportSections.map(section =>
  [section.label.toLowerCase().replace(/-/g, ' '), section.id] as const));
for (const [id, aliases] of Object.entries({
  demand: ['local demand', 'customer demand', 'market demand'],
  reach: reachNames,
  spending: ['customer spending', 'consumer spending', 'spend', ...householdNames],
  competition: ['competitors', 'local competitors', 'competitive landscape'],
  opportunity: ['opportunities', 'market opportunity', 'pilot', 'pilot idea'],
  atlas: ['atlas', 'demographics', 'population'],
  evidence: ['evidence', 'local research'],
  plan: ['plan', 'ninety day plan', '90 days', 'launch plan', 'action plan'],
} satisfies Record<CityReportSection, string[]>)) {
  for (const alias of aliases) sectionNames.set(alias, id as CityReportSection);
}

// The user reviews a complete replacement. Never guess a subset or trigger a download.
export function spokenReportSections(raw: string): readonly CityReportSection[] | null {
  const text = raw.normalize('NFKC').toLowerCase().trim()
    .replace(/[.！!]+$/, '').replace(/[-‐‑–]/g, ' ').replace(/\s+/g, ' ')
    .replace(/^please /, '').replace(/^(?:i want|i would like|i’d like|i'd like|select|include|show me|give me) /, '')
    .replace(/^(?:just|only) /, '').replace(/(?: please| only)$/, '').trim();
  if (/^(?:all(?: eight| 8| seven| 7)?(?: sections)?|everything|(?:the )?(?:full|whole|entire) report)$/.test(text)) return cityDataSections;
  const selected = new Set<CityReportSection>();
  for (const item of text.split(/\s*,\s*and\s+|\s*,\s*|\s+and\s+|\s*&\s*/)) {
    const name = item.replace(/^(?:the|a) /, '');
    const preset = cityReportPresets.find(pick => pick.label.toLowerCase() === name);
    if (preset) {
      for (const section of preset.sections) selected.add(section);
      continue;
    }
    const section = sectionNames.get(name);
    if (!section) return null;
    selected.add(section);
  }
  return cityDataSections.filter(id => selected.has(id));
}

export function suggestedReportSections(raw: string): string | null {
  const ids = spokenReportSections(raw);
  if (!ids) return null;
  if (ids.length === cityDataSections.length) return 'all sections';
  return cityReportSections.filter(section => ids.includes(section.id)).map(section => section.label).join(', ');
}
