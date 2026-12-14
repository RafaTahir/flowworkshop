import { downloadReportPdf, reportPdfFilename, type TextReport } from '../../lib/textReportPdf.ts';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { freeAlertFollowUp } from '../nyc/halalSh.ts';
import { collectionLocation } from './screeningPilotRoute.ts';
import { formatPaidPilotResults, paidPilotMetrics, type PaidPilotResults } from './paidPilotResults.ts';
import { metricText, pilotExport, pilotMetrics, type PilotValues } from './pilotMath.ts';
import { screeningFieldCardFor } from './screeningFieldCards.ts';
import {
  screeningLimit, screeningOptions, screeningScope, screeningTallyText, type ScreeningTally,
} from './screeningTally.ts';

export function screeningTallyReport(tally: ScreeningTally, borough?: AtlasBoroughId): TextReport {
  const languageCards = (['bn', 'ar'] as const).flatMap(language => {
    if (!tally.languageCounts?.[language]) return [];
    const card = screeningFieldCardFor(borough, language);
    const languageName = language === 'ar' ? 'Arabic' : 'Bengali';
    return [languageName + ' interview wording · https://flowworkshop.vercel.app' + reportPdfFilename(card.path)];
  });
  const [title, location, locationNote, progress, finding, ...details] =
    screeningTallyText(tally, borough, { inlineTranslations: false })
      .replace(/\n(https?:\/\/\S+)/g, ' · $1') // Pair each source title with its link.
      .split('\n');
  return {
    title,
    compactHeader: true,
    subtitle: location + ' · Exported ' + new Date().toLocaleDateString('en-US', { dateStyle: 'medium' }),
    description: screeningScope,
    lines: [finding, locationNote, ...details.filter(line => line !== screeningScope), ...languageCards],
    headings: ['English reference wording', 'Optional example available', 'Earlier version',
      'Optional example · English reference wording', 'Interview language', freeAlertFollowUp.title, 'Next paid test'],
    chart: {
      title: progress,
      unit: 'Answers per option',
      scaleMax: screeningLimit,
      points: screeningOptions.map(({ id, label }) => ({ label, value: tally.counts[id] })),
    },
  };
}

export function downloadScreeningPdf(filename: string, tally: ScreeningTally, borough?: AtlasBoroughId) {
  return downloadReportPdf(filename, screeningTallyReport(tally, borough));
}

export function downloadPaidPilotPdf(filename: string, results: PaidPilotResults, borough?: AtlasBoroughId) {
  const cohortB = paidPilotMetrics(results.B);
  return downloadReportPdf(filename, {
    title: 'NYC paid pilot cohort comparison',
    subtitle: collectionLocation(borough),
    lines: formatPaidPilotResults(results, undefined, borough).split('\n').slice(2),
    headings: ['Reading so far', 'Cohort A', 'Cohort B', 'Calculation methods'],
    table: {
      title: 'Cohort comparison',
      columns: ['Measure', 'Cohort A', 'Cohort B'],
      rows: paidPilotMetrics(results.A).map((metric, index) => [metric.name, metric.value, cohortB[index].value]),
      widths: [0.44, 0.28, 0.28],
    },
  });
}

export function downloadPrivatePilotPdf(filename: string, pilots: readonly PilotValues[]) {
  return downloadReportPdf(filename, {
    title: 'Private subscription pilot comparison',
    subtitle: 'Latest saved workspace observations',
    lines: pilotExport(pilots).split('\n').slice(1),
    headings: [/^Pilot [AB] · /],
    table: {
      title: 'Recorded cohort metrics',
      columns: ['Measure', 'Pilot A', 'Pilot B'],
      rows: pilotMetrics(pilots[0]).map((metric, index) => [
        metric.name,
        metricText(metric.actual, metric.unit),
        metricText(pilotMetrics(pilots[1])[index].actual, metric.unit),
      ]),
      widths: [0.44, 0.28, 0.28],
    },
  });
}
