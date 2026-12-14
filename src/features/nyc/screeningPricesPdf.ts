import { createReportPdf } from '../../lib/reportPdf.ts';
import { screeningBenchmark, screeningPriceGap, twelveScreeningPayments } from '../cities/marketSignals/newYorkInvesting.ts';

const publicOrigin = 'https://flowworkshop.vercel.app';

export function writeScreeningPrices(pdf: ReturnType<typeof createReportPdf>, standalone = false) {
  if (!standalone) pdf.caption(screeningBenchmark.period + ' · ' + screeningBenchmark.scope);
  pdf.barChart(screeningBenchmark);
  pdf.table(['Offer', 'Monthly', '12 payments', 'Gap vs $60'],
    screeningBenchmark.points.map(({ label, value }) => {
      const gap = screeningPriceGap(value);
      return [label, '$' + value.toFixed(2), '$' + twelveScreeningPayments(value).toFixed(2),
        (gap < 0 ? '−' : gap > 0 ? '+' : '') + '$' + Math.abs(gap).toFixed(2)];
    }), [42, 17, 22, 19]);
  pdf.caption('Positive gaps cost more than $5/month. Figures exclude tax, trials and prepaid discounts. ' + screeningBenchmark.note);
  pdf.pairedLinks([
    ...screeningBenchmark.sources,
    { title: 'Annual fees and investing kit', url: publicOrigin + '/nyc/investing?filter=screening' },
    { title: 'Explore local programs by borough', url: publicOrigin + '/nyc/muslim-markets' },
  ], 'Sources and next steps');
}

export function screeningPricesPdf() {
  const pdf = createReportPdf({
    title: 'Monthly screening offers',
    subtitle: 'New York · December 2026 · Four providers',
    compactHeader: true,
  });
  writeScreeningPrices(pdf, true);
  return pdf.finish();
}
