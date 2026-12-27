import { MapPin } from 'lucide-react';

type Props = {
  name: string;
  point: readonly [number, number];
  showName?: boolean;
};

// Only link the publisher's location, never the user's position or the guide pin.
export function CountSiteLink({ name, point, showName = false }: Props) {
  if (!Array.isArray(point) || point.length !== 2 || !Number.isFinite(point[0]) ||
      Math.abs(point[0]) > 90 || !Number.isFinite(point[1]) || Math.abs(point[1]) > 180) {
    return showName ? <>{name}</> : null;
  }
  const [lat, lon] = point;
  const action = showName ? name + ', view map' : 'View map for ' + name;
  return <a className={showName ? 'ft-site-link' : 'mu-site'}
    href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`}
    target="_blank" rel="noreferrer" aria-label={action + ' (opens OpenStreetMap in a new tab)'}>
    <MapPin size={15} aria-hidden/>{showName ? name : 'View map'}
  </a>;
}
