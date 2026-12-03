import { useState } from 'react';
import { ArrowUpRight, Download, Landmark } from 'lucide-react';
import { downloadText } from '../../lib/downloadText';
import {
  investingChecks, investingComparisonText, investingCostNote, investingDemandNote, investingEvidence, investingFilters,
  investingProductsFor, investingResearchText, investingReview, type InvestingFilter, type InvestingSource,
} from './investingResearchData';
import './investingResearch.css';

function Sources({ sources }: { sources: InvestingSource[] }) {
  return <ul className="fi-sources" role="list" aria-label="Sources">
    {sources.map(item => <li key={item.url}>
      <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title} <ArrowUpRight size={14} aria-hidden="true" /></a>
    </li>)}
  </ul>;
}

export default function InvestingResearch() {
  const [filter, setFilter] = useState<InvestingFilter>('all');
  const products = investingProductsFor(filter);
  return <article className="fe-wrap fe-page fi-research">
    <a className="fe-back" href="#/nyc/muslim-markets">‹ Muslim markets in New York</a>
    <header className="fi-intro">
      <div>
        <p className="fe-overline"><Landmark size={15} aria-hidden="true" /> NYC finance research</p>
        <h1>Halal investing in New York</h1>
        <p className="fe-lede">Compare what US investors pay, see where there’s local activity, and check what’s still unknown about demand.</p>
      </div>
      <div>
        <button type="button" className="fe-button fe-ink" onClick={() => downloadText('flow-nyc-halal-investing-research.txt', investingResearchText())}>
          <Download size={16} aria-hidden="true" /> Download research
        </button>
        <p className="fe-date">Sources checked <time dateTime={investingReview.date}>{investingReview.label}</time></p>
      </div>
    </header>

    <section aria-labelledby="fi-products">
      <div className="fi-section-head">
        <h2 id="fi-products">Compare US products</h2>
        <button type="button" className="fe-button" onClick={() => downloadText('flow-us-investing-comparison.txt', investingComparisonText(filter))}>
          <Download size={16} aria-hidden="true" /> Download comparison
        </button>
      </div>
      <p className="fi-note">{investingCostNote}</p>
      <fieldset className="fi-filter">
        <legend>Filter by service</legend>
        <div className="fe-tabs">
          {(Object.keys(investingFilters) as InvestingFilter[]).map(option => <button
            type="button" key={option} aria-pressed={filter === option} aria-controls="fi-results" onClick={() => setFilter(option)}
          >{investingFilters[option]}</button>)}
        </div>
      </fieldset>
      <p className="fi-count" role="status">{products.length} {products.length === 1 ? 'product' : 'products'} shown</p>
      <ul id="fi-results" className="fi-products" role="list" aria-label="Product comparison">
        {products.map(product => <li key={product.name} className="fi-product">
          <header>
            <p className="fi-label">{investingFilters[product.kind]}</p>
            <h3>{product.name}</h3>
            <p className="fi-price">{product.price}</p>
            <p className="fi-period">{product.period}</p>
          </header>
          <dl>
            <div><dt>What’s included</dt><dd>{product.service}</dd></div>
            <div><dt>Costs to check</dt><dd>{product.cost}</dd></div>
            <div><dt>Ask before choosing</dt><dd>{product.question}</dd></div>
          </dl>
          <Sources sources={product.sources} />
        </li>)}
      </ul>
    </section>

    <section className="fi-findings" aria-labelledby="fi-demand">
      <h2 id="fi-demand">What the evidence says about NYC demand</h2>
      <p className="fi-note">{investingDemandNote}</p>
      {investingEvidence.map(group => <section className="fi-evidence-group" key={group.title}>
        <h3>{group.title}</h3>
        <ul className="fi-evidence-list" role="list">
          {group.findings.map(finding => <li key={finding.title} className="fi-evidence">
            <h4>{finding.title}</h4>
            <p className="fi-period">{finding.period}</p>
            <p>{finding.finding}</p>
            <p className="fi-question">{finding.question}</p>
            <Sources sources={finding.sources} />
          </li>)}
        </ul>
      </section>)}
    </section>

    <section className="fi-findings" aria-labelledby="fi-checks">
      <h2 id="fi-checks">Questions to check before choosing</h2>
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
      <a href="#/nyc/muslim-markets">Open the borough map</a>
      <a href="#/entry/new-york?industry=52">Open the finance industry plan</a>
    </nav>
  </article>;
}
