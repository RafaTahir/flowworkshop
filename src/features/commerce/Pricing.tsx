import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, Bookmark, ChevronDown, Check, ListFilter, X } from 'lucide-react';
import { useGuideShortlist } from '../../hooks/useGuideShortlist';
import { cityHubPath, isReleasedCity, releasedCities, type ReleasedCityId } from '../../data/cityReleases';
import ResearchComparisonView from './ResearchComparisonView';
import BusinessPairPicker from './BusinessPairPicker';
import { cityComparisonPreview, comparisonTopics, type ComparisonTopic } from './comparisonResearch';
import { businessGroups, relatedMarkets } from './relatedMarkets';
import { readIncludedTopics } from './comparisonSelection';
import { spokenGlobeCity } from '../../lib/globeLandingState';
import { downloadFile } from '../../lib/downloadText';
import SpeakAnswer from '../voice/SpeakAnswer';
import '../voice/answers.css';
import { marketWorkbookOffer as offer, marketWorkbookPricingPath, readMarketWorkbookPair, type MarketWorkbookPair as Pair, type MarketWorkbookStatus } from './offer';

const samplePath = '/pricing/flow-workbook-sample.xlsx';
const cities = new Map(releasedCities.map(city => [city.id, city]));
const regions = [...new Set(releasedCities.map(city => city.region))];
const sheets = ['Score both cities using your own weights', 'Review market evidence and sources', 'Budget a pilot and calculate break-even sales', 'Track both 90-day plans in one place'];

function pairFromAddress(saved: readonly ReleasedCityId[]): Pair {
  const params = new URLSearchParams(location.search);
  const incoming = params.get('city') ?? '';
  const first = isReleasedCity(incoming) ? incoming : 'new-york';
  if (params.get('list') === 'saved' && !params.has('compare') && !params.has('session_id') && !params.has('checkout')) {
    const second = saved.find(id => id !== first);
    if (second) return { first, second };
  }
  return readMarketWorkbookPair(first, params.get('compare')) ?? { first, second: first === 'london' ? 'new-york' : 'london' };
}

type Picker = keyof Pair | 'fromGuide' | { business?: string; fromLink: boolean } | null;

function initialPicker(): Picker {
  const query = new URLSearchParams(location.search);
  if (query.has('session_id') || query.has('checkout')) return null;
  const group = businessGroups.find(item => location.hash === '#by-business-' + item.slug);
  if (group || location.hash === '#by-business') return { business: group?.slug, fromLink: true };
  if (location.hash !== '#choose-city' || query.has('compare')) return null;
  return isReleasedCity(query.get('city') ?? '') ? 'fromGuide' : null;
}

function CityCard({ id, onChoose }: { id: ReleasedCityId; onChoose: () => void }) {
  const city = cities.get(id)!;
  return <button className="city-photo" type="button" onClick={onChoose} aria-label={`Change ${city.name}`} aria-haspopup="dialog">
    <img alt="" src={`/cities/flyovers/${id}-mobile.webp`} width="640" height="500" />
    <span className="city-caption"><small>{city.country}</small><strong>{city.name}</strong></span>
    <span className="change-city"><ChevronDown size={17} aria-hidden="true" /></span>
  </button>;
}

function CityPicker({ id, excluded, topic, onChoose, onClose }: {
  id: ReleasedCityId | null; excluded: ReleasedCityId; topic: ComparisonTopic;
  onChoose: (id: ReleasedCityId) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [feedback, setFeedback] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [showRegions, setShowRegions] = useState(false);
  const { ids: saved } = useGuideShortlist();
  const savedChoices = saved.filter(city => city !== excluded).map(city => cities.get(city)!);
  const [filter, setFilter] = useState<'all' | 'related' | 'saved'>(() =>
    !id && new URLSearchParams(location.search).get('list') === 'saved' && savedChoices.length ? 'saved' : 'all');
  const related = relatedMarkets(excluded, topic);
  const shortlist = filter === 'saved' ? { label: 'Saved cities', options: savedChoices }
    : filter === 'related' ? related : null;
  const groups = shortlist
    ? [{ title: shortlist.label, options: shortlist.options }]
    : regions.map(region => ({ title: region, options: releasedCities.filter(city => city.region === region) }));
  const other = cities.get(excluded)!.name;
  const subject = comparisonTopics.find(item => item.key === topic)!.label;
  const updateVoice = useCallback((active: boolean) => {
    setSpeaking(active);
    if (active) { setShowRegions(false); setFeedback(''); }
  }, []);
  function jumpTo(index: number) {
    setShowRegions(false);
    setFilter('all');
    requestAnimationFrame(() => {
      const target = dialog.current?.querySelectorAll('h3')[index];
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
    });
  }
  function showList(next: typeof filter) {
    setFilter(next);
    setFeedback('');
    setShowRegions(false);
    dialog.current?.querySelector('.picker-cities')?.scrollTo(0, 0);
  }
  function availableCity(match: string | null | undefined): match is ReleasedCityId {
    return !!match && match !== excluded && isReleasedCity(match)
      && (!shortlist || shortlist.options.some(city => city.id === match));
  }
  useEffect(() => {
    // If another tab removed the focused option, keep the keyboard inside this picker.
    const node = dialog.current;
    if (node?.open && !node.contains(document.activeElement)) {
      node.querySelector<HTMLButtonElement>('.picker-related button, .picker-jump')?.focus();
    }
  }, [saved]);
  function suggestion(text: string) {
    const match = spokenGlobeCity(text, releasedCities);
    return availableCity(match) ? cities.get(match)!.name : null;
  }
  function chooseByVoice(text: string) {
    const match = spokenGlobeCity(text, releasedCities);
    if (availableCity(match)) {
      onChoose(match);
      return;
    }
    if (match === excluded) setFeedback(other + ' is already in the comparison. Choose another city.');
    else if (shortlist && match && isReleasedCity(match)) setFeedback('Choose All cities to include ' + cities.get(match)!.name + '.');
    else setFeedback('Say one city name or tap a city below.');
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('.flow-voice button')?.focus());
  }
  useEffect(() => {
    const node = dialog.current!;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    const selected = node.querySelector<HTMLButtonElement>('.city-choices [aria-pressed="true"]');
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: 'start' });
    return () => { node.close(); trigger?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={dialog} className="picker" aria-labelledby="choose-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="picker-inner">
      <header>
        <h2 id="choose-title">Choose a city</h2>
        <button type="button" className="close" aria-label="Close city picker" onClick={onClose}><X size={20} /></button>
        <p>{subject} · Compare with {other}</p>
        <div className="picker-voice" data-active={speaking}>
          {!speaking && <button type="button" className="picker-jump" aria-expanded={showRegions}
            aria-controls="picker-regions" onClick={() => { setShowRegions(!showRegions); setFeedback(''); }}>
            Regions <ChevronDown size={16} aria-hidden="true"/>
          </button>}
          <SpeakAnswer localOnly label="Speak a city" maxLength={100} suggestAnswer={suggestion}
            onActivityChange={updateVoice} onAnswer={chooseByVoice}/>
        </div>
        <div id="picker-regions" role="group" aria-label="Jump to region" hidden={!showRegions}>
          {regions.map((region, index) => <button key={region} type="button" onClick={() => jumpTo(index)}>{region}</button>)}
        </div>
        {!speaking && !showRegions && (shortlist || related || !!savedChoices.length) && <div className="picker-related">
          {shortlist ? <>
            <button type="button" aria-controls="picker-options" onClick={() => showList('all')}>
              <ArrowLeft size={16} aria-hidden="true"/>All cities
            </button>
            <span aria-live="polite">{shortlist.options.length === 1 ? '1 other city' : shortlist.options.length + ' other cities'}</span>
          </> : <>
            {related && <button type="button" aria-controls="picker-options" onClick={() => showList('related')}>
              <ListFilter size={16} aria-hidden="true"/>{related.label + ' only · ' + related.options.length}
            </button>}
            {!!savedChoices.length && <button type="button" aria-controls="picker-options" onClick={() => showList('saved')}>
              <Bookmark size={15} aria-hidden="true"/>Saved ({savedChoices.length})
            </button>}
          </>}
        </div>}
        {!speaking && feedback && <p role="status">{feedback}</p>}
      </header>
      <div className="picker-cities" id="picker-options">
        {filter === 'saved' && !savedChoices.length && <p role="status">No other saved cities. Choose All cities to see the full list.</p>}
        {groups.map(({ title, options }, index) => <section key={title} aria-labelledby={'picker-region-' + index}>
          <h3 tabIndex={-1} id={'picker-region-' + index}>{title}</h3><div className="city-choices">{options.map(city => {
          const preview = cityComparisonPreview(city.id, topic);
          const key = 'picker-' + city.id;
          return <button key={city.id} type="button" disabled={city.id === excluded} aria-pressed={id === city.id}
            aria-labelledby={key} aria-describedby={key + '-evidence'} onClick={() => onChoose(city.id)}>
            <strong id={key}>{city.name}{id === city.id && <Check size={16} aria-hidden="true" />}</strong>
            <span id={key + '-evidence'}>{preview.title}{preview.context && <small>{preview.context}</small>}</span>
          </button>;
        })}</div></section>)}
      </div>
    </div>
  </dialog>;
}

function EvidenceSample({ pair, footer = false }: { pair: Pair; footer?: boolean }) {
  const [state, setState] = useState<'idle' | 'working' | 'sent' | 'failed'>('idle');
  const button = useRef<HTMLButtonElement>(null);
  const pairName = cities.get(pair.first)!.name + ' and ' + cities.get(pair.second)!.name;
  async function save() {
    if (state === 'working') return;
    setState('working');
    try {
      const { buildWorkbookSample } = await import('./workbookEvidence');
      if (!button.current) return;
      const bytes = await buildWorkbookSample(pair.first, pair.second);
      if (!button.current) return;
      const filename = ['flow', pair.first, pair.second, 'evidence-sample.xlsx'].join('-');
      downloadFile(filename, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
      setState('sent');
    } catch {
      if (button.current) setState('failed');
    }
  }
  return <div className="evidence-sample">
    <button type="button" ref={button} className={footer ? 'sample-link' : 'button solid'} onClick={save} disabled={state === 'working'}>
      <ArrowDownToLine size={footer ? 15 : 17} aria-hidden="true" />
      {state === 'working' ? 'Preparing Excel…' : footer ? 'Sample evidence sheet · ' + pairName : 'Download free evidence sheet'}
    </button>
    <div className="small" role="status">
      {state === 'failed' ? <>Try again or <a href={samplePath} download>download the New York and London example</a>.</>
        : state === 'sent' ? pairName + ' sample sent to downloads.'
        : !footer && 'One Excel sheet with demand and competitor findings for ' + pairName + '.'}
    </div>
  </div>;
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
      {status && !status.available && !order && <p>Sales haven’t opened yet. Preview the evidence sheet for free.</p>}
    </div>
    {order?.state === 'paid' && download ? <a className="button solid" href={download} download><ArrowDownToLine size={17} />Download your workbook</a>
      : order?.state === 'open' && order.resumeUrl ? <a className="button solid" href={order.resumeUrl}>Resume checkout <ArrowRight size={17} /></a>
      : order?.state === 'pending' || (!status && failure && session) ? <button className="button solid" onClick={() => setAttempt(n => n + 1)}>Check again</button>
      : session && status && !order ? <a className="button solid" href={marketWorkbookPricingPath(pair)}>Return to comparison <ArrowRight size={17} /></a>
      : status?.available ? <button className="button solid" disabled={busy} onClick={checkout}>{busy ? 'Opening checkout…' : status.mode === 'test' ? 'Try test checkout' : 'Buy workbook · ' + offer.priceLabel}<ArrowRight size={17} /></button>
      : <EvidenceSample pair={pair} />}
    {!status && failure && !session && <button className="sample-link" type="button" onClick={() => setAttempt(n => n + 1)}>Check again</button>}
    {(order?.state === 'paid' || status?.available) && <p className="small">{order?.state === 'paid' ? 'Keep the file. You can download it again in this browser for 90 days.' : status?.mode === 'test' ? 'Test mode. Use Stripe test payment details.' : 'One payment through Stripe. Applicable tax is shown at checkout. Download in this browser for 90 days.'}</p>}
  </div>;
}

function SaveCities({ pair }: { pair: Pair }) {
  const { ids, issue, saveMany } = useGuideShortlist();
  const missing = [pair.first, pair.second].filter(id => !ids.includes(id));
  const savedLink = useRef<HTMLAnchorElement>(null);
  const saving = useRef(false);
  useEffect(() => {
    if (!saving.current) return;
    saving.current = false;
    if (!missing.length && document.activeElement === document.body) savedLink.current?.focus({ preventScroll: true });
  }, [ids, missing.length]);
  return <div className="pair-save">
    {!!missing.length && <button type="button" onClick={() => {
      saving.current = true;
      saveMany([pair.first, pair.second]);
    }}>
      <Bookmark size={16} aria-hidden="true"/>{missing.length === 2 ? 'Save both cities' : 'Save ' + cities.get(missing[0])!.name}
    </button>}
    {!!ids.length && <a ref={savedLink} href="/#/saved">Saved cities ({ids.length})<ArrowRight size={15} aria-hidden="true"/></a>}
    <span role="status">{issue || (!missing.length && <><Check size={16} aria-hidden="true"/>Both saved</>)}</span>
  </div>;
}

export default function Pricing() {
  const { ids: saved } = useGuideShortlist();
  const [pair, setPair] = useState(() => pairFromAddress(saved));
  const [picker, setPicker] = useState<Picker>(initialPicker);
  const planTrigger = useRef<HTMLButtonElement | null>(null);
  const businessTrigger = useRef<HTMLButtonElement>(null);
  const [params, setParams] = useState(() => new URLSearchParams(location.search));
  const session = params.get('session_id');
  const cancelled = params.get('checkout') === 'cancelled';
  const topic = comparisonTopics.find(item => item.key === params.get('topic'))?.key ?? 'demand';
  const selectPair = useCallback((next: Pair, fromPlans = false) => {
    const url = new URL(marketWorkbookPricingPath(next), location.origin);
    const selectedTopic = new URLSearchParams(location.search).get('topic');
    if (selectedTopic && comparisonTopics.some(item => item.key === selectedTopic)) url.searchParams.set('topic', selectedTopic);
    const included = readIncludedTopics(new URLSearchParams(location.search));
    if (included) url.searchParams.set('include', included.join(','));
    if (fromPlans) url.hash = 'plans';
    history.replaceState(null, '', url);
    setPair(next);
    setParams(url.searchParams);
  }, []);
  function selectTopic(key: ComparisonTopic) {
    const url = new URL(location.href);
    url.hash = '';
    url.searchParams.set('topic', key);
    history.replaceState(null, '', url);
    setParams(url.searchParams);
  }
  const returnRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // The receipt opens where the file can be collected, also on a narrow screen.
    const target = session || cancelled ? returnRef.current : location.hash === '#plans' ? document.getElementById('plans') : null;
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }, [cancelled, session]);
  useEffect(() => {
    function restore() {
      planTrigger.current = null;
      setPair(pairFromAddress(saved));
      setParams(new URLSearchParams(location.search));
      setPicker(initialPicker());
      if (location.hash === '#plans') document.getElementById('plans')?.focus({ preventScroll: true });
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [saved]);
  function finishBusiness(next?: Pair) {
    if (next) selectPair(next);
    else if (typeof picker === 'object' && picker?.fromLink) history.replaceState(history.state, '', location.pathname + location.search);
    setPicker(null);
    requestAnimationFrame(() => {
      const target = next ? document.getElementById('preview-title') : businessTrigger.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: next ? 'start' : 'nearest' });
    });
  }
  function finishPicker(id?: ReleasedCityId) {
    if (!picker || typeof picker !== 'string') return;
    const trigger = planTrigger.current;
    planTrigger.current = null;
    if (id) selectPair({ ...pair, [picker === 'fromGuide' ? 'second' : picker]: id }, !!trigger);
    setPicker(null);
    // A new city's charts can change the page height above the pricing cards.
    if (trigger) requestAnimationFrame(() => {
      trigger.focus({ preventScroll: true });
      trigger.scrollIntoView({ block: 'nearest' });
    });
    if (picker === 'fromGuide') {
      // The guide opened a fresh page, so there is no local trigger to restore.
      if (!id && params.get('list') === 'saved') selectPair(pair);
      else if (!id) history.replaceState(null, '', location.pathname + location.search);
      requestAnimationFrame(() => {
        const target = document.querySelector<HTMLElement>(id ? '#preview-title' : '.photo-pair button:last-child');
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: id ? 'start' : 'nearest' });
      });
    }
  }
  return <div className="studio">
    <a className="skip" href="#plans">Skip to pricing</a>
    <header className="site-head"><a className="wordmark" href="/" aria-label="Flow home">flow<span>.</span></a><a href="/#city-directory"><ArrowLeft size={15} />City guides</a></header>
    <main>
      <section className="intro" aria-labelledby="pricing-title">
        <div className="intro-copy"><p className="eyebrow">City comparison</p>
          <h1 id="pricing-title">Choose your<br /><em>next market.</em></h1>
          <p>Compare any two cities for free. Choose a topic, then download the research as a PDF or an editable Excel file.</p>
          <a href="#plans" className="intro-link">See pricing <ArrowRight size={16} /></a>
        </div>
        <div className="pair-picker" id="city-pair" tabIndex={-1}><div className="pair-heading"><h2>Your city pair</h2><span>Tap a city to change it</span></div>
          <div className="photo-pair"><CityCard id={pair.first} onChoose={() => setPicker('first')} /><CityCard id={pair.second} onChoose={() => setPicker('second')} /></div>
          <button type="button" className="business-trigger" ref={businessTrigger} aria-haspopup="dialog"
            onClick={() => setPicker({ fromLink: false })}>
            <ListFilter size={17} aria-hidden="true"/>Find cities by business<ArrowRight size={17} aria-hidden="true"/>
          </button>
          <SaveCities key={pair.first + ':' + pair.second} pair={pair}/>
        </div>
      </section>
      <ResearchComparisonView pair={pair} topic={topic} onTopic={selectTopic} />
      <section className="plans" id="plans" tabIndex={-1} aria-labelledby="plans-heading">
        <div className="section-head">
          <h2 id="plans-heading">Pricing</h2>
          <div className="plan-pair" role="group" aria-label="Edit city pair">
            {(['first', 'second'] as const).map(side => {
              const name = cities.get(pair[side])!.name;
              return <button key={side} type="button" aria-haspopup="dialog" aria-label={'Edit ' + side + ' city, ' + name}
                onClick={event => { planTrigger.current = event.currentTarget; setPicker(side); }}>
                {name}<ChevronDown size={16} aria-hidden="true" />
              </button>;
            })}
          </div>
        </div>
        <div className="plan-grid">
          <article className="plan free"><h3>City explorer</h3><p className="price">Free</p><p>Explore all 24 markets at your own pace.</p>
            <ul className="included">{['City guides and original sources', 'Two-city research in PDF and Excel', '90-day checklists and guide downloads'].map(t=><li key={t}><Check />{t}</li>)}</ul>
            <div className="plan-links">
              <a className="button outline" href="#comparison-downloads">Get free research <ArrowRight size={17} aria-hidden="true" /></a>
              <a className="city-link" href={cityHubPath(pair.first)}>Explore {cities.get(pair.first)!.name}</a>
            </div>
          </article>
          <article className="plan paid" ref={returnRef} tabIndex={-1} aria-labelledby="paid-name"><h3 id="paid-name">{offer.name}</h3>
            <p className="price">{offer.priceLabel}<small>once per city pair</small></p><p>One editable Excel file for {cities.get(pair.first)!.name} and {cities.get(pair.second)!.name}.</p>
            <ul className="included">{sheets.map(t=><li key={t}><Check />{t}</li>)}</ul>
            <Purchase key={marketWorkbookPricingPath(pair)+session} pair={pair} session={session} cancelled={cancelled} recoverAny={!session && !params.has('city') && !params.has('compare')} selectPair={selectPair} />
          </article>
        </div>
      </section>
      <footer><EvidenceSample key={marketWorkbookPricingPath(pair)} pair={pair} footer /><a href="/cities/flyovers/credits.txt">Photo credits</a><a href="/">Back to globe <ArrowRight size={15} /></a></footer>
    </main>
    {picker && (typeof picker === 'string'
      ? <CityPicker id={picker === 'fromGuide' ? null : pair[picker]} excluded={pair[picker === 'first' ? 'second' : 'first']} topic={topic} onChoose={finishPicker} onClose={() => finishPicker()} />
      : <BusinessPairPicker key={picker.business} initialGroup={picker.business} onFinish={finishBusiness}/>)}
  </div>;
}
