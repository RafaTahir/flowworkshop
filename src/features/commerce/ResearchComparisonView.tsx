import { ArrowDown, ArrowUpRight } from 'lucide-react';
import ComparisonDownloads from './ComparisonDownloads';
import { cityHubPath } from '../../data/cityReleases';
import { MarketChart, MarketReading } from '../cities/MarketBriefing';
import '../cities/marketBriefing.css';
import {
  comparisonResearch, comparisonTopics,
  type ComparisonCity, type ComparisonTopic,
} from './comparisonResearch';
import type { MarketWorkbookPair } from './offer';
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
        {series.insight && <MarketReading series={series}/>}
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
    <ComparisonDownloads key={pair.first + '/' + pair.second + '/' + topic} pair={pair} comparison={comparison} />
  </section>;
}
