import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { screeningFieldCard } from './screeningTally.ts';

export const screeningCardLanguages = ['en', 'bn'] as const;
export type ScreeningCardLanguage = typeof screeningCardLanguages[number];

export function screeningFieldCardFor(borough?: AtlasBoroughId, language: ScreeningCardLanguage = 'en') {
  if (borough === undefined && language === 'en') return screeningFieldCard;
  const suffix = (borough ? '-' + borough : '') + (language === 'bn' ? '-bn' : '') + '.html';
  return {
    path: screeningFieldCard.path.replace(/\.html$/, suffix),
    filename: screeningFieldCard.filename.replace(/\.html$/, suffix),
  };
}
