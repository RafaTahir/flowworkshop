import { ArrowDownToLine, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { awardExample, buyerBriefDownloadPath, buyerBriefFilename, buyerTools, goodsBuyerExample, procurementReport, repeatPurchaseCheck } from './procurement';
import { schoolFoodExample, schoolMealRequests } from '../nyc/schoolFoodPurchase';
import { atlasPath, defaultAtlasSelection } from '../nyc/boroughAtlasRoute';
import { summerHalalMeals, summerHalalMealsFragment } from '../nyc/summerHalalMeals';
import './resources.css';

export default function CityBuying({ standalone = false }: { standalone?: boolean }) {
  const { categories, note, source, total, volume } = procurementReport;
  const [downloadMessage, setDownloadMessage] = useState('');
  async function downloadWorkbook() {
    try {
      const { downloadSelectionWorkbook } = await import('../../lib/selectionWorkbook');
      await downloadSelectionWorkbook('flow-nyc-city-buyers.xlsx', {
        title: 'New York City procurement', subtitle: source.period,
        sheets: [{
          name: 'Procurement', columns: ['Category', 'Transactions', 'Awarded value (USD billions, rounded)', 'Share by value', 'Your notes'],
          description: source.scope + '. ' + note, widths: [38, 25, 32, 20, 48], barColumn: 1, editableColumns: [4],
          numberFormats: [undefined, '#,##0', '0.0', '0%'],
          rows: categories.map(row => [row.name, row.count, Number(row.value.slice(1, -1)), Number.parseFloat(row.share) / 100, null]),
        }, { name: 'Sources', columns: ['Publisher', 'Document'], widths: [34, 80],
          rows: [source, ...procurementReport.references].map(ref => [source.publisher, { text: ref.title, hyperlink: ref.url }]),
        }],
      });
      setDownloadMessage('Procurement workbook sent to downloads.');
    } catch { setDownloadMessage('The workbook could not download. Try again.'); }
  }
  const Container = standalone ? 'article' : 'section';
  const Heading = standalone ? 'h1' : 'h2';
  return <Container className={standalone ? 'fe-wrap fe-page fr-buyers fr-buyers-page' : 'fr-buyers'} aria-labelledby="fr-buying-heading">
    {standalone && <a className="fe-back" href="/nyc/industries">‹ NYC industries</a>}
    <div className="fr-bank">
      <div className="fr-bank-copy">
        <p className="fe-overline">Procurement · FY 2026</p>
        <Heading id="fr-buying-heading">{standalone ? 'New York City buyers' : 'What did City agencies buy?'}</Heading>
        <p>NYC mayoral agencies recorded <strong>{volume}</strong> worth <strong>{total}</strong> in contract value. Compare six categories and see where to look for a buyer for your product.</p>
        <p className="fr-buyer-period">{source.period}</p>
        <a className="fe-button fe-ink" href={buyerBriefDownloadPath.replace(/\.txt$/, '.pdf')} download={buyerBriefFilename.replace(/\.txt$/, '.pdf')}>
          <ArrowDownToLine aria-hidden="true" size={16}/>Download city buyer notes (PDF)
        </a>
        <button className="fe-button" type="button" onClick={downloadWorkbook}>Download procurement data (.xlsx)</button>
        <p role="status">{downloadMessage}</p>
      </div>
      <div className="fr-chart">
        <table className="tabular-nums">
          <caption>FY 2026 procurement by category</caption>
          <thead>
            <tr className="border-b border-[var(--fe-line)]">
              <th scope="col">Category</th><th scope="col">Transactions</th><th scope="col">Awarded value</th>
            </tr>
          </thead>
          <tbody>{categories.map(row => <tr className="border-b border-[var(--fe-line)]" key={row.name}>
            <th scope="row">{row.name}</th><td>{row.count.toLocaleString('en-US')}</td><td>{row.value}<small>{row.share} of total</small></td>
          </tr>)}</tbody>
        </table>
        <details className="fr-history fr-buyer-method"><summary>What the figures measure</summary>
          <p>{source.limit} {note}</p>
          <ul className="fr-buyer-links">{[source, ...procurementReport.references].map(ref =>
            <li key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}</ul>
        </details>
      </div>
    </div>
    <section className="fr-buyer-example" aria-labelledby="fr-buyer-example-heading">
      <h2 id="fr-buyer-example-heading">{goodsBuyerExample.title}</h2>
      <p>{goodsBuyerExample.reading}</p>
      <p>{goodsBuyerExample.action}</p>
      <ul className="fr-buyer-links">{goodsBuyerExample.sources.map(ref =>
        <li key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}</ul>
    </section>
    <div className="mx-1 mb-6 grid gap-4 md:grid-cols-2">
      {buyerTools.map(tool => <div key={tool.heading} className="rounded-lg border border-[var(--fe-line)] bg-white p-4">
        <h3 className="font-semibold">{tool.heading}</h3>
        <p className="mt-2 max-w-prose text-sm text-[var(--fe-muted)]">{tool.instructions}</p>
        <a className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4" href={tool.source.url} target="_blank" rel="noreferrer">
          Open {tool.source.title} <ArrowUpRight aria-hidden="true" size={15}/>
        </a>
      </div>)}
    </div>
    <details className="fr-history mx-1">
      <summary>{schoolFoodExample.title}</summary>
      <p className="fr-buyer-period">{schoolFoodExample.period}</p>
      <p>{schoolFoodExample.reading}</p><p>{schoolFoodExample.action}</p>
      <a className="inline-flex min-h-11 items-center gap-1 font-semibold underline" href={schoolFoodExample.source.url} target="_blank" rel="noreferrer">{schoolFoodExample.source.title}<ArrowUpRight aria-hidden="true" size={15}/></a>
      <h3 className="mt-4 font-semibold">{summerHalalMeals.title}</h3>
      <p className="fr-buyer-period">{summerHalalMeals.period}</p>
      <p>{summerHalalMeals.total} listed summer halal meal locations citywide. {summerHalalMeals.supplierCheck}</p>
      <ul className="fr-buyer-links">
        <li><a href={atlasPath({ ...defaultAtlasSelection, layer: 'schools' }) + '#' + summerHalalMealsFragment}>Explore halal school meals by borough</a></li>
        {summerHalalMeals.sources.map(ref => <li key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}
      </ul>
      <h3 className="mt-4 font-semibold">{schoolMealRequests.title}</h3>
      <p>{schoolMealRequests.reading}</p><p>{schoolMealRequests.action}</p>
      <ul className="fr-buyer-links">{[schoolMealRequests.report, schoolMealRequests.source].map(ref =>
        <li key={ref.url}><a href={ref.url} target="_blank" rel="noreferrer">{ref.title}</a></li>)}</ul>
    </details>
    <details className="fr-history mx-1 mb-6">
      <summary>Check whether an agency buys repeatedly</summary>
      <p className="max-w-prose text-[var(--fe-muted)]">{repeatPurchaseCheck}</p>
      <p className="mt-2 max-w-prose text-[var(--fe-muted)]"><strong>{awardExample.source.period}.</strong> {awardExample.reading}</p>
      <a className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4" href={awardExample.source.url} target="_blank" rel="noreferrer">
        Read the award notice <ArrowUpRight aria-hidden="true" size={15}/>
      </a>
    </details>
    {standalone && <nav className="fe-crosslinks" aria-label="New York market research">
      <a href="/#/entry/new-york">Open the NYC action plan</a>
    </nav>}
  </Container>;
}
