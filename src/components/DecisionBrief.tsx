import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, AlertCircle, FileText, Printer, ShieldCheck } from 'lucide-react';
import type { DecisionPlan } from '../lib/decisionPlan';
import type { GlobeCity } from '../data/globeCities';
import { LAUNCH_COVERAGE } from '../data/launchCoverage';
import { cityGuideHref } from '../lib/cityGuideRoute';
import { CITY_BUSINESS } from '../data/cityBusiness';
import { CITY_MARKET_CONTEXT, MARKET_CONTEXT_CREDITS } from '../data/cityMarketContext';
import { BRIEF_FIELDS, buildDecisionBrief, type BriefGateState } from '../lib/decisionBrief';
import { CRITERIA, nonNegativeNumber } from '../lib/decisionMath';
import { isPublicSourceUrl } from '../lib/feasibility';
import { createBriefPrintSession } from '../lib/briefPrint';
import { describeRunway } from '../lib/runway';
import './DecisionBrief.css';

interface Props { plan: DecisionPlan; cities: GlobeCity[] }

const GATE_LABELS: Record<BriefGateState, string> = {
  documented: 'Evidence present',
  review: 'Review needed',
  advice: 'Specialist advice',
  open: 'Research open',
};

function money(value: number | null, currency: string) {
  if (value === null) return 'Unknown';
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code', maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString('en', { maximumFractionDigits: 2 })}`;
  }
}

function SourceLink({ url, children }: { url: string; children: React.ReactNode }) {
  return <a className="brief-source-link" href={url} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={12} aria-hidden="true" /></a>;
}

export default function DecisionBrief({ plan, cities }: Props) {
  const root = useRef<HTMLElement>(null);
  const printSession = useRef(createBriefPrintSession());
  const printButton = useRef<HTMLButtonElement>(null);
  const [printPrepared, setPrintPrepared] = useState(false);
  const [printError, setPrintError] = useState('');
  const preparePrint = useCallback(() => {
    if (!root.current) return;
    printSession.current.prepare(root.current.querySelectorAll('details'));
    setPrintPrepared(true);
  }, []);
  const restorePrint = useCallback(() => {
    printSession.current.restore();
    setPrintPrepared(false);
  }, []);
  useEffect(() => {
    // Native print events are not guaranteed in embedded browsers. Keep a
    // manual recovery path; returning from print() is not proof of success.
    const session = printSession.current;
    window.addEventListener('beforeprint', preparePrint);
    window.addEventListener('afterprint', restorePrint);
    return () => {
      window.removeEventListener('beforeprint', preparePrint);
      window.removeEventListener('afterprint', restorePrint);
      session.restore(); // Restore the DOM without scheduling unmounted state.
    };
  }, [preparePrint, restorePrint]);
  const printBrief = () => {
    setPrintError('');
    preparePrint();
    try { window.print(); }
    catch { restorePrint(); setPrintError('The print dialog could not open. Native printing may be unavailable in this browser. Try your browser’s Print command.'); }
  };
  const returnToReading = () => {
    restorePrint();
    printButton.current?.focus();
  };
  const today = new Date().toISOString().slice(0, 10);
  const brief = buildDecisionBrief(plan, cities, today);
  const openGates = brief.gateCount - brief.documented;
  const contextCount = cities.filter(city => CITY_MARKET_CONTEXT[city.id]?.facts.length).length;

  if (!cities.length) return <section className="flow-decision-brief brief-empty" aria-labelledby="brief-empty-heading"><FileText size={30} aria-hidden="true" /><h2 id="brief-empty-heading">A clear brief starts with a shortlist.</h2><p>Add a city to the comparison to bring your business brief, assumptions and open questions together.</p></section>;

  return <section ref={root} className="flow-decision-brief" aria-labelledby="flow-brief-heading">
    <header className="brief-cover">
      <div className="brief-masthead"><span className="brief-wordmark">flow<span> / Decision brief</span></span><span className="brief-draft-label">Research draft · not an approval</span></div>
      <div className="brief-cover-title"><div><p className="brief-kicker">THE CASE FOR YOUR NEXT LOCATION</p><h2 id="flow-brief-heading">{plan.business.trim() || 'Your next move.'}</h2><p className="brief-cover-deck">{plan.goal.trim() || 'Define what success looks like in your business brief above.'}</p></div><div className="brief-print-controls"><button ref={printButton} type="button" onClick={printBrief}><Printer size={16} aria-hidden="true" />Print brief</button><span>Snapshot viewed {today} · UTC</span>{printPrepared && <div className="brief-print-recovery"><p role="status">Prepared for printing: all evidence and source sections are expanded. If no dialog appears or you have finished or canceled, return to reading view. Native printing may be unavailable in this browser.</p><button type="button" onClick={returnToReading}>Return to reading view</button></div>}{printError && <span className="brief-print-error" role="status">{printError}</span>}</div></div>
      <div className="brief-cover-footer"><span><ShieldCheck size={15} aria-hidden="true" />Evidence, assumptions and gaps in one place.</span><p>Prepared from this browser’s current workspace. No city is recommended or approved.</p></div>
    </header>

    <div className="brief-body">
      <section className="brief-mandate" aria-labelledby="brief-mandate-heading">
        <div className="brief-section-heading"><div><p className="brief-kicker">01 / THE MANDATE</p><h3 id="brief-mandate-heading">One brief. {cities.length} {cities.length === 1 ? 'possibility' : 'possibilities'}.</h3></div><span className="brief-section-aside">Shortlist order, not a ranking</span></div>
        <dl className="brief-mandate-grid">{BRIEF_FIELDS.filter(field => field.key !== 'goal').map(field => <div key={field.key}><dt>{field.label}</dt><dd className={!plan[field.key].trim() ? 'brief-unknown' : undefined}>{plan[field.key].trim() || 'Not specified'}</dd></div>)}</dl>
        {brief.missingBriefFields.length > 0 && <p className="brief-callout"><AlertCircle size={16} aria-hidden="true" /><span><strong>Define the decision first.</strong> Missing: {brief.missingBriefFields.map(field => field.label.toLowerCase()).join(', ')}. Recorded evidence can match an incomplete brief; that does not establish suitability.</span></p>}
        <div className="brief-stat-grid">
          <div><span className="brief-stat-value">{brief.documented}<small> / {brief.gateCount}</small></span><strong>Feasibility records supported</strong><p>Dated user evidence for the current brief. Not a compliance score.</p></div>
          <div><span className="brief-stat-value">{openGates}</span><strong>Feasibility records unresolved</strong><p>{brief.advice ? `${brief.advice} marked for specialist advice. ` : ''}Includes missing evidence and required scope reviews.</p></div>
          <div><span className="brief-stat-value">{brief.completeCosts}<small> / {cities.length}</small></span><strong>Cost scenarios filled</strong><p>Six usable inputs, including cash. Presence does not validate a quote.</p></div>
        </div>
      </section>

      <section className="brief-city-section" aria-labelledby="brief-city-heading">
        <div className="brief-section-heading"><div><p className="brief-kicker">02 / THE SHORTLIST</p><h3 id="brief-city-heading">What the record says.</h3></div><span className="brief-section-aside">{brief.review ? `${brief.review} records or ratings need scope review` : 'No automatic winner'}</span></div>
        <div className="brief-city-grid">{brief.cities.map((row, index) => <article className="brief-city" key={row.city.id}>
          <header><div><span className="brief-city-country">{row.city.country}</span><h4>{row.city.name}</h4></div><span className="brief-city-number">{String(index + 1).padStart(2, '0')}</span></header>
          <dl className="brief-city-snapshot"><div><dt>Your preference</dt><dd>{row.preference === null ? row.preferenceStatus : <>{row.preference.toFixed(2)} <small>/ 5</small></>}</dd></div><div><dt>Year-one assumption</dt><dd>{money(row.totals.yearOne, row.cost.currency)}</dd></div></dl>
          <div className="brief-gate-progress"><div><span>Feasibility evidence</span><strong>{row.documented} / {row.gates.length}</strong></div><div className="brief-progress-segments" aria-hidden="true">{row.gates.map(gate => <span key={gate.id} className={`brief-gate-${gate.state}`} />)}</div><p>{row.gates.filter(gate => gate.state !== 'documented').length ? 'Unresolved research remains.' : 'All five records have support. Not legal clearance.'}</p></div>
          <ul className="brief-city-flags"><li>{CITY_MARKET_CONTEXT[row.city.id]?.facts.length ? `${CITY_MARKET_CONTEXT[row.city.id].facts.length} dated context observations` : 'Market context not connected'}</li><li>{row.notes ? 'General evidence notes recorded' : 'No general evidence notes'}</li><li>{row.missingCosts.length ? `${row.missingCosts.length} cost inputs missing or invalid` : 'All cost inputs supplied by you'}</li></ul>
          <div className="brief-next-action"><span>NEXT RESEARCH ACTION</span><strong>{row.actions[0].title}</strong><p>{row.actions[0].detail}</p></div>
          <a className="brief-jump" href={`#brief-record-${row.city.id}`} onClick={event => { event.preventDefault(); document.getElementById(`brief-record-${row.city.id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); document.getElementById(`brief-record-${row.city.id}`)?.focus({ preventScroll: true }); }}>Review evidence & next steps<ArrowDown size={13} aria-hidden="true" /></a>
        </article>)}</div>
        <p className="brief-footnote">A preference score reflects your ratings and weights, not market quality. Current-scope evidence means the recorded business brief matches; it does not mean the source is current, true or independently verified.</p>
      </section>

      <section aria-labelledby="brief-economics-heading">
        <div className="brief-section-heading"><div><p className="brief-kicker">03 / YOUR ECONOMIC ASSUMPTIONS</p><h3 id="brief-economics-heading">A budget, with the blanks left in.</h3></div><span className="brief-section-aside">User inputs · no live quotes</span></div>
        {brief.mixedCurrencies && <p className="brief-callout"><AlertCircle size={16} aria-hidden="true" /><span><strong>Different currencies: {brief.currencies.join(', ')}.</strong> Amounts are not directly comparable. No foreign-exchange conversion or cheapest-city claim is made.</span></p>}
        <div className="brief-table-scroll" role="region" aria-label="Your cost assumptions by city" tabIndex={0}><table className="brief-table brief-cost-table"><caption>Original currencies and explicit unknowns. Amounts shown to two decimal places where needed.</caption><thead><tr><th scope="col">Your inputs</th>{brief.cities.map(row => <th scope="col" key={row.city.id}>{row.city.name}<span>{row.cost.currency}</span></th>)}</tr></thead><tbody>
          {brief.cities[0].costFields.map(field => <tr key={field.key}><th scope="row">{field.label}</th>{brief.cities.map(row => <td key={row.city.id} className={nonNegativeNumber(row.cost[field.key]) === null ? 'brief-unknown' : undefined}>{money(nonNegativeNumber(row.cost[field.key]), row.cost.currency)}</td>)}</tr>)}
          <tr className="brief-total-row"><th scope="row">Monthly burn</th>{brief.cities.map(row => <td key={row.city.id}>{money(row.totals.monthly, row.cost.currency)}</td>)}</tr>
          <tr className="brief-total-row"><th scope="row">Year-one cost</th>{brief.cities.map(row => <td key={row.city.id}>{money(row.totals.yearOne, row.cost.currency)}</td>)}</tr>
          <tr className="brief-total-row"><th scope="row">12-month cash gap</th>{brief.cities.map(row => <td key={row.city.id}>{money(row.fundingGap, row.cost.currency)}</td>)}</tr>
          <tr className="brief-total-row"><th scope="row">Runway after setup</th>{brief.cities.map(row => <td key={row.city.id}>{describeRunway(row.cost,row.totals).label}<small className="runway-detail">{describeRunway(row.cost,row.totals).detail}</small>{row.totals.shortfall && <small className="brief-cash-gap">Cash does not cover setup</small>}</td>)}</tr>
        </tbody></table></div>
        <div className="brief-definition-grid"><p><strong>How the model works</strong>Monthly burn = premises + payroll + services + other. Year one = setup + 12 × monthly burn. Runway = max(0, cash − setup) ÷ monthly burn; zero monthly burn has no finite estimate. Cash gap = max(0, year-one cost − starting cash).</p><p><strong>What the model leaves out</strong>No revenue, tax, financing, inflation or FX. Filing fees are not launch budgets. A budget review records your explanation and date against the current inputs and brief. It does not verify quotes or guarantee freshness. Blank or invalid is unknown, never zero.</p></div>
        <div className="brief-budget-records">{brief.cities.map(row=><article className="brief-budget-record" key={row.city.id}><h4>{row.city.name} · budget provenance</h4><strong>{row.budgetReview.state==='recorded'?'Review recorded by you':row.budgetReview.state==='needs_review'?'Inputs or evidence need review':'Review record incomplete'}</strong><p>{row.budgetReview.review.note||'No explanation of quotes and assumptions recorded.'}</p><small>Review date: {row.budgetReview.review.reviewedOn||'Not dated'}</small>{isPublicSourceUrl(row.budgetReview.review.sourceUrl)&&<p><SourceLink url={row.budgetReview.review.sourceUrl}>Your supporting source</SourceLink></p>}<p>One record for the whole budget. Not independent or per-line quote verification. Recheck age, exclusions and applicability before relying on it.</p></article>)}</div>
      </section>

      <section aria-labelledby="brief-priorities-heading">
        <div className="brief-section-heading"><div><p className="brief-kicker">04 / YOUR PREFERENCE MODEL</p><h3 id="brief-priorities-heading">Make the trade-offs explicit.</h3></div><span className="brief-section-aside">Subjective fit · not a city index</span></div>
        <div className="brief-table-scroll" role="region" aria-label="Your preference ratings and weights" tabIndex={0}><table className="brief-table brief-priority-table"><caption>Ratings are 1–5. “Review” means a saved rating has not been confirmed for this brief.</caption><thead><tr><th scope="col">Criterion / relative weight</th>{brief.cities.map(row => <th scope="col" key={row.city.id}>{row.city.name}</th>)}</tr></thead><tbody>
          {CRITERIA.map(criterion => <tr key={criterion.id}><th scope="row">{criterion.label}<span>Weight {plan.weights[criterion.id] ?? criterion.weight}</span></th>{brief.cities.map(row => { const rating = row.ratings.find(item => item.id === criterion.id)!; return <td key={row.city.id}>{rating.score === null ? <span className="brief-unknown">Not rated</span> : <span className="brief-rating"><strong>{rating.score} <small>/ 5</small></strong>{!rating.current && <span className="brief-review-label">Review</span>}</span>}</td>; })}</tr>)}
          <tr className="brief-total-row"><th scope="row">Weighted preference</th>{brief.cities.map(row => <td key={row.city.id}>{row.preference === null ? row.preferenceStatus : `${row.preference.toFixed(2)} / 5`}</td>)}</tr>
        </tbody></table></div>
        <p className="brief-footnote">Score = sum of your ratings × relative weights ÷ sum of weights. All five ratings must be present and reviewed for the current model, sector, goal and timing, with a positive weight total. A high preference never clears a feasibility blocker.</p>
      </section>

      <section aria-labelledby="brief-records-heading">
        <div className="brief-section-heading"><div><p className="brief-kicker">05 / THE RESEARCH RECORD</p><h3 id="brief-records-heading">What still needs a human answer.</h3></div><span className="brief-section-aside">Edit in Feasibility, Priorities, Costs & Evidence</span></div>
        <div className="brief-records">{brief.cities.map(row => <article className="brief-record" key={row.city.id} id={`brief-record-${row.city.id}`} tabIndex={-1}>
          <header><div><span className="brief-city-country">{row.city.country}</span><h4>{row.city.name}</h4></div><a href={`#/city/${row.city.id}`}>Open city guide<ArrowUpRight size={13} aria-hidden="true" /></a></header>
          <div className="brief-record-columns"><div className="brief-gate-list"><h5>Feasibility evidence · {row.documented} / {row.gates.length}</h5>{row.gates.map(gate => <details className={`brief-gate-detail brief-gate-${gate.state}`} key={gate.id}><summary><span>{gate.label}</span><small>{GATE_LABELS[gate.state]}</small></summary><div className="brief-detail-content"><p className="brief-gate-instruction">{gate.nextStep}</p><dl className="brief-gate-meta"><div><dt>Your assessment</dt><dd>{({ unknown: 'Not checked', needs_advice: 'Needs specialist advice', confirmed: 'Confirmed in my research', not_applicable: 'Not applicable to my case' })[gate.record.status]}</dd></div><div><dt>Reviewed on</dt><dd>{gate.record.reviewedOn || 'Not dated'}</dd></div></dl><p className={gate.record.note.trim() ? 'brief-evidence-text' : 'brief-unknown'}>{gate.record.note.trim() || 'No finding or not-applicable reason recorded.'}</p>{isPublicSourceUrl(gate.record.sourceUrl) ? <SourceLink url={gate.record.sourceUrl}>Recorded source</SourceLink> : <p className="brief-footnote">{gate.record.status === 'not_applicable' ? 'No valid source URL recorded. A not-applicable reason may count without a URL.' : 'No valid source URL recorded.'}</p>}</div></details>)}</div>
          <div className="brief-action-list"><h5>Next research actions</h5><ol>{row.actions.map(action => <li key={action.key}><strong>{action.title}</strong><p>{action.detail}</p></li>)}</ol></div></div>
          {LAUNCH_COVERAGE[row.city.id] && <div className="brief-launch-bridge"><div><span>ADDITIONAL SOURCE-LINKED RESEARCH</span><strong>{LAUNCH_COVERAGE[row.city.id].title}</strong><p>{LAUNCH_COVERAGE[row.city.id].scope} This route is not automatically matched to or completed by your brief.</p></div><a href={cityGuideHref(row.city.id,'Launch path')}>Read launch research<ArrowUpRight size={14} aria-hidden="true"/></a></div>}
          <details className="brief-general-notes"><summary>General evidence & open questions<span>{row.notes ? 'Notes present' : 'No notes yet'}</span></summary><div className="brief-detail-content"><p className="brief-footnote">Your notes are shown verbatim. Flow does not verify their claims, source dates or relevance to the current brief.</p><p className="brief-evidence-text">{row.notes || 'Nothing recorded. Add supporting research and unresolved questions in the Evidence tab.'}</p></div></details>
        </article>)}</div>
      </section>

      <section className="brief-source-section" aria-labelledby="brief-sources-heading">
        <div className="brief-section-heading"><div><p className="brief-kicker">06 / SOURCE REGISTER</p><h3 id="brief-sources-heading">Trace the facts. Keep the boundaries.</h3></div><span className="brief-section-aside">Context packs: {contextCount} / {cities.length} cities</span></div>
        <p className="brief-footnote">Official setup guidance and dated market observations are separate from your research. A source-read date is not an observation date, effective date or freshness guarantee. Different places, boundaries and periods are not normalized.</p>
        {brief.cities.map(({ city }) => { const business = CITY_BUSINESS[city.id]; const context = CITY_MARKET_CONTEXT[city.id]; const credit = MARKET_CONTEXT_CREDITS[city.id]; return <details className="brief-source-register" key={city.id}><summary><span>{city.name}</span><small>{business?.facts.length || 0} setup facts · {context?.facts.length || 0} market observations</small></summary><div className="brief-detail-content"><h5>Official setup guidance</h5>{business ? <><p>{business.summary}</p><div className="brief-source-facts">{business.facts.map(fact => <article key={fact.label}><div className="brief-source-fact-heading"><h6>{fact.label}</h6><span>{fact.scope} scope</span></div><strong>{fact.value}</strong><p>{fact.detail}</p><SourceLink url={fact.sourceUrl}>{fact.sourceLabel}</SourceLink><small>Source read: {fact.checkedAt}</small></article>)}</div></> : <p className="brief-unknown">No setup fact pack is connected for this city.</p>}<h5>Dated market observations</h5>{context ? <><div className="brief-source-facts">{context.facts.map(fact => <article key={fact.label}><div className="brief-source-fact-heading"><h6>{fact.label}</h6><span>{fact.scope} scope</span></div><strong>{fact.value}</strong><p className="brief-observation">Observed: {fact.observedPeriod}</p><p>{fact.detail}</p><SourceLink url={fact.sourceUrl}>{fact.sourceLabel}</SourceLink><small>Source read: {fact.checkedAt}</small></article>)}</div><ul className="brief-context-limits">{context.limitations.map(limit => <li key={limit}>{limit}</li>)}</ul>{credit && <div className="brief-attribution"><p>{credit.notice}</p><SourceLink url={credit.url}>{credit.label}</SourceLink>{credit.links?.map(link=><div key={link.url}><SourceLink url={link.url}>{link.label}</SourceLink></div>)}</div>}</> : <p className="brief-unknown">No market-context pack is connected. Local demand, salary and premises assumptions still need independent research.</p>}</div></details>; })}
      </section>

      <footer className="brief-limits"><div><FileText size={21} aria-hidden="true" /><h3>A decision aid.<br />Not a decision-maker.</h3></div><div><p>This record does not provide legal, tax, investment or immigration advice, confirm demand, validate costs, or authorize a launch. Five feasibility records do not cover every requirement. Verify the activity, entity, people and address with the responsible authorities or advisers.</p><p>The print layout is prepared to include the full research notes, source details and attribution for these cities. Linked launch-route research opens separately; its full text is not included in this brief. This is a static snapshot, not a restorable workspace backup. It contains private business inputs; share it deliberately.</p><p className="brief-print-note">Print brief requests your browser’s print dialog with every evidence and source section expanded. Native printing may be unavailable in this browser. If a preview opens, check it before saving or printing. When the browser reports printing has ended, your open and closed sections are restored. Otherwise, use Return to reading view to restore them. Flow cannot confirm that a file was saved or a copy was printed.</p><p>Flow · Research draft · Viewed {today} (UTC) · No account, team approvals or independent verification.</p></div></footer>
    </div>
  </section>;
}
