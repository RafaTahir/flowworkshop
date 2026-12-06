import { isNYCSectorCode, type NYCSectorCode } from '../nyc/sectorNames.ts';

export function comparisonStartHref(left: NYCSectorCode) {
  return '#/nyc/compare?' + new URLSearchParams({ left, choose: 'right' }).toString();
}

export function comparisonStartingSector(route: string): NYCSectorCode | null {
  const params = new URLSearchParams(route.split('?')[1]);
  if (params.get('choose') !== 'right' || params.has('right')) return null;
  const left = params.get('left');
  return left !== null && isNYCSectorCode(left) ? left : null;
}
