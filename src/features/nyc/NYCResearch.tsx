import { useRef, useState, type CSSProperties } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, ExternalLink, Landmark, MapPin } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import SpeakAnswer from '../voice/SpeakAnswer';
import { resolveSpokenChoice } from '../entry/selection';
import {
  NYC_BOROUGHS, NYC_CHECKED_ON, NYC_COUNSELING_SCOPE, NYC_HOUSEHOLD_NOTE, NYC_HOUSEHOLD_PERIOD,
  NYC_NES_NOISE, NYC_NES_NOTES, NYC_NES_SOURCE, NYC_NES_YEAR, NYC_POPULATION_PERIOD, NYC_QCEW_PERIOD, NYC_SECTORS, NYC_SOURCES,
  formatNYCAtlasBrief, formatNYCSectorBrief, getNYCAtlasBrief, getNYCSectorBrief,
  type NYCBoroughFips, type NYCFinanceEvent, type NYCHouseholdRow, type NYCResearchView, type NYCSectorBrief, type NYCSource,
} from './index';
import { NYC_MAP_BOROUGHS, NYC_MAP_FINANCE_VENUES, NYC_MAP_SCHOOLS, NYC_MAP_VIEWBOX } from './mapGeometry';
import '../voice/answers.css';
import './nyc.css';

export type { NYCResearchView } from './index';

type Props = {
  view?: NYCResearchView;
  initialSector?: string;
};

const wholeNumber = new Intl.NumberFormat('en-US');
const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compactUsd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });

function numeric(value: number | null, formatter = wholeNumber): string {
  return value === null ? 'Unavailable' : formatter.format(value);
}

function sourceLink(source: NYCSource) {
  return <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ExternalLink size={13} aria-hidden="true" /></a>;
}

function Sources({ sources, limitations }: { sources: readonly NYCSource[]; limitations: readonly string[] }) {
  return <details className="nyc-sources">
    <summary>Sources, methods and reuse</summary>
    <p>Sources checked {NYC_CHECKED_ON}.</p>
    <ul className="nyc-methods">{limitations.map(line => <li key={line}>{line}</li>)}</ul>
    <ul className="nyc-source-list">{sources.map(source => <li key={source.id}>
      {sourceLink(source)}
      <small>{source.publisher} · {source.use}</small>
      <p>{source.scope}</p>
    </li>)}</ul>
  </details>;
}

function Download({ file, content }: { file: string; content: () => string }) {
  const [state, setState] = useState<'ready' | 'downloaded' | 'copy'>('ready');
  function download() {
    try {
      downloadText(file, content());
      setState('downloaded');
    } catch {
      setState('copy');
    }
  }
  return <div className="nyc-download">
    <button type="button" className="nyc-button" onClick={download}><ArrowDownToLine size={17} aria-hidden="true" /> Download brief</button>
    <p className="nyc-subtle" role="status">{state === 'copy' ? 'Download unavailable. Select and copy your brief below.' : state === 'downloaded' && 'Brief sent to downloads.'}</p>
    {state === 'copy' && <pre className="nyc-brief-text" tabIndex={0} role="region" aria-label="Brief text">{content()}</pre>}
  </div>;
}

function IndustryTable({ brief }: { brief: NYCSectorBrief }) {
  return <div className="nyc-table-wrap" tabIndex={0} role="region" aria-label="Borough industry table">
    <table>
      <caption>{brief.cohort} · {NYC_QCEW_PERIOD} · Wages in USD</caption>
      <thead><tr><th scope="col">Borough</th><th scope="col">Establishments</th><th scope="col">Jobs</th><th scope="col">Annual wages</th></tr></thead>
      <tbody>{brief.rows.map(row => <tr key={row.borough.id}>
        <th scope="row"><a href={row.url} target="_blank" rel="noopener noreferrer" aria-label={`BLS annual data for ${row.borough.name}`}>{row.borough.name}</a></th>
        <td>{row.establishments === null ? 'No row' : numeric(row.establishments)}</td>
        <td>{row.jobs === null && row.status === 'partly withheld' ? 'Withheld' : numeric(row.jobs)}</td>
        <td>{row.annualWages === null && row.status === 'partly withheld' ? 'Withheld' : numeric(row.annualWages, usd)}</td>
      </tr>)}</tbody>
      <tfoot><tr><th scope="row">Five boroughs</th><td>{numeric(brief.totals.establishments)}</td><td>{numeric(brief.totals.jobs)}</td><td>{numeric(brief.totals.annualWages, usd)}</td></tr></tfoot>
    </table>
  </div>;
}

function IndustryCompetition({ brief }: { brief: NYCSectorBrief }) {
  const [showNonemployers, setShowNonemployers] = useState(false);
  return <div className="nyc-borough-table">
    <h3>Business activity by borough</h3>
    <div className="nyc-table-modes" role="group" aria-label="Business activity measures">
      <button type="button" className="nyc-button" aria-pressed={!showNonemployers} onClick={() => setShowNonemployers(false)}>Payroll employers</button>
      <button type="button" className="nyc-button" aria-pressed={showNonemployers} onClick={() => setShowNonemployers(true)}>Nonemployers</button>
    </div>
    {showNonemployers ? <NonemployerTable brief={brief} /> : <IndustryTable brief={brief} />}
  </div>;
}

function NonemployerTable({ brief: { nonemployer } }: { brief: NYCSectorBrief }) {
  const outsideScope = nonemployer.rows.every(row => row.status === 'outside scope');
  return <>
    {!outsideScope && <div className="nyc-table-wrap" tabIndex={0} role="region" aria-label="Borough nonemployer table">
      <table>
        <caption>U.S. Census Bureau · {NYC_NES_YEAR} · Annual receipts in current USD</caption>
        <thead><tr><th scope="col">Borough</th><th scope="col">Nonemployer establishments</th><th scope="col">Annual receipts</th><th scope="col">Receipts noise</th></tr></thead>
        <tbody>{nonemployer.rows.map(row => <tr key={row.countyFips}>
          <th scope="row">{NYC_BOROUGHS.find(borough => borough.fips === row.countyFips)?.name}</th>
          {row.status === 'published' ? <>
            <td>{numeric(row.establishments)}</td><td>{numeric(row.annualReceiptsUsd, usd)}</td><td>{NYC_NES_NOISE[row.receiptsNoise]}</td>
          </> : <td colSpan={3}>No published row</td>}
        </tr>)}</tbody>
        <tfoot><tr><th scope="row">Five-borough sum</th>
          <td>{numeric(nonemployer.totals.establishments)}</td><td>{numeric(nonemployer.totals.annualReceiptsUsd, usd)}</td><td>—</td>
        </tr></tfoot>
      </table>
    </div>}
    {nonemployer.scope && <p className="nyc-subtle">{nonemployer.scope}</p>}
    {!outsideScope && <p className="nyc-subtle">{NYC_NES_NOTES[0]}</p>}
    {!outsideScope && <p className="nyc-subtle">{NYC_NES_NOTES[1]}</p>}
    {nonemployer.rows.some(row => row.status === 'not published') && <p className="nyc-subtle">{NYC_NES_NOTES[3]} The five-borough sum requires all five county values.</p>}
    <ul className="nyc-inline-sources"><li>{sourceLink(NYC_NES_SOURCE)}</li></ul>
  </>;
}

function BroadbandShare({ row }: { row: NYCHouseholdRow }) {
  return <>{row.broadbandPercent.estimate.toFixed(1)}% <small>±{row.broadbandPercent.marginOfError.toFixed(1)} percentage points</small></>;
}

function Estimate({ value, formatter = wholeNumber }: { value: NYCHouseholdRow['medianIncome']; formatter?: Intl.NumberFormat }) {
  return <>{formatter.format(value.estimate)} <small>±{formatter.format(value.marginOfError)}</small></>;
}

function HouseholdTable({ rows, selected, onChoose }: {
  rows: readonly NYCHouseholdRow[];
  selected?: NYCBoroughFips;
  onChoose?: (fips: NYCBoroughFips) => void;
}) {
  return <div className="nyc-table-wrap nyc-household-table" tabIndex={0} role="region" aria-label={onChoose ? 'Compare the NYC boroughs' : 'Borough household estimates'}>
    <table>
      <caption>U.S. Census Bureau · {NYC_HOUSEHOLD_PERIOD} · 90% margins of error</caption>
      <thead><tr>
        <th scope="col">Borough</th><th scope="col">Median household income<small>2025 inflation-adjusted USD</small></th>
        <th scope="col">Broadband share<small>Approximate margin of error</small></th>
        <th scope="col">Households with broadband<small>of all households</small></th>
      </tr></thead>
      <tbody>{rows.map(row => <tr key={row.geoid}>
        <th scope="row">{onChoose ? <button className="nyc-table-select" type="button" aria-pressed={selected === row.borough.fips} onClick={() => onChoose(row.borough.fips)}>{row.borough.name}</button> : row.borough.name}</th>
        <td><Estimate value={row.medianIncome} formatter={usd} /></td>
        <td><BroadbandShare row={row} /></td>
        <td><Estimate value={row.broadbandHouseholds} /><span>of <Estimate value={row.totalHouseholds} /></span></td>
      </tr>)}</tbody>
    </table>
  </div>;
}

function HouseholdNotes() {
  return <>
    <p className="nyc-subtle">{NYC_HOUSEHOLD_NOTE}</p>
    <ul className="nyc-inline-sources">
      <li>{sourceLink(NYC_SOURCES.acsIncome)}</li>
      <li>{sourceLink(NYC_SOURCES.acsBroadband)}</li>
      <li>{sourceLink(NYC_SOURCES.acsPrecision)}</li>
    </ul>
  </>;
}

const SPOKEN_ALIASES: Record<string, string> = {
  farming: '11', mining: '21', energy: '22', construction: '23', manufacturing: '31-33', wholesale: '42',
  retail: '44-45', grocery: '44-45', logistics: '48-49', transportation: '48-49', software: '51',
  finance: '52', insurance: '52', 'real estate': '53', consultancy: '54', consulting: '54', headquarters: '55',
  cleaning: '56', waste: '56', 'administrative support': '56', education: '61', tutoring: '61', health: '62', healthcare: '62',
  arts: '71', recreation: '71', restaurant: '72', restaurants: '72', catering: '72', hospitality: '72',
  salon: '81', salons: '81', government: '92', procurement: '92',
};

function spokenWords(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, ' ').trim();
}

function Industries({ initialSector, useRoutes }: { initialSector?: string; useRoutes: boolean }) {
  const [localCode, setLocalCode] = useState(initialSector ?? '72');
  const [voiceMessage, setVoiceMessage] = useState('');
  const brief = getNYCSectorBrief((useRoutes ? initialSector : localCode) ?? '72') ?? getNYCSectorBrief('72')!;

  function chooseSector(code: string) {
    setVoiceMessage('');
    if (useRoutes) window.location.hash = `/nyc/industries/${code}`;
    else setLocalCode(code);
  }

  function chooseSpokenSector(answer: string) {
    const phrase = spokenWords(answer);
    const exact = NYC_SECTORS.find(item => spokenWords(item.title) === phrase || item.code === phrase);
    const alias = Object.keys(SPOKEN_ALIASES).sort((a, b) => b.length - a.length)
      .find(word => ` ${phrase} `.includes(` ${word} `));
    if (exact) chooseSector(exact.code);
    else if (alias) chooseSector(SPOKEN_ALIASES[alias]);
    else setVoiceMessage('Choose a sector from the list or say its name again.');
  }

  const sections = [
    ['Demand', brief.demand],
    ['Competition', brief.competition],
    ['Regulation', brief.regulation],
    ['Customers and buyers', brief.audience],
  ] as const;

  return <>
    <header className="nyc-heading">
      <div><h1>NYC industries</h1><p>Compare the five boroughs across all 20 NAICS sectors. Use local evidence to test a business model and build your entry plan.</p></div>
      <Download key={brief.code} file={`flow-nyc-industry-${brief.code}.txt`} content={() => formatNYCSectorBrief(brief.code)} />
    </header>
    <div className="nyc-sector-picker">
      <details>
        <summary>Choose an industry</summary>
        <div className="nyc-industry-tiles" role="group" aria-label="Industry sector">
          {NYC_SECTORS.map(item => <button key={item.code} type="button" aria-pressed={brief.code === item.code} onClick={() => chooseSector(item.code)}>
            <small>NAICS {item.code}</small>
            <span>{item.title}</span>
          </button>)}
        </div>
      </details>
      <SpeakAnswer onAnswer={chooseSpokenSector} label="Speak an industry" maxLength={150} />
      {voiceMessage && <p role="status" className="nyc-message">{voiceMessage}</p>}
    </div>
    <section className="nyc-sector-summary" aria-label="Selected industry">
      <div>
        <span className="nyc-meta">NAICS {brief.code} · {brief.example}</span>
        <h2>{brief.title}</h2>
        <p>{brief.marketReading}</p>
      </div>
      <div className="nyc-sector-actions">
        <a className="nyc-button nyc-primary" href={`#/entry/new-york?industry=${brief.code}`}>Build an entry plan<ArrowRight size={17} aria-hidden="true" /></a>
        <a className="nyc-button" href={`#/nyc/compare?left=${brief.code}&right=${brief.code === '52' ? '44-45' : '52'}`}>Compare two industries</a>
      </div>
    </section>
    <section className="nyc-evidence" aria-label="Industry measurements">
      <IndustryCompetition brief={brief} />
      <aside className="nyc-tax-value">
        <span className="nyc-meta">Taxable sales and purchases</span>
        <strong>{numeric(brief.taxableSales.amount, usd)}</strong>
        <p>{brief.taxableSales.title} · NAICS {brief.taxableSales.code}</p>
        <p>New York City · {brief.taxableSales.period} · {brief.taxableSales.status}</p>
        <small>Figure covers taxable transactions in this industry group.</small>
        {sourceLink(NYC_SOURCES.sales)}
      </aside>
    </section>
    <details className="nyc-sources nyc-household-details">
      <summary>Household income and broadband by borough</summary>
      <HouseholdTable rows={brief.households} />
      <HouseholdNotes />
    </details>
    <h3 className="nyc-section-title">What to verify</h3>
    <div className="nyc-checks">
      {sections.map(([label, action]) => <section key={label} className="nyc-note">
        <h4>{label}</h4>
        <p>{action.text}</p>
        <ul className="nyc-inline-sources">{action.sources.map(key => <li key={key}>{sourceLink(NYC_SOURCES[key])}</li>)}</ul>
      </section>)}
    </div>
    <section className="nyc-pilot">
      <h3>First pilot</h3>
      <p>{brief.pilot}</p>
      <a className="nyc-button" href={`#/entry/new-york?industry=${brief.code}`}>Build an entry plan<ArrowRight size={17} aria-hidden="true" /></a>
    </section>
    <Sources sources={brief.sources} limitations={brief.limitations} />
  </>;
}

const atlas = getNYCAtlasBrief();
const boroughChoices = NYC_BOROUGHS.map(borough => ({ id: borough.fips, label: borough.name }));
const layers = {
  finance: { label: 'Islamic finance programs', description: 'Choose a borough to see programs documented by their organizers. Shaded boroughs have a record in this guide. A dash means coverage is still open.' },
  households: { label: 'Household context', description: 'Shading and map labels show estimated median household income in 2025 dollars. Select a borough for broadband access and survey margins of error.' },
  counseling: { label: 'Financial counseling', description: 'Select a borough for one verified free financial counseling location and its provider links.' },
  schools: { label: 'Halal school meals', description: 'One verified NYC Public Schools menu listing per borough. Select a marker to see the school and its menu.' },
  restaurants: { label: 'Restaurant establishments', description: 'Borough color shows the 2025 annual average count in NAICS 7225. Deeper color represents a higher count.' },
  population: { label: 'Borough population', description: 'Borough color shows the July 2025 all-age population estimate. Deeper color represents more residents.' },
} as const;
type Layer = keyof typeof layers;

function programsFor(fips: NYCBoroughFips) {
  return atlas.financeEvents.filter(event => event.boroughFips === fips);
}

function mapValue(row: typeof atlas.activity[number], layer: Layer): number | null {
  if (layer === 'finance') return programsFor(row.borough.fips).length || null;
  if (layer === 'households') return row.households.medianIncome.estimate;
  if (layer === 'population') return row.borough.population;
  return layer === 'restaurants' ? row.restaurants : null;
}

function place(position: readonly [number, number]): CSSProperties {
  return { left: `${position[0] / 5.4}%`, top: `${position[1] / 4.6}%` };
}

function BoroughAtlas() {
  const [selected, setSelected] = useState<NYCBoroughFips>('36061');
  const [layer, setLayer] = useState<Layer>('finance');
  const [activeEvent, setActiveEvent] = useState<NYCFinanceEvent['id'] | null>(null);
  const [voiceMessage, setVoiceMessage] = useState('');
  const profileHeading = useRef<HTMLHeadingElement>(null);
  const station = atlas.activity.find(row => row.borough.fips === selected)!;
  const financeEvents = programsFor(selected);
  const maximum = Math.max(...atlas.activity.map(row => mapValue(row, layer) ?? 0), 1);
  const showsMapValue = layer !== 'schools' && layer !== 'counseling';

  function chooseBorough(fips: NYCBoroughFips) {
    setSelected(fips);
    setActiveEvent(null);
    setVoiceMessage('');
  }

  function chooseSpokenBorough(answer: string) {
    const result = resolveSpokenChoice(answer.replace(/\bborough\b/gi, ''), boroughChoices);
    const borough = result.certain && NYC_BOROUGHS.find(item => item.fips === result.choices[0]?.id);
    if (borough) chooseBorough(borough.fips);
    else if (result.choices.length > 1) setVoiceMessage('Choose one borough: ' + result.choices.map(item => item.label).join(' or ') + '.');
    else setVoiceMessage('Choose a borough from the map or say its name again.');
  }

  return <>
    <header className="nyc-heading">
      <div><h1>Muslim markets in New York</h1><p>{atlas.religion.cityFinding} <a className="nyc-demographics-link" href={NYC_SOURCES.prriMap.url} target="_blank" rel="noopener noreferrer">See PRRI’s map for all five boroughs</a>.</p></div>
      <Download file="flow-nyc-muslim-markets.txt" content={formatNYCAtlasBrief} />
    </header>
    <section className="nyc-investing-intro">
      <div>
        <h2>Research Islamic investing</h2>
        <p>Explore investment products, provider checks and New York’s public Islamic finance programs.</p>
      </div>
      <a href="#/nyc/investing" className="nyc-button nyc-primary">Open the investing guide<ArrowRight size={17} aria-hidden="true" /></a>
    </section>
    <div className="nyc-atlas-layout">
      <section className="nyc-atlas-map" aria-label="Borough map">
        <div className="nyc-map-tools" role="group" aria-label="Map layer">
          {(Object.entries(layers) as [Layer, typeof layers[Layer]][]).map(([key, item]) =>
            <button key={key} type="button" className="nyc-button" aria-pressed={layer === key} onClick={() => setLayer(key)}>{item.label}</button>,
          )}
        </div>
        <p className="nyc-map-note">{layers[layer].description}</p>
        <div className="nyc-map-canvas">
          <svg viewBox={NYC_MAP_VIEWBOX} role="img" aria-label="Land boundaries for the five New York City boroughs">
            {atlas.activity.map(row => {
              const value = mapValue(row, layer) ?? 0;
              const shade = layer === 'finance' && value > 0 ? 2 : Math.ceil(value / maximum * 4);
              return <path key={row.borough.fips} d={NYC_MAP_BOROUGHS[row.borough.fips].path} fillRule="evenodd" data-selected={row.borough.fips === selected} data-shade={shade} />;
            })}
          </svg>
          {atlas.activity.map(row => {
            const fips = row.borough.fips;
            const label = row.borough.name;
            const value = mapValue(row, layer);
            return <div key={fips}>
              <button className="nyc-map-label" type="button" style={place(NYC_MAP_BOROUGHS[fips].label)} aria-pressed={selected === fips} onClick={() => chooseBorough(fips)}>
                {label}{showsMapValue && <small>{layer === 'finance' ? (value ? `${value} listed` : '—') : numeric(value, layer === 'households' ? compactUsd : compactNumber)}</small>}
              </button>
              {layer === 'schools' && <button className="nyc-map-point" type="button" style={place(NYC_MAP_SCHOOLS[row.school.id])}
                aria-label={`${row.school.name}, halal school meal example in ${label}`} aria-pressed={selected === fips} onClick={() => chooseBorough(fips)}>
                <MapPin size={19} aria-hidden="true" />
              </button>}
            </div>;
          })}
          {layer === 'finance' && atlas.financeEvents.map(event => event.pin && <button key={event.id} className="nyc-map-point" type="button"
            style={place(NYC_MAP_FINANCE_VENUES[event.pin])} aria-label={`${event.title}, ${event.date}`} aria-pressed={activeEvent === event.id}
            onClick={() => { setSelected(event.boroughFips); setActiveEvent(event.id); }}>
            <Landmark size={19} aria-hidden="true" />
          </button>)}
        </div>
        <div className="nyc-map-foot">
          {sourceLink(NYC_SOURCES.boundaries)}
          <SpeakAnswer onAnswer={chooseSpokenBorough} label="Speak a borough" maxLength={80} />
          <button type="button" className="nyc-button nyc-jump-profile" onClick={() => profileHeading.current?.focus()}>Read {station.borough.name} details</button>
        </div>
        {voiceMessage && <p role="status" className="nyc-message">{voiceMessage}</p>}
      </section>
      <section className="nyc-borough-profile" aria-live="polite" aria-label="Selected borough details">
        <div>
          <span className="nyc-meta">{station.borough.county}</span>
          <h2 tabIndex={-1} ref={profileHeading}>{station.borough.name}</h2>
        </div>
        {layer === 'finance' ? <>
          <div className="nyc-school-note">
            <h3>Documented Islamic finance programs</h3>
            {financeEvents.length === 0 && <p>We’re still looking for a published program here. Local interest remains an open question.</p>}
            <ul className="nyc-event-list">{financeEvents.map(event => <li key={event.id} data-active={activeEvent === event.id}>
              <h4>{event.title}</h4>
              <p>{event.date} · {event.evidenceType}</p>
              <p>{event.venue}</p>
              <p>{event.scope}</p>
              {sourceLink(event.source)}
            </li>)}</ul>
          </div>
          <details className="nyc-employer-context">
            <summary>Local finance employers</summary>
            <p className="nyc-subtle">Finance and Insurance · NAICS 52 · All covered private employers · {NYC_QCEW_PERIOD}</p>
            <dl>
              <div><dt>Establishments</dt><dd>{numeric(station.finance.establishments)}</dd></div>
              <div><dt>Jobs</dt><dd>{numeric(station.finance.jobs)}</dd></div>
              <div><dt>Total annual wages · USD</dt><dd>{numeric(station.finance.annualWages, usd)}</dd></div>
            </dl>
          </details>
        </> : layer === 'counseling' ? <div className="nyc-school-note">
          <h3>Free financial counseling</h3>
          <p>{NYC_COUNSELING_SCOPE}</p>
          <ul className="nyc-event-list">
            <li>
              <h4>{station.counseling.venue}</h4>
              <p>{station.counseling.address}</p>
              <p>{station.counseling.offering}</p>
              {station.counseling.sources.map(sourceLink)}
            </li>
          </ul>
          <p className="nyc-subtle">Listings checked {NYC_CHECKED_ON}.</p>
          {sourceLink(NYC_SOURCES.counseling)}
        </div> : layer === 'households' ? <>
          <h3 className="nyc-profile-title">Household income and broadband</h3>
          <p className="nyc-subtle">{NYC_HOUSEHOLD_PERIOD} · 90% margins of error</p>
          <dl className="nyc-household-profile">
            <div><dt>Median household income · 2025 USD</dt><dd><Estimate value={station.households.medianIncome} formatter={usd} /></dd></div>
            <div><dt>Households with broadband · approximate margin</dt><dd><BroadbandShare row={station.households} /></dd></div>
            <div><dt>Households with broadband · count</dt><dd><Estimate value={station.households.broadbandHouseholds} /></dd></div>
            <div><dt>All households · count</dt><dd><Estimate value={station.households.totalHouseholds} /></dd></div>
          </dl>
        </> : <>
          <dl>
            <div><dt>Residents · July 2025</dt><dd>{numeric(station.borough.population)}</dd></div>
            <div><dt>Restaurant establishments · 2025</dt><dd>{numeric(station.restaurants)}</dd></div>
            <div><dt>Special food services · 2025</dt><dd>{numeric(station.cateringGroup)}</dd></div>
            <div><dt>Grocery and convenience · 2025</dt><dd>{numeric(station.grocery)}</dd></div>
          </dl>
          <div className="nyc-school-note">
            <h3>Verified halal school menus</h3>
            <p>{station.school.name} · {station.school.address}</p>
            <a href={station.school.url} target="_blank" rel="noopener noreferrer">See the school’s meal options<ExternalLink size={13} aria-hidden="true" /></a>
          </div>
        </>}
      </section>
    </div>
    <h3 className="nyc-section-title">Compare the five boroughs</h3>
    {layer === 'households' ? <>
      <HouseholdTable rows={atlas.activity.map(row => row.households)} selected={selected} onChoose={chooseBorough} />
      <HouseholdNotes />
    </> : <div className="nyc-table-wrap" tabIndex={0} role="region" aria-label="Compare the NYC boroughs">
      <table>
        <caption>{layer === 'finance' ? 'Published examples in this guide. Attendance and willingness to pay for an investing app require separate evidence.'
          : layer === 'counseling' ? 'General community services · One example per borough'
          : `Population on ${NYC_POPULATION_PERIOD} · Food sector establishments in ${NYC_QCEW_PERIOD}`}</caption>
        <thead><tr><th scope="col">Borough</th>{layer === 'finance' ? <>
          <th scope="col">Programs listed</th>
        </> : layer === 'counseling' ? <>
          <th scope="col">Provider or host site</th><th scope="col">Published address</th>
        </> : <>
          <th scope="col">Residents</th><th scope="col">Restaurants</th><th scope="col">Special food services</th><th scope="col">Grocery and convenience</th>
        </>}</tr></thead>
        <tbody>{atlas.activity.map(row => <tr key={row.borough.id}>
          <th scope="row"><button className="nyc-table-select" type="button" aria-pressed={selected === row.borough.fips} onClick={() => chooseBorough(row.borough.fips)}>{row.borough.name}</button></th>
          {layer === 'finance' ? <>
            <td>{programsFor(row.borough.fips).length || 'Awaiting evidence'}</td>
          </> : layer === 'counseling' ? <>
            <td>{row.counseling.venue}</td><td>{row.counseling.address}</td>
          </> : <>
            <td>{numeric(row.borough.population)}</td><td>{numeric(row.restaurants)}</td><td>{numeric(row.cateringGroup)}</td><td>{numeric(row.grocery)}</td>
          </>}
        </tr>)}</tbody>
      </table>
    </div>}
    <section className="nyc-affiliation">
      <h3>{atlas.religion.title}</h3>
      <p>{atlas.religion.methodology}</p>
      <p>{atlas.religion.reuse}</p>
      <a className="nyc-button" href={NYC_SOURCES.prri.url} target="_blank" rel="noopener noreferrer">See PRRI’s borough estimates<ExternalLink size={15} aria-hidden="true" /></a>
      <p>{atlas.religion.comparison}</p>
      <small>{atlas.religion.pewDisclaimer}</small>
      <p>{atlas.religion.congregations}</p>
      <ul className="nyc-inline-sources">{atlas.religion.sources.slice(1).map(source => <li key={source.id}>{sourceLink(source)}</li>)}</ul>
    </section>
    <h3 className="nyc-section-title">Market evidence to verify</h3>
    <div className="nyc-checks nyc-opportunities">
      {atlas.opportunities.map(item => <section className="nyc-note" key={item.title}>
        <h4>{item.title}</h4><p>{item.body}</p>
        <ul className="nyc-inline-sources">{item.sources.map(key => <li key={key}>{sourceLink(NYC_SOURCES[key])}</li>)}</ul>
      </section>)}
    </div>
    <div className="nyc-atlas-actions">
      <a className="nyc-button" href="#/nyc/industries/52">Read the finance sector brief<ArrowRight size={17} aria-hidden="true" /></a>
      <a className="nyc-button" href="#/entry/new-york?industry=72">Plan a food-service launch<ArrowRight size={17} aria-hidden="true" /></a>
      <a className="nyc-button" href="#/nyc/industries/72">Research food services<ArrowRight size={17} aria-hidden="true" /></a>
    </div>
    <Sources sources={atlas.sources} limitations={atlas.limitations} />
  </>;
}

export default function NYCResearch({ view, initialSector }: Props) {
  const [localView, setLocalView] = useState<NYCResearchView>('sectors');
  const activeView = view ?? localView;
  return <section className="nyc-research" aria-label="New York City research">
    <div className="nyc-container">
      <nav className="nyc-nav" aria-label="New York City research">
        <a href="#/entry/new-york"><ArrowLeft size={15} aria-hidden="true" /> New York action plan</a>
        {view ? <>
          <a href="#/nyc/industries" aria-current={activeView === 'sectors' ? 'page' : undefined}>NYC industries</a>
          <a href="#/nyc/muslim-markets" aria-current={activeView === 'boroughs' ? 'page' : undefined}>Muslim markets in New York</a>
        </> : <>
          <button type="button" aria-pressed={activeView === 'sectors'} onClick={() => setLocalView('sectors')}>NYC industries</button>
          <button type="button" aria-pressed={activeView === 'boroughs'} onClick={() => setLocalView('boroughs')}>Muslim markets in New York</button>
        </>}
      </nav>
      {activeView === 'sectors' ? <Industries initialSector={initialSector} useRoutes={view === 'sectors'} /> : <BoroughAtlas />}
    </div>
  </section>;
}
