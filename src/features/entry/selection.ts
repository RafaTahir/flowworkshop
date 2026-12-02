import { GLOBE_CITIES, type GlobeCity } from '../../data/globeCities';
import { NYC_SECTORS } from '../nyc';

export type Choice = { id: string; label: string; detail?: string };
export const cityChoices: Choice[] = GLOBE_CITIES.map(city => ({ id: city.id, label: city.name, detail: city.country }));

export function industryChoices(city: GlobeCity): Choice[] {
  const sectors = city.id === 'new-york'
    ? NYC_SECTORS.map(sector => ({ id: sector.code, label: sector.title }))
    : city.industries.map(label => ({ id: label, label }));
  return [{ id: 'all', label: 'All industries' }, ...sectors];
}

export function entryHref(cityId: string, industry = 'all') {
  const base = '#/entry/' + encodeURIComponent(cityId);
  return industry === 'all' ? base : base + '?industry=' + encodeURIComponent(industry);
}

function normalize(text: string) {
  return text.toLocaleLowerCase('en-US').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchChoices(text: string, choices: Choice[]) {
  const phrase = normalize(text);
  if (!phrase) return [];
  const tokens = phrase.split(' ').filter(token => !['the','and','in','of','please','i','want','to','choose','sector','industry','city'].includes(token));
  const ranked = choices.map(choice => {
    const label = normalize(choice.label);
    const id = normalize(choice.id);
    const exact = phrase === label || phrase === id || (choice.id === 'new-york' && phrase === 'nyc');
    const score = exact ? 100 : tokens.filter(word => label.split(' ').some(part => part === word || (word.length >= 4 && part.startsWith(word)))).length;
    return { choice, score };
  }).filter(item => item.score > 0).sort((a,b) => b.score - a.score);
  return ranked.filter(item => item.score === ranked[0]?.score).map(item => item.choice);
}

export type SavedBrief = { cityId: string; industry: string };
const KEY_PREFIX = 'flow-public-action-plan-v1:';

export function readSavedBriefs(): SavedBrief[] {
  const saved: SavedBrief[] = [];
  const storage = window.localStorage;
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(KEY_PREFIX)) continue;
    const value = storage.getItem(key);
    if (value === null) continue;
    try {
      const record = JSON.parse(value);
      if (record && typeof record.cityId === 'string' && typeof record.industry === 'string') saved.push(record);
    } catch {
      // A damaged bookmark should not hide the other saved plans.
      continue;
    }
  }
  return saved.sort((a, b) => a.cityId.localeCompare(b.cityId) || a.industry.localeCompare(b.industry));
}

export function saveSelection(selection: SavedBrief, saved: boolean) {
  const key = KEY_PREFIX + entryHref(selection.cityId, selection.industry);
  if (saved) window.localStorage.setItem(key, JSON.stringify(selection));
  else window.localStorage.removeItem(key);
}
