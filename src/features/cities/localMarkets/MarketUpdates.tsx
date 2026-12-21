import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { businessTypes, localNumber, markets, nearbyNote, nearbySeries, nearbySource } from './data.ts';
import type { Pair } from './pairSelection.ts';

type Topic = 'competition' | 'demand' | 'spending';
type Row = { area?: string; name: string; value: number | null; detail?: string };
type Metric = {
  title: string; kind: 'footfall' | 'presence' | 'transit' | 'spending' | 'competition' | 'payments';
  unit: string; period: string; rows: Row[]; note: string; source: string; url: string;
  license?: string; licenseUrl?: string; mirrorUrl?: string;
};
type Sellers = { count: number; names: string[] };
type Directory = { edition: string; areas: { area: string; values: Sellers[] | null }[] };
type Activity = { series: Metric[] };
type Report = { city: string; checked: string; partial?: boolean };
const labels = { footfall: 'Observed visits', presence: 'Estimated presence', transit: 'Transport',
  spending: 'Spending', competition: 'Businesses', payments: 'Transactions' };
const pages = [['competition', 'Competition'], ['demand', 'Visits'], ['spending', 'Spending']] as const;
const ageLimit = 10 * 60 * 1000;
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
    && safeUrl(m.licenseUrl) && safeUrl(m.mirrorUrl) && Array.isArray(m.rows) && m.rows.every(r => Number.isFinite(r.value)));
}

function useReport<T extends Directory | Activity>(city: string, type: 'competition' | 'activity' | 'receipts') {
  const path = '/api/market-' + type + '?city=' + city;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ path: string; report?: Report & T; failed?: boolean }>({ path });
  useEffect(() => {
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
      setState({ path });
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
        if (!stopped) setState({ path, failed: true });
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
  }, [attempt, path, city, type]);
  const report = state.path === path ? state.report : undefined;
  const failed = state.path === path && state.failed;
  return { report, failed, retry: () => { cache.delete(path); setAttempt(a => a + 1); } };
}

const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', {
  timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric',
});

function Chart({ rows, unit, paired = true }: { rows: Row[]; unit: string; paired?: boolean }) {
  const top = Math.max(0, ...rows.map(row => row.value ?? 0));
  return <dl className="mu-plot" data-paired={paired} aria-label={'Comparison in ' + unit}>
    {rows.map((row, i) => <div className="mu-reading" key={i}>
      <dt>{row.area && row.area !== row.name ? row.area + ' · ' : ''}{row.name}</dt>
      <dd>{row.value === null ? 'No reading' : localNumber(row.value)}</dd>
      <div className="mu-track" aria-hidden><i style={{ width: (top ? 100 * (row.value ?? 0) / top : 0) + '%' }}/></div>
      {row.detail && <small>{row.detail}</small>}
    </div>)}
  </dl>;
}

function Published({ metric, selected }: { metric: Metric; selected: string[] }) {
  const { title, period, rows, unit, note, source, url, kind, license, licenseUrl, mirrorUrl } = metric;
  const matched = rows.filter(row => selected.includes(row.area ?? ''));
  const local = rows.every(row => row.area);
  const chosen = local && matched.length ? selected.map(name => matched.find(row => row.area === name) ?? { name, value: null }) : rows;
  const others = rows.filter(row => !matched.includes(row));
  return <div className="mu-report">
    <span className="mu-label">{labels[kind]} · {period}</span>
    <h4>{title}</h4>
    <small>{unit} · {local ? matched.length ? 'Selected locations' : 'Other reporting locations' : 'Published coverage'}</small>
    <Chart rows={chosen} unit={unit} paired={local && !!matched.length}/>
    {local && !!matched.length && !!others.length && <details>
      <summary>Other locations ({others.length})</summary>
      <Chart rows={others} unit={unit} paired={false}/>
    </details>}
    <p>{note}</p>
    <small><a href={url}>{source}</a>
      {licenseUrl && <> · <a href={licenseUrl}>{license ?? 'Licence'}</a></>}
      {mirrorUrl && <> · <a href={mirrorUrl}>Archive</a></>}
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
  if (!report.series.length) return <p>Too few recent receipts to report a local median.</p>;
  return <>{report.series.map(metric => <Published key={metric.title} metric={metric} selected={selected}/>)}</>;
}

export default function MarketUpdates({ pair }: { pair: Pair }) {
  const [topic, setTopic] = useState<Topic>('competition');
  const { city, first, second } = pair;
  const selected = [first, second].map(i => markets[city].places[i][0]);
  const competitors = useReport<Directory>(city, 'competition');
  const activity = useReport<Activity>(city, 'activity');
  const current = (activity.report?.series ?? []).filter(m => topicFor(m.kind) === topic);
  const published = markets[city][topic];
  const receipts = topic === 'spending' && (city === 'paris' || city === 'singapore');
  const fetching = !activity.report && !activity.failed;
  const retryMap = topic === 'competition' && (competitors.failed || competitors.report?.partial);
  const failed = retryMap || activity.failed || activity.report?.partial;
  return <div className="mu-content">
    <div className="mu-pair"><span>{selected[0]}</span><span>{selected[1]}</span></div>
    <div className="mu-tabs" role="group" aria-label="Choose an update">
      {pages.map(([key, label]) => <button key={key} type="button" aria-pressed={topic === key}
        onClick={() => setTopic(key)}>{label}</button>)}
    </div>
    {topic === 'competition' && (competitors.failed || competitors.report ?
      <Listings pair={pair} directory={competitors.report} selected={selected}/> :
      <p role="status">Checking the latest business map…</p>)}
    {receipts && <Receipts city={city} selected={selected}/>}
    {current.map(m => <Published key={m.title} metric={m} selected={selected}/>)}
    {fetching && <p role="status">Checking local sources…</p>}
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
