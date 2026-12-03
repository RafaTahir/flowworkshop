import { GLOBE_CITIES, type GlobeCity } from '../../data/globeCities';
import { NYC_SECTORS } from '../nyc';
import { spokenNumber } from '../voice/spokenValues';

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
  return text.toLocaleLowerCase('en-US').normalize('NFKD').replace(/\p{M}/gu, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const conversational = new Set('a an the and of in for my me can could you i id im am wed we were would like want to do lets please choose select pick show open explore research plan market industry sector focus on looking interested at go with start live'.split(' '));
const aliases: Record<string, string[]> = {
  'new-york': ['nyc', 'n y c', 'new york', 'big apple'], 'san-francisco': ['sf', 's f'],
  'kuala-lumpur': ['kl', 'k l'], 'ho-chi-minh-city': ['ho chi minh', 'hcmc', 'h c m c', 'saigon'],
  'mexico-city': ['cdmx', 'c d m x', 'ciudad de mexico'], mumbai: ['bombay'],
  all: ['all industries', 'all sectors', 'whole market', 'all of them', 'everything', 'no preference'],
  '11': ['agriculture'], '21': ['mining', 'oil and gas'], '31-33': ['manufacturing'],
  '42': ['wholesale'], '44-45': ['retail'], '48-49': ['transport', 'logistics', 'transportation', 'warehousing'],
  '52': ['finance', 'banking', 'financial services', 'insurance', 'fintech'], '53': ['real estate'],
  '54': ['professional services'], '61': ['education'], '62': ['healthcare', 'health care', 'social assistance'],
  '71': ['entertainment'], '72': ['hospitality', 'food service', 'restaurants'], '92': ['government'],
};
const countryAliases: Record<string, string[]> = {
  'United States': ['usa', 'u s a', 'us', 'u s'], 'United Kingdom': ['uk', 'u k'],
  'United Arab Emirates': ['uae', 'u a e'],
};

function spokenPhrase(input: string) {
  return normalize(input).replace(/\bshow us\b/g, 'show').split(' ').filter(token => !conversational.has(token)).join(' ').replace(/^city /, '');
}

function choiceNames(choice: Choice) {
  const names = [choice.label, choice.id, ...(aliases[choice.id] ?? [])];
  if (choice.detail) {
    const countries = [choice.detail, ...(countryAliases[choice.detail] ?? [])];
    for (const name of [...names]) for (const country of countries) names.push(name + ' ' + country);
  }
  return names.map(spokenPhrase).filter(Boolean);
}

function sectorCode(phrase: string, choices: Choice[]) {
  const words = phrase.replace(/^(?:naics|n a i c s|nakes|n a i c)\s*/, '').replace(/^code\s*/, '').trim();
  const group = choices.find(choice => /^\d{2}-\d{2}$/.test(choice.id) && choice.id.replace('-', ' ') === words);
  if (group) return { certain: true, choices: [group] };
  const digitWords = 'zero one two three four five six seven eight nine'.split(' ');
  const digits = words.split(' ').map(word => /^\d$/.test(word) ? Number(word) : digitWords.indexOf(word));
  const code = digits.every(value => value >= 0) ? digits.join('') : spokenNumber(words);
  if (!code || !/^\d{2,6}$/.test(code)) return;
  const prefix = Number(code.slice(0, 2));
  const choice = choices.find(item => {
    if (!/^\d{2}(?:-\d{2})?$/.test(item.id)) return false;
    const [first, last = first] = item.id.split('-').map(Number);
    return first <= prefix && prefix <= last;
  });
  if (choice) return { certain: code.length === 2, choices: [choice] };
}

export function resolveSpokenChoice(text: string, choices: Choice[]): { certain: boolean; choices: Choice[] } {
  const phrase = spokenPhrase(text);
  if (!phrase) return { certain: false, choices: [] };
  const options = choices.map(choice => ({ choice, names: choiceNames(choice) }));
  const exact = options.filter(option => option.names.includes(phrase)).map(option => option.choice);
  if (exact.length) return { certain: exact.length === 1, choices: exact };
  const code = sectorCode(phrase, choices);
  if (code) return code;
  const alternatives = normalize(text).split(/\s+(?:and|or)\s+/).map(spokenPhrase).filter(Boolean);
  if (alternatives.length > 1) {
    const explicit = options.filter(option => alternatives.some(part => option.names.includes(part)));
    if (explicit.length) return { certain: false, choices: explicit.map(option => option.choice) };
  }
  const tokens = phrase.split(' ');
  // Partial words and country-only answers offer tiles. Every spoken word must be accounted for.
  const suggestions = options.filter(({ choice, names }) => {
    const labels = choice.detail ? [...names, spokenPhrase(choice.detail), ...(countryAliases[choice.detail] ?? [])] : names;
    return labels.some(label => tokens.every(token => label.split(' ').some(word => word === token || (token.length >= 4 && word.startsWith(token)))));
  });
  return { certain: false, choices: suggestions.map(option => option.choice) };
}

export function matchChoices(text: string, choices: Choice[]) {
  return resolveSpokenChoice(text, choices).choices;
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
