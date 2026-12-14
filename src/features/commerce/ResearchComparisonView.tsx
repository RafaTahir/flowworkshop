import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Check, FileSpreadsheet, FileText, Link2 } from 'lucide-react';
import { cityHubPath } from '../../data/cityReleases';
import { downloadFile } from '../../lib/downloadText';
import { MarketChart, SpendingReading } from '../cities/MarketBriefing';
import '../cities/marketBriefing.css';
import {
  comparisonResearch, comparisonTopics,
  type ComparisonCity, type ComparisonTopic, type ResearchComparison,
} from './comparisonResearch';
import { marketWorkbookPricingPath, type MarketWorkbookPair } from './offer';
import { guideFromComparison } from './comparisonLinks';

function CityFindings({ city, topic }: { city: ComparisonCity; topic: ComparisonTopic }) {
  const { id, name, focus, series, finding, rivals, pilot, sources } = city;
  const titleId = 'comparison-' + id;
  return <article aria-label={name} className="comparison-city" id={'findings-' + id} tabIndex={-1}>
    <div className="comparison-name">
      <h3>{name}</h3>
      <a href={guideFromComparison(id, topic)} aria-label={'Open ' + name + ' guide'}>Guide <ArrowUpRight size={15} /></a>
    </div>
    {focus && <p className="comparison-focus">{focus}</p>}
    {series && <>
      <h4 id={titleId}>{series.title}</h4>
      <p className="small">{series.scope} · {series.period}</p>
      <MarketChart series={series} headingId={titleId} />
      <div>
        {series.insight && <SpendingReading series={series}/>}
        <p className="small chart-note">{series.note}</p>
      </div>
    </>}
    {rivals && <ul className="comparison-offers">{rivals.map(rival =>
      <li key={rival.name}>
        <a href={rival.source.url}>{rival.name} <ArrowUpRight size={14} /></a>
        <p>{rival.offer}</p>
        <p className="small">{rival.channel} · {rival.scope}</p>
      </li>)}</ul>}
    {finding && <div className="comparison-finding">
      {series && <p className="eyebrow">{rivals ? 'Also in the city guide' : 'Local figures · ' + finding.scope}</p>}
      <h4>{finding.title}</h4>
      <p>{finding.detail}</p>
      <p className="small">{series && !rivals ? finding.period : finding.scope + ' · ' + finding.period}</p>
    </div>}
    {pilot && <div className="comparison-pilot">
      <h4>What to test</h4><p>{pilot.hypothesis}</p>
      <h4>First experiment</h4><p>{pilot.test}</p>
      <a href={cityHubPath(id) + '#city-launch-checklist'}>View the 90-day plan <ArrowUpRight size={15} /></a>
    </div>}
    <details className="comparison-sources">
      <summary>Sources ({sources.length})</summary>
      <ul>{sources.map(source => <li key={source.url}><a href={source.url}>{source.title} <ArrowUpRight size={13} /></a></li>)}</ul>
    </details>
  </article>;
}

function ComparisonActions({ comparison, pair }: { comparison: ResearchComparison; pair: MarketWorkbookPair }) {
  const [working, setWorking] = useState<'pdf' | 'xlsx' | null>(null);
  const [status, setStatus] = useState('');
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function download(format: 'pdf' | 'xlsx') {
    if (working) return;
    const label = format === 'pdf' ? 'PDF' : 'Excel file';
    const filename = ['flow', pair.first, pair.second, comparison.topic].join('-') + '.' + format;
    setWorking(format);
    setStatus('Preparing your ' + label + '…');
    try {
      let file: Blob;
      if (format === 'pdf') {
        const { buildComparisonPdf } = await import('./comparisonPdf');
        if (!active.current) return;
        const bytes = buildComparisonPdf(comparison);
        file = new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' });
      } else {
        const [{ comparisonWorkbook }, { buildSelectionWorkbook }] = await Promise.all([
          import('./comparisonWorkbook'), import('../../lib/selectionWorkbook'),
        ]);
        if (!active.current) return;
        const bytes = await buildSelectionWorkbook(comparisonWorkbook(comparison));
        file = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      }
      if (!active.current) return;
      downloadFile(filename, file);
      setStatus(label + ' sent to downloads.');
    } catch {
      if (active.current) setStatus('Couldn’t prepare the ' + label + '. Please try again.');
    } finally {
      if (active.current) setWorking(null);
    }
  }

  async function copyLink() {
    // Build a public research URL even when this page was opened from a receipt.
    const url = new URL(marketWorkbookPricingPath(pair), location.origin);
    url.searchParams.set('topic', comparison.topic);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
      setShareUrl('');
    } catch {
      setShareUrl(url.href);
    }
  }

  return <div className="comparison-actions">
    <div className="comparison-files">
      <button type="button" className="button report-button" disabled={!!working} onClick={() => void download('pdf')}>
        <FileText size={17} />Download PDF
      </button>
      <button type="button" className="button outline" disabled={!!working} onClick={() => void download('xlsx')}>
        <FileSpreadsheet size={17} />Download Excel
      </button>
      <button type="button" className="button copy-comparison" onClick={() => void copyLink()}>
        {copied ? <Check size={17} /> : <Link2 size={17} />}{copied ? 'Link copied' : 'Copy link'}
      </button>
    </div>
    <p className="small" role="status">{status || (comparison.topic === 'opportunity'
      ? 'Excel includes a results tab for each city. Compare two offers and track sales and costs.'
      : comparison.label + ' for both cities, with sources.')}</p>
    {shareUrl && <p className="small">Copy this link <a href={shareUrl}>{shareUrl}</a></p>}
  </div>;
}

interface ComparisonProps {
  pair: MarketWorkbookPair;
  topic: ComparisonTopic;
  onTopic: (topic: ComparisonTopic) => void;
}

export default function ResearchComparisonView({ pair, topic, onTopic }: ComparisonProps) {
  const comparison = comparisonResearch(pair, topic);
  return <section className="comparison" id="comparison" aria-labelledby="preview-title">
    <div className="section-head">
      <h2 id="preview-title" tabIndex={-1} aria-label={'Compare ' + comparison.cities.map(city => city.name).join(' and ')}>
        {comparison.cities.map(({ id, name }) =>
          <a key={id} href={'#findings-' + id}>{name}<ArrowDown size={17} aria-hidden="true"/></a>
        )}
      </h2>
      <a className="city-link" href="#city-pair">Change cities</a>
    </div>
    <div className="topics" role="group" aria-label="Comparison topic">
      {comparisonTopics.map(({ key, label }) => <button type="button" key={key}
        aria-pressed={topic === key} onClick={() => onTopic(key)}>{label}</button>)}
    </div>
    <p className="small comparison-context" aria-live="polite">{comparison.note}</p>
    <div className="evidence-pair">
      {comparison.cities.map(city => <CityFindings key={city.id + topic} city={city} topic={topic} />)}
    </div>
    <ComparisonActions key={pair.first + '/' + pair.second + '/' + topic} pair={pair} comparison={comparison} />
  </section>;
}
