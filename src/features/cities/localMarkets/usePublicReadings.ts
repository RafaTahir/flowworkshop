import { useEffect, useState } from 'react';

type Feed = 'new-york' | 'auckland' | 'berlin' | 'san-francisco';
export type Site = { name: string; count: number; lat: number; lon: number; amount?: number };
export type Snapshot = { network?: unknown; day?: string; asOf?: string; sites: Site[] };
const cache = new Map<Feed, { snapshot: Snapshot; checked: number }>();
const refresh = 600_000;

function expires(feed: Feed, snapshot: Snapshot) {
  return feed === 'auckland' || feed === 'berlin'
    ? Date.parse(snapshot.asOf ?? '') + (feed === 'auckland' ? 4 : 72) * 3600_000
    : Date.parse(snapshot.day ?? '') + 47 * 86400_000;
}

function usable(feed: Feed, snapshot: Snapshot) {
  // The Berlin archive can have a current network reading while its original
  // three reference segments have no qualifying day in common.
  const network = snapshot?.network as { channels?: unknown[] } | undefined;
  const otherSegments = feed === 'berlin' && Array.isArray(network?.channels) && network.channels.length >= 2;
  if (!Array.isArray(snapshot?.sites) || (!snapshot.sites.length && !otherSegments) || !snapshot.sites.every(site =>
    typeof site?.name === 'string' && Number.isSafeInteger(site.count) && site.count >= 0 &&
    (feed !== 'new-york' || (Number.isFinite(site.lat) && Number.isFinite(site.lon))) &&
    (feed !== 'san-francisco' || (typeof site.amount === 'number' && Number.isFinite(site.amount) && site.amount >= 0))
  )) return false;
  const hourly = feed === 'auckland' || feed === 'berlin';
  if (!hourly && !/^\d{4}-\d\d-\d\d$/.test(snapshot.day ?? '')) return false;
  const stamp = hourly ? snapshot.asOf : snapshot.day;
  const now = Date.now();
  return Date.parse(stamp ?? '') <= now && now < expires(feed, snapshot);
}

function recent(feed: Feed) {
  const row = cache.get(feed);
  return row && Date.now() - row.checked < refresh && usable(feed, row.snapshot) ? row.snapshot : undefined;
}


// The guide and the field dialog may both be open. A single in-flight request
// belongs to both until its last reader leaves. Cache only validated readings.
type RequestState = { controller: AbortController; readers: number; result: Promise<Snapshot> };
const pending = new Map<Feed, RequestState>();
function acquire(feed: Feed, url: string) {
  const running = pending.get(feed);
  if (running) { running.readers++; return running; }
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 18000);
  const result = fetch(url, { signal: controller.signal }).then(async response => {
    if (!response.ok) throw Error();
    const body = await response.json();
    if (controller.signal.aborted || !usable(feed, body)) throw Error();
    cache.set(feed, { snapshot: body, checked: Date.now() });
    return body;
  }).finally(() => {
    window.clearTimeout(timeout);
    if (pending.get(feed)?.controller === controller) pending.delete(feed);
  });
  const request = { controller, result, readers: 1 };
  pending.set(feed, request);
  return request;
}

export function usePublicReadings(feed: Feed, url: string) {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<Snapshot | null | undefined>(() => recent(feed));
  useEffect(() => {
    let active = true;
    let request: RequestState | undefined;
    let timer: number;
    async function read() {
      window.clearTimeout(timer);
      if (!active || document.hidden || request) return;
      const cached = recent(feed);
      if (cached) setResult(cached);
      else {
        setResult(previous => previous && usable(feed, previous) ? previous : undefined);
        request = acquire(feed, url);
        try {
          const snapshot = await request.result;
          if (active) setResult(snapshot);
        } catch {
          if (active) setResult(null);
        } finally { request = undefined; }
        if (!active) return;
      }
      const row = cache.get(feed);
      const next = row && usable(feed, row.snapshot)
        ? Math.min(row.checked + refresh, expires(feed, row.snapshot)) - Date.now() : refresh;
      timer = window.setTimeout(read, Math.max(1000, next));
    }
    void read();
    document.addEventListener('visibilitychange', read);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', read);
      window.clearTimeout(timer);
      if (request && --request.readers === 0 && pending.get(feed) === request) {
        pending.delete(feed);
        request.controller.abort();
      }
    };
  }, [feed, url, attempt]);
  return { result, retry: () => retry(n => n + 1) };
}
