import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, ChevronDown, Download, FileArchive, Landmark, MapPin } from 'lucide-react';
import { downloadReportPdf } from '../../lib/textReportPdf';
import { savedAtlasPath } from '../../lib/publicResearchLocation';
import { atlasBasePath, atlasPath, boroughGeography, readAtlasSelection, type AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import { atlasLayerLabels } from '../nyc/atlasDownloads';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from './boroughInvestingRoute';
import {
  annualBalances, defaultAnnualBalance, investingFilterHref, investingFilters, investingGuideSections,
  isInvestingFilter, readAnnualBalance, readInvestingArea, spokenInvestingService, type AnnualBalance, type InvestingArea, type InvestingFilter, type ServiceChoice, type ServiceRecovery,
} from './investingFilters';
import { resolveSpokenChoice } from './selection';
import SpeakAnswer from '../voice/SpeakAnswer';
import { screeningPilotPath } from '../pilot/screeningPilotRoute';
import { paidPilotRoute } from '../pilot/paidPilotGuide';
import ScreeningExamplePanel from './ScreeningExamplePanel';
import PilotExpenseEstimate from './PilotExpenseEstimate';
import { comparisonCardFile, comparisonCards, volunteerComparison } from './screeningExample';
import { dividendExamples } from './dividendPurification';
import { defaultShares, exampleShares, historicalPayments, paymentFiles, spokenExampleShares, type ExampleShares } from './historicalPayments';
import { fundHoldings } from './fundHoldings';
import { assetComparison, assetReading, fundCheckFile, nycIndexProfile, nycIndexReading, planAssetInfo, planAssetSources } from '../nyc/planAssets';
import { cashSettings } from './cashSettings';
import { investingDocument } from './investingCostReport';
import { investingGuideFile } from './investingFiles';
import { annualFeeShare } from './investingAnnualCosts';
import { explanationTallyFile, forumBenchmarks, investingKitFile, marketBriefFile, marketEvidenceFile, monthlyScreeningFiles, ownershipBenchmark, payingCustomers, preferencesFile, subscriptionEconomics, subscriptionLines, subscriptionRevenue, subscriptionUsd } from './investingBenchmarks';
import { halalInvestingInterest, preferenceSources, preferenceStudy, productPreferences, topicShares } from '../nyc/halalInvestingInterest';
import { bankAccessNotes, bankAccessReport, bankAccessSummary, bankingExperience } from '../nyc/bankAccess';
import { dividendAreas, dividendCity, dividendFile, dividendNotes, dividendShare, dividendSources, dividendSummary } from '../nyc/dividendReturns';
import '../voice/answers.css';
import {
  annualComparisonFor, annualCostNote, annualFeeHeading, investingChecks, investingCostNote, investingDemandNote, investingEvidence,
  investingProductsFor, investingReview, localInvestingFindings, nycInvestingTakeaway, spokenAnnualBalance, type InvestingSource,
} from './investingResearchData';
import './investingResearch.css';

function productHeadingId(filter: InvestingFilter, name: string) {
  return filter === 'fund' ? 'fi-fund-' + name : 'fi-product-' + name.toLowerCase().replace(/\s+/g, '-');
}

function Sources({ sources }: { sources: readonly InvestingSource[] }) {
  return <ul className="fi-sources" role="list" aria-label="Sources">
    {sources.map(item => <li key={item.url}>
      <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} <ArrowUpRight size={14} aria-hidden="true" /></a>
    </li>)}
  </ul>;
}

function CashSettings() {
  return <details className="fi-launch-detail">
    <summary>{cashSettings.heading}</summary>
    <p id={cashSettings.id} tabIndex={-1}>{cashSettings.intro}</p>
    <p className="fi-period">{cashSettings.period}</p>
    <p>{cashSettings.example}</p>
    <dl className="fi-example-measures">{cashSettings.records.map(record => <div key={record.label}>
      <dt>{record.label}</dt>
      <dd><strong>{record.amount}</strong><span>{record.detail}</span></dd>
    </div>)}</dl>
    <a className="fe-button" href={cashSettings.downloadPath.replace(/\.txt$/, '.pdf')} download={cashSettings.filename.replace(/\.txt$/, '.pdf')}>
      <Download size={16} aria-hidden="true"/>{cashSettings.downloadLabel} (PDF)
    </a>
    <ul className="fi-evidence-list" role="list">{cashSettings.checks.map(check => <li className="fi-evidence" key={check.title}>
      <h3>{check.title}</h3><p>{check.text}</p><Sources sources={check.sources}/>
    </li>)}</ul>
  </details>;
}

function PreferenceTable({ title, points, total }: {
  title: string; points: readonly { label: string; value: number }[]; total?: number;
}) {
  return <table className="fi-preference-table">
    <caption>{title}{total ? ' · ' + total + ' answers' : ''}</caption>
    <tbody>{points.map(({ label, value }) => <tr key={label}>
      <th scope="row">{label}</th>
      <td><span className="fi-revenue">
        <span aria-hidden="true"><i style={{ width: value * 100 / (total ?? 100) + '%' }} /></span>
        {total ? value + ' of ' + total : value + '%'}
      </span></td>
    </tr>)}</tbody>
  </table>;
}

function VolunteerPreview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reversed, setReversed] = useState(false);
  const file = comparisonCardFile(reversed);
  const example = volunteerComparison;
  return <>
    <button type="button" className="fe-button fe-ink" aria-haspopup="dialog" onClick={() => {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }}>Show both explanations</button>
    <dialog className="fi-volunteer" aria-labelledby="fi-volunteer-heading" ref={dialog}>
      <header>
        <h3 id="fi-volunteer-heading">{example.title}</h3>
        <button className="fe-button" type="button" onClick={() => dialog.current?.close()}>Close</button>
      </header>
      <p>{example.intro}</p>
      <div className="fi-volunteer-pair" aria-live="polite" aria-atomic="true">
        {comparisonCards(reversed).map((body, i) => <section key={i}>
          <h4>Version {i ? 'B' : 'A'}</h4>
          <strong>{example.outcome}</strong>
          <p>{body}</p>
          <small>{example.review}</small>
        </section>)}
      </div>
      <p className="fi-volunteer-question">{example.prompt}</p>
      <p>{example.scope}</p>
      <div className="fi-volunteer-tools">
        <button className="fe-button" type="button" onClick={event => {
          setReversed(value => !value);
          if (event.detail) dialog.current?.scrollTo(0, 0);
        }}>Switch order</button>
        <a className="fe-button fe-ink" href={file.url} download={file.download}><Download size={16} aria-hidden="true"/>{file.title}</a>
      </div>
      <Sources sources={example.sources}/>
    </dialog>
  </>;
}

function DividendStudy({ borough }: { borough?: AtlasBoroughId }) {
  const pdf = dividendFile(borough);
  function result(row: typeof dividendCity, id?: AtlasBoroughId) {
    return <tr key={row.name} className={borough && id === borough ? 'fi-selected-area' : ''}>
      <th scope="row">{id ? row.name : 'NYC'}</th>
      <td><span className="fi-revenue">
        <span aria-hidden="true"><i style={{ width: dividendShare(row) }} /></span>
        {dividendShare(row)}
      </span></td>
      <td>{row.dividends.toLocaleString('en-US')} <small>of {row.returns.toLocaleString('en-US')}</small></td>
    </tr>;
  }
  return <details className="fi-study fi-dividends">
    <summary>
      <span><strong>{dividendNotes.title}</strong>{dividendSummary(borough)}</span>
      <ChevronDown size={21} aria-hidden="true" />
    </summary>
    <div className="fi-benchmark-pair">
      <section>
        <p className="fi-label">{dividendNotes.period}</p>
        <table>
          <caption>Returns reporting dividends by borough</caption>
          <thead><tr><th scope="col">Area</th><th scope="col">Share</th><th scope="col">Returns</th></tr></thead>
          <tbody>{dividendAreas.map(row => result(row, row.id))}</tbody>
          <tfoot>{result(dividendCity)}</tfoot>
        </table>
        <p>Bars run from 0 to 100%. {dividendNotes.method}</p>
        <Sources sources={dividendSources} />
      </section>
      <section>
        <p className="fi-label">Reading the figures</p>
        <h3>What does a return tell us?</h3>
        <p>{dividendNotes.scope}</p>
        <p><strong>Test the explanation</strong> {dividendNotes.test}</p>
        <p><a href="#fi-purification">See how two funds handle dividends</a></p>
        <div className="fi-market-files">
          <a className="fe-button fe-ink" href={pdf.url} download={pdf.download}><Download size={16} aria-hidden="true" />{pdf.title}</a>
          <a className="fe-button" href={marketEvidenceFile.url} download={marketEvidenceFile.download}><Download size={16} aria-hidden="true" />Borough data (Excel)</a>
        </div>
      </section>
    </div>
  </details>;
}

function FundCheck() {
  const [showTotals, setShowTotals] = useState(false);
  return <details className="fi-study fi-plan-assets">
    <summary id="fi-plan-assets">
      <span><strong>{planAssetInfo.title}</strong>{assetReading.summary}</span>
      <ChevronDown size={21} aria-hidden="true" />
    </summary>
    <div className="fi-benchmark-pair">
      <section>
        <p className="fi-label">NYC employee plans</p>
        <h3>How much was self-directed?</h3>
        <p>{planAssetInfo.scope}</p>
        <table>
          <caption>{assetReading.caption}</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Balance</th><th scope="col">Share</th></tr></thead>
          <tbody>{assetComparison.map(row => <tr key={row.year}>
            <th scope="row">{row.year}</th>
            <td><span className="fi-revenue"><span aria-hidden="true"><i style={{ width: row.percent + '%' }}/></span>{row.balance}</span></td>
            <td>{row.share}</td>
          </tr>)}</tbody>
        </table>
        <p>{assetReading.note} {planAssetInfo.limit}</p>
        <div className="fi-nyc-index">
          <p className="fi-label">{nycIndexProfile.period} · Separate fund</p>
          <h4>{nycIndexProfile.title}</h4>
          <p>{nycIndexProfile.description}</p>
          <ul aria-label="Three largest holdings by portfolio weight">{nycIndexProfile.positions.map(row =>
            <li key={row.company}>
              <span>{row.company}</span>
              <span aria-hidden="true"><i style={{ width: row.percent / nycIndexProfile.positions[0].percent * 100 + '%' }}/></span>
              <strong>{row.percent.toFixed(2)}%</strong>
            </li>)}
          </ul>
          <p>{nycIndexProfile.note}</p>
        </div>
        <Sources sources={[...planAssetSources, nycIndexProfile.source]}/>
      </section>
      <section>
        <p className="fi-label">Try with a volunteer</p>
        <h3>Can they spot the overlap?</h3>
        <p>{assetReading.example}</p>
        <table>
          <caption>{fundHoldings.period}</caption>
          <thead><tr><th scope="col">Company</th><th scope="col">SPUS</th><th scope="col">HLAL</th></tr></thead>
          <tbody>{fundHoldings.rows.map(row => <tr key={row.company}>
            <th scope="row">{row.company}</th><td>{row.spus}</td><td>{row.hlal}</td>
          </tr>)}</tbody>
          {showTotals && <tfoot><tr><th scope="row">Combined</th><td>{fundHoldings.combined.spus}</td><td>{fundHoldings.combined.hlal}</td></tr></tfoot>}
        </table>
        <p>{nycIndexReading.question} {assetReading.question}</p>
        <button type="button" aria-expanded={showTotals} aria-controls="fi-fund-answer"
          className="fe-button" onClick={() => setShowTotals(!showTotals)}>{showTotals ? 'Hide answer' : 'Show answer'}</button>
        <div id="fi-fund-answer" role="status">{showTotals && <>
          <p><strong>SPUS held {fundHoldings.combined.spus} and HLAL held {fundHoldings.combined.hlal}.</strong> {fundHoldings.note}</p>
          <p>{nycIndexReading.answer} {assetReading.check}</p>
        </>}</div>
        <Sources sources={fundHoldings.sources}/>
      </section>
    </div>
    <div className="fi-market-files">
      <a className="fe-button fe-ink" href={fundCheckFile.url} download={fundCheckFile.download}><Download size={16} aria-hidden="true"/>{fundCheckFile.title}</a>
      <a className="fe-button" href={marketEvidenceFile.url} download={marketEvidenceFile.download}><Download size={16} aria-hidden="true"/>Plan and fund data (Excel)</a>
    </div>
  </details>;
}

function BankAccessStudy({ borough }: { borough?: AtlasBoroughId }) {
  return <details className="fi-study fi-bank-access">
    <summary>
      <span><strong>{bankAccessNotes.title}</strong>{bankAccessSummary(borough)}</span>
      <ChevronDown size={21} aria-hidden="true" />
    </summary>
    <div className="fi-benchmark-pair">
      <section>
        <p className="fi-label">NYC · All households · 2023</p>
        <table>
          <caption>Households without a bank account</caption>
          <thead><tr><th scope="col">Area</th><th scope="col">Share</th><th scope="col">Count</th></tr></thead>
          <tbody>{bankAccessReport.boroughs.map(row => <tr key={row.id} className={borough === row.id ? 'fi-selected-area' : ''}>
            <th scope="row">{row.name}</th>
            <td><span className="fi-revenue">
              <span aria-hidden="true"><i style={{ width: row.percent * 100 / 15 + '%' }} /></span>
              {row.percent.toFixed(1)}%
            </span></td>
            <td>{row.households.toLocaleString('en-US')}</td>
          </tr>)}</tbody>
          <tfoot><tr><th scope="row">NYC</th><td>{bankAccessReport.city.percent.toFixed(1)}%</td>
            <td>{bankAccessReport.city.households.toLocaleString('en-US')}</td></tr></tfoot>
        </table>
        <p>Bars run from 0 to 15%. {bankAccessNotes.rounding}</p>
        <p>{bankAccessNotes.scope}</p>
        <Sources sources={[bankAccessReport]}/>
      </section>
      <section>
        <p className="fi-label">{bankingExperience.scope} · 2022</p>
        <table>
          <caption>{bankingExperience.title}</caption>
          <thead><tr><th scope="col">Group</th><th scope="col">Share</th><th scope="col">Sample</th></tr></thead>
          <tbody>{bankingExperience.points.map(row => <tr key={row.label}>
            <th scope="row">{row.label}</th><td>{row.share}%</td><td>{row.sample.toLocaleString('en-US')}</td>
          </tr>)}</tbody>
        </table>
        <p>{bankingExperience.examples} {bankingExperience.method}</p>
        <p>{bankingExperience.limit}</p>
        <Sources sources={bankingExperience.sources}/>
      </section>
    </div>
    <div className="fi-preference-notes"><p><strong>Try it before sign-up</strong>{bankAccessNotes.test}</p></div>
  </details>;
}

function PreferenceStudy({ borough }: { borough?: AtlasBoroughId }) {
  const pdf = preferencesFile(borough);
  const tally = explanationTallyFile(borough);
  return <details className="fi-study fi-preferences">
    <summary>
      <span><strong>{preferenceStudy.title}</strong>{preferenceStudy.summary}</span>
      <ChevronDown size={21} aria-hidden="true" />
    </summary>
    <div className="fi-benchmark-pair">
      <section className="fi-state-topics">
        <p className="fi-label">{preferenceStudy.topics}</p>
        <h3>What brought visitors to HalalWallet?</h3>
        <PreferenceTable title={'Topic choices · ' + halalInvestingInterest.period} points={topicShares} />
        <p>{preferenceStudy.rounding}</p>
      </section>
      <section>
        <p className="fi-label">{preferenceStudy.scope}</p>
        <h3>How visitors wanted to invest</h3>
        {productPreferences.slice(0, 2).map(group => <PreferenceTable key={group.title} {...group} />)}
        <p>{preferenceStudy.method}</p>
      </section>
      <section>
        <p className="fi-label">{preferenceStudy.scope}</p>
        <h3>Investing goals</h3>
        <PreferenceTable {...productPreferences[2]} />
      </section>
      <section>
        <p className="fi-label">{preferenceStudy.scope}</p>
        <h3>Choosing stocks</h3>
        <PreferenceTable {...productPreferences[3]} />
        <p>{preferenceStudy.pickingLimit}</p>
        <p><strong>Ask locally</strong> {preferenceStudy.ask}</p>
      </section>
    </div>
    <div className="fi-preference-notes">
      <p>{preferenceStudy.caution}</p>
      <p><strong>Try this in {borough === 'bronx' ? 'the Bronx' : boroughGeography.find(row => row.id === borough)?.name ?? 'New York City'}</strong> {preferenceStudy.test}</p>
      <p>Switch the order between conversations. Enter group totals in Excel to see how choices differ by order. Flow saves no answers here. Ask about price separately.</p>
      <div className="fi-preference-actions">
        <VolunteerPreview/>
        <a className="fe-button" href={tally.url} download={tally.download}>
          <Download size={16} aria-hidden="true" /> {tally.title}
        </a>
        <a className="fe-button" href={pdf.url} download={pdf.download}>
          <Download size={16} aria-hidden="true" /> {pdf.title}
        </a>
      </div>
      <p>{preferenceStudy.credit}</p>
      <Sources sources={preferenceSources} />
    </div>
  </details>;
}

function BenchmarkGroup({ title, children }: { title: string; children: ReactNode }) {
  return <details className="fi-study fi-market-study">
    <summary><strong>{title}</strong><ChevronDown size={21} aria-hidden="true" /></summary>
    <div className="fi-benchmark-pair">{children}</div>
  </details>;
}

function InvestingBenchmarks({ borough }: { borough?: AtlasBoroughId }) {
  const brief = marketBriefFile(borough);
  const forum = forumBenchmarks[0];
  const revenue = subscriptionRevenue;
  const { rows, test } = subscriptionEconomics;
  const maxValue = Math.max(...rows.flatMap(row => [row.cost, row.revenue]));

  return <div className="fi-benchmarks">
    <PreferenceStudy borough={borough} />
    <DividendStudy borough={borough} />
    <BankAccessStudy borough={borough} />
    <FundCheck/>
    <BenchmarkGroup title="New York investors and industry events">
      <section>
        <p className="fi-label">Household survey · {ownershipBenchmark.period}</p>
        <h3>{ownershipBenchmark.title}</h3>
        <table className="fi-ownership">
          <caption>{ownershipBenchmark.scope}</caption>
          <tbody>{ownershipBenchmark.points.map(point => <tr key={point.label}>
            <th scope="row">{point.label}</th>
            <td><span className="fi-revenue">
              <span aria-hidden="true"><i style={{ width: point.value + '%' }} /></span>
              {point.value}%
            </span></td>
          </tr>)}</tbody>
        </table>
        <p>{ownershipBenchmark.note}</p>
        <Sources sources={ownershipBenchmark.sources}/>
      </section>
      <section>
        <p className="fi-label">Manhattan · Professional event</p>
        <h3>Finding industry partners</h3>
        <table>
          <caption>{forum.scope}</caption>
          <thead><tr><th scope="col">Forum activity</th>
            {forum.points.map(p => <th scope="col" key={p.label}>{p.label}</th>)}
          </tr></thead>
          <tbody>{forumBenchmarks.map(series => <tr key={series.name}>
            <th scope="row">{series.title}</th>
            {series.points.map(p => <td key={p.label}>{p.value}</td>)}
          </tr>)}</tbody>
        </table>
        <p>{forum.note}</p>
        <Sources sources={forum.sources} />
      </section>
    </BenchmarkGroup>
    <BenchmarkGroup title="Musaffa customers, revenue and costs worldwide">
      <section>
        <p className="fi-label">{payingCustomers.scope}</p>
        <h3>{payingCustomers.title}</h3>
        <table>
          <caption>{payingCustomers.period}</caption>
          <thead><tr><th scope="col">Filing</th><th scope="col">Customers</th></tr></thead>
          <tbody>{payingCustomers.points.map(point => <tr key={point.label}>
            <th scope="row">{point.label}</th>
            <td>Over {point.value.toLocaleString('en-US')}</td>
          </tr>)}</tbody>
        </table>
        <p>{payingCustomers.note}</p>
        <Sources sources={payingCustomers.sources}/>
      </section>
      <section>
        <p className="fi-label">Audited accounts · USD</p>
        <h3>Musaffa subscription revenue and costs</h3>
        <table className="fi-subscription-costs">
          <caption>{revenue.scope}</caption>
          <thead><tr><th scope="col">Year end</th>{rows.map(row =>
            <th scope="col" key={row.year}>{row.year}</th>)}</tr></thead>
          <tbody>{subscriptionLines.map(({ label, key }) => <tr key={key} data-metric={key}>
            <th scope="row">{label}</th>
            {rows.map(row => <td key={row.year}>
              {subscriptionUsd(row[key])}
              {key !== 'gross' && <span aria-hidden="true">
                <i style={{ width: row[key] * 100 / maxValue + '%' }}/>
              </span>}
            </td>)}
          </tr>)}</tbody>
        </table>
        <p>{revenue.note}</p>
        <p className="fi-expense-test">{test} <a href="#fi-pilot-expenses">Try it here</a></p>
        <Sources sources={revenue.sources} />
      </section>
    </BenchmarkGroup>
    <PilotExpenseEstimate/>
    <div className="fi-market-files">
      {[brief, marketEvidenceFile].map(file => <a key={file.url} className={file === brief ? 'fe-button fe-ink' : 'fe-button'}
        href={file.url} download={file.download}>
        <Download size={16} aria-hidden="true" /> {file.title}
      </a>)}
    </div>
  </div>;
}

function AnnualFees({ filter, balance }: { filter: InvestingFilter; balance: AnnualBalance }) {
  const rows = annualComparisonFor(filter, balance);
  const peak = Math.max(1, ...rows.map(row => row.secondFeeUsd ?? row.feeUsd ?? 0));
  return <div className="fi-annual-chart">
    <p className="fi-note">Select a product for its calculation and sources. Percentages show the fee as a share of the example balance.</p>
    <ul className="fi-annual-rows" role="list" aria-label="Annual fee examples">
      {rows.map(row => {
        const { feeUsd, secondFeeUsd, secondFeeKind } = row;
        return <li key={row.name} className={row.proposed ? 'fi-proposed' : undefined}>
          <details>
            <summary>
              <span className="fi-annual-head">
                <strong>{row.name}</strong><strong>{row.amount}</strong>
              </span>
              {feeUsd !== null && <span className="fi-annual-measure">
                <span className="fi-fee-track" aria-hidden="true">
                  <span className="fi-fee-fill" style={{ width: feeUsd / peak * 100 + '%' }} />
                  {secondFeeUsd !== undefined && <span className={'fi-fee-' + secondFeeKind} style={{
                    left: feeUsd / peak * 100 + '%', width: (secondFeeUsd - feeUsd) / peak * 100 + '%',
                  }} />}
                </span>
                <span>{annualFeeShare(row, balance)}</span>
              </span>}
              <ChevronDown size={17} aria-hidden="true" />
            </summary>
            <p>{row.basis}</p>
            <Sources sources={[row.source, ...(row.references ?? [])]} />
          </details>
        </li>;
      })}
    </ul>
  </div>;
}

function AnnualCostDownload({ filter, balance }: { filter: InvestingFilter; balance: AnnualBalance }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function download() {
    setBusy(true);
    setMessage('Preparing your workbook…');
    try {
      const { downloadInvestingCosts } = await import('./investingCostWorkbook');
      await downloadInvestingCosts(filter, balance);
      setMessage('Annual costs sent to downloads.');
    } catch {
      setMessage('Could not prepare the workbook. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="fi-export">
    <button className="fe-button" type="button" onClick={download} disabled={busy}>
      <Download size={16} aria-hidden="true" /> Download costs (Excel)
    </button>
    <p className="fi-export-status" role="status">{message}</p>
  </div>;
}

function DividendExamples({ shares, onChoose }: { shares: ExampleShares; onChoose: (count: ExampleShares) => void }) {
  const [hint, setHint] = useState('');
  const [open, setOpen] = useState(false);
  const { heading, description, examples } = dividendExamples(shares);
  const amounts = historicalPayments(shares);
  function select(count: ExampleShares) {
    setHint('');
    onChoose(count);
  }
  return <details className="fi-launch-detail fi-purification" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{heading}</summary>
    <p id="fi-purification" tabIndex={-1}>{description}</p>
    <div className="fi-example-choice">
      <fieldset className="fi-filter">
        <legend>Example shares</legend>
        <div className="fe-tabs">
          {exampleShares.map(n => <button type="button" key={n} aria-pressed={shares === n} onClick={() => select(n)}>{n}</button>)}
        </div>
      </fieldset>
      {open && <SpeakAnswer localOnly label="Say a share count" maxLength={70} onAnswer={answer => {
        const n = spokenExampleShares(answer);
        if (n) select(n);
        else setHint('Choose one example. Say “ten”, “one hundred” or “five hundred”.');
      }}/>}
    </div>
    {hint && <p className="fi-note" role="status">{hint}</p>}
    <div className="fi-payment-summary" aria-live="polite" aria-atomic="true">
      <p>Estimates for {shares} shares</p>
      {amounts.map(row => <div key={row.fund}>
        <span>{row.fund} · {row.period}</span>
        <strong>${row.amount.toFixed(2)}</strong>
        <span>of ${row.gross.toFixed(2)} in dividends</span>
      </div>)}
    </div>
    <div className="fi-market-files">{paymentFiles(shares).map((file, index) =>
      <a key={file.url} className={index ? 'fe-button' : 'fe-button fe-ink'} href={file.url} download={file.download}>
        <Download size={16} aria-hidden="true" />{file.title}
      </a>)}
    </div>
    <ul className="fi-purification-examples" role="list">
      {examples.map(example => <li key={example.fund} className="fi-evidence">
        <h3>{example.title}</h3>
        <p className="fi-period">{example.period}</p>
        <p>{example.calculation}</p>
        <p className="fi-question">{example.responsibility}</p>
        <Sources sources={example.sources} />
      </li>)}
    </ul>
  </details>;
}

function InvestingDownload({ filter, balance, shares = defaultShares, borough }: {
  filter?: InvestingFilter; balance: AnnualBalance; shares?: ExampleShares; borough?: AtlasBoroughId;
}) {
  const [result, setResult] = useState<{ text?: string } | null>(null);
  const output = useRef<HTMLTextAreaElement>(null);
  const area = !filter && boroughGeography.find(item => item.id === borough);
  const title = filter ? 'Comparison' : area ? area.name + ' research' : 'Research';
  const label = area ? title : title.toLowerCase();
  useEffect(() => {
    if (result?.text) {
      output.current?.focus();
      output.current?.select();
    }
  }, [result]);

  async function download() {
    const document = investingDocument(filter, balance, shares, borough);
    const { download } = investingGuideFile(borough);
    const filename = filter ? 'flow-us-investing-comparison.pdf' : shares === defaultShares ? download
      : download.replace(/\.pdf$/, '-' + shares + '-shares.pdf');
    try {
      await downloadReportPdf(filename, document);
      setResult({});
    }
    catch { setResult({ text: document.lines }); }
  }

  return <div className="fi-export">
    <button type="button" className={'fe-button' + (filter ? '' : ' fe-ink')} onClick={download}
      aria-label={'Download ' + label + ' (PDF)'}>
      <Download size={16} aria-hidden="true"/>
      <span><span className="fi-wide-label">Download </span>{label} (PDF)</span>
    </button>
    <p className="fi-export-status" role="status">{result && (result.text ? 'The download could not start. Copy the text below.' : title + ' sent to downloads.')}</p>
    {result?.text && <textarea className="fi-export-text" readOnly ref={output}
      aria-label={filter ? investingFilters[filter] + ' comparison text' : area ? title + ' text' : 'Investing research text'} value={result.text}/>}
  </div>;
}

function InvestingKit({ borough, name, filter, balance, shares }: {
  borough?: AtlasBoroughId; name?: string; filter: InvestingFilter; balance: AnnualBalance; shares: ExampleShares;
}) {
  const kit = investingKitFile(borough);
  const custom = filter !== 'all' || balance !== defaultAnnualBalance || shares !== defaultShares;
  const [status, setStatus] = useState<'ready' | 'busy' | 'sent' | 'failed'>('ready');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function save() {
    if (status === 'busy') return;
    const controller = new AbortController();
    request.current = controller;
    setStatus('busy');
    try {
      const { downloadSelectedKit } = await import('./personalizedKit');
      await downloadSelectedKit(borough, filter, balance, controller.signal, shares);
      if (!controller.signal.aborted) setStatus('sent');
    } catch {
      if (!controller.signal.aborted) setStatus('failed');
    }
  }

  const props = { className: 'fe-button fi-kit-link', 'aria-label': kit.title, 'aria-describedby': 'fi-kit-summary' };
  const label = <><FileArchive size={17} aria-hidden="true" /><span><span className="fi-wide-label">Download </span>{name ?? 'NYC'} research kit (ZIP)</span></>;
  return <>
    {custom
      ? <button type="button" {...props} disabled={status === 'busy'} onClick={save}>{label}</button>
      : <a {...props} href={kit.url} download={kit.download}>{label}</a>}
    <p id="fi-kit-summary">Kit includes {name ? 'the ' + name + ' launch plan' : 'all five borough plans'}, two volunteer tests and Excel trackers. <strong>{investingFilters[filter]} · ${balance.toLocaleString('en-US')} example{shares !== defaultShares && ' · ' + shares + ' shares'}</strong></p>
    {custom && <div className="fi-kit-status" role="status">
      {status === 'busy' && 'Preparing your PDFs and workbooks…'}
      {status === 'sent' && 'Your selected kit was sent to downloads.'}
      {status === 'failed' && <>Couldn’t prepare your selection. Try again or get all products at ${defaultAnnualBalance.toLocaleString('en-US')} with 100-share examples.
        {' '}<a href={kit.url} download={kit.download}>Download standard kit (ZIP)</a></>}
    </div>}
  </>;
}

const researchAreas = [
  { id: 'citywide', label: 'All NYC' } as const,
  ...boroughGeography.map(({ id, name }) => ({ id, label: name })),
];

type AreaSelection = { current: InvestingArea; onChoose: (area: InvestingArea) => void };

function DownloadArea({ current, onChoose }: AreaSelection) {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setExpanded(false);
    trigger.current?.focus();
  }
  return <div className="fi-download-area" onKeyDown={event => {
    if (expanded && event.key === 'Escape' && !event.defaultPrevented) close();
  }}>
    <button className="fi-area-trigger" type="button" ref={trigger} aria-expanded={expanded}
      aria-controls="fi-download-choices" onClick={() => setExpanded(!expanded)}>
      <MapPin size={16} aria-hidden="true"/>
      <strong>{researchAreas.find(item => item.id === current)?.label}</strong>
      <span>{expanded ? 'Close' : current === 'citywide' ? 'Choose borough' : 'Change area'}</span>
      <ChevronDown size={16} aria-hidden="true"/>
    </button>
    <div id="fi-download-choices" hidden={!expanded}>
      {expanded && <AreaChoices current={current} legend="Choose an area for downloads, findings and tests"
        onChoose={next => { close(); onChoose(next); }}/>}
    </div>
  </div>;
}

function AreaChoices({ current, onChoose, legend = 'Choose an area for the findings, kit and pilot' }: AreaSelection & { legend?: string }) {
  const [hint, setHint] = useState('');
  function choose(area: InvestingArea) {
    setHint('');
    onChoose(area);
  }
  function say(answer: string) {
    const spoken = answer.replace(/\b(?:the\s+)?borough\s+of\s+/gi, '').replace(/^(all (?:of )?new york city|all boroughs)$/i, 'All NYC');
    const result = resolveSpokenChoice(spoken, researchAreas);
    const area = result.certain && readInvestingArea(result.choices[0]?.id);
    if (area) choose(area);
    else setHint('Choose one borough or say “All NYC”. Your selection is unchanged.');
  }
  return <fieldset className="fi-area">
    <legend>{legend}</legend>
    <div className="fi-area-tiles">{researchAreas.map(({ id, label }) => <button type="button" key={id} aria-pressed={id === current}
      aria-controls="fi-area-findings fi-downloads" onClick={() => choose(id)}>{label}</button>)}</div>
    <SpeakAnswer localOnly label="Speak a borough" maxLength={80} onAnswer={say}/>
    {hint && <p role="status">{hint}</p>}
  </fieldset>;
}

export default function InvestingResearch({ selected = null, balanceParam = null, boroughParam = null }: {
  selected?: string | null; balanceParam?: string | null; boroughParam?: string | null;
}) {
  const filter = isInvestingFilter(selected) ? selected : 'all';
  const savedMap = savedAtlasPath(window.history.state?.flowAtlasReturn);
  const area = readInvestingArea(boroughParam);
  const savedOrigin = savedMap ? readAtlasSelection(new URL(savedMap, window.location.origin).searchParams) : null;
  const origin = area === 'citywide' ? null : area && area !== savedOrigin?.borough
    ? { borough: area, layer: 'finance' as const } : savedOrigin;
  const atlasReturn = origin ? atlasPath(origin) : atlasBasePath;
  const originBorough = origin?.borough;
  const boroughName = boroughGeography.find(item => item.id === originBorough)?.name;
  const areaBrief = marketBriefFile(originBorough);
  const invalid = selected !== null && !isInvestingFilter(selected);
  const products = investingProductsFor(filter);
  const explicitBalance = readAnnualBalance(balanceParam);
  const balance = explicitBalance ?? defaultAnnualBalance;
  const [shares, setShares] = useState<ExampleShares>(defaultShares);
  const costs = useRef<HTMLDetailsElement>(null);
  const activity = useRef<HTMLDetailsElement>(null);
  const [costsOpen, setCostsOpen] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [recovery, setRecovery] = useState<ServiceRecovery | null>(null);
  const serviceTiles = useRef<HTMLDivElement>(null);
  const recoveryTiles = useRef<HTMLDivElement>(null);
  const requestedProduct = useRef<{ filter: InvestingFilter; id: string } | null>(null);
  const currentArea = originBorough ?? 'citywide';
  function chooseArea(next: InvestingArea) {
    if (next !== currentArea) window.location.hash = investingFilterHref(filter, explicitBalance, next);
  }
  function chooseService(next: InvestingFilter) {
    requestedProduct.current = null;
    setRecovery(null);
    if (next !== filter || invalid) window.location.hash = investingFilterHref(next, explicitBalance, area);
  }
  function openChoice(request: ServiceChoice) {
    chooseService(request.filter);
    const name = request.product ?? request.fund;
    if (name) {
      const id = productHeadingId(request.filter, name);
      if (filter === request.filter) document.getElementById(id)?.focus();
      else requestedProduct.current = { filter: request.filter, id };
    } else {
      serviceTiles.current?.querySelector<HTMLButtonElement>(`button[value="${request.filter}"]`)?.focus();
    }
  }
  function chooseSpokenService(answer: string) {
    const request = spokenInvestingService(answer);
    if (request && 'filter' in request) openChoice(request);
    else setRecovery(request ?? { message: 'Choose a service tile or try speaking again. Screening includes Zoya.' });
  }
  function dismissChoices() {
    setRecovery(null);
    serviceTiles.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();
  }
  useEffect(() => {
    if (recovery?.choices) recoveryTiles.current?.querySelector('button')?.focus();
    else if (recovery) serviceTiles.current?.querySelector<HTMLButtonElement>('button[value="screening"]')?.focus();
  }, [recovery]);
  useEffect(() => {
    const target = requestedProduct.current;
    if (target?.filter === filter) document.getElementById(target.id)?.focus();
    requestedProduct.current = null;
  }, [filter]);
  function chooseBalance(next: AnnualBalance) {
    setRecovery(null);
    setVoiceHint('');
    if (next !== explicitBalance) window.location.hash = investingFilterHref(filter, next, area);
  }
  useEffect(() => {
    if (explicitBalance !== null && costs.current) costs.current.open = true;
  }, [explicitBalance]);
  useEffect(() => {
    // Respect the open disclosure when Back restores the unfiltered guide.
    if (area && activity.current) activity.current.open = true;
  }, [area]);
  const [comparison, demand, launch] = investingGuideSections;
  useEffect(() => {
    function focusFragment() {
      setRecovery(null);
      const section = investingGuideSections.find(item => '#' + item.id === window.location.hash);
      const id = window.location.hash.slice(1);
      if (!section && id !== 'fi-costs' && id !== 'fi-purification' && id !== 'fi-plan-assets' &&
        id !== 'fi-pilot-expenses' && id !== cashSettings.id) return;
      const heading = document.getElementById(id);
      const disclosure = heading?.closest('details');
      if (disclosure) disclosure.open = true;
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'start' });
    }
    // Initial fragment navigation can precede the lazy-loaded guide.
    focusFragment();
    window.addEventListener('hashchange', focusFragment);
    window.addEventListener('popstate', focusFragment);
    return () => {
      window.removeEventListener('hashchange', focusFragment);
      window.removeEventListener('popstate', focusFragment);
    };
  }, [filter, explicitBalance]);
  return <article className="fe-wrap fe-page fi-research">
    <div className="fi-map-return">
      <a className="fe-back" href={atlasReturn} aria-describedby={origin ? 'fi-map-context' : undefined}>‹ Muslim markets in New York</a>
      {origin && <span id="fi-map-context">{boroughName} · {atlasLayerLabels[origin.layer]}</span>}
    </div>
    <header className="fi-intro">
      <div>
        <p className="fe-overline"><Landmark size={15} aria-hidden="true" /> NYC finance research</p>
        <h1>Halal investing in New York</h1>
        <p className="fe-lede">{nycInvestingTakeaway}</p>
        <div className="fi-run-test">
          <a className="fe-button fe-ink" href={screeningPilotPath(originBorough)}>Run a customer test</a>
          <a className="fi-paid-link" href={paidPilotRoute(originBorough).path}>{boroughName ? 'Compare ' + boroughName + ' paid pilots' : 'Compare paid pilots'}</a>
        </div>
        <p className="fi-test-cue">One question. Free, $5 a month or neither?</p>
      </div>
      <div className="fi-downloads" id="fi-downloads">
        <DownloadArea current={currentArea} onChoose={chooseArea}/>
        <InvestingDownload key={[originBorough, balance, shares].join('/')} borough={originBorough} balance={balance} shares={shares}/>
        <InvestingKit key={[originBorough, filter, balance, shares].join('/')} borough={originBorough} name={boroughName} filter={filter} balance={balance} shares={shares}/>
        <p className="fe-date">Sources checked <time dateTime={investingReview.date}>{investingReview.label}</time></p>
      </div>
    </header>
    <nav className="fi-section-nav" aria-label="In this guide">{investingGuideSections.map(item =>
      <a key={item.id} href={'#' + item.id}>{item.label}</a>,
    )}</nav>
    <ScreeningExamplePanel/>

    <section aria-labelledby={comparison.id}>
      <div className="fi-section-head">
        <h2 id={comparison.id} tabIndex={-1}>{comparison.heading}</h2>
        <InvestingDownload key={[filter, balance, originBorough].join('/')} filter={filter} balance={balance} borough={originBorough}/>
      </div>
      <fieldset className="fi-filter">
        <legend>Filter by service</legend>
        <div className="fe-tabs" ref={serviceTiles}>
          {(Object.keys(investingFilters) as InvestingFilter[]).map(option => <button
            type="button" key={option} value={option} aria-pressed={filter === option} aria-controls="fi-results"
            aria-describedby={recovery && !recovery.choices && option === 'screening' ? 'fi-service-feedback' : undefined}
            onClick={() => chooseService(option)}
          >{investingFilters[option]}</button>)}
        </div>
        <SpeakAnswer localOnly label="Speak a service" maxLength={160} onAnswer={chooseSpokenService}
          onActivityChange={active => { if (active) setRecovery(null); }}/>
        <p className="fi-note" role="status" id="fi-service-feedback">{recovery?.message ?? 'Say “compare funds” or name HLAL, SPUS, Zoya or Robinhood cash account.'}</p>
        {recovery?.choices && <div className="fi-voice-recovery" onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); dismissChoices(); }
        }}>
          <div className="fe-tabs" ref={recoveryTiles} role="group" aria-label="Robinhood products" aria-describedby="fi-service-feedback">
            {recovery.choices.map(choice =>
              <button key={choice.product} type="button" onClick={() => openChoice(choice)}>{choice.label}</button>,
            )}
          </div>
          <button type="button" className="fe-small-link" onClick={dismissChoices}>Dismiss choices</button>
        </div>}
      </fieldset>
      <details className="fi-cost-method" ref={costs} onToggle={event => setCostsOpen(event.currentTarget.open)}>
        <summary id="fi-costs">Compare annual costs</summary>
        <div className="fi-cost-body">
          <fieldset className="fi-filter">
            <legend>Example balance</legend>
            <div className="fe-tabs">
              {annualBalances.map(option => <button type="button" key={option} aria-pressed={option === balance}
                onClick={() => chooseBalance(option)}>${option.toLocaleString('en-US')}</button>)}
            </div>
          </fieldset>
          {costsOpen && <SpeakAnswer localOnly label="Speak a balance" maxLength={80} onAnswer={answer => {
            const next = spokenAnnualBalance(answer);
            if (next !== null) chooseBalance(next);
            else setVoiceHint('Choose $100, $1,000, $10,000 or $25,000.');
          }}/>}
          {voiceHint && <p className="fi-note" role="status">{voiceHint}</p>}
          <div className="fi-section-head fi-cost-heading">
            <h3 aria-live="polite" aria-atomic="true">{annualFeeHeading(balance)}</h3>
            <AnnualCostDownload key={filter + balance} filter={filter} balance={balance} />
          </div>
          <p className="fi-note">{annualCostNote}</p>
          <AnnualFees filter={filter} balance={balance} />
          <p className="fi-note">{investingCostNote}</p>
            {(filter === 'all' || filter === 'screening') && <section className="fi-monthly-offers" aria-labelledby="fi-offer-heading">
              <h3 id="fi-offer-heading">How does $5 a month compare?</h3>
              <p>Compare eight monthly offers from four screeners. In Excel, open Screening prices to change the proposed $5 price and compare annual plans.</p>
              <p><a href="/cities/new-york#business-finance-costs">See monthly and annual prices side by side</a></p>
              <p><a href="#fi-pilot-expenses">Estimate your own pilot expenses</a></p>
              <div className="fi-market-files">
                {monthlyScreeningFiles.map(file => <a key={file.url} className="fe-button" href={file.url} download={file.download}>
                  <Download size={16} aria-hidden="true"/>{file.title}
                </a>)}
              </div>
            </section>}
        </div>
      </details>
      {(filter === 'all' || filter === 'fund') && <details className="fi-launch-detail fi-fund-holdings">
        <summary>{fundHoldings.heading}</summary>
        <table>
          <caption>{fundHoldings.period}</caption>
          <thead><tr><th scope="col">Company</th><th scope="col">SPUS</th><th scope="col">HLAL</th></tr></thead>
          <tbody>{fundHoldings.rows.map(row => <tr key={row.company}>
            <th scope="row">{row.company}</th><td>{row.spus}</td><td>{row.hlal}</td>
          </tr>)}</tbody>
          <tfoot><tr><th scope="row">{fundHoldings.combined.company}</th><td>{fundHoldings.combined.spus}</td><td>{fundHoldings.combined.hlal}</td></tr></tfoot>
        </table>
        <p>{fundHoldings.note}</p><Sources sources={fundHoldings.sources}/>
      </details>}
      <p className="fi-count" role="status">{invalid && 'Unknown service category. Showing all products. '}{products.length} {products.length === 1 ? 'product' : 'products'} shown</p>
      <ul id="fi-results" className={filter === 'all' ? 'fi-products fi-compact' : 'fi-products'} role="list" aria-label="Product comparison">
        {products.map(product => <li key={filter + '/' + product.name} className="fi-product">
          <header>
            <p className="fi-label">{investingFilters[product.kind]}</p>
            <h3 id={productHeadingId(product.kind, product.name)} tabIndex={-1}>{product.name}</h3>
            <p className="fi-price">{product.price}</p>
            {filter !== 'all' && <>
              <p className="fi-period">{product.period}</p>
              <p className="fi-product-summary">{product.summary}</p>
            </>}
          </header>
          <details open={filter !== 'all'}>
            <summary><span>Costs and sources<span className="sr-only"> for {product.name}</span></span><ChevronDown size={17} aria-hidden="true" /></summary>
            {filter === 'all' && <div className="fi-product-context">
              <p className="fi-period">{product.period}</p>
              <p className="fi-product-summary">{product.summary}</p>
            </div>}
            <dl>
              <div><dt>What’s included</dt><dd>{product.service}</dd></div>
              <div><dt>Costs to check</dt><dd>{product.cost}</dd></div>
              {product.renewal && <div><dt>How to stop renewal</dt><dd>{product.renewal}</dd></div>}
              <div><dt>Ask before choosing</dt><dd>{product.question}
                {product.kind === 'fund' && <> <a href="#fi-purification">See two dividend purification examples</a></>}
                {product.cashExample && <> <a href={'#' + cashSettings.id}>Check uninvested cash</a></>}
              </dd></div>
            </dl>
            <Sources sources={product.sources} />
          </details>
        </li>)}
      </ul>
    </section>

    <section className="fi-findings" aria-labelledby={demand.id}>
      <h2 id={demand.id} tabIndex={-1}>{demand.heading}</h2>
      <p className="fi-note">{investingDemandNote}</p>
      {investingEvidence.map(group => {
        const findings = group.local ? localInvestingFindings(originBorough) : group.findings;
        const count = findings.length + (findings.length === 1 ? ' finding' : ' findings');
        return <details className="fi-evidence-group" key={group.title} ref={group.local ? activity : undefined}>
          <summary><h3>{group.title} <small>{group.local && boroughName ? boroughName + ' · ' : ''}{count}</small></h3></summary>
          {group.local && <>
            <AreaChoices current={currentArea} onChoose={chooseArea}/>
            <span className="sr-only" role="status">{boroughName ?? 'All NYC'} · {count}</span>
            {originBorough && <div className="fi-area-files">
              <a href={areaBrief.url} download={areaBrief.download}><Download size={16} aria-hidden="true"/>{boroughName} brief (PDF)</a>
              <a href={boroughInvestingPlanPath(originBorough)}>Open {boroughName} plan</a>
            </div>}
          </>}
          <ul id={group.local ? 'fi-area-findings' : undefined} className="fi-evidence-list" role="list">
            {findings.map(finding => <li key={finding.title} className="fi-evidence">
              <h4>{finding.title}</h4>
              <p className="fi-period">{finding.period}</p>
              <p>{finding.finding}</p>
              <p className="fi-question">{finding.question}</p>
              <Sources sources={finding.sources} />
            </li>)}
          </ul>
        </details>;
      })}
      <InvestingBenchmarks borough={originBorough} />
      <a className="fe-button" href={screeningPilotPath(originBorough)}>Test the $5 option with {boroughName ?? 'NYC'} volunteers</a>
    </section>

    <section className="fi-findings" aria-labelledby={launch.id}>
      <h2 id={launch.id} tabIndex={-1}>{launch.heading}</h2>
      <a className="fe-button" href={originBorough ? boroughInvestingPlanPath(originBorough) : boroughInvestingPlansPath}>
        {boroughName ? 'Open the ' + boroughName + ' investing plan' : 'Choose a borough investing plan'}
      </a>
      <CashSettings/>
      <DividendExamples shares={shares} onChoose={setShares}/>
      <ul className="fi-evidence-list" role="list">
        {investingChecks.map(finding => <li key={finding.title} className="fi-evidence">
          <h3>{finding.title}</h3>
          <p className="fi-period">{finding.period}</p>
          <p>{finding.finding}</p>
          <p className="fi-question">{finding.question}</p>
          <Sources sources={finding.sources} />
        </li>)}
      </ul>
    </section>
    <nav className="fe-crosslinks" aria-label="Related NYC research">
      <a href={atlasReturn}>Open the borough map</a>
      <a href="/#/entry/new-york?industry=52">Open the finance industry plan</a>
    </nav>
  </article>;
}
