/// <reference types="vite/client" />
import { useEffect, useState, type ComponentType } from 'react';
import { RefreshCw } from 'lucide-react';
import { CountSiteLink } from './CountSiteLink.tsx';
import { businessTypes, localNumber, markets, nearbyNote, nearbySeries, nearbySource } from './data.ts';
import type { Pair } from './pairSelection.ts';
import type { HistoryProps } from './venueHistory.ts';

type Topic = 'competition' | 'demand' | 'spending';
type Row = { area?: string; name: string; value: number | null; detail?: string; point?: [number, number]; history?: (number | null)[] };
type Metric = {
  title: string; kind: 'footfall' | 'presence' | 'transit' | 'spending' | 'competition' | 'payments';
  unit: string; period: string; rows: Row[]; note: string; source: string; url: string;
  license?: string; licenseUrl?: string; firstMonth?: string; mirrorUrl?: string; mirrorLabel?: string;
};
type Sellers = { count: number; names: string[] };
type Directory = { edition: string; areas: { area: string; values: Sellers[] | null }[] };
type Activity = { series: Metric[] };
type Report = { city: string; checked: string; partial?: boolean };
const labels = { footfall: 'Reported counts', presence: 'Estimated presence', transit: 'Transport',
  spending: 'Spending', competition: 'Businesses', payments: 'Transactions' };
const pages = [['competition', 'Competition'], ['demand', 'Visits'], ['spending', 'Spending']] as const;
const ageLimit = 10 * 60 * 1000;
const venues = new Set(['lagos', 'bangkok', 'ho-chi-minh-city', 'nairobi']);
const cache = new Map<string, { at: number; result: unknown }>();
const safeUrl = (s?: string) => !s || /^https:\/\/[^/]+\//.test(s);

function valid(body: Report & Activity & Directory, type: string, city: string) {
  if (body?.city !== city || !Number.isFinite(Date.parse(body.checked))) return false;
  if (type === 'competition') {
    return Number.isFinite(Date.parse(body.edition)) && Array.isArray(body.areas) &&
      body.areas.every(a => typeof a.area === 'string' && (a.values === null || (Array.isArray(a.values)
        && a.values.length === 4 && a.values.every(v => Number.isSafeInteger(v.count) && v.count >= 0 &&
          Array.isArray(v.names) && v.names.every(n => typeof n === 'string')))));
  }
  return Array.isArray(body.series) && body.series.every(m => m.kind in labels && m.url && safeUrl(m.url)
    && safeUrl(m.licenseUrl) && safeUrl(m.mirrorUrl) && Array.isArray(m.rows)
    && m.rows.every(r => typeof r.name === 'string' && Number.isFinite(r.value)));
}

function useReport<T extends Directory | Activity>(city: string, type: 'competition' | 'activity' | 'receipts', enabled = true) {
  const path = '/api/market-' + type + '?city=' + city;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ path: string; report?: Report & T; failed?: boolean }>({ path });
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer = 0;
    let controller: AbortController | undefined;
    async function refresh() {
      if (document.hidden || controller) return;
      window.clearTimeout(timer);
      const memo = cache.get(path);
      const remaining = memo ? memo.at + ageLimit - Date.now() : 0;
      if (memo && remaining > 0) {
        setState({ path, report: memo.result as Report & T });
        timer = window.setTimeout(refresh, remaining);
        return;
      }
      // Retain the last chart during a background refresh.
      setState(old => old.path === path && old.report ? old : { path });
      controller = new AbortController();
      const deadline = window.setTimeout(() => controller?.abort(), 16000);
      try {
        const response = await fetch(path, { signal: controller.signal });
        if (!response.ok) throw Error();
        const body = await response.json();
        if (!valid(body, type, city)) throw Error();
        if (!stopped) {
          cache.set(path, { at: Date.now(), result: body });
          setState({ path, report: body });
        }
      } catch {
        if (!stopped) setState(old => ({ path, failed: true, report: old.path === path ? old.report : undefined }));
      } finally {
        window.clearTimeout(deadline);
        controller = undefined;
        if (!stopped) timer = window.setTimeout(refresh, ageLimit);
      }
    }
    void refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      stopped = true;
      controller?.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [attempt, path, city, type, enabled]);
  const report = state.path === path ? state.report : undefined;
  const failed = state.path === path && state.failed;
  return { report, failed, retry: () => { cache.delete(path); setAttempt(a => a + 1); } };
}

const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', {
  timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
});

const maxReading = (rows: Row[]) => Math.max(0, ...rows.map(row => row.value ?? 0));

function readingLabel({ area, name }: Row) {
  return !area || name === area || name.startsWith(area + ' ') ? name : area + ' · ' + name;
}

function Chart({ rows, unit, paired = true, top = maxReading(rows) }: {
  rows: Row[]; unit: string; paired?: boolean; top?: number;
}) {
  return <dl className="mu-plot" data-paired={paired} aria-label={'Comparison in ' + unit}>
    {rows.map((row, i) => <div className="mu-reading" key={i}>
      <dt>{readingLabel(row)}</dt>
      <dd>{row.value === null ? 'No reading' : localNumber(row.value)}</dd>
      <div className="mu-track" aria-hidden><i style={{ width: (top ? 100 * (row.value ?? 0) / top : 0) + '%' }}/></div>
      {(row.detail || row.point) && <div className="mu-reading-meta">
        {row.detail && <small>{row.detail}</small>}
        {row.point && row.value !== null && <CountSiteLink name={row.name} point={row.point}/>}
      </div>}
    </div>)}
  </dl>;
}

function Months({ rows, start }: { rows: Row[]; start: string }) {
  const length = rows[0]?.history?.length ?? 0;
  if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(start) || length < 2 || length > 24 || rows.length > 2) return null;
  const history = rows.map(row => row.history);
  if (!history.every((series, i) => Array.isArray(series) && series.length === length &&
      series[length - 1] === rows[i].value && series.every(n => n === null || (Number.isSafeInteger(n) && n >= 0)))) return null;
  const format = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short' });
  const dates = Array.from({ length }, (_, month) => {
    const d = new Date(start + '-01T00:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + month);
    return { id: d.toISOString().slice(0, 7), label: format.format(d) };
  });
  const largest = Math.max(1, ...history.flat().map(n => n ?? 0));
  return <details className="mu-months">
    <summary>{rows.length === 2 ? 'Compare' : 'See'} {length} months</summary>
    <table>
      <caption>Monthly visits · {dates[0].label} to {dates[length - 1].label}</caption>
      <thead><tr><th scope="col">Month</th>
        {rows.map(row => <th scope="col" key={row.area}>{row.name}</th>)}
      </tr></thead>
      <tbody>{dates.map(({ id, label }, i) =>
        <tr key={id}>
          <th scope="row"><time dateTime={id}>{label}</time></th>
          {history.map((series, j) => {
            const value = series?.[i];
            return <td key={j}>{value == null ? <span>No count</span> : <>
              {localNumber(value)}
              <span className="mu-track" aria-hidden><i style={{ width: value / largest * 100 + '%' }}/></span>
            </>}</td>;
          })}
        </tr>)}</tbody>
    </table>
  </details>;
}

function Published({ metric, selected }: { metric: Metric; selected: string[] }) {
  const { title, period, rows, unit, note, source, url, kind, license, licenseUrl, mirrorUrl } = metric;
  const matched = rows.filter(row => selected.includes(row.area ?? ''));
  const local = rows.every(row => row.area);
  const chosen = local && matched.length ? selected.map(name => matched.find(row => row.area === name) ?? { name, value: null }) : rows;
  const others = rows.filter(row => !matched.includes(row));
  // Opening other locations must not give two different counts equally long bars.
  const top = maxReading(rows);
  const singleDay = /^\d{4}-\d{2}-\d{2}$/.test(period) && Number.isFinite(Date.parse(period));
  return <div className="mu-report">
    <span className="mu-label">{labels[kind]} · {singleDay ? <time dateTime={period}>{date(period)}</time> : period}</span>
    <h4>{title}</h4>
    <small>{unit} · {local ? matched.length ? 'Selected locations' : 'Other reporting locations' : 'Published coverage'}</small>
    <Chart rows={chosen} unit={unit} top={top} paired={local && !!matched.length}/>
    {metric.firstMonth && !!matched.length && <Months rows={chosen.filter(row => row.value !== null)} start={metric.firstMonth}/>}
    {local && !!matched.length && !!others.length && <details>
      <summary>Other locations ({others.length})</summary>
      <Chart rows={others} unit={unit} top={top} paired={false}/>
    </details>}
    <p>{note}</p>
    <small><a href={url}>{source}</a>
      {licenseUrl && <> · <a href={licenseUrl}>{license ?? 'Licence'}</a></>}
      {mirrorUrl && <> · <a href={mirrorUrl}>{metric.mirrorLabel || 'Archive'}</a></>}
    </small>
  </div>;
}

function Listings({ pair, directory, selected }: { pair: Pair; directory?: Directory; selected: string[] }) {
  const [group, choose] = useState(0);
  const fallback = nearbySeries(pair.city)[group];
  const rows = selected.map((name, i) => {
    const reading = directory?.areas.find(area => area.area === name)?.values?.[group];
    return { name, value: directory ? reading?.count ?? null : fallback.values[i ? pair.second : pair.first],
      detail: reading?.names.join(' · ') };
  });
  return <div className="mu-report mu-listings">
    <span className="mu-label">{directory ? 'Map edition · ' + date(directory.edition) : 'Guide snapshot · ' + fallback.period}</span>
    <h4>Businesses within 350 m</h4>
    <div className="mu-categories" role="group" aria-label="Business category">
      {businessTypes.map((item, index) => <button type="button" key={item} aria-pressed={index === group}
        onClick={() => choose(index)}>{item}</button>)}
    </div>
    <Chart rows={rows} unit="listings"/>
    {directory ? <>
      <p>Mapped listings and up to three nearby names per pin. A zero means no matches on the map. Coverage varies and businesses may have moved or closed.</p>
      <small><a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a></small>
    </> : <><p>{nearbyNote}</p><small><a href={nearbySource[1]}>{nearbySource[0]}</a></small></>}
  </div>;
}

const topicFor = (kind: Metric['kind']) => kind === 'competition' ? 'competition' :
  kind === 'payments' || kind === 'spending' ? 'spending' : 'demand';

function Receipts({ city, selected }: { city: string; selected: string[] }) {
  const { report, failed, retry } = useReport<Activity>(city, 'receipts');
  if (failed) return <div className="mu-alert"><small>Receipt sample unavailable.</small>
    <button type="button" onClick={retry}><RefreshCw size={14} aria-hidden/>Retry</button></div>;
  if (!report) return <p role="status">Checking for local receipts…</p>;
  if (!report.series.length) return <p className="mu-receipts"><a href="https://prices.openfoodfacts.org/">Open Prices</a> · Checked {date(report.checked)}. No pin has three usable receipts within 2 km in this past-year sample.</p>;
  return <>{report.series.map(metric => <Published key={metric.title} metric={metric} selected={selected}/>)}</>;
}

// Only load the selected city's saved charts on a slow or failed request.
// An on-time response or a return visit needs no extra transfer.
function useSavedVenueReport(city: string, needed: boolean) {
  const [saved, setSaved] = useState<Report & Activity>();
  useEffect(() => {
    if (!needed || saved?.city === city) return;
    let stopped = false;
    const timer = window.setTimeout(() => {
      void import(`./venueSamples/${city}.json`).then(({ default: sample }) => {
        if (!stopped && sample.city === city) setSaved(sample);
      }).catch(() => { /* Guide data remains available. */ });
    }, 180);
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [city, needed, saved]);
  return saved?.city === city ? saved : undefined;
}

function VenueCharts({ reports, selected }: { reports: Metric[]; selected: string[] }) {
  // Put studies covering both pins first, then one pin, then other venues.
  const matches = (m: Metric) => selected.filter(name => m.rows.some(row => row.area === name)).length;
  const [first, ...rest] = [...reports].sort((a, b) => matches(b) - matches(a));
  return <>
    <Published metric={first} selected={selected}/>
    {rest.map(metric => <details key={metric.title} className="mu-study">
      <summary><span>{metric.title}<small>{metric.period}</small></span></summary>
      <Published metric={metric} selected={selected}/>
    </details>)}
  </>;
}

const histories = {
  'ho-chi-minh-city': ['Compare four museums', 'Paid admissions and ticket receipts · 2024–25'],
  lagos: ['Compare eight cinemas', 'Admissions and box office · 2024–25'],
  nairobi: ['Compare six attractions', 'Annual visits · 2015–25'],
};

// This file also runs in Node during static guide generation. Hand the CSS
// to Vite only when a visitor actually opens the historical comparison.
function loadHistory() {
  const styles = import.meta.glob('./venueHistory.css');
  return Promise.all([import('./VenueHistory.tsx'), styles['./venueHistory.css']()]).then(([module]) => module);
}

function Study<P extends object>({ info, importer, options, className }: {
  info: string[];
  importer: () => Promise<{ default: ComponentType<P> }>;
  options: P;
  className: 'mu-book-study' | 'mu-history-study';
}) {
  const [Panel, setPanel] = useState<ComponentType<P>>();
  const [failed, setFailed] = useState(false);
  function load() {
    setFailed(false);
    void importer().then(module => setPanel(() => module.default)).catch(() => setFailed(true));
  }
  return <details className={'mu-study ' + className} onToggle={event => {
    if (event.currentTarget.open && !Panel) load();
  }}>
    <summary><span>{info[0]}<small>{info[1]}</small></span></summary>
    {Panel ? <Panel {...options}/> : failed ? <div className="mu-alert" role="alert">
      <small>The study could not load.</small><button type="button" onClick={load}>Try again</button>
    </div> : <p role="status">Opening study…</p>}
  </details>;
}

export default function MarketUpdates({ pair }: { pair: Pair }) {
  const { city, first, second } = pair;
  const venue = venues.has(city);
  const [topic, setTopic] = useState<Topic>(venue ? 'demand' : 'competition');
  const selected = [first, second].map(i => markets[city].places[i][0]);
  const competitors = useReport<Directory>(city, 'competition', topic === 'competition');
  const activity = useReport<Activity>(city, 'activity');
  const showingVenues = venue && topic !== 'competition';
  const saved = useSavedVenueReport(city, showingVenues && !activity.report);
  const report = activity.report ?? saved;
  const current = (report?.series ?? []).filter(m => topicFor(m.kind) === topic);
  const published = markets[city][topic];
  const receipts = topic === 'spending' && (venue || city === 'paris' || city === 'singapore');
  const fetching = !activity.report && !activity.failed;
  const retryMap = topic === 'competition' && (competitors.failed || competitors.report?.partial);
  const failed = retryMap || ((topic !== 'competition' || !venue) && (activity.failed || activity.report?.partial));
  return <div className="mu-content">
    <div className="mu-pair"><span>{selected[0]}</span><span>{selected[1]}</span></div>
    <div className="mu-tabs" role="group" aria-label="Choose an update">
      {pages.map(([key, label]) => <button key={key} type="button" aria-pressed={topic === key}
        onClick={() => setTopic(key)}>{label}</button>)}
    </div>
    {topic === 'competition' && (competitors.failed || competitors.report ?
      <Listings pair={pair} directory={competitors.report} selected={selected}/> :
      <p role="status">Checking the latest business map…</p>)}
    {showingVenues && <div className="mu-scope">
      <strong>Venue reports</strong>
      {report && <small>{activity.report ? 'Checked' : 'Saved'} {date(report.checked)}</small>}
      <span>{topic === 'demand' ? 'These visits cover specific sites and events. Live street counts are unavailable.' :
        'These sales cover individual venues. Live checkout totals are unavailable.'}</span>
    </div>}
    {showingVenues && (city === 'ho-chi-minh-city' || city === 'lagos' ||
        (city === 'nairobi' && topic === 'demand')) &&
      <Study<HistoryProps> key={city + ':' + first + ':' + second} className="mu-history-study" info={histories[city]}
        importer={loadHistory} options={{ city, spending: topic === 'spending', selected }}/>}
    {!!current.length && (showingVenues ? <VenueCharts key={topic} reports={current} selected={selected}/> :
      current.map(m => <Published key={m.title} metric={m} selected={selected}/>))}
    {city === 'bangkok' && topic === 'spending' &&
      <Study className="mu-book-study" importer={() => import('./BangkokBooks.tsx')} options={{}}
        info={['What did book fair visitors spend?', 'Khlong Toei · Two events · 2026 surveys']}/>}
    {receipts && <Receipts city={city} selected={selected}/>}
    {fetching && topic !== 'competition' && <p role="status">Checking local sources…</p>}
    {failed && <div className="mu-alert"><small>{retryMap ? 'Some map data is unavailable.' : 'Some sources did not respond.'}</small>
      <button type="button" onClick={() => {
        if (retryMap) competitors.retry();
        if (activity.failed || activity.report?.partial) activity.retry();
      }}><RefreshCw size={14} aria-hidden/>Retry</button></div>}
    {!fetching && topic !== 'competition' && !current.length && <div className="mu-report">
      {!receipts && <p>{topic === 'demand' ? 'No fresh pedestrian count for these pins.' : 'No fresh purchase totals for these pins.'} The guide has this earlier measure.</p>}
      <span className="mu-label">Guide data · {published.period}</span>
      <h4>{published.label}</h4><small>{published.unit}</small>
      <Chart unit={published.unit} rows={[first, second].map((n, i) => ({
        name: selected[i], value: published.values[n], detail: published.qualifiers?.[n] ?? undefined,
      }))}/>
      <p>{published.note}</p>
      <small>{published.sources.map(([name, url]) => <a key={url} href={url}>{name} </a>)}</small>
    </div>}
  </div>;
}
