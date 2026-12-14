import { cityHubPath, releasedCities } from '../../data/cityReleases.ts';
import { cityWords, spokenGlobeCity } from '../../lib/globeLandingState.ts';
import { comparisonSubject, comparisonTopics } from './comparisonTopics.ts';
import { guideFromComparison } from './comparisonLinks.ts';
import { marketWorkbookPricingPath } from './offer.ts';

function resolveCity(words: string) {
  const id = spokenGlobeCity(words, releasedCities);
  return releasedCities.find(city => city.id === id);
}

// Only return published destinations. The transcript never becomes part of a URL.
export function spokenDestination(answer: string) {
  const words = cityWords(answer.replace(/&/g, ' and '))
    .replace(/^please /, '').replace(/ please$/, '')
    .replace(/^(?:can|could) you (?:please )?/, '').replace(/^show me /, '');
  const compare = words.startsWith('compare ');
  const request = words.replace(/^compare /, '');
  const subject = request.match(/^(.+?) (in|between|for) (.+)$/);
  const topic = subject && comparisonSubject(subject[1]);
  const target = topic && subject ? subject[3] : request;
  const needsPair = compare || (topic && subject?.[2] === 'between');
  const parts = target.split(needsPair ? / (?:and|with|to|vs|versus) / : / (?:vs|versus) /);
  if (parts.length > 2 || (needsPair && parts.length !== 2)) return null;

  const first = resolveCity(parts[0]);
  if (!first) return null;
  const prefix = topic ? comparisonTopics.find(item => item.key === topic)!.label + ' in ' : '';
  if (parts.length === 1) {
    return {
      city: first.id, label: prefix + first.name,
      href: topic ? guideFromComparison(first.id, topic) : cityHubPath(first.id),
    };
  }

  const second = resolveCity(parts[1]);
  if (!second || first.id === second.id) return null;
  const path = marketWorkbookPricingPath({ first: first.id, second: second.id });
  return {
    city: first.id, label: prefix + first.name + ' vs ' + second.name,
    href: topic ? path + '&topic=' + topic : path,
  };
}
