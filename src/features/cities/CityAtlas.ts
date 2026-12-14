import { createElement as el } from 'react';
import { ArrowUpRight, BarChart3, CloudRain, UsersRound } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { atlasPopulationByCity, atlasPopulationSource, populationYears } from './atlasPopulation.ts';
import { atlasClimate, atlasClimateMonths, atlasClimateInfo } from './atlasClimate.ts';
import { atlasMeasures, atlasSources, atlasTable, cityAtlasSection, compactText, numericText, type AtlasMeasure } from './cityAtlasModel.ts';
import { AtlasChart } from './CityAtlasChart.ts';
import { CityObservation } from './CityObservation.ts';
import { CitySectionExport } from './CitySectionExport.ts';

function DataNotes({ cityId, measure }: { cityId: ReleasedCityId; measure: AtlasMeasure }) {
  const table = atlasTable(cityId, measure);
  const { credit, links } = atlasSources(cityId, measure);
  return el('div', { className: 'ca-notes' },
    el('details', { className: 'ca-rows' },
      el('summary', null, el(BarChart3, { size: 16, 'aria-hidden': true }), 'Data table',
        el('small', null, table.rows.length + (measure === 'climate' ? ' months' : ' years'))),
      el('table', null, el('caption', null, table.caption),
        el('thead', null, el('tr', null, table.headers.map(h => el('th', { key: h, scope: 'col' }, h)))),
        el('tbody', null, table.rows.map(row => el('tr', { key: row[0] },
          el('th', { scope: 'row' }, row[0]), row.slice(1).map((v, i) => el('td', { key: i }, v)))))),
    ),
    el('details', { className: 'ca-source' },
      el('summary', null, 'Sources and method'),
      el('p', null, measure === 'climate' ? atlasClimateInfo.scope : atlasPopulationSource.boundary),
      el('p', null, credit), el('ul', null, links.map(({ label, url }) => el('li', { key: url }, el('a', { href: url }, label)))),
    ),
  );
}

function reading(label: string, value: string, unit: string, detail: string, scope: string) {
  return el('div', { className: 'ca-reading' },
    el('p', { className: 'ca-overline' }, label),
    el('p', { className: 'ca-number' }, value),
    el('p', { className: 'ca-unit' }, unit),
    el('p', { className: 'ca-detail' }, detail),
    el('p', { className: 'ca-scope' }, scope));
}

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const icons = { population: UsersRound, density: BarChart3, climate: CloudRain };

function UrbanPanel({ cityId, measure }: { cityId: ReleasedCityId; measure: 'population' | 'density' }) {
  const series = atlasPopulationByCity[cityId];
  const data = series[measure];
  const year = atlasPopulationSource.estimateThrough;
  const at = populationYears.findIndex(value => value === year);
  const first = populationYears[0];
  const last = populationYears[populationYears.length - 1];
  const percentage = 100 * (data[at] - data[0]) / data[0];
  const isDensity = measure === 'density';
  const scope = series.sourceCity + ' · UN urban centre';
  const amount = isDensity ? numericText.format(Math.round(data[at])) : compactText.format(data[at]);
  const unit = isDensity ? 'people per km² of land' : 'residents';
  const change = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(Math.abs(percentage));
  const direction = percentage >= 0 ? 'higher' : 'lower';
  const detail = change === '0' ? 'Close to the ' + first + ' estimate.' : change + '% ' + direction + ' than in ' + first + '.';
  const positions = populationYears.map(value => {
    const fraction = (value - first) / (last - first);
    return isDensity ? .045 + .91 * fraction : fraction;
  });
  const labels = populationYears.flatMap((value, i) => [first, 2010, year, last].includes(value) ? [{ position: positions[i], text: String(value) }] : []);
  return el('div', { className: 'ca-panel ca-' + measure, id: 'ca-panel-' + measure },
    el('div', { className: 'ca-spread' }, reading(String(year) + ' estimate', amount, unit, detail, scope),
      el('div', { className: 'ca-graphic' },
        el('h3', null, isDensity ? 'How tightly the city is settled' : 'Population over time'),
        el(AtlasChart, { values: data, positions, labels, projectionFrom: at, bars: isDensity,
          unit: isDensity ? 'People per km²' : 'Residents', description: scope + '. ' + amount + ' ' + unit + ' in ' + year + '. ' + detail }),
        el('div', { className: 'ca-legend' }, el('span', null, 'Estimates'), el('span', null, 'Projections')),
      )),
    el(DataNotes, { cityId, measure }),
  );
}

function ClimatePanel({ cityId }: { cityId: ReleasedCityId }) {
  const data = atlasClimate[cityId];
  const rain = data.precipitationMmPerDay;
  const wettest = Math.max(...rain);
  const wetMonths = monthNames.filter((_, i) => wettest === rain[i]);
  const labels = [0, 3, 6, 9, 11].map(i => ({ text: atlasClimateMonths[i], position: (i + .5) / 12 }));
  const description = wetMonths.join(' and ') + ' averaged ' + numericText.format(wettest) + ' mm of precipitation per day.';
  return el('div', { className: 'ca-panel ca-climate', id: 'ca-panel-climate' },
    el('div', { className: 'ca-spread' },
      reading('Wettest ' + (wetMonths.length > 1 ? 'months' : 'month'), wetMonths.join(' / '), numericText.format(wettest) + ' mm of precipitation per day',
        'Use the monthly pattern to time site visits and outdoor pilots.', 'NASA POWER · ' + atlasClimateInfo.period + ' averages'),
      el('div', { className: 'ca-graphic' }, el('h3', null, 'Seasonal conditions'),
        el(AtlasChart, { values: rain, labels, bars: true, unit: 'Mean daily precipitation (mm/day)', description }),
        el(AtlasChart, { values: data.temperatureC, labels, allowBelowZero: true, unit: 'Mean air temperature (°C)',
          description: 'Monthly mean air temperatures range from ' + numericText.format(Math.min(...data.temperatureC)) + ' to ' + numericText.format(Math.max(...data.temperatureC)) + ' °C.' }),
      )),
    el(CityObservation, { cityId }),
    el(DataNotes, { cityId, measure: 'climate' }),
  );
}

export function CityAtlas({ cityId, cityName, demand }: { cityId: ReleasedCityId; cityName: string; demand: string }) {
  return el('section', { className: 'city-atlas', 'aria-labelledby': cityAtlasSection.id },
    el('div', { className: 'ca-heading' }, el('h2', { id: cityAtlasSection.id, tabIndex: -1 }, cityAtlasSection.title),
      el('p', null, 'Explore the scale and seasons of ' + cityName + '.')),
    el('fieldset', { className: 'ca-control' }, el('legend', { className: 'ca-sr' }, 'Choose a city indicator'),
      atlasMeasures.map(({ key, label }) => el('label', { key },
        el('input', { type: 'radio', name: 'city-atlas-measure', value: key, defaultChecked: key === 'population', 'aria-controls': 'ca-panel-' + key }),
        el('span', null, el(icons[key], { size: 16, strokeWidth: 1.6, 'aria-hidden': true }), label)))),
    el(UrbanPanel, { cityId, measure: 'population' }), el(UrbanPanel, { cityId, measure: 'density' }), el(ClimatePanel, { cityId }),
    el(CitySectionExport, { section: 'atlas', label: 'Export city atlas' }),
    el('a', { className: 'ca-market-link', href: '#city-market-demand' },
      el('span', null, 'Local demand'), el('strong', null, demand), el(ArrowUpRight, { size: 19, 'aria-hidden': true })),
  );
}
