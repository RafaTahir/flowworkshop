import type { AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';
import { screeningFieldCard, screeningLanguages } from './screeningTally.ts';

export const screeningCardLanguages = screeningLanguages;
export type ScreeningCardLanguage = typeof screeningCardLanguages[number];

export function screeningFieldCardFor(borough?: AtlasBoroughId, language: ScreeningCardLanguage = 'en') {
  if (borough === undefined && language === 'en') return screeningFieldCard;
  const suffix = (borough ? '-' + borough : '') + (language === 'en' ? '' : '-' + language) + '.html';
  return {
    path: screeningFieldCard.path.replace(/\.html$/, suffix),
    filename: screeningFieldCard.filename.replace(/\.html$/, suffix),
  };
}
