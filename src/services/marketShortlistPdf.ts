import { MARKETS } from '../data/marketCatalog.ts';
import { MARKET_FUNDAMENTALS, MARKET_SNAPSHOT_META } from '../data/marketSnapshot.ts';
import { createReportPdf } from '../lib/reportPdf.ts';

const { observationYear, retrievedAt, source, population, gdp } = MARKET_SNAPSHOT_META;
const retrieved = new Date(retrievedAt).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const scaled = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const billions = (value: number) => value / 1_000_000_000;

export async function buildMarketShortlistPdf(selected: readonly string[]): Promise<Uint8Array> {
  const markets = MARKETS.filter(market => selected.includes(market.id)).map(market => ({
    ...market, ...MARKET_FUNDAMENTALS[market.countryCode],
  }));
  if (!markets.length) throw new RangeError('Select a country for your shortlist.');
  const single = markets.length === 1 ? markets[0] : undefined;
  const pdf = createReportPdf({
    title: single ? single.name + ' market snapshot' : 'Southeast Asia shortlist',
    subtitle: (single ? 'Southeast Asia' : markets.length + ' countries') + ' · National indicators · ' + observationYear,
    compactHeader: markets.length >= 5,
  });
  pdf.caption('These national figures cannot gauge city demand or business fit. GDP is rounded to the nearest US$100 million.');
  if (!single) {
    const people = markets.map(m => ({ label: m.name, value: m.population / 1_000_000 }));
    const output = markets.map(m => ({ label: m.name, value: billions(m.gdpUsd) }));
    for (const [title, unit, data, step] of [
      ['Population', 'Millions of people', people, 10],
      ['Gross domestic product', 'Billions of current US dollars · no inflation adjustment', output, 100],
    ] as const) {
      pdf.barChart({
        title: title + ' · ' + observationYear, unit,
        points: data.map(({ label, value }) => ({ label, value: Math.round(value * 10) / 10 })),
        scaleMax: Math.ceil(Math.max(...data.map(point => point.value)) / step) * step,
      }, markets.length >= 5);
    }
  }
  pdf.table(['Country', 'City to explore', 'Population', 'GDP in current US$'], markets.map(m => [
    m.name + ' (' + m.countryCode + ')', m.city, number.format(m.population), scaled.format(billions(m.gdpUsd)) + ' billion',
  ]), [25, 25, 22, 28]);

  const history = 'Annual GDP · Billions of current US dollars';
  const limits = 'Values are rounded to one decimal. Changes reflect prices and exchange rates as well as output. Figures are unadjusted for inflation.';
  if (single) {
    pdf.lineChart({
      title: history, unit: limits,
      points: single.gdpSeries.map(({ year, value }) => ({ label: String(year), value: Math.round(billions(value) * 10) / 10 })),
    });
  }

  pdf.pairedLinks([
    { title: 'Population · Pinned CSV', url: population.downloadUrl },
    { title: 'GDP · Pinned CSV', url: gdp.downloadUrl },
    { title: 'World Bank · ' + population.indicator, url: population.upstreamUrl },
    { title: 'World Bank · ' + gdp.indicator, url: gdp.upstreamUrl },
    { title: 'Population license · ' + population.license.name, url: population.license.url },
    { title: 'GDP license · ' + gdp.license.name, url: gdp.license.url },
  ], source);
  pdf.caption('Retrieved ' + retrieved + '. Publication dates unknown. No World Bank API cross-check.');

  if (!single) {
    pdf.section(history, limits, 220);
    const years = markets[0].gdpSeries.map(point => point.year);
    pdf.table(['Year', ...markets.map(m => markets.length > 4 ? m.countryCode : m.name)], years.map(year => [
      year, ...markets.map(m => {
        const point = m.gdpSeries.find(item => item.year === year);
        return point ? scaled.format(billions(point.value)) : 'Unavailable';
      }),
    ]), [16, ...markets.map(() => 84 / markets.length)]);
  }

  pdf.caption('Use these portals to check business setup, local statistics and locations. Publication dates and current applicability are unverified. Confirm the rules for your activity with the relevant authority.');
  const categories = [['setup', 'Business setup'], ['statistics', 'Country statistics'], ['cityPortal', 'City and location']] as const;
  if (single) {
    pdf.links(categories.map(([key, label]) => ({
      title: label + ' · ' + single[key].name, url: single[key].url,
    })), 'Where to start in ' + single.city, 'title');
  } else {
    for (const [key, label] of categories) {
      pdf.pairedLinks(markets.map(m => ({
        title: m.name + ' · ' + m[key].name, url: m[key].url,
      })), label, 3);
    }
  }
  return pdf.finish();
}
