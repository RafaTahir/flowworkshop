import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, ChevronDown, Check, ExternalLink, X } from 'lucide-react';
import { cityHubPath, isReleasedCity, releasedCities, type ReleasedCityId } from '../../data/cityReleases';
import { cityMarketEvidence, marketTopics } from '../cities/evidence';
import { marketWorkbookOffer as offer, marketWorkbookPricingPath, readMarketWorkbookPair, type MarketWorkbookPair as Pair, type MarketWorkbookStatus } from './offer';

const samplePath = '/pricing/flow-workbook-sample.xlsx';
const cities = new Map(releasedCities.map(city => [city.id, city]));
const regions = [...new Set(releasedCities.map(city => city.region))];
const sheets = ['Weighted decision scorecard', 'Market evidence with source links', 'Pilot budget and break-even calculator', '90-day plan for both cities'];

function pairFromAddress(): Pair {
  const params = new URLSearchParams(location.search);
  const incoming = params.get('city') ?? '';
  const first = isReleasedCity(incoming) ? incoming : 'new-york';
  return readMarketWorkbookPair(first, params.get('compare')) ?? { first, second: first === 'london' ? 'new-york' : 'london' };
}

function CityCard({ id, onChoose }: { id: ReleasedCityId; onChoose: () => void }) {
  const city = cities.get(id)!;
  return <button className="city-photo" type="button" onClick={onChoose} aria-label={`Change ${city.name}`} aria-haspopup="dialog">
    <img alt="" src={`/cities/flyovers/${id}-mobile.webp`} width="640" height="500" />
    <span className="city-caption"><small>{city.country}</small><strong>{city.name}</strong></span>
    <span className="change-city"><ChevronDown size={17} aria-hidden="true" /></span>
  </button>;
}

function CityPicker({ id, excluded, onChoose, onClose }: { id: ReleasedCityId; excluded: ReleasedCityId; onChoose: (id: ReleasedCityId) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    node.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    return () => { node.close(); trigger?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={dialog} className="picker" aria-labelledby="choose-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="picker-inner">
      <header><h2 id="choose-title">Choose a city</h2><button type="button" className="close" aria-label="Close city picker" onClick={onClose}><X size={20} /></button></header>
      {regions.map(region => <section key={region}><h3>{region}</h3><div className="city-choices">{releasedCities.filter(city => city.region === region).map(city =>
        <button key={city.id} type="button" disabled={city.id === excluded} aria-pressed={id === city.id} onClick={() => onChoose(city.id)}>{city.name}{id === city.id && <Check size={15} aria-hidden="true" />}</button>
      )}</div></section>)}
    </div>
  </dialog>;
}

function Purchase({ pair, session, cancelled, recoverAny, selectPair }: { pair: Pair; session: string | null; cancelled: boolean; recoverAny: boolean; selectPair: (pair: Pair) => void }) {
  const [status, setStatus] = useState<MarketWorkbookStatus | null>(null);
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const requestInFlight = useRef(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ action: 'status' });
    if (!recoverAny) { query.set('city', pair.first); query.set('compare', pair.second); }
    if (session) query.set('session_id', session);
    setFailure(''); setStatus(null);
    fetch(offer.endpoint + '?' + query, { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const payload = await response.json();
        if (controller.signal.aborted) return;
        if (typeof payload.available !== 'boolean') throw new Error();
        const recovered = readMarketWorkbookPair(payload.order?.first, payload.order?.second);
        if (recoverAny && recovered && (recovered.first !== pair.first || recovered.second !== pair.second)) {
          selectPair(recovered);
          return;
        }
        setStatus(payload);
      }).catch(() => { if (!controller.signal.aborted) setFailure('Purchase availability could not be checked.'); });
    return () => controller.abort();
  }, [pair.first, pair.second, session, attempt, recoverAny, selectPair]);

  async function checkout() {
    if (requestInFlight.current || !status?.available) return;
    requestInFlight.current = true;
    setBusy(true); setFailure('');
    try {
      const response = await fetch(offer.endpoint + '?action=checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pair),
      });
      if (!response.ok) throw new Error();
      const { url } = await response.json();
      const dest = new URL(url);
      if (dest.origin !== 'https://checkout.stripe.com') throw new Error();
      if (active.current) location.assign(dest.href);
    } catch {
      if (active.current) { setBusy(false); setFailure('Checkout could not open. Please try again.'); }
      requestInFlight.current = false;
    }
  }
  const order = status?.order;
  const download = order && offer.endpoint + '?' + new URLSearchParams({ action: 'download', session_id: order.sessionId });
  return <div className="purchase" id="purchase">
    <div className="purchase-status" role="status">
      {failure || (cancelled ? 'Checkout was cancelled. Your city pair is still here.' : null)}
      {order?.state === 'paid' && <p>Your workbook for {cities.get(order.first)?.name} and {cities.get(order.second)?.name} is ready.</p>}
      {order?.state === 'open' && <p>Your checkout is still available for this pair.</p>}
      {order?.state === 'pending' && <p>Waiting for payment confirmation. Check again in a moment.</p>}
      {(order?.state === 'refunded' || order?.state === 'disputed') && <p>Downloads for this payment are closed.</p>}
      {order?.state === 'expired' && <p>This checkout expired. You can start a new one.</p>}
      {session && status && !order && <p>We couldn’t find this order here. Open the return link in the browser used for checkout.</p>}
      {!failure && !status && 'Checking purchase availability…'}
      {status && !status.available && !order && <p>Sales haven’t opened yet. You can explore the comparison and download a free sample now.</p>}
    </div>
    {order?.state === 'paid' && download ? <a className="button solid" href={download} download><ArrowDownToLine size={17} />Download your workbook</a>
      : order?.state === 'open' && order.resumeUrl ? <a className="button solid" href={order.resumeUrl}>Resume checkout <ArrowRight size={17} /></a>
      : order?.state === 'pending' || (!status && failure) ? <button className="button solid" onClick={() => setAttempt(n => n + 1)}>Check again</button>
      : session && status && !order ? <a className="button solid" href={marketWorkbookPricingPath(pair)}>Return to comparison <ArrowRight size={17} /></a>
      : status?.available ? <button className="button solid" disabled={busy} onClick={checkout}>{busy ? 'Opening checkout…' : status.mode === 'test' ? 'Try test checkout' : 'Buy workbook · ' + offer.priceLabel}<ArrowRight size={17} /></button>
      : <a className="button solid" href={samplePath} download><ArrowDownToLine size={17} />Download free sample</a>}
    <p className="small">{order?.state === 'paid' ? 'Keep the file. You can download it again in this browser for 90 days.' : status?.available ? (status.mode === 'test' ? 'Test mode. Use Stripe test payment details.' : 'One payment through Stripe. Applicable tax is shown at checkout. Download in this browser for 90 days.') : 'Sample workbook · New York City and London · Excel (.xlsx)'}</p>
  </div>;
}

function Comparison({ pair }: { pair: Pair }) {
  const [topic, setTopic] = useState<typeof marketTopics[number]['key']>('demand');
  const [pdfStatus, setPdfStatus] = useState('');
  async function downloadComparison() {
    const topicName = marketTopics.find(item => item.key === topic)!.label;
    const names = [cities.get(pair.first)!.name, cities.get(pair.second)!.name];
    try {
      const { downloadReportPdf } = await import('../../lib/textReportPdf');
      const lines = [pair.first, pair.second].flatMap((id, i) => {
        const finding = cityMarketEvidence[id][topic][0];
        return [names[i], finding.title, finding.detail, finding.scope + ' · ' + finding.period,
          ...finding.sources.map(src => src.title + ' — ' + src.url), ''];
      });
      await downloadReportPdf('flow-' + pair.first + '-' + pair.second + '-' + topic + '.pdf', {
        title: names.join(' and '), subtitle: topicName + ' comparison', lines, headings: names,
      });
      setPdfStatus('Comparison PDF sent to downloads.');
    } catch { setPdfStatus('The PDF could not download. Try again.'); }
  }
  return <section className="comparison" aria-labelledby="preview-title">
    <div className="section-head"><h2 id="preview-title">Compare the evidence</h2>
      <p>One finding per city, taken from its guide.</p></div>
    <div className="topics" role="group" aria-label="Comparison topic">{marketTopics.map(({key,label}) => <button type="button" key={key} aria-pressed={topic === key} onClick={() => setTopic(key)}>{label}</button>)}</div>
    <div className="evidence-pair" aria-live="polite">{[pair.first, pair.second].map(id => {
      const finding = cityMarketEvidence[id][topic][0];
      return <article key={id}><a className="city-link" href={cityHubPath(id)}>{cities.get(id)!.name} <ArrowRight size={14} /></a>
        <h3>{finding.title}</h3><p>{finding.detail}</p><p className="small">{finding.scope} · {finding.period}</p>
        <ul>{finding.sources.map(source => <li key={source.url}><a href={source.url}>{source.title} <ExternalLink size={12} /></a></li>)}</ul>
      </article>;
    })}</div>
    <button className="button outline" type="button" onClick={downloadComparison}><ArrowDownToLine size={16} />Download this comparison (PDF)</button>
    <span className="small" role="status">{pdfStatus}</span>
  </section>;
}

export default function Pricing() {
  const [pair, setPair] = useState(pairFromAddress);
  const [picker, setPicker] = useState<keyof Pair | null>(null);
  const [params, setParams] = useState(() => new URLSearchParams(location.search));
  const session = params.get('session_id');
  const selectPair = useCallback((next: Pair) => {
    history.replaceState(null, '', marketWorkbookPricingPath(next));
    setPair(next); setParams(new URLSearchParams(location.search));
  }, []);
  const returnRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // The receipt opens where the file can be collected, also on a narrow screen.
    if (session || params.get('checkout') === 'cancelled') {
      returnRef.current?.scrollIntoView({block: 'start'});
      returnRef.current?.focus({preventScroll:true});
    }
  }, [params, session]);
  useEffect(() => {
    function restore() { setPair(pairFromAddress()); setParams(new URLSearchParams(location.search)); setPicker(null); }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  function choose(id: ReleasedCityId) {
    if (!picker) return;
    const next = { ...pair, [picker]: id };
    selectPair(next); setPicker(null);
  }
  return <div className="studio">
    <a className="skip" href="#plans">Skip to pricing</a>
    <header className="site-head"><a className="wordmark" href="/" aria-label="Flow home">flow<span>.</span></a><a href="/#city-directory"><ArrowLeft size={15} />City guides</a></header>
    <main>
      <section className="intro" aria-labelledby="pricing-title">
        <div className="intro-copy"><p className="eyebrow">Market Decision Workbook</p>
          <h1 id="pricing-title">Choose your<br /><em>next market.</em></h1>
          <p>Compare two cities, weigh the evidence and put a budget behind your first 90 days.</p>
          <a href="#plans" className="intro-link">See pricing <ArrowRight size={16} /></a>
        </div>
        <div className="pair-picker"><div className="pair-heading"><h2>Your city pair</h2><span>Tap a city to change it</span></div>
          <div className="photo-pair"><CityCard id={pair.first} onChoose={() => setPicker('first')} /><CityCard id={pair.second} onChoose={() => setPicker('second')} /></div>
        </div>
      </section>
      <section className="plans" id="plans" aria-labelledby="plans-heading">
        <div className="section-head"><h2 id="plans-heading">Pricing</h2></div>
        <div className="plan-grid">
          <article className="plan free"><h3>City explorer</h3><p className="price">Free</p><p>Explore all 24 markets at your own pace.</p>
            <ul className="included">{['City guides and original sources', 'Local competitors, rules and demographics', '90-day checklists and guide downloads'].map(t=><li key={t}><Check />{t}</li>)}</ul>
            <a className="button outline" href={cityHubPath(pair.first)}>Explore {cities.get(pair.first)!.name}<ArrowRight size={17} /></a></article>
          <article className="plan paid" ref={returnRef} tabIndex={-1} aria-labelledby="paid-name"><h3 id="paid-name">{offer.name}</h3>
            <p className="price">{offer.priceLabel}<small>once per city pair</small></p><p>One editable Excel file for {cities.get(pair.first)!.name} and {cities.get(pair.second)!.name}.</p>
            <ul className="included">{sheets.map(t=><li key={t}><Check />{t}</li>)}</ul>
            <Purchase key={marketWorkbookPricingPath(pair)+session} pair={pair} session={session} cancelled={params.get('checkout') === 'cancelled'} recoverAny={!session && !params.has('city') && !params.has('compare')} selectPair={selectPair} />
          </article>
        </div>
      </section>
      <Comparison pair={pair} />
      <footer><a href={samplePath} download><ArrowDownToLine size={15} />Sample evidence sheet · New York City and London</a><a href="/cities/flyovers/credits.txt">Photo credits</a><a href="/">Back to globe <ArrowRight size={15} /></a></footer>
    </main>
    {picker && <CityPicker id={pair[picker]} excluded={pair[picker === 'first' ? 'second' : 'first']} onChoose={choose} onClose={() => setPicker(null)} />}
  </div>;
}
