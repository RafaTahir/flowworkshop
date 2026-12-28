export type StreetLocation = {
  id: number;
  name: string;
  description: string;
  point?: number[];
  xy?: number[];
  area?: string;
};

export const series = ['A', 'B'] as const;
export const streetLabel = (site: StreetLocation) => site.name + ' · ' + site.description;

// Keep labels off the underlying dots. Leader lines terminate at the actual survey
// coordinates, even for nearby blocks or a single mapped member of the comparison.
export function markerPositions<T extends StreetLocation>(pair: T[]) {
  const mapped = pair.flatMap((site, i) => site.xy
    ? [{ tag: series[i], x: site.xy[0], y: site.xy[1], site }]
    : []);
  return mapped.map((marker, index) => {
    const other = mapped[1 - index];
    const side = other ?
      (marker.x === other.x ? index === 0 : marker.x < other.x) ? -1 : 1
      : marker.x > 125 ? -1 : 1;
    return { ...marker, cx: marker.x + side * 22, cy: marker.y + (marker.y < 40 ? 15 : -15) };
  });
}
