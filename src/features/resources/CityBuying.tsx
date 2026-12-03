import { ArrowUpRight } from 'lucide-react';
import { awardExample, buyerTools, procurementReport, repeatPurchaseCheck } from './procurement';

export default function CityBuying() {
  const { categories, note, source, total, volume } = procurementReport;
  return <section aria-labelledby="fr-buying-heading">
    <div className="fr-bank">
      <div className="fr-bank-copy">
        <p className="fe-overline">NYC procurement · FY 2026</p>
        <h2 id="fr-buying-heading">What did City agencies buy?</h2>
        <p><strong>{total}</strong> in awarded procurement value across mayoral agencies.</p>
        <p className="mt-2">{volume} from {source.period}.</p>
        <a className="min-h-11 content-center" href={source.url} target="_blank" rel="noreferrer">
          Read the FY 2026 report <ArrowUpRight aria-hidden="true" size={15}/>
        </a>
      </div>
      <div className="fr-chart">
        <table className="tabular-nums">
          <caption>FY 2026 awarded procurement value by category</caption>
          <thead>
            <tr className="border-b border-[var(--fe-line)]">
              <th scope="col" className="!w-auto">Category</th><th scope="col" className="!w-auto !text-right">USD</th><th scope="col" className="!w-auto !pr-0 !text-right">Share</th>
            </tr>
          </thead>
          <tbody>{categories.map(row => <tr className="border-b border-[var(--fe-line)]" key={row.name}>
            <th scope="row" className="!w-auto">{row.name}</th><td className="pr-2 text-right">{row.value}</td><td className="text-right">{row.share}</td>
          </tr>)}</tbody>
        </table>
        <p className="fr-chart-note">{note}</p>
      </div>
    </div>
    <div className="mx-1 mb-6 grid gap-4 md:grid-cols-2">
      {buyerTools.map(tool => <div key={tool.heading} className="rounded-lg border border-[var(--fe-line)] bg-white p-4">
        <h3 className="font-semibold">{tool.heading}</h3>
        <p className="mt-2 max-w-prose text-sm text-[var(--fe-muted)]">{tool.instructions}</p>
        <a className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4" href={tool.source.url} target="_blank" rel="noreferrer">
          Open {tool.source.title} <ArrowUpRight aria-hidden="true" size={15}/>
        </a>
      </div>)}
    </div>
    <details className="fr-history mx-1 mb-6">
      <summary>Check whether an agency buys repeatedly</summary>
      <p className="max-w-prose text-[var(--fe-muted)]">{repeatPurchaseCheck}</p>
      <p className="mt-2 max-w-prose text-[var(--fe-muted)]"><strong>{awardExample.source.period}.</strong> {awardExample.reading}</p>
      <a className="inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4" href={awardExample.source.url} target="_blank" rel="noreferrer">
        Read the award notice <ArrowUpRight aria-hidden="true" size={15}/>
      </a>
    </details>
  </section>;
}
