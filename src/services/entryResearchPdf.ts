import { createReportPdf } from '../lib/reportPdf.ts';
import { FACTORS, evaluateCity, parsePlannerState, type PlannerState } from './entryPlanner.ts';
import { entryGeography, entryResearchCities, type EntryResearchScope } from './entryResearchScope.ts';

const label = (value: string) => value[0].toUpperCase() + value.slice(1).replace(/-/g, ' ');
const note = (text: string) => text.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').replace(/\n{3,}/g, '\n\n');

export async function buildEntryResearchPdf(
  state: PlannerState, today: string, scope: EntryResearchScope = 'both',
): Promise<Uint8Array> {
  // Use the same saved values, HTTPS validation and date checks as the notebook.
  const clean = parsePlannerState(state);
  const cities = entryResearchCities(scope).map(city => {
    const assessment = evaluateCity(clean, city.id, today);
    const factors = FACTORS.map((factor, index) => {
      const check = assessment.factors[index];
      const evidence = clean.evidence[city.id][factor.id];
      const recorded = Boolean(check.rating || evidence.note || evidence.observedOn || evidence.sourceUrl);
      const rating = check.rating === null ? 'Unknown' : check.rating + '/5';
      return { factor, check, evidence, recorded, rating };
    });
    return { city, assessment, factors };
  });
  const pdf = createReportPdf({
    title: scope === 'both' ? 'City research notebook' : cities[0].city.name + ' research notebook',
    subtitle: 'Your preparation · Assessed ' + today, compactHeader: true,
  });
  pdf.barChart({
    title: 'Documentation coverage', unit: 'Factors with complete, recent records', scaleMax: FACTORS.length,
    points: cities.map(({ city, assessment }) => ({ label: city.name, value: assessment.qualifiedCount })),
  });
  pdf.table(['Research area', 'Ratings saved', 'Preparation index'], cities.map(({ city, assessment }) => [
    entryGeography[city.id], assessment.ratedCount + ' of ' + FACTORS.length,
    assessment.score === null ? 'Unknown' : assessment.score + '/100',
  ]), [56, 20, 24]);
  pdf.table(['Factor', 'Weight', ...cities.map(({ city }) => city.name)], FACTORS.map((factor, index) => [
    factor.label, factor.weight + '%', ...cities.map(({ factors }) => {
      const { recorded, rating, check } = factors[index];
      return recorded ? rating + (check.qualified ? ' · Documented' : ' · Review') : 'Unknown';
    }),
  ]), [33, 12, ...cities.map(() => 55 / cities.length)]);

  const { segment, phase, industry, runwayMonths, businessDescription } = clean.profile;
  pdf.heading('Business profile', 20);
  pdf.table(['Segment', 'Phase', 'Industry', 'Cash runway'], [[
    segment === 'sme' ? 'SME' : label(segment), label(phase),
    industry === 'food-beverage' ? 'Food & beverage' : label(industry),
    runwayMonths === null ? 'Unknown' : runwayMonths + (runwayMonths === 1 ? ' month' : ' months'),
  ]], [21, 22, 33, 24]);
  if (businessDescription) pdf.noteParagraph(note(businessDescription));

  pdf.heading('How to read the notebook', cities.length === 1 ? 39 : 45);
  pdf.caption('Each rating needs a note of at least 20 characters, an HTTPS link without credentials and an observation within 365 days. Review entries after profile changes. Missing results stay unknown.');
  pdf.caption('After all five checks pass, Flow maps ratings from 1 (weak) to 5 (strong) onto 0 to 100 and rounds the weighted average. Ratings of 1 or 2 still need action. Cash runway is separate.');
  pdf.caption('Ratings are self-reported and sources unverified. The index cannot forecast success or give legal advice.');
  pdf.pairedLinks(cities.flatMap(({ city }) => city.sources), 'Research starting points');

  for (const { city, factors } of cities) {
    const entries = factors.filter(item => item.recorded);
    if (!entries.length) continue;
    const next = factors.find(({ check }) => !check.qualified || (check.rating !== null && check.rating <= 2));
    pdf.section(city.name + ' evidence', next ? 'Next step · ' + next.factor.action : entryGeography[city.id], 58);
    for (const { factor, evidence, check, rating } of entries) {
      pdf.heading(factor.label + ' · ' + rating, 18);
      pdf.caption([factor.weight + '% weight', evidence.observedOn ? 'Observed ' + evidence.observedOn : 'Observation date unknown',
        check.qualified ? 'Documented' : 'Review needed'].join('   /   '));
      if (!check.qualified) pdf.caption(check.reason);
      if (evidence.sourceUrl) {
        const source = new URL(evidence.sourceUrl);
        pdf.links([{ title: 'Recorded source · ' + source.hostname, url: source.href }], false, 'title');
      }
      if (evidence.note) pdf.noteParagraph(note(evidence.note));
    }
  }
  return pdf.finish();
}
