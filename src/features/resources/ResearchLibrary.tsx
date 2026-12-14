import { useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, BookOpen } from 'lucide-react';
import { downloadReportPdf } from '../../lib/textReportPdf';
import CityBuying from './CityBuying';
import { bankAccessReport, isResearchTopic, researchChecked, researchSources, researchTopics, resourceNotes, type ResearchTopic } from './researchSources';
import './resources.css';

function BankAccess() {
  const [metric, setMetric] = useState<'percent' | 'households'>('percent');
  const rows = bankAccessReport.boroughs;
  const percent = metric === 'percent';
  const max = percent ? 15 : 80000;
  return <section className="fr-bank" aria-labelledby="fr-bank-heading">
    <div className="fr-bank-copy">
      <span className="fe-overline">Household finances · 2023</span>
      <h2 id="fr-bank-heading">Who could face a barrier to funding an account?</h2>
      <p>New York City estimated that <strong>238,900 households</strong> lived without a bank account, or 7.0% of city households. Ask prospective users which funding methods they can actually use.</p>
      <a href={bankAccessReport.url} target="_blank" rel="noreferrer">Read the city’s research brief <ArrowUpRight size={15}/></a>
    </div>
    <div className="fr-chart">
      <div className="fr-metrics" role="group" aria-label="Bank access measure">
        <button type="button" aria-pressed={percent} onClick={() => setMetric('percent')}>Share of households</button>
        <button type="button" aria-pressed={!percent} onClick={() => setMetric('households')}>Household count</button>
      </div>
      <table><caption>{percent ? 'Estimated share of borough households without a bank account' : 'Estimated households without a bank account by borough'}</caption>
        <tbody>{rows.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>
          <span className="fr-track" aria-hidden="true"><i style={{width: (row[metric] / max * 100) + '%'}}/></span>
          <strong>{percent ? row.percent.toFixed(1) + '%' : row.households.toLocaleString('en-US')}</strong>
        </td></tr>)}</tbody>
      </table>
      <p className="fr-chart-note">Rounded estimates for all households. The city publishes its total separately. Religious affiliation and investing interest require separate evidence.</p>
      <details className="fr-history"><summary>Compare with 2021</summary>
        <table><caption>The citywide estimate fell by 2.4 percentage points between 2021 and 2023. Both columns show the share of all households in each area.</caption>
          <thead><tr><th scope="col">Area</th><th scope="col">2021</th><th scope="col">2023</th></tr></thead>
          <tbody>{[bankAccessReport.city, ...rows].map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{row.percent2021.toFixed(1)}%</td><td>{row.percent.toFixed(1)}%</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  </section>;
}

export default function ResearchLibrary({ selected }: { selected: string | null }) {
  const topic = isResearchTopic(selected) ? selected : undefined;
  const rows = researchSources.filter(row => !topic || row.topic === topic);
  const [feedback, setFeedback] = useState<{ topic?: ResearchTopic; message: string } | null>(null);
  async function download() {
    try { await downloadReportPdf('flow-nyc-sources-' + (topic ?? 'all') + '.pdf', { title: topic ? researchTopics[topic] : 'New York research sources', subtitle: 'Source notes for New York City', lines: resourceNotes(topic) }); setFeedback({ topic, message: 'Source notes sent to downloads.' }); }
    catch { setFeedback({ topic, message: 'The download could not start. The source links are available below.' }); }
  }
  return <article className="fe-wrap fe-page fr-library">
    <a className="fe-back" href="#/">‹ Home</a>
    <div className="fe-intro"><div><p className="fe-overline"><BookOpen size={16}/> New York research</p>
      <h1>Find the right source</h1>
      <p className="fe-lede">Choose the question you’re working on. See what the publisher measured, when it was measured, and where the evidence stops.</p></div>
      <button className="fe-button" onClick={download}><ArrowDownToLine size={17}/>Download source notes (PDF)</button></div>
    <nav className="fr-topics" aria-label="Research topics">
      <a href="#/nyc/sources" aria-current={!topic ? 'page' : undefined}>All topics</a>
      {(Object.entries(researchTopics) as [ResearchTopic, string][]).map(([key, label]) => <a key={key} href={'#/nyc/sources?topic=' + key} aria-current={topic === key ? 'page' : undefined}>{label}</a>)}
    </nav>
    <p className="fr-count" role="status">{selected && !topic && 'Unknown topic. Showing all sources. '}{rows.length} sources · Checked {researchChecked}{feedback && feedback.topic === topic && ' · ' + feedback.message}</p>
    {topic === 'households' && <BankAccess/>}
    {topic === 'buyers' && <CityBuying/>}
    <ul className="fr-list">{rows.map(row => <li key={row.url}>
      <div><small>{researchTopics[row.topic]}</small><h2>{row.question}</h2><p>{row.limit}</p></div>
      <div className="fr-citation"><span>{row.scope} · {row.period}</span>
        <a href={row.url} target="_blank" rel="noreferrer">{row.title} <ArrowUpRight size={15}/></a>
        {row.references?.map(reference => <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer">{reference.title} <ArrowUpRight size={15}/></a>)}
        <small>{row.publisher}</small></div>
    </li>)}</ul>
    <div className="fe-crosslinks"><a href="#/entry/new-york">Open the NYC plan</a><a href="/nyc/muslim-markets">Explore the borough map</a><a href="#/nyc/compare">Compare two industries</a><a href="/nyc/investing">Compare investing services</a></div>
  </article>;
}
