import { createElement as el, useEffect, useRef, useState } from 'react';
import type { ReleasedCityId } from '../../data/cityReleases.ts';
import { cityTimeZones } from './CityLocalTime.ts';
import stations from './cityStations.json' with { type: 'json' };

type Observation = { observedAt: string; temperatureC: number; stationId: string };
const maxAge = 4 * 60 * 60 * 1000;
const refreshAfter = 15 * 60 * 1000;

function latest(value: unknown, stationId: string, now: number): Observation | null {
  if (!value || typeof value !== 'object') return null;
  const row = value as Partial<Observation>;
  if (row.stationId !== stationId || typeof row.temperatureC !== 'number' || !Number.isFinite(row.temperatureC)
    || typeof row.observedAt !== 'string') return null;
  const age = now - Date.parse(row.observedAt);
  return age >= 0 && age <= maxAge ? { stationId, temperatureC: row.temperatureC, observedAt: row.observedAt } : null;
}

export function CityObservation({ cityId }: { cityId: ReleasedCityId }) {
  const station = stations[cityId];
  const ref = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<Observation | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let visible = false;
    let next = 0;
    let timer = 0;
    const controller = new AbortController();

    async function refresh() {
      window.clearTimeout(timer);
      if (!visible || document.hidden || controller.signal.aborted) return;
      const now = Date.now();
      setReport(previous => latest(previous, station.stationId, now));
      if (now >= next) {
        next = now + refreshAfter;
        try {
          const response = await fetch('/api/city-observations', { signal: controller.signal });
          if (!response.ok) throw new Error('Report unavailable');
          const body = await response.json();
          if (!controller.signal.aborted) setReport(latest(body?.observations?.[cityId], station.stationId, Date.now()));
        } catch {
          if (!controller.signal.aborted) setReport(null);
        } finally {
          if (!controller.signal.aborted) setChecked(true);
        }
      }
      if (visible && !document.hidden && !controller.signal.aborted) timer = window.setTimeout(refresh, Math.min(60000, Math.max(1000, next - Date.now())));
    }
    // The airport feed is requested only when a visitor opens the climate panel.
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      void refresh();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      observer.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [cityId, station.stationId]);
  const formatted = report && new Intl.DateTimeFormat('en', {
    timeZone: cityTimeZones[cityId], month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(new Date(report.observedAt));
  return el('div', { className: 'ca-observation', ref },
    el('span', { className: 'ca-station-label' }, 'Airport observation'),
    report && el('strong', null, report.temperatureC + ' °C'),
    el('a', { href: 'https://aviationweather.gov/data/metar/?ids=' + station.stationId }, station.stationName),
    report ? el('time', { dateTime: report.observedAt }, formatted) :
      checked && el('span', null, 'Recent reading unavailable'),
  );
}
