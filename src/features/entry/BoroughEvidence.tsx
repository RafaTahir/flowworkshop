import { FileSpreadsheet, FileText } from 'lucide-react';
import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute';
import { bankAccessReport, bankAccessSummary } from '../nyc/bankAccess';
import { boroughMarketEvidence, cellularSource } from './boroughMarketEvidence';
import { marketBriefFile, marketEvidenceFile } from './investingBenchmarks';
import './boroughEvidence.css';

function WorkbookLink() {
  return <a href={marketEvidenceFile.url} download={marketEvidenceFile.download}>
    <FileSpreadsheet size={17} aria-hidden="true"/>Compare all five (Excel)
  </a>;
}

export function BoroughSnapshot({ borough }: { borough: AtlasBoroughId }) {
  const row = boroughMarketEvidence.find(item => item.id === borough);
  if (!row) return null;
  const brief = marketBriefFile(borough);
  return <section className="fe-borough-snapshot" aria-labelledby="borough-snapshot-title">
    <div>
      <p className="fe-overline">{row.name} · {row.period}</p>
      <h2 id="borough-snapshot-title">{row.check}</h2>
      <p>{row.finding} <a href={row.source.url} aria-label={'Source · ' + row.source.title} target="_blank" rel="noreferrer">{row.filing ? 'Branch announcement' : 'Source'}</a>
        {row.filing && <> · <a href={row.filing.url} target="_blank" rel="noreferrer">SEC filing</a></>}
      </p>
      <p>{bankAccessSummary(borough)} <a href={bankAccessReport.url} target="_blank" rel="noreferrer">NYC household data</a></p>
    </div>
    <div className="fe-borough-files">
      <a href={brief.url} download={brief.download}>
        <FileText size={17} aria-hidden="true"/>{row.name} brief (PDF)
      </a>
      <WorkbookLink/>
    </div>
  </section>;
}

export function BoroughAccessChart() {
  return <section className="fe-borough-chart" aria-labelledby="borough-chart-title">
    <div>
      <p className="fe-overline">Mobile access · 2025</p>
      <h2 id="borough-chart-title">Testing on mobile data</h2>
      <p>Try the demo with Wi-Fi off. Can a volunteer read a stock report and resume after a dropped connection?</p>
      <p>These estimates cover all households. They cannot tell us who invests or who would pay.</p>
      <div className="fe-borough-files"><WorkbookLink/></div>
    </div>
    <div>
      <table>
        <caption>Households with only a cellular internet subscription</caption>
        <thead><tr><th scope="col">Borough</th><th scope="col">Share</th><th scope="col">Margin</th></tr></thead>
        <tbody>{boroughMarketEvidence.map(row => <tr key={row.id}>
          <th scope="row">{row.name}</th>
          <td><span><i aria-hidden="true" style={{ width: row.share + '%' }}/>{row.share.toFixed(1)}%</span></td>
          <td>±{row.margin.toFixed(1)}</td>
        </tr>)}</tbody>
      </table>
      <p>Approximate 90% margins of error in percentage points. <a href={cellularSource.url}>{cellularSource.title}</a></p>
    </div>
  </section>;
}
