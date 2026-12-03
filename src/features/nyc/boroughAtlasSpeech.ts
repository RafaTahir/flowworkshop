import { atlasLayers, boroughGeography, type AtlasLayer, type AtlasSelection } from './boroughAtlasRoute.ts';

type Topics = Record<AtlasLayer, { label: string }>;
type SpokenMapChoice = { selection: Partial<AtlasSelection> } | { message: string };

const aliases: Record<AtlasLayer, string[]> = {
  finance: ['Islamic finance', 'Islamic investing', 'halal investing', 'Islamic finance workshops', 'investing workshops', 'finance programs', 'finance events', 'programs'],
  affiliation: ['affiliation', 'religious affiliation', 'Muslim religious affiliation', 'Muslim affiliation estimates', 'Muslim share', 'share of Muslim adults'],
  households: ['households', 'household income', 'median income', 'median household income', 'income', 'broadband', 'broadband access', 'income and broadband', 'internet access', 'mobile internet', 'cellular data', 'cellular only'],
  counseling: ['counseling', 'counselling', 'financial counselling', 'financial counseling services', 'free financial counseling', 'financial counseling locations'],
  schools: ['school meals', 'halal meals', 'halal school food', 'school menus', 'halal school lunches', 'schools',
    'summer meals', 'summer halal meals', 'halal summer meals'],
  restaurants: ['restaurants', 'restaurant counts', 'restaurant businesses', 'places to eat'],
  population: ['population', 'residents', 'all residents', 'total residents', 'total population', 'population estimates'],
};

const framing = new Set('a an the please show me us my map layer topic for in of on about open choose select switch to view go with can could you i id would like want see borough thanks'.split(' '));
function phrase(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/\bqueen['’]s\b/g, 'queens').replace(/['’]s\b/g, '').replace(/[’‘']/g, '').replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/).filter(word => word && !framing.has(word)).join(' ');
}

function asksForSummerSites(part: string) {
  const subject = part.replace(/^(?:how many|number|count) /, '')
    .replace(/ (?:are there|were there|were listed|are listed)$/, '')
    .replace(/^2026 | 2026$/g, '');
  return /^(?:summer halal|halal summer|summer) meals? (?:sites?|locations?)$/.test(subject);
}

export function resolveAtlasSpeech(text: string, topics: Topics): SpokenMapChoice {
  let words = ` ${phrase(text)} `;
  const boroughs: (typeof boroughGeography[number])[] = [];
  for (const row of boroughGeography) {
    const name = [row.county, row.name, row.fips].map(phrase).find(alias => words.includes(` ${alias} `));
    if (name) {
      boroughs.push(row);
      words = words.replace(` ${name} `, ' ');
    }
  }
  if (boroughs.length > 1) return { message: 'Choose one borough: ' + boroughs.map(row => row.name).join(' or ') + '.' };
  const borough = boroughs[0]?.id;
  const remaining = words.trim();
  const topic = borough ? remaining.replace(/^and | and$/g, '') : remaining;
  if (borough && !topic) return { selection: { borough } };
  const topicFor = (part: string) => asksForSummerSites(part) ? 'schools' : atlasLayers.find(key =>
    [topics[key].label, ...aliases[key]].some(label => phrase(label) === part));
  const layer = topicFor(topic);
  if (layer) return { selection: borough ? { borough, layer } : { layer } };

  let candidates: AtlasLayer[];
  if (['muslim population', 'muslim residents', 'muslim demographics'].includes(topic)) candidates = ['affiliation', 'population'];
  else if (['finance', 'financial services'].includes(topic)) candidates = ['finance', 'counseling'];
  else candidates = topic.split(/\s+(?:or|and)\s+/).flatMap(part => topicFor(part) ?? []);
  const names = [...new Set(candidates)].map(key => topics[key].label);
  if (names.length > 1) {
    const where = boroughs[0] ? ` with ${boroughs[0].name}` : '';
    return { message: `Choose one topic${where}: ${names.join(' or ')}.` };
  }
  return { message: 'Say a borough or one map topic, such as “household income in Queens”. You can also tap a tile.' };
}
