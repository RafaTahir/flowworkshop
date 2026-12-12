import { createElement as el, useMemo, useSyncExternalStore } from 'react';
import { Clock3 } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases.ts';

// IANA zone identifiers, using the zone that covers the city.
export const cityTimeZones = {
  'new-york': 'America/New_York',
  'san-francisco': 'America/Los_Angeles',
  toronto: 'America/Toronto',
  'mexico-city': 'America/Mexico_City',
  'sao-paulo': 'America/Sao_Paulo',
  london: 'Europe/London',
  paris: 'Europe/Paris',
  berlin: 'Europe/Berlin',
  lagos: 'Africa/Lagos',
  nairobi: 'Africa/Nairobi',
  'cape-town': 'Africa/Johannesburg',
  dubai: 'Asia/Dubai',
  mumbai: 'Asia/Kolkata',
  bangkok: 'Asia/Bangkok',
  'kuala-lumpur': 'Asia/Kuala_Lumpur',
  singapore: 'Asia/Singapore',
  jakarta: 'Asia/Jakarta',
  manila: 'Asia/Manila',
  'ho-chi-minh-city': 'Asia/Ho_Chi_Minh',
  shanghai: 'Asia/Shanghai',
  seoul: 'Asia/Seoul',
  tokyo: 'Asia/Tokyo',
  sydney: 'Australia/Sydney',
  auckland: 'Pacific/Auckland',
} satisfies Record<ReleasedCityId, string>;

export function cityLocalTimeFormatter(cityId: ReleasedCityId) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: cityTimeZones[cityId],
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const minute = 60_000;
const currentMinute = () => Math.floor(Date.now() / minute) * minute;
const staticMinute = () => null;

function subscribe(update: () => void) {
  let timer = 0;
  function tick() {
    window.clearTimeout(timer);
    if (document.hidden) return;
    update();
    timer = window.setTimeout(tick, minute - Date.now() % minute);
  }
  tick();
  document.addEventListener('visibilitychange', tick);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', tick);
  };
}

export function CityLocalTime({ cityId }: { cityId: ReleasedCityId }) {
  const timestamp = useSyncExternalStore<number | null>(subscribe, currentMinute, staticMinute);
  const format = useMemo(() => cityLocalTimeFormatter(cityId), [cityId]);
  if (timestamp === null) return null;
  return el('p', { className: 'city-hub-local-time' },
    el(Clock3, { size: 16, strokeWidth: 1.7, 'aria-hidden': true }),
    el('span', null, 'Local time'),
    el('time', { dateTime: new Date(timestamp).toISOString(), title: cityTimeZones[cityId] }, format.format(timestamp)),
  );
}
