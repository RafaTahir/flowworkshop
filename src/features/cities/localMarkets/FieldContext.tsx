import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CityObservation } from '../CityObservation.ts';
import { CountSiteLink } from './CountSiteLink.tsx';
import { localNumber, markets } from './data.ts';
import { zoneFor } from './fieldData.ts';
import type { Pair } from './pairSelection.ts';
import { UpdatesLauncher } from './UpdatesLauncher.ts';

const sources = {
  'new-york': {
    url: '/api/nyc-entries', title: 'Estimated subway entries', cadence: 'Weekly release',
    note: 'Full-day entries at the nearest of nine station complexes. Maps show complex centres. A street entrance may be farther away. Distances are straight lines from the guide pins.',
    credit: <><a href="https://data.ny.gov/d/5wq4-mkjj">MTA ridership</a> · <a href="https://data.ny.gov/d/5f5g-n3cz">Stations</a> via Open NY</>,
  },
  auckland: {
    url: '/api/auckland-footfall', title: 'City centre foot traffic', cadence: 'Hourly',
    note: 'Pedestrians passing three city centre counters. These streets are separate from your test sites.',
    credit: <>Counts and locations selected from <a href="https://www.hotcity.co.nz/node/445">Heart of the City</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></>,
  },
  berlin: {
    url: '/api/berlin-footfall', title: 'Estimated pedestrian passes', cadence: 'Daily update',
    note: 'Noon to 1 pm on three streets. Pins mark the start of each surveyed stretch. Sensors can miss pedestrians.',
    credit: <>Counts and segment starts from <a href="https://daten.berlin.de/datensaetze/berlin-zaehlt-mobilitaet">ADFC Berlin · Berlin zählt Mobilität (Telraam)</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></>,
  },
  'san-francisco': {
    url: '/api/sf-meter-payments', title: 'Paid parking starts', cadence: 'Daily release',
    note: 'New meter sessions and gross parking charges on each block. We compare a recent day with the most blocks reporting, excluding Sundays. Figures may change.',
    credit: <a href="https://data.sf.gov/Transportation/SFMTA-Parking-Meter-Detailed-Revenue-Transactions/imvp-dq3v">SFMTA via DataSF</a>,
  },
};

type Feed = keyof typeof sources;
type Site = { name: string; count: number; lat: number; lon: number; amount?: number };
type Snapshot = { day?: string; asOf?: string; sites: Site[] };
const cache = new Map<Feed, { snapshot: Snapshot; checked: number }>();
const refresh = 600_000;

function usable(feed: Feed, snapshot: Snapshot) {
  if (!Array.isArray(snapshot?.sites) || !snapshot.sites.length || !snapshot.sites.every(site =>
    typeof site?.name === 'string' && Number.isSafeInteger(site.count) && site.count >= 0 &&
    (feed !== 'new-york' || (Number.isFinite(site.lat) && Number.isFinite(site.lon))) &&
    (feed !== 'san-francisco' || (typeof site.amount === 'number' && Number.isFinite(site.amount) && site.amount >= 0))
  )) return false;
  if (feed === 'auckland' || feed === 'berlin') {
    const age = Date.now() - Date.parse(snapshot.asOf ?? '');
    return age >= 0 && age <= (feed === 'auckland' ? 4 : 72) * 3600_000;
  }
  const age = Date.now() - Date.parse(snapshot.day ?? '');
  return /^\d{4}-\d\d-\d\d$/.test(snapshot.day ?? '') && age >= 0 && age < 47 * 86400_000;
}

function recent(feed: Feed) {
  const row = cache.get(feed);
  return row && Date.now() - row.checked < refresh && usable(feed, row.snapshot) ? row.snapshot : undefined;
}

function PublicCounts({ feed, pair }: { feed: Feed; pair: Pair }) {
  const source = sources[feed];
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<Snapshot | null | undefined>(() => recent(feed));
  useEffect(() => {
    let controller: AbortController | undefined;
    let timer: number;
    let deadline: number;
    async function read() {
      window.clearTimeout(timer);
      if (document.hidden || controller) return;
      const cached = recent(feed);
      if (cached) setResult(cached);
      else {
        setResult(undefined);
        const request = new AbortController();
        controller = request;
        deadline = window.setTimeout(() => request.abort(), 18000);
        try {
          const response = await fetch(source.url, { signal: request.signal });
          if (!response.ok) throw Error();
          const body = await response.json();
          if (!usable(feed, body)) throw Error();
          if (controller) {
            cache.set(feed, { snapshot: body, checked: Date.now() });
            setResult(body);
          }
        } catch {
          if (controller) setResult(null);
        } finally { window.clearTimeout(deadline); }
        if (!controller) return;
        controller = undefined;
      }
      const checked = cache.get(feed)?.checked;
      timer = window.setTimeout(read, cached && checked ? Math.max(1000, checked + refresh - Date.now()) : refresh);
    }
    void read();
    document.addEventListener('visibilitychange', read);
    return () => {
      document.removeEventListener('visibilitychange', read);
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      controller?.abort();
      controller = undefined;
    };
  }, [feed, source, attempt]);

  const hourly = feed === 'auckland' || feed === 'berlin';
  const time = result && (hourly ? 'Hour ending ' + new Date(result.asOf!).toLocaleString('en-US', {
    timeZone: zoneFor(feed), month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }) : new Date(result.day!).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }));
  const readings = !result ? [] : hourly ? result.sites.map(site => ({ label: '', site })) :
    [pair.first, pair.second].map(i => {
      const [label, lat, lon] = markets[feed].places[i];
      if (feed === 'new-york') {
        // Resolve spatially so reordering either dataset cannot move a reading to the wrong pin.
        const metreScale = Math.cos(lat * Math.PI / 180);
        const distance = (s: Site) => Math.hypot(s.lat - lat, (s.lon - lon) * metreScale) * 111195;
        const nearest = result.sites.reduce((a, b) => distance(a) < distance(b) ? a : b);
        const metres = distance(nearest);
        return metres > 750 ? { label, site: undefined } :
          { label: label + ' · ~' + Math.round(metres / 10) * 10 + ' m from pin', site: nearest };
      }
      const site = result.sites.find(s => s.lat === lat && s.lon === lon);
      return { label, site };
    });
  const max = Math.max(1, ...readings.map(r => r.site?.count ?? 0));
  return <div className="ft-public">
    <h3>{source.title}</h3>
    <small>{source.cadence}{time && <> · <time dateTime={result.asOf ?? result.day}>{time}</time></>}</small>
    {result ? readings.map(({ label, site }) => <div key={label || site?.name} className="ft-reading">
      <div className="ft-line">
        <div>
          {label && <small>{label}</small>}
          {/* Parking totals cover a block. Its guide pin is not an individual meter. */}
          {site && (hourly || feed === 'new-york') ?
            <CountSiteLink name={site.name} point={[site.lat, site.lon]} showName/> : site?.name}
        </div>
        <div><strong>{site ? localNumber(site.count) : 'Unavailable'}</strong>
          {site?.amount !== undefined && <small>{site.amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} paid</small>}</div>
      </div>
      {site && <div className="ft-meter" aria-hidden><i style={{ width: 100 * site.count / max + '%' }}/></div>}
    </div>) : result === null ? <div className="ft-line"><span>Reading unavailable</span>
      <button className="ft-quiet" type="button" onClick={() => retry(a => a + 1)}><RefreshCw size={15} aria-hidden/>Retry</button>
    </div> : <p role="status">Checking the latest release…</p>}
    <p>{source.note}</p>
    <small>{source.credit}</small>
  </div>;
}

export default function FieldContext({ pair }: { pair: Pair }) {
  const feed = pair.city in sources ? pair.city as Feed : null;
  return <section className="ft-context" aria-label="Public data">
    <small>Public data · excluded from your results</small>
    {feed && <PublicCounts key={feed} feed={feed} pair={pair}/>}
    {!feed && <UpdatesLauncher pair={pair}/>}
    <CityObservation cityId={pair.city}/>
  </section>;
}
