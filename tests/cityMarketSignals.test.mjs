import assert from 'node:assert/strict';
import test from 'node:test';
import { cityHubDownload, cityHubMarkup } from '../scripts/city-hub-html.ts';
import { releasedCities } from '../src/data/cityReleases.ts';
import { cityPilotMeasures } from '../src/features/cities/cityPilotMeasures.ts';
import { cityMarketEvidence } from '../src/features/cities/evidence/index.ts';
import { cityLaunchPilots } from '../src/features/cities/cityLaunchPilots.ts';
import { marketNumber, marketSignals } from '../src/features/cities/marketSignals/index.ts';
import { screeningBenchmark } from '../src/features/cities/marketSignals/newYorkInvesting.ts';
import { marketInsight } from '../src/features/cities/marketSignals/marketInsight.ts';

test('spending calculations distinguish time, category shares and ratios, independent of row order', () => {
  const categories = ['new-york', 'berlin', 'ho-chi-minh-city', 'mexico-city', 'london', 'lagos'];
  for (const { id } of releasedCities) {
    const { spending, competition } = marketSignals[id];
    const { insight } = spending;
    assert.ok(insight && Number.isFinite(insight.value), id);
    assert.equal(insight.kind === 'change', !categories.includes(id), id);
    assert.equal(competition.insight, undefined);
    assert.deepEqual(marketInsight(id, 'spending', { ...spending, points: [...spending.points].reverse() }), insight);
    assert.ok(cityHubDownload(id).includes(insight.display + ' · ' + insight.label));
  }
  assert.equal(marketSignals.london.spending.insight.display, '30.7%');
  assert.equal(marketSignals['new-york'].spending.insight.display, '0.68×');
  assert.equal(marketSignals.lagos.spending.insight.display, '2.00×');
  assert.equal(marketSignals.bangkok.spending.insight.display, '-4.5%');
  assert.equal(marketSignals['san-francisco'].spending.insight.label, '2025 vs 2019, before inflation');
});

test('demand uses comparable periods, complete shares and explicit gaps for percentage series and multiple responses', () => {
  for (const { id } of releasedCities) {
    const { demand } = marketSignals[id];
    const { insight } = demand;
    assert.ok(insight && Number.isFinite(insight.value), id);
    assert.deepEqual(marketInsight(id, 'demand', { ...demand, points: [...demand.points].reverse() }), insight);
    assert.ok(cityHubDownload(id).includes((insight.printDisplay ?? insight.display) + ' · ' + insight.label));
    if (insight.kind === 'points') assert.match(insight.printDisplay, /percentage points?$/);
  }
  for (const [id, kind, display] of [
    ['new-york', 'share', '80.6%'], ['london', 'share', '28.1%'], ['bangkok', 'change', '-3.2%'],
    ['sydney', 'change', '+5.2%'], ['auckland', 'ratio', '1.19×'], ['nairobi', 'difference', '+5'],
    ['jakarta', 'points', '+1.3 pp'], ['paris', 'points', '+16 pp'], ['cape-town', 'points', '+0.8 pp'],
    ['lagos', 'points', '+32 pp'],
  ]) {
    assert.equal(marketSignals[id].demand.insight.kind, kind);
    assert.equal(marketSignals[id].demand.insight.display, display);
  }
  const d = marketSignals.jakarta.demand;
  assert.throws(() => marketInsight('jakarta', 'demand', { ...d, points: d.points.slice(1) }));
  assert.throws(() => marketInsight('jakarta', 'demand', { ...d, points: [...d.points, d.points[0]] }));
});

test('Paris and Singapore use operator receipts and Auckland reports two separate retail years', () => {
  for (const [id, amounts, source, change] of [
    ['paris', [124.5, 134.1], 'mini-site.louvre.fr', '+7.7%'],
    ['singapore', [134.5, 144], 'www.mandai.com', '+7.1%'],
    ['auckland', [46006, 48921], 'www.stats.govt.nz', '+6.3%'],
  ]) {
    const { spending } = marketSignals[id];
    assert.deepEqual(spending.points.map(point => point.value), amounts);
    assert.ok(spending.sources.every(item => new URL(item.url).hostname === source));
    assert.equal(spending.insight.display, change);
  }
  const { spending } = marketSignals.auckland;
  assert.equal(spending.period, 'Years ended September 2025 and 2026');
  assert.deepEqual(spending.points.map(point => point.label), ['Sep 2025', 'Sep 2026']);
  assert.equal(spending.insight.label, 'Year to September 2026 vs prior year');
  assert.ok(spending.sources[0].url.endsWith('/retail-trade-survey-september-2026-quarter.xlsx'));
});

test('Jakarta pairs the same hotel quarters and keeps hotel credits separate from rates', () => {
  const { demand, spending, competition, rivals, opportunity } = marketSignals.jakarta;
  assert.deepEqual(demand.points.map(point => point.label), ['Q3 2025', 'Q2 2026', 'Q3 2026']);
  assert.deepEqual(spending.points.map(point => point.label), demand.points.map(point => point.label));
  assert.deepEqual(demand.points.map(point => point.value), [61.6, 59.8, 62.9]);
  assert.deepEqual(spending.points.map(point => point.value), [795000, 755240, 756370]);
  assert.equal(spending.insight.display, '-4.9%');
  assert.deepEqual(competition.points.map(point => point.value), [478225, 980592, 2643688]);
  for (const metric of [demand, spending, competition]) {
    assert.equal(metric.sources[0].url, 'https://pdf.savills.asia/asia-pacific-research/indonesia-research/id-ppty-market-spotlight-q3-2026.pdf#page=12');
  }
  assert.match(demand.scope, /all days/);
  assert.match(spending.note, /room revenue only/);
  assert.match(rivals.find(r => r.name.includes('Mandarin Oriental')).offer, /350,000 in hotel credit/);
  assert.match(rivals.find(r => r.name.includes('Kempinski')).offer, /December 30, 2026/);
  assert.match(opportunity.test, /breakfast in direct costs.*contribution per inquiry/);
  assert.doesNotMatch(cityHubDownload('jakarta'), /Monthly consumption per resident|November 2025 tourism/);
});

test('Ho Chi Minh City uses the same eleven months for visits and receipts and explains group pricing', () => {
  const { demand, spending, competition, rivals, opportunity } = marketSignals['ho-chi-minh-city'];
  assert.equal(demand.period, spending.period);
  assert.match(spending.period, /January–November 2026/);
  assert.deepEqual(demand.points.map(p => p.value), [47.58, 10.23]);
  assert.match(demand.note, /nearly 47.58.*over 10.23/);
  assert.deepEqual(spending.points.map(p => p.value), [208983, 23112]);
  assert.equal(spending.points.reduce((sum, p) => sum + p.value, 0), 232095);
  assert.equal(spending.unit, 'VND billion');
  assert.equal(spending.insight.display, '9.04×');
  assert.equal(new URL(spending.sources[0].url).hostname, 'thongkehochiminh.nso.gov.vn');
  assert.deepEqual(competition.points.map(p => p.value), [489000, 750000]);
  assert.deepEqual(competition.sources.map(s => s.url), rivals.map(r => r.source.url));
  assert.match(competition.note, /\+\+.*taxes.*fees/);
  assert.match(rivals[0].offer, /at least 30/);
  assert.match(rivals[1].offer, /no minimum/);
  assert.match(opportunity.test, /written all-in quote.*15 guests.*Tuesday and a Thursday/);
});

test('Kuala Lumpur compares separate Malaysian weekend tickets and preserves the age overlap', () => {
  const { competition, rivals, opportunity } = marketSignals['kuala-lumpur'];
  assert.deepEqual(competition.points.map(p => [p.label, p.value]), [
    ['KL Tower Observation Deck', 30], ['PETRONAS Twin Towers', 45], ['KL Tower Sky Terrace', 50],
  ]);
  assert.match(competition.scope, /13–59 with MyKad/);
  assert.match(competition.note, /December 19.*normal weekend/);
  assert.ok(competition.sources.some(s => s.url === 'https://ticket.kltower.com/'));
  assert.ok(competition.sources.some(s => s.url === 'https://kltower.com/terms-and-conditions'));
  assert.match(rivals[0].offer, /15 minutes.*9:30 pm/);
  assert.match(rivals[1].offer, /weather/);
  assert.match(opportunity.test, /10 am and 3 pm.*tickets separate/);
  assert.doesNotMatch(cityHubDownload('kuala-lumpur'), /Tuesday opening/);
});

test('Cape Town uses actual March observations and solo private walk quotes', () => {
  const { demand, spending, competition, rivals, opportunity } = marketSignals['cape-town'];
  assert.deepEqual(demand.points.map(p => p.label), ['Mar 2024', 'Mar 2025', 'Mar 2026']);
  assert.deepEqual(spending.points.map(p => p.label), demand.points.map(p => p.label));
  assert.deepEqual(demand.points.map(p => p.value), [72.6, 72.7, 73.5]);
  assert.equal(demand.scaleMax, 100);
  assert.deepEqual(spending.points.map(p => p.value), [2404, 2694, 2659]);
  assert.equal(spending.insight.display, '-1.3%');
  assert.equal(spending.sources[0].url, demand.sources[0].url);
  assert.match(demand.note, /27 participants.*sample changes/);
  assert.match(spending.note, /excluding meals/);
  assert.deepEqual(competition.points.map(p => [p.label, p.value]), [[rivals[0].name, 948], [rivals[1].name, 1400]]);
  assert.match(competition.scope, /Three hours, one adult/);
  assert.deepEqual(competition.sources.map(s => s.url), rivals.map(item => item.source.url));
  assert.match(opportunity.test, /registered guide.*per referral/);
  const brief = cityHubDownload('cape-town');
  assert.match(brief, /ZAR 882.*ZAR 1,390/);
  assert.ok(brief.includes('https://www.westerncape.gov.za/service/registration-tourist-guide'));
  assert.doesNotMatch(brief, /breakfast bundle|early takeaway/);
});

test('Auckland keeps each Queen Street lunch count separate from purchases and regional sales', () => {
  const { demand, opportunity } = marketSignals.auckland;
  assert.deepEqual(demand.points.map(p => [p.label, p.value]), [
    ['45 Queen Street', 3967], ['210 Queen Street', 3330], ['261 Queen Street', 2583],
    ['30 Queen Street', 2370], ['205 Queen Street', 1392], ['297 Queen Street', 1274],
  ]);
  assert.equal(demand.period, 'October 2026');
  assert.match(demand.scope, /noon to 2 pm/);
  assert.match(demand.note, /22 weekdays.*one person can pass several counters/);
  assert.ok(demand.sources.some(s => s.url.includes('hotcity.co.nz') && s.url.endsWith('.xlsx')));
  assert.ok(demand.sources.some(s => s.url === 'https://creativecommons.org/licenses/by/4.0/'));
  assert.match(opportunity.test, /paid pickups per 100 offers/);
  assert.doesNotMatch(cityHubDownload('auckland'), /airport passenger|central hostel/i);
});

test('Manila separates museum visits, family spending and advertised weekend tour prices', () => {
  const { demand, spending, competition, rivals } = marketSignals.manila;
  assert.equal(demand.points.reduce((sum, p) => sum + p.value, 0), 84358 + 45565 + 5557);
  assert.deepEqual(spending.points.map(p => p.value), [368.68, 321.59, 385.05, 460.5]);
  assert.match(spending.scope, /National Capital Region/);
  assert.match(spending.period, /2025 preliminary/);
  assert.equal(spending.insight.display, '+19.6%');
  assert.equal(competition.unit, 'PHP per person');
  assert.deepEqual(competition.points.map(p => [p.label, p.value]), [
    ['Tour Guide Manila', 1100], ['Old Manila Walks', 1950],
  ]);
  assert.deepEqual(competition.sources.map(s => s.url),
    competition.points.map(p => rivals.find(r => r.name === p.label).source.url));
  const brief = cityHubDownload('manila');
  for (const item of ['PHP 75', 'PHP 50', 'USD 29', 'PHP 390,200', 'Intramuros Administration', 'Tourism Act']) {
    assert.ok(brief.includes(item), item);
  }
});

test('Mexico City uses the nine-month column for both series and distinguishes the Condesa–Roma count', () => {
  const { demand, spending } = marketSignals['mexico-city'];
  assert.match(demand.period, /January–September 2026.*Preliminary/);
  assert.equal(spending.period, demand.period);
  assert.deepEqual(demand.points.map(p => p.value), [8153411, 3334895]);
  assert.deepEqual(spending.points.map(p => p.value), [45494.1, 74489.7]);
  assert.equal(demand.insight.display, '29.0%');
  assert.equal(spending.insight.display, '62.1%');
  assert.match(demand.note, /465,822.*11,488,306/);
  assert.deepEqual(demand.sources.map(s => new URL(s.url).hash), ['#page=122', '#page=132']);
  assert.equal(spending.sources[0].url, demand.sources[0].url);
});

test('price pressure, vendor transactions and site footfall stay distinct from direct customer spend', () => {
  const { nairobi, lagos } = marketSignals;
  assert.deepEqual(nairobi.spending.points.map(p => p.value), [4663, 6167]);
  assert.ok(nairobi.spending.note.includes(((179.73 / 165.38 - 1) * 100).toFixed(1) + '%'));
  assert.equal(new URL(nairobi.spending.sources.at(-1).url).hash, '#page=96');
  assert.match(cityHubDownload('nairobi'), /23.5% reported ordering twice/);
  assert.equal(lagos.spending.unit, 'NGN per household per month');
  assert.match(cityHubDownload('lagos'), /228 market days and 850 registered vendors/);
  assert.match(cityHubDownload('london'), /decline covers that shop alone/);
});

test('Mumbai compares matching April–September sales and keeps the annual figures separate', () => {
  const { spending } = marketSignals.mumbai;
  assert.deepEqual(spending.points.map(p => [p.label, p.value]), [['2023', 540], ['2024', 590], ['2025', 619], ['2026', 747]]);
  assert.equal(spending.insight.display, '+20.7%');
  assert.match(spending.insight.label, /April to September 2026.*2025/);
  assert.deepEqual(spending.sources.map(source => new URL(source.url).hash), ['#page=51', '#page=60']);
  const brief = cityHubDownload('mumbai');
  assert.match(brief, /1,026 crore in 2022–23.*1,136 crore in 2023–24.*1,215 crore in 2024–25.*1,350 crore in 2025–26/);
  assert.ok(brief.includes('Financial years ending March 2023–2026'));
});

test('the first experiment in each local retail guide matches its field worksheet', () => {
  const { mumbai } = marketSignals;
  assert.deepEqual(mumbai.competition.points.map(p => p.value), [230, 280]);
  assert.match(mumbai.competition.note, /200 mL.*250 mL.*coupons/);
  assert.equal(mumbai.competition.sources[0].url, mumbai.rivals.find(r => r.name.startsWith('Theobroma')).source.url);
  for (const [city, phrase] of [
    ['seoul', '55 mL'], ['tokyo', 'translated ingredient card'], ['shanghai', 'butterfly crackers'],
    ['lagos', 'meal kit'], ['nairobi', 'prepaid basket'], ['mumbai', 'à la carte'],
  ]) {
    const { introduction, action } = cityLaunchPilots[city];
    assert.ok(marketSignals[city].opportunity.test.toLowerCase().includes(phrase.toLowerCase()) ||
      marketSignals[city].opportunity.hypothesis.toLowerCase().includes(phrase.toLowerCase()), city);
    assert.ok((introduction + ' ' + action).toLowerCase().includes(phrase.toLowerCase()), city);
  }
});

test('East Asian gift and skincare offers preserve pack size, channel and the matching pilot', () => {
  const { shanghai, seoul, tokyo } = marketSignals;
  assert.deepEqual(shanghai.competition.points.map(p => [p.label, p.value]), [['Park Hotel', 30], ['Harbin Food Factory', 50]]);
  assert.match(shanghai.competition.scope, /weights were not published/);
  assert.match(shanghai.rivals.find(r => r.name === 'Lao Xiang Zhai').offer, /110–130 per 500 g/);
  assert.match(shanghai.demand.note, /300,000–400,000/);
  assert.ok(shanghai.demand.sources.some(s => s.url.endsWith('#page=27')));
  assert.deepEqual(tokyo.competition.points.map(p => p.value), [3240, 4472]);
  assert.deepEqual(tokyo.demand.points.map(p => p.value), [7.421, 6.667]);
  assert.deepEqual(tokyo.spending.points.map(p => p.value), [990.066, 986.064]);
  assert.equal(tokyo.demand.insight.display, '-10.2%');
  assert.equal(tokyo.spending.insight.display, '-0.4%');
  for (const series of [tokyo.demand, tokyo.spending]) {
    assert.equal(series.insight.label, 'Q1 2026 vs Q1 2025');
    assert.deepEqual(series.points.map(row => row.label), ['Q1 2025', 'Q1 2026']);
    assert.match(series.period, /^January–March 2025 and 2026/);
    assert.deepEqual(series.sources.map(item => item.url.split('/').at(-1)), ['20251015_04_02#page=1', '20261125_04_05#page=1']);
  }
  assert.match(tokyo.competition.unit, /12-piece/);
  assert.match(tokyo.competition.note, /4,212.*4,472/);
  for (const market of [tokyo, shanghai]) {
    for (const { label } of market.competition.points) {
      const rival = market.rivals.find(r => r.name === label);
      assert.ok(market.competition.sources.some(s => s.url === rival.source.url));
    }
  }
  assert.deepEqual(seoul.competition.points.map(p => p.label), cityPilotMeasures.seoul.setup);
  const [small, large] = seoul.competition.points.map(p => p.value);
  assert.deepEqual([small, large], [18000, 26000]);
  assert.ok(seoul.competition.note.includes(((1 - (large / 100) / (small / 55)) * 100).toFixed(1) + '%'));
  assert.match(seoul.competition.scope, /Confirm price, stock and pickup/);
});

test('Dubai tracks arrivals sales and São Paulo keeps USD ticket listings separate from BRL receipts', () => {
  const { dubai, 'sao-paulo': sp } = marketSignals;
  assert.deepEqual(dubai.spending.points.map(p => p.value), [537, 550.859]);
  assert.equal(dubai.spending.unit, 'AED million');
  assert.match(dubai.spending.note, /6\.8%.*6\.35%/);
  assert.equal(dubai.spending.insight.display, '+2.6%');
  assert.match(dubai.spending.insight.label, /Arrivals/);
  assert.deepEqual(sp.competition.points.map(p => p.value), [89, 99.99]);
  assert.match(sp.competition.unit, /USD/);
  assert.match(sp.competition.note, /booking and collection fees/);
  assert.equal(cityPilotMeasures['sao-paulo'].currency, 'BRL');
  assert.match(sp.rivals.find(r => r.name === 'Concrete Jungles').offer, /BRL 200/);
});

test('Paris and Singapore state party size, residency and ticket inclusions alongside the rates', () => {
  const { paris, singapore } = marketSignals;
  assert.deepEqual(paris.competition.points.map(p => p.value), [169, 210]);
  assert.match(paris.competition.scope, /Three adults aged 26\+.*2½-hour/);
  assert.match(paris.competition.note, /include entry.*315.*470 total for two/);
  assert.match(paris.rivals.find(r => r.name === 'Musée du Louvre').offer, /12.*separate museum admission/);
  assert.deepEqual(cityPilotMeasures.paris.setup, ['9 am meeting', '1 pm meeting']);
  assert.deepEqual(singapore.competition.points.map(p => [p.label, p.value]),
    [['Flower Dome + Cloud Forest', 46], ['Bird Paradise', 49]]);
  assert.match(singapore.competition.scope, /Non-resident adult.*including GST/);
  assert.match(singapore.competition.note, /two conservatories.*shuttle/);
  assert.deepEqual(cityPilotMeasures.singapore.setup, ['30-minute walk', '60-minute walk']);
});

test('Berlin separates the provisional city mix, district trend and historical visitor spending', () => {
  const { demand, spending, opportunity } = marketSignals.berlin;
  assert.deepEqual(demand.points.map(row => row.value), [14589791, 9662882]);
  assert.equal(demand.points.reduce((sum, row) => sum + row.value, 0), 24252673);
  assert.equal(demand.insight.display, '39.8%');
  assert.match(demand.period, /January–October 2026.*Provisional/);
  assert.match(demand.note, /same months in 2025.*5\.2%.*Day visits and tour bookings/);
  assert.ok(demand.sources[0].url.endsWith('SB_G04-02-00_2026m10_BE.pdf#page=5'));
  const district = cityMarketEvidence.berlin.demand[0];
  assert.match(district.title, /Friedrichshain-Kreuzberg.*2,031,232/);
  assert.match(district.detail, /1\.0%.*fell 2\.7%/);
  assert.match(district.period, /January–June 2026.*January–June 2025/);
  assert.equal(spending.period, '2023');
  assert.match(opportunity.test, /hotel.*90-minute.*three-hour.*paid bookings.*guide hour/);
  const guide = cityHubDownload('berlin');
  for (const text of [demand.period, demand.sources[0].url, district.title, district.sources[0].url, opportunity.test])
    assert.ok(guide.includes(text), text);
});

test('Berlin and Bangkok compare public tickets and keep prices tied to the right tours', () => {
  const { berlin, bangkok } = marketSignals;
  assert.deepEqual(berlin.competition.points.map(p => p.value), [44, 49]);
  assert.match(berlin.competition.points[0].label, /from/);
  assert.match(berlin.competition.scope, /three hours/);
  assert.match(berlin.spending.note, /37\.30.*2023/);
  assert.ok(berlin.spending.sources.some(s => s.url.endsWith('#page=18')));
  assert.deepEqual(cityPilotMeasures.berlin.setup, ['90-minute walk', '3-hour walk']);
  assert.deepEqual(bangkok.competition.points.map(p => p.value), [1200, 1850]);
  assert.match(bangkok.competition.scope, /buffet.*7:30 pm/);
  assert.match(bangkok.competition.unit, /THB per adult/);
  assert.match(bangkok.competition.note, /promotion.*eligibility.*final charges/);
  assert.deepEqual(bangkok.competition.points.map(p => bangkok.rivals.find(r => r.name === p.label)?.scope),
    ['ICONSIAM Pier', 'Yodpiman River Walk']);
  assert.equal(new URL(bangkok.rivals[1].source.url).searchParams.get('productId'), '913793');
  assert.deepEqual(cityPilotMeasures.bangkok.setup, ['6 pm tasting', '8 pm tasting']);
});

test('each city publishes distinct demand and spending charts with the same observations in its downloadable guide', () => {
  assert.deepEqual(Object.keys(marketSignals).sort(), releasedCities.map(c => c.id).sort());
  for (const { id } of releasedCities) {
    const signals = marketSignals[id];
    const html = cityHubMarkup(id);
    const brief = cityHubDownload(id);
    assert.ok(html.indexOf('class="market-briefing"') < html.indexOf('class="city-atlas"'));
    assert.notEqual(signals.demand.title, signals.spending.title);
    assert.ok(signals.focus && brief.includes(signals.focus) && html.includes(signals.focus), id);
    const series = [signals.demand, signals.spending];
    if (signals.competition) series.push(signals.competition);
    if (id === 'new-york') series.push(screeningBenchmark);
    for (const metric of series) {
      assert.ok(metric.points.length >= 2 && metric.sources.length > 0, id);
      assert.equal(new Set(metric.points.map(p => p.label)).size, metric.points.length);
      for (const field of ['title', 'period', 'unit', 'scope', 'note']) assert.ok(metric[field].trim() && brief.includes(metric[field]), id+' '+field);
      for (const source of metric.sources) {
        assert.equal(new URL(source.url).protocol, 'https:');
        assert.ok(brief.includes(source.title) && brief.includes(source.url), id);
      }
      for (const point of metric.points) {
        assert.ok(point.label.trim() && Number.isFinite(point.value), id);
        assert.ok(brief.includes(point.label + ' | ' + marketNumber.format(point.value)), id);
      }
    }
    assert.equal(new Set(signals.rivals.map(r => r.name)).size, signals.rivals.length);
    assert.ok(signals.rivals.length >= 2, id);
    for (const rival of signals.rivals) {
      assert.equal(new URL(rival.source.url).protocol, 'https:');
      for (const entry of [rival.name, rival.offer, rival.channel, rival.scope, rival.source.url]) assert.ok(entry.trim() && brief.includes(entry), id);
    }
    assert.ok(brief.includes(signals.opportunity.hypothesis) && brief.includes(signals.opportunity.test), id);
    for (const section of ['market-demand','market-spending','market-competition','market-opportunity']) {
      assert.equal(html.split('id="' + section + '"').length, 2, id + ' unique ' + section);
    }
  }
});
