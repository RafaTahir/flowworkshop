import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, BarChart3, ExternalLink, FileSpreadsheet, Landmark, Map as MapIcon, MapPin } from 'lucide-react';
import { getNycResearchMetadata } from '../../lib/nycResearchMetadata';
import { comparisonStartHref } from '../comparison/comparisonRoute';
import { atlasDownload, atlasLayerLabels, atlasWorkbookFile, boroughNoteDownload } from './atlasDownloads';
import SpeakAnswer from '../voice/SpeakAnswer';
import { buyerBriefPath } from '../resources/procurement';
import { screeningPilotPath } from '../pilot/screeningPilotRoute';
import { industryVoiceChoice } from './industryVoice';
import { industryExcelFile, industryPdfFile } from './industryDownloads';
import { NYC_NES_METHOD_SOURCES } from './nonemployer';
import { boroughInvestingPlanPath, boroughInvestingPlansFragment } from '../entry/boroughInvestingRoute';
import { atlasPath, defaultAtlasSelection, type AtlasLayer, type AtlasSelection } from './boroughAtlasRoute';
import { resolveAtlasSpeech } from './boroughAtlasSpeech';
import { boroughLayerNote, formatBoroughBrief } from './boroughBrief';
import { affiliationComparison } from './boroughAffiliation';
import { summerHalalMealCount, summerHalalMeals, summerHalalMealsFragment } from './summerHalalMeals';
import {
  industryMeasurePath, industryMeasures, NYC_SECTOR_NAMES,
  type IndustryMeasure, type NYCSectorCode,
} from './sectorNames';
import { businessDynamicsReading } from './businessDynamicsReading';
import { jobsTrendCurrentLabel, jobsTrendHeading, jobsTrendPriorLabel, jobsTrendReading } from './jobsTrend';
import {
  NYC_BOROUGHS, NYC_CELLULAR_ONLY_LABEL, NYC_CELLULAR_ONLY_NOTE, NYC_CHECKED_ON, NYC_COUNSELING_SCOPE, NYC_HOUSEHOLD_NOTE, NYC_HOUSEHOLD_PERIOD,
  NYC_NES_NOISE, NYC_NES_NOTES, NYC_NES_SOURCE, NYC_NES_YEAR, NYC_POPULATION_PERIOD, NYC_QCEW_PERIOD, NYC_SECTORS, NYC_SOURCES,
  financeEventSources, formatNYCAtlasBrief, getNYCAtlasBrief, getNYCSectorBrief,
  type NYCBoroughFips, type NYCFinanceEvent, type NYCHouseholdRow, type NYCResearchView, type NYCSectorBrief, type NYCSource,
} from './index';
import { NYC_MAP_BOROUGHS, NYC_MAP_FINANCE_VENUES, NYC_MAP_SCHOOLS, NYC_MAP_VIEWBOX } from './mapGeometry';
import '../voice/answers.css';
import './nyc.css';

export type { NYCResearchView } from './index';

type Props = {
  view?: NYCResearchView;
  initialSector?: string;
  industryMeasure?: IndustryMeasure;
  atlasSelection?: AtlasSelection;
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

function AtlasDownload({ file, content, label, textLabel, topic }: {
  file: { path: string; filename: string }; content: () => string; label: string; textLabel: string; topic?: string;
}) {
  const [reading, setReading] = useState(false);
  return <div className="nyc-download">
    {topic && <p className="nyc-subtle">{topic} · PDF with sources</p>}
    <a className="nyc-button" href={file.path.replace(/\.txt$/, '.pdf')} download={file.filename.replace(/\.txt$/, '.pdf')}><ArrowDownToLine size={17} aria-hidden="true" /> {label} (PDF)</a>
    <details className="nyc-read-brief" onToggle={event => setReading(event.currentTarget.open)}>
      <summary>Read or copy text<span className="sr-only"> · {textLabel}</span></summary>
      {reading && <textarea className="nyc-brief-text" aria-label={textLabel} readOnly rows={8} value={content()}
        onFocus={event => event.currentTarget.select()} />}
    </details>
  </div>;
}

// Each column shares a zero and a scale across the five boroughs. Keep observed
// zeros on the axis and leave unavailable cells unmarked.
function activityBars(values: readonly (number | null)[]) {
  const observations = values.filter((value): value is number => value !== null);
  const min = Math.min(0, ...observations);
  const scale = Math.max(0, ...observations) - min || 1;
  const zero = -min / scale * 100;
  return (index: number) => {
    const value = values[index];
    if (value === null) return null;
    const width = Math.abs(value) / scale * 100;
    return <span aria-hidden="true" className="nyc-activity-bar" data-direction={value < 0 ? 'loss' : value > 0 ? 'gain' : 'zero'}
      style={{ '--bar-zero': zero + '%', '--bar-left': (value < 0 ? zero - width : zero) + '%', '--bar-width': width + '%' } as CSSProperties}/>;
  };
}

function IndustryTable({ brief }: { brief: NYCSectorBrief }) {
  const bar = activityBars(brief.rows.map(r => r.establishments));
  return <div className="nyc-table-wrap nyc-payroll-table" tabIndex={0} role="region" aria-label="Borough industry table">
    <table role="table">
      <caption>{brief.cohort} · {NYC_QCEW_PERIOD} · Wages in USD</caption>
      <thead role="rowgroup"><tr role="row"><th scope="col">Borough</th><th scope="col">Locations</th><th scope="col">Jobs</th><th scope="col">Annual wages</th></tr></thead>
      <tbody role="rowgroup">{brief.rows.map((row, i) => <tr role="row" key={row.borough.id}>
        <th scope="row"><a href={row.url} target="_blank" rel="noopener noreferrer" aria-label={`BLS annual data for ${row.borough.name}`}>{row.borough.name}</a></th>
        <td>{row.establishments === null ? 'No row' : numeric(row.establishments)}{bar(i)}</td>
        <td>{row.jobs === null && row.status === 'partly withheld' ? 'Withheld' : numeric(row.jobs)}</td>
        <td>{row.annualWages === null && row.status === 'partly withheld' ? 'Withheld' : numeric(row.annualWages, usd)}</td>
      </tr>)}</tbody>
      <tfoot role="rowgroup"><tr role="row"><th scope="row">Five boroughs</th><td>{numeric(brief.totals.establishments)}</td><td>{numeric(brief.totals.jobs)}</td><td>{numeric(brief.totals.annualWages, usd)}</td></tr></tfoot>
    </table>
  </div>;
}

function EmployerOpenings({ brief }: { brief: NYCSectorBrief }) {
  const data = brief.businessDynamics;
  const { summary, rows, totals } = businessDynamicsReading(data);
  const bar = activityBars(data.rows.flatMap(row => [row.openings, row.closings]));
  return <>
    <p className="nyc-dynamics-summary">{summary}</p>
    {rows.length > 0 && <>
      <div className="nyc-table-wrap nyc-dynamics-table" role="region" aria-label="Employer openings and closings by borough">
        <table>
          <caption>U.S. Census Bureau · {data.period} · Employer locations</caption>
          <thead><tr><th scope="col">Borough</th><th scope="col">Openings</th><th scope="col">Closings</th></tr></thead>
          <tbody>{rows.map((row, i) => <tr key={row.borough}><th scope="row">{row.borough}</th>
            <td>{row.openings}{bar(i * 2)}</td><td>{row.closings}{bar(i * 2 + 1)}</td>
          </tr>)}</tbody>
          <tfoot><tr><th scope="row">Five-borough sum</th><td>{totals.openings}</td><td>{totals.closings}</td></tr></tfoot>
        </table>
      </div>
      <p className="nyc-subtle">{data.scope}</p>
      {data.notes.map(note => <p key={note} className="nyc-subtle">{note}</p>)}
    </>}
    <ul className="nyc-inline-sources">{data.sources.map(source => <li key={source.id}>{sourceLink(source)}</li>)}</ul>
  </>;
}

function PayrollJobsTrend({ brief }: { brief: NYCSectorBrief }) {
  const { summary, scope, note, rows, totals } = jobsTrendReading(brief.jobsTrend);
  const bar = activityBars(brief.jobsTrend.rows.map(({ current, prior }) =>
    typeof current === 'number' && typeof prior === 'number' ? current - prior : null));
  return <>
    <p className="nyc-dynamics-summary">{summary}</p>
    <div className="nyc-table-wrap nyc-jobs-table" role="region" aria-label={jobsTrendHeading + ' by borough'}>
      <table role="table">
        <caption>U.S. Bureau of Labor Statistics · {scope}</caption>
        <thead role="rowgroup"><tr role="row">
          <th scope="col">Borough</th><th scope="col">{jobsTrendPriorLabel}</th><th scope="col">{jobsTrendCurrentLabel}</th><th scope="col">Change</th>
        </tr></thead>
        <tbody role="rowgroup">{rows.map((row, i) => <tr role="row" key={row.borough}>
          <th scope="row">{row.borough}</th><td>{row.prior}</td><td>{row.current}</td><td>{row.change}{bar(i)}</td>
        </tr>)}</tbody>
        <tfoot role="rowgroup"><tr role="row">
          <th scope="row">Five-borough sum</th><td>{totals.prior}</td><td>{totals.current}</td><td>{totals.change}</td>
        </tr></tfoot>
      </table>
    </div>
    <p className="nyc-subtle">{note}</p>
    <details className="nyc-sources">
      <summary>Sources for the jobs comparison</summary>
      <ul className="nyc-source-list" aria-label="Release and methods">
        {brief.jobsTrend.sources.filter(source => source.use === 'Reference').map(source => <li key={source.id}>{sourceLink(source)}</li>)}
      </ul>
      <p>For Brooklyn, use the Kings County files. Manhattan is New York County and Staten Island is Richmond County.</p>
      <ul className="nyc-source-list" aria-label="County data files">
        {brief.jobsTrend.sources.filter(source => source.use === 'Data').map(source => <li key={source.id}>{sourceLink(source)}</li>)}
      </ul>
    </details>
  </>;
}

function IndustryCompetition({ brief, measure, onChoose }: {
  brief: NYCSectorBrief; measure: IndustryMeasure; onChoose: (choice: IndustryMeasure) => void;
}) {
  const workbook = industryExcelFile(brief, measure);
  return <div className="nyc-borough-table">
    <div className="nyc-industry-table-heading">
      <h3>Business activity by borough</h3>
      {workbook && <a href={workbook.url} download={workbook.download}
        aria-label={'Download Excel · ' + industryMeasures[measure] + ' · ' + brief.title}>
        <FileSpreadsheet size={17} aria-hidden="true"/>Download Excel
      </a>}
    </div>
    <div className="nyc-table-modes" role="group" aria-label="Business activity measures">
      {(Object.keys(industryMeasures) as IndustryMeasure[]).map(choice => <button type="button" key={choice}
        className="nyc-button" value={choice} aria-pressed={choice === measure} onClick={() => onChoose(choice)}>{industryMeasures[choice]}</button>)}
    </div>
    {measure === 'employers' && <IndustryTable brief={brief}/>}
    {measure === 'jobsTrend' && <PayrollJobsTrend brief={brief}/>}
    {measure === 'nonemployers' && <NonemployerTable brief={brief}/>}
    {measure === 'openings' && <EmployerOpenings brief={brief}/>}
  </div>;
}

function NonemployerTable({ brief: { nonemployer } }: { brief: NYCSectorBrief }) {
  const outsideScope = nonemployer.rows.every(row => row.status === 'outside scope');
  const bar = activityBars(nonemployer.rows.map(row => row.status === 'published' ? row.establishments : null));
  return <>
    <h4>{industryMeasures.nonemployers}</h4>
    {!outsideScope && <p>These figures count businesses, including those run by self-employed owners. Annual receipts are the revenue they took in before expenses.</p>}
    {!outsideScope && <div className="nyc-table-wrap nyc-nes-table" tabIndex={0} role="region" aria-label="Borough nonemployer table">
      <table>
        <caption>{NYC_NES_YEAR} U.S. Census Bureau · Receipts in U.S. dollars</caption>
        <thead><tr><th scope="col">Borough</th><th scope="col">Businesses</th><th scope="col">Annual receipts</th></tr></thead>
        <tbody>{nonemployer.rows.map((row, i) => <tr key={row.countyFips}>
          <th scope="row">{NYC_BOROUGHS.find(borough => borough.fips === row.countyFips)?.name}</th>
          {row.status === 'published' ? <>
            <td>{numeric(row.establishments)}{bar(i)}</td><td>{numeric(row.annualReceiptsUsd, usd)}
              <small>{NYC_NES_NOISE[row.receiptsNoise]}</small></td>
          </> : <td colSpan={2}>No published row</td>}
        </tr>)}</tbody>
        <tfoot><tr><th scope="row">Five-borough sum</th>
          <td>{numeric(nonemployer.totals.establishments)}</td><td>{numeric(nonemployer.totals.annualReceiptsUsd, usd)}</td>
        </tr></tfoot>
      </table>
    </div>}
    {!outsideScope && <p className="nyc-subtle">Census adjusts receipts to protect business privacy. The noise level under each borough’s receipts gives the size of that adjustment.</p>}
    {nonemployer.scope && <p className="nyc-subtle">{nonemployer.scope}</p>}
    {nonemployer.rows.some(row => row.status === 'not published') && <p className="nyc-subtle">{NYC_NES_NOTES[3]} The five-borough sum requires all five county values.</p>}
    <details className="nyc-sources">
      <summary>Census sources and coverage</summary>
      {!outsideScope && <><p>{NYC_NES_NOTES[0]}</p><p>{NYC_NES_NOTES[1]}</p></>}
      <ul className="nyc-source-list">{[NYC_NES_SOURCE, ...NYC_NES_METHOD_SOURCES].map(source => <li key={source.id}>{sourceLink(source)}</li>)}</ul>
    </details>
  </>;
}

function HouseholdShare({ value }: { value: NYCHouseholdRow['broadbandPercent'] }) {
  return <>{value.estimate.toFixed(1)}% <small>±{value.marginOfError.toFixed(1)} percentage points</small></>;
}

function Estimate({ value, formatter = wholeNumber }: { value: NYCHouseholdRow['medianIncome']; formatter?: Intl.NumberFormat }) {
  return <>{formatter.format(value.estimate)} <small>±{formatter.format(value.marginOfError)}</small></>;
}

function CellularOnlyAccess({ rows }: { rows: readonly NYCHouseholdRow[] }) {
  const compare = rows.length > 1;
  return <details className="nyc-employer-context">
    <summary>{compare ? 'Compare cellular-only internet subscriptions' : NYC_CELLULAR_ONLY_LABEL}</summary>
    <p className="nyc-subtle">{NYC_CELLULAR_ONLY_NOTE}</p>
    <p className="nyc-subtle">{NYC_HOUSEHOLD_PERIOD} · 90% margins of error · percentage margins are approximate</p>
    <ul>{rows.map(row => <li key={row.geoid}>
      {compare && <><strong>{row.borough.name}</strong> · </>}
      <HouseholdShare value={row.cellularOnlyPercent} /><br />
      <Estimate value={row.cellularOnlyHouseholds} /> of <Estimate value={row.totalHouseholds} /> households
    </li>)}</ul>
    {sourceLink(NYC_SOURCES.acsSubscriptionDefinitions)}
  </details>;
}

function HouseholdTable({ rows, selected, onChoose }: {
  rows: readonly NYCHouseholdRow[];
  selected?: NYCBoroughFips;
  onChoose?: (fips: NYCBoroughFips) => void;
}) {
  return <>
    <div className="nyc-table-wrap nyc-household-table" tabIndex={0} role="region" aria-label={onChoose ? 'Compare the NYC boroughs' : 'Borough household estimates'}>
      <table>
        <caption>U.S. Census Bureau · {NYC_HOUSEHOLD_PERIOD} · 90% margins of error</caption>
        <thead><tr>
          <th scope="col">Borough</th><th scope="col">Median household income<small>2025 inflation-adjusted USD</small></th>
          <th scope="col">Broadband share<small>Approximate margin of error</small></th>
          <th scope="col">Households with broadband<small>of all households</small></th>
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.geoid}>
          <th scope="row">{onChoose ? <button className="nyc-table-select" type="button" aria-pressed={selected === row.borough.fips} onClick={() => onChoose(row.borough.fips)}>{row.borough.name}</button> : row.borough.name}</th>
          <td data-label="Median income · 2025 USD"><Estimate value={row.medianIncome} formatter={usd} /></td>
          <td data-label="Broadband share · approximate margin"><HouseholdShare value={row.broadbandPercent} /></td>
          <td data-label="Households with broadband"><Estimate value={row.broadbandHouseholds} /><span>of <Estimate value={row.totalHouseholds} /></span></td>
        </tr>)}</tbody>
      </table>
    </div>
    <CellularOnlyAccess rows={rows} />
  </>;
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

const industryDirectory = getNycResearchMetadata('/nyc/industries')!;

function industryResearchPath(sector: NYCSectorCode | undefined, measure: IndustryMeasure) {
  const path = sector ? industryDirectory.path + '/' + sector : industryDirectory.path;
  return industryMeasurePath(path, measure);
}

function directoryMeasureHint(measure: IndustryMeasure) {
  return 'Choose an industry to see ' + industryMeasures[measure].toLowerCase() + '.';
}

function Industries({ initialSector, useRoutes, routeMeasure }: { initialSector?: string; useRoutes: boolean; routeMeasure: IndustryMeasure }) {
  const [localCode, setLocalCode] = useState(initialSector ?? '72');
  const [localMeasure, setLocalMeasure] = useState<IndustryMeasure>('employers');
  const measure = useRoutes ? routeMeasure : localMeasure;
  const [voiceFeedback, setVoiceFeedback] = useState<{ path: string; message: string } | null>(null);
  const selectedCode = useRoutes ? initialSector : localCode;
  const brief = (selectedCode ? getNYCSectorBrief(selectedCode) : undefined)
    ?? (useRoutes ? undefined : getNYCSectorBrief('72'));
  const activeCode = brief?.code;
  const activePath = industryResearchPath(activeCode, measure);
  const voiceMessage = voiceFeedback?.path === activePath ? voiceFeedback.message : '';
  const measurementPanel = useRef<HTMLElement>(null);
  const voiceFocus = useRef<IndustryMeasure | null>(null);
  const sectorHeading = useRef<HTMLHeadingElement>(null);
  const wasDirectory = useRef(!activeCode);

  useEffect(() => {
    const openedFromDirectory = wasDirectory.current && activeCode;
    wasDirectory.current = !activeCode;
    if (voiceFocus.current === measure) {
      measurementPanel.current?.querySelector<HTMLButtonElement>(`button[value="${measure}"]`)?.focus();
      voiceFocus.current = null;
    } else if (openedFromDirectory) sectorHeading.current?.focus();
  }, [measure, activeCode]);

  function choose(code: NYCSectorCode, nextMeasure: IndustryMeasure) {
    setVoiceFeedback(null);
    if (code === activeCode && nextMeasure === measure) return;
    if (useRoutes) window.location.hash = industryResearchPath(code, nextMeasure);
    else { setLocalCode(code); setLocalMeasure(nextMeasure); }
  }

  function chooseSpoken(answer: string) {
    const choice = industryVoiceChoice(answer);
    if (!choice) {
      setVoiceFeedback({ path: activePath, message: 'Say one industry or measure, or combine them like “change in jobs for finance”.' });
      return;
    }
    const code = choice.sector ?? activeCode;
    const nextMeasure = choice.measure ?? measure;
    const path = industryResearchPath(code, nextMeasure);
    if (!code) {
      if (activePath !== path) window.location.hash = path;
      setVoiceFeedback({ path, message: directoryMeasureHint(nextMeasure) });
      return;
    }
    if (choice.measure) {
      if (measure === nextMeasure && code === activeCode) {
        measurementPanel.current?.querySelector<HTMLButtonElement>(`button[value="${nextMeasure}"]`)?.focus();
      } else voiceFocus.current = nextMeasure;
    }
    choose(code, nextMeasure);
    setVoiceFeedback({ path, message: 'Showing ' + industryMeasures[nextMeasure] + ' for ' + NYC_SECTOR_NAMES[code] + '.' });
  }

  const speakIndustry = <SpeakAnswer onAnswer={chooseSpoken} label="Speak an industry or measure" maxLength={150} />;
  if (!brief) {
    const hint = voiceMessage || (measure !== 'employers' ? directoryMeasureHint(measure) : '');
    return <>
      <header className="nyc-heading">
        <div><h1>{industryDirectory.heading}</h1><p>{industryDirectory.description}</p></div>
        <a className="nyc-button" href={buyerBriefPath}>Explore City buyers</a>
      </header>
      <div className="nyc-sector-picker">
        {speakIndustry}
        {hint && <p role="status" className="nyc-message">{hint}</p>}
      </div>
      <nav className="nyc-industry-tiles nyc-directory-tiles" aria-label="Choose an industry">
        {NYC_SECTORS.map(({ code, title, example }) => <a key={code} href={industryResearchPath(code, measure)}
          aria-label={title} aria-describedby={`nyc-directory-${code}-example`}>
          <small>NAICS {code}</small>
          <strong>{title}</strong>
          <span id={`nyc-directory-${code}-example`}>{example}</span>
        </a>)}
      </nav>
    </>;
  }

  const pdf = industryPdfFile(brief.code);
  const sections = [
    ['Demand', brief.demand],
    ['Competition', brief.competition],
    ['Regulation', brief.regulation],
    ['Customers and buyers', brief.audience],
  ] as const;

  return <>
    <header className="nyc-heading">
      <div><h1>NYC industries</h1><p>Compare the five boroughs across all 20 NAICS sectors. Use local evidence to test a business model and build your entry plan.</p></div>
      <a className="nyc-button" href={pdf.url} download={pdf.download}>
        <ArrowDownToLine size={17} aria-hidden="true"/> {pdf.title}
      </a>
    </header>
    <div className="nyc-sector-picker">
      <details>
        <summary>Choose an industry</summary>
        <div className="nyc-industry-tiles" role="group" aria-label="Industry sector">
          {NYC_SECTORS.map(item => <button key={item.code} type="button" aria-pressed={brief.code === item.code} onClick={() => choose(item.code, measure)}>
            <small>NAICS {item.code}</small>
            <span>{item.title}</span>
          </button>)}
        </div>
      </details>
      {speakIndustry}
      {voiceMessage && <p role="status" className="nyc-message">{voiceMessage}</p>}
    </div>
    <section className="nyc-sector-summary" aria-label="Selected industry">
      <div>
        <span className="nyc-meta">NAICS {brief.code} · {brief.example}</span>
        <h2 tabIndex={-1} ref={sectorHeading}>{brief.title}</h2>
        <p>{brief.marketReading}</p>
      </div>
      <div className="nyc-sector-actions">
        <a className="nyc-button nyc-primary" href={`/#/entry/new-york?industry=${brief.code}`}>Build an entry plan<ArrowRight size={17} aria-hidden="true" /></a>
        <a className="nyc-button" href={'/' + comparisonStartHref(brief.code)}>Compare two industries</a>
        <a className="nyc-button" href={buyerBriefPath}>Explore City buyers</a>
      </div>
    </section>
    <section ref={measurementPanel} className="nyc-evidence" aria-label="Industry measurements">
      <IndustryCompetition brief={brief} measure={measure} onChoose={next => { if (next !== measure) choose(brief.code, next); }}/>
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
        {label === 'Competition' && <div className="mt-4">
          <h5 className="font-semibold">{brief.certifiedSuppliers.title}</h5>
          <p>{brief.certifiedSuppliers.coverage} {brief.certifiedSuppliers.scope}</p>
          <ul className="nyc-inline-sources">
            <li><a href={brief.certifiedSuppliers.example.url} target="_blank" rel="noopener noreferrer">
              {brief.certifiedSuppliers.example.title}<ExternalLink size={13} aria-hidden="true" />
            </a></li>
            <li>{sourceLink(brief.certifiedSuppliers.directory)}</li>
          </ul>
          <p>{brief.certifiedSuppliers.instructions} {brief.certifiedSuppliers.limit}</p>
        </div>}
      </section>)}
    </div>
    <section className="nyc-pilot">
      <h3>First pilot</h3>
      <p>{brief.pilot}</p>
      <a className="nyc-button" href={`/#/entry/new-york?industry=${brief.code}`}>Build an entry plan<ArrowRight size={17} aria-hidden="true" /></a>
    </section>
    <Sources sources={brief.sources} limitations={brief.limitations} />
  </>;
}

const atlas = getNYCAtlasBrief();
const layers = {
  finance: { label: atlasLayerLabels.finance, description: 'Choose a borough to see programs documented by their organizers. Shaded boroughs have a record in this guide. A dash means coverage is still open.' },
  affiliation: { label: atlasLayerLabels.affiliation, description: 'PRRI estimated that 3% of NYC adults identified as Muslim in 2023. Each borough label shows whether its estimate was above or below the city figure.' },
  households: { label: atlasLayerLabels.households, description: 'Shading and map labels show estimated median household income in 2025 dollars. Select a borough for broadband access and survey margins of error.' },
  counseling: { label: atlasLayerLabels.counseling, description: 'Select a borough for one verified free financial counseling location and its provider links.' },
  schools: { label: atlasLayerLabels.schools, description: `NYC Public Schools listed ${summerHalalMeals.total} summer halal meal sites in 2026. Each borough label shows its count. Pins mark one school-year menu example per borough.` },
  restaurants: { label: atlasLayerLabels.restaurants, description: 'Borough color shows the 2025 annual average count in NAICS 7225. Deeper color represents a higher count.' },
  population: { label: atlasLayerLabels.population, description: 'Borough color shows the July 2025 all-age population estimate. Deeper color represents more residents.' },
} as const satisfies Record<AtlasLayer, { label: string; description: string }>;

function programsFor(fips: NYCBoroughFips) {
  return atlas.financeEvents.filter(event => event.boroughFips === fips);
}

type AtlasRow = typeof atlas.activity[number];
const comparisons: Record<Exclude<AtlasLayer, 'households'>, { caption: string; columns: string[]; values: (row: AtlasRow) => (string | number)[] }> = {
  affiliation: { caption: 'PRRI’s 2023 model of adult Muslim affiliation, compared with its rounded NYC estimate.',
    columns: ['Compared with 3% citywide'], values: row => [affiliationComparison[row.borough.id]] },
  finance: { caption: 'Programs documented in each borough. Where participants live and what they would pay require separate evidence.',
    columns: ['Programs listed'], values: row => [programsFor(row.borough.fips).length || 'Awaiting evidence'] },
  counseling: { caption: 'One publicly listed financial counseling service per borough.',
    columns: ['Provider or host site', 'Published address'], values: row => [row.counseling.venue, row.counseling.address] },
  schools: { caption: 'NYC Public Schools · ' + summerHalalMeals.period + '. School-year menu examples checked ' + NYC_CHECKED_ON + '.',
    columns: ['Summer halal meal sites', 'School-year menu example'], values: row => [summerHalalMeals.counts[row.borough.id], row.school.name] },
  restaurants: { caption: 'Private restaurants and other eating places · NAICS 7225 · ' + NYC_QCEW_PERIOD,
    columns: ['Establishments'], values: row => [numeric(row.restaurants)] },
  population: { caption: 'Borough residents of all ages · Census estimates for ' + NYC_POPULATION_PERIOD,
    columns: ['Residents'], values: row => [numeric(row.borough.population)] },
};

function mapValue(row: typeof atlas.activity[number], layer: AtlasLayer): number | null {
  if (layer === 'finance') return programsFor(row.borough.fips).length || null;
  if (layer === 'households') return row.households.medianIncome.estimate;
  if (layer === 'schools') return summerHalalMeals.counts[row.borough.id];
  if (layer === 'population') return row.borough.population;
  return layer === 'restaurants' ? row.restaurants : null;
}

function place(position: readonly [number, number]): CSSProperties {
  return { left: `${position[0] / 5.4}%`, top: `${position[1] / 4.6}%` };
}

function revealAtlasItem(target: HTMLElement | null | undefined, start = target) {
  target?.focus({ preventScroll: true });
  start?.scrollIntoView({ block: 'start' });
}

function revealAtlasMap() {
  const topics = document.querySelector<HTMLElement>('.nyc-map-tools');
  revealAtlasItem(topics?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]'), topics);
}

function BoroughAtlas({ routeSelection }: { routeSelection?: AtlasSelection }) {
  const [localSelection, setLocalSelection] = useState(defaultAtlasSelection);
  const selection = routeSelection ?? localSelection;
  const { borough, layer } = selection;
  const programToFocus = useRef<NYCFinanceEvent['id'] | null>(null);
  const [voiceMessage, setVoiceMessage] = useState('');
  const profileHeading = useRef<HTMLHeadingElement>(null);
  const comparisonHeading = useRef<HTMLHeadingElement>(null);
  const filesHeading = useRef<HTMLHeadingElement>(null);
  const focusSpokenProfile = useRef(false);
  const mapFooter = useRef<HTMLDivElement>(null);
  const planChoices = useRef<HTMLDetailsElement>(null);
  const station = atlas.activity.find(row => row.borough.id === borough)!;
  const selected = station.borough.fips;
  const financeEvents = programsFor(selected);
  const note = boroughLayerNote(station, layer, atlas);
  const comparison = layer === 'households' ? null : comparisons[layer];
  const workbook = atlasWorkbookFile(layer);
  const maximum = Math.max(...atlas.activity.map(row => mapValue(row, layer) ?? 0), 1);
  const showsMapValue = layer !== 'counseling';

  useEffect(() => {
    let frame = 0;
    function showAtlasFragment() {
      cancelAnimationFrame(frame);
      const fragment = window.location.hash;
      let target: HTMLElement | null = null;
      if (fragment === '#' + summerHalalMealsFragment) target = document.getElementById(summerHalalMealsFragment);
      else if (fragment === '#' + boroughInvestingPlansFragment && planChoices.current) {
        planChoices.current.open = true;
        target = planChoices.current.querySelector('summary');
      }
      if (target) frame = requestAnimationFrame(() => {
        if (window.location.hash !== fragment) return;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start' });
      });
    }
    showAtlasFragment();
    window.addEventListener('hashchange', showAtlasFragment);
    window.addEventListener('popstate', showAtlasFragment);
    window.addEventListener('pageshow', showAtlasFragment);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', showAtlasFragment);
      window.removeEventListener('popstate', showAtlasFragment);
      window.removeEventListener('pageshow', showAtlasFragment);
    };
  }, [layer]);

  useEffect(() => {
    if (programToFocus.current && layer === 'finance') document.getElementById('nyc-program-' + programToFocus.current)?.focus();
    else if (focusSpokenProfile.current) revealAtlasItem(profileHeading.current);
    programToFocus.current = null;
    focusSpokenProfile.current = false;
  }, [borough, layer]);

  function changeView(next: AtlasSelection, program?: NYCFinanceEvent['id']) {
    setVoiceMessage('');
    if (next.borough === borough && next.layer === layer) {
      if (program) document.getElementById('nyc-program-' + program)?.focus();
      return;
    }
    programToFocus.current = program ?? null;
    if (routeSelection) window.location.hash = '#' + atlasPath(next);
    else setLocalSelection(next);
  }

  function chooseBorough(fips: NYCBoroughFips, program?: NYCFinanceEvent['id']) {
    const next = NYC_BOROUGHS.find(item => item.fips === fips)!;
    changeView({ borough: next.id, layer }, program);
  }

  function chooseSpokenMap(answer: string) {
    const result = resolveAtlasSpeech(answer, layers);
    if ('message' in result) {
      setVoiceMessage(result.message);
      requestAnimationFrame(() => mapFooter.current?.querySelector<HTMLButtonElement>('.flow-voice button')?.focus());
      return;
    }
    const next = { ...selection, ...result.selection };
    if (next.borough === borough && next.layer === layer) revealAtlasItem(profileHeading.current);
    else focusSpokenProfile.current = true;
    changeView(next);
  }

  return <>
    <header className="nyc-heading nyc-atlas-heading">
      <div>
        <h1>Muslim markets in New York</h1>
        <p>Choose a topic and a borough to compare local evidence and download your report.</p>
      </div>
      <div className="nyc-investing-actions">
        <a href="/nyc/investing" className="nyc-button nyc-primary">Open the investing guide<ArrowRight size={17} aria-hidden="true" /></a>
        <details ref={planChoices} className="nyc-plan-choices">
          <summary id={boroughInvestingPlansFragment}>Choose a borough investing plan</summary>
          <ul aria-label="Borough launch plans">{NYC_BOROUGHS.map(item => <li key={item.id}>
            <a href={boroughInvestingPlanPath(item.id)} className="nyc-button">{item.name}</a>
          </li>)}</ul>
        </details>
      </div>
    </header>
    <nav className="nyc-atlas-jumps" aria-label="Explore the boroughs">
      <button type="button" onClick={revealAtlasMap}><MapIcon aria-hidden="true" size={17}/>Map</button>
      <button type="button" aria-label={station.borough.name + ' details'} onClick={() => revealAtlasItem(profileHeading.current)}>
        <MapPin aria-hidden="true" size={17}/>{station.borough.name}
      </button>
      <button type="button" aria-label="Compare boroughs" onClick={() => revealAtlasItem(comparisonHeading.current)}>
        <BarChart3 aria-hidden="true" size={17}/>Compare
      </button>
      <button type="button" aria-label="Files for your selection" onClick={() => revealAtlasItem(filesHeading.current)}>
        <ArrowDownToLine aria-hidden="true" size={17}/>Files
      </button>
    </nav>
    <div className="nyc-atlas-layout">
      <section className="nyc-atlas-map" aria-label="Borough map">
        <div className="nyc-map-tools" role="group" aria-label="Map layer">
          {(Object.entries(layers) as [AtlasLayer, typeof layers[AtlasLayer]][]).map(([key, item]) =>
            <button key={key} type="button" className="nyc-button" aria-pressed={layer === key} onClick={() => changeView({ borough, layer: key })}>{item.label}</button>,
          )}
        </div>
        <p className="nyc-map-note" id="nyc-map-description">{layers[layer].description}</p>
        <div className="nyc-map-canvas">
          <svg viewBox={NYC_MAP_VIEWBOX} role="img" aria-label="Land boundaries for the five New York City boroughs">
            {atlas.activity.map(row => {
              const value = mapValue(row, layer) ?? 0;
              let shade = layer === 'finance' && value > 0 ? 2 : Math.ceil(value / maximum * 4);
              if (layer === 'affiliation') shade = affiliationComparison[row.borough.id] === 'Above' ? 4 : 1;
              return <path key={row.borough.fips} d={NYC_MAP_BOROUGHS[row.borough.fips].path} fillRule="evenodd" data-selected={row.borough.fips === selected} data-shade={shade}
                onClick={() => chooseBorough(row.borough.fips)} />;
            })}
          </svg>
          {atlas.activity.map(row => {
            const fips = row.borough.fips;
            const label = row.borough.name;
            const value = mapValue(row, layer);
            return <div key={fips}>
              <button className="nyc-map-label" type="button" style={place(NYC_MAP_BOROUGHS[fips].label)} aria-pressed={selected === fips}
                aria-label={layer === 'schools' ? label + ', ' + summerHalalMealCount(row.borough.id) : undefined} onClick={() => chooseBorough(fips)}>
                {label}{layer === 'affiliation' ? <small>{affiliationComparison[row.borough.id]} 3%</small>
                  : layer === 'schools' ? <small>{value} sites</small>
                  : showsMapValue && <small>{layer === 'finance' ? (value ? `${value} listed` : '—') : numeric(value, layer === 'households' ? compactUsd : compactNumber)}</small>}
              </button>
              {layer === 'schools' && <span className="nyc-map-marker" data-point={row.school.id} style={place(NYC_MAP_SCHOOLS[row.school.id])}>
                <button className="nyc-map-point" type="button" aria-label={`${row.school.name}, halal school meal example in ${label}`} aria-describedby="nyc-map-description" aria-pressed={selected === fips} onClick={() => chooseBorough(fips)}>
                  <MapPin size={19} aria-hidden="true" />
                </button>
              </span>}
            </div>;
          })}
          {layer === 'finance' && atlas.financeEvents.map(event => event.pin && <span key={event.id} className="nyc-map-marker" data-point={event.pin} style={place(NYC_MAP_FINANCE_VENUES[event.pin])}>
            <button className="nyc-map-point" type="button" aria-label={`${event.title}, ${event.date}`} aria-controls="nyc-selected-borough" onClick={() => chooseBorough(event.boroughFips, event.id)}>
              <Landmark size={19} aria-hidden="true" />
            </button>
          </span>)}
        </div>
        <div className="nyc-map-foot" ref={mapFooter}>
          {sourceLink(NYC_SOURCES.boundaries)}
          <SpeakAnswer onAnswer={chooseSpokenMap} label="Speak a borough or map topic" maxLength={100} />
          <button type="button" className="nyc-button nyc-jump-profile" onClick={() => revealAtlasItem(profileHeading.current)}>Read {station.borough.name} details<ArrowRight aria-hidden="true" size={16}/></button>
        </div>
        {voiceMessage && <p role="status" className="nyc-message">{voiceMessage}</p>}
      </section>
      <section id="nyc-selected-borough" className="nyc-borough-profile" aria-label="Selected borough details">
        <p id="nyc-current-map-topic" className="sr-only" role="status">{station.borough.name} · {layers[layer].label}
          {layer === 'schools' && ' · ' + summerHalalMealCount(borough) + ' in 2026.'}</p>
        <div>
          <span className="nyc-meta">{station.borough.county}</span>
          <h2 tabIndex={-1} ref={profileHeading} aria-describedby="nyc-current-map-topic">{station.borough.name}</h2>
        </div>
        {(layer === 'finance' || layer === 'affiliation') &&
          <a className="nyc-button nyc-primary" href={boroughInvestingPlanPath(borough)}>Open the {station.borough.name} investing plan<ArrowRight size={17} aria-hidden="true"/></a>}
        {layer === 'finance' ? <>
          <div className="nyc-school-note">
            <h3>Documented Islamic finance programs</h3>
            {financeEvents.length === 0 && <p>We’re still looking for a published program here. Local interest remains an open question.</p>}
            <ul className="nyc-event-list">{financeEvents.map(event => <li key={event.id}>
              <h4 id={'nyc-program-' + event.id} tabIndex={-1}>{event.title}</h4>
              <p>{event.date} · {event.evidenceType}</p>
              <p>{event.venue}</p>
              <p>{event.scope}</p>
              <div className="nyc-inline-sources">{financeEventSources(event).map(sourceLink)}</div>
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
            <div><dt>Households with broadband · approximate margin</dt><dd><HouseholdShare value={station.households.broadbandPercent} /></dd></div>
            <div><dt>Households with broadband · count</dt><dd><Estimate value={station.households.broadbandHouseholds} /></dd></div>
            <div><dt>All households · count</dt><dd><Estimate value={station.households.totalHouseholds} /></dd></div>
          </dl>
          <CellularOnlyAccess rows={[station.households]} />
        </> : <div className="nyc-school-note">
          <h3>{note.title}</h3>
          {note.evidence.map(text => <p key={text}>{text}</p>)}
          {note.related && <details className="nyc-employer-context">
            <summary>{note.related.title}</summary>
            {note.related.values.map(text => <p key={text}>{text}</p>)}
          </details>}
          <p>{note.limit}</p>
          <ul className="nyc-inline-sources">{note.sources.map(source => <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ExternalLink size={13} aria-hidden="true"/></a>
          </li>)}</ul>
        </div>}
        <div className="nyc-field-question">
          <h3>Ask a prospective customer</h3><p>{note.question}</p>
          {layer === 'schools' && <a className="nyc-button" href={buyerBriefPath}>Explore City buyers<ArrowRight size={16} aria-hidden="true"/></a>}
          {(layer === 'affiliation' || layer === 'finance') && <>
            <a className="nyc-button" href={screeningPilotPath(borough)}>Run the one-question screening test<ArrowRight size={16} aria-hidden="true" /></a>
            <p className="nyc-subtle">Download a tally of volunteers’ choices between free screening, a proposed $5 monthly plan and neither.</p>
          </>}
        </div>
        <AtlasDownload key={borough + '/' + layer} file={boroughNoteDownload(borough, layer)} content={() => formatBoroughBrief(borough, layer)}
          label={'Download ' + station.borough.name + ' notes'} textLabel={station.borough.name + ' notes text'} topic={atlasLayerLabels[layer]} />
        {note.localEvidence.map(evidence => <details key={evidence.title} className="nyc-employer-context">
          <summary>{evidence.title}</summary>
          <p className="nyc-subtle">{evidence.period}</p>
          <p>{evidence.finding}</p>
          <ul className="nyc-inline-sources">{evidence.sources.map(source => <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ExternalLink size={13} aria-hidden="true" /></a>
          </li>)}</ul>
        </details>)}
        <details className="nyc-employer-context">
          <summary>Congregational data for {station.borough.name}</summary>
          <p className="nyc-subtle">{station.religionReport.scope}</p>
          <ul className="nyc-inline-sources"><li>{sourceLink(station.religionReport)}</li></ul>
        </details>
      </section>
    </div>
    <div className="nyc-atlas-comparison">
    <h3 ref={comparisonHeading} className="nyc-section-title" id={layer === 'schools' ? summerHalalMealsFragment : undefined} tabIndex={-1}>
      {layer === 'schools' ? summerHalalMeals.title + ' by borough' : 'Compare the five boroughs'}
    </h3>
    <p className="nyc-comparison-context">{layers[layer].label} · Select a borough to update its map and notes.</p>
    {!comparison ? <>
      <HouseholdTable rows={atlas.activity.map(row => row.households)} selected={selected} onChoose={chooseBorough} />
      <HouseholdNotes />
    </> : <div className={'nyc-table-wrap nyc-' + layer + '-comparison' + (layer === 'schools' ? ' nyc-school-table' : '')} tabIndex={0} role="region" aria-label="Compare the NYC boroughs">
      <table>
        <caption>{comparison.caption} {layer === 'schools' &&
          <a href={summerHalalMeals.sources[0].url} target="_blank" rel="noopener noreferrer">View the NYC Public Schools summer roster</a>}</caption>
        <thead><tr><th scope="col">Borough</th>{comparison.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{atlas.activity.map(row => <tr key={row.borough.id}>
          <th scope="row"><button className="nyc-table-select" type="button" aria-pressed={selected === row.borough.fips} onClick={() => chooseBorough(row.borough.fips)}>{row.borough.name}</button></th>
          {comparison.values(row).map((value, index) => <td key={comparison.columns[index]} data-label={comparison.columns[index]}>
            {index === 0 && mapValue(row, layer) !== null && <span className="nyc-bar" aria-hidden="true">
              <span style={{ width: ((mapValue(row, layer) ?? 0) / maximum * 100) + '%' }} />
            </span>}{value}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    </div>
    <section className="nyc-atlas-files" aria-labelledby="nyc-files-heading">
    <h3 ref={filesHeading} className="nyc-section-title" id="nyc-files-heading" tabIndex={-1}>Files for your selection</h3>
    <div className="nyc-workbook">
      <div><strong>{atlasLayerLabels[layer]} · Five boroughs</strong>
        <p className="nyc-subtle">Compare the evidence, open the sources and add your findings in Excel.</p>
      </div>
      <a className="nyc-button" href={workbook.path} download={workbook.filename}
        aria-label={'Download Excel · ' + atlasLayerLabels[layer] + ' for all five boroughs'}>
        <FileSpreadsheet size={17} aria-hidden="true"/> Download Excel
      </a>
    </div>
    <div className="nyc-report-options">
      <div>
        <strong>{station.borough.name} · {layers[layer].label}</strong>
        <p className="nyc-subtle">Local findings, sources and a question for prospective customers.</p>
        <a className="nyc-button" href={boroughNoteDownload(borough, layer).path.replace(/\.txt$/, '.pdf')} download>
          <ArrowDownToLine size={17} aria-hidden="true"/> {station.borough.name} field notes (PDF)
        </a>
      </div>
      <div>
        <strong>New York City · All topics</strong>
        <p className="nyc-subtle">The full borough guide with linked sources.</p>
        <AtlasDownload file={atlasDownload} content={formatNYCAtlasBrief} label={atlasDownload.label} textLabel="Citywide brief text" />
      </div>
    </div>
    </section>
    <section className="nyc-affiliation">
      <h3>{atlas.religion.title}</h3>
      <p>{atlas.religion.cityFinding} {atlas.religion.queensFinding} <a className="nyc-demographics-link" href={NYC_SOURCES.prriMap.url} target="_blank" rel="noopener noreferrer">See PRRI’s map for all five boroughs</a>.</p>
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
      <a className="nyc-button" href="/nyc/industries/52">Read the finance sector brief<ArrowRight size={17} aria-hidden="true" /></a>
      <a className="nyc-button" href="/#/entry/new-york?industry=72">Plan a food-service launch<ArrowRight size={17} aria-hidden="true" /></a>
      <a className="nyc-button" href="/nyc/industries/72">Research food services<ArrowRight size={17} aria-hidden="true" /></a>
    </div>
    <Sources sources={atlas.sources} limitations={atlas.limitations} />
  </>;
}

export default function NYCResearch({ view, initialSector, industryMeasure = 'employers', atlasSelection }: Props) {
  const [localView, setLocalView] = useState<NYCResearchView>('sectors');
  const activeView = view ?? localView;
  return <section className="nyc-research" aria-label="New York City research">
    <div className={'nyc-container' + (activeView === 'boroughs' ? ' nyc-atlas' : '')}>
      <nav className="nyc-nav" aria-label="New York City research">
        <a href="/#/entry/new-york"><ArrowLeft size={15} aria-hidden="true" /> New York action plan</a>
        {view ? <>
          <a href={industryDirectory.path} aria-current={activeView === 'sectors' && !initialSector ? 'page' : undefined}>NYC industries</a>
          <a href={atlasPath(atlasSelection ?? defaultAtlasSelection)} aria-current={activeView === 'boroughs' ? 'page' : undefined}
            onClick={event => {
              if (activeView !== 'boroughs' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              revealAtlasMap();
            }}>Muslim markets in New York</a>
        </> : <>
          <button type="button" aria-pressed={activeView === 'sectors'} onClick={() => setLocalView('sectors')}>NYC industries</button>
          <button type="button" aria-pressed={activeView === 'boroughs'} onClick={() => setLocalView('boroughs')}>Muslim markets in New York</button>
        </>}
      </nav>
      {activeView === 'sectors' ? <Industries initialSector={initialSector} useRoutes={view === 'sectors'} routeMeasure={industryMeasure}/> : <BoroughAtlas routeSelection={atlasSelection} />}
    </div>
  </section>;
}
