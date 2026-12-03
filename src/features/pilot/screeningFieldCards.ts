import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { screeningFieldCard } from './screeningTally.ts';

export function screeningFieldCardFor(borough?: AtlasBoroughId) {
  if (borough === undefined) return screeningFieldCard;
  const suffix = '-' + borough + '.html';
  return {
    path: screeningFieldCard.path.replace(/\.html$/, suffix),
    filename: screeningFieldCard.filename.replace(/\.html$/, suffix),
  };
}
