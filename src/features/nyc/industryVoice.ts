import { resolveSpokenChoice } from '../entry/selection';
import { industryMeasures, isNYCSectorCode, NYC_SECTOR_NAMES, type IndustryMeasure, type NYCSectorCode } from './sectorNames';

const SPOKEN_ALIASES: Record<string, string> = {
  farming: '11', mining: '21', energy: '22', construction: '23', manufacturing: '31-33', wholesale: '42',
  retail: '44-45', grocery: '44-45', logistics: '48-49', transportation: '48-49', software: '51',
  finance: '52', insurance: '52', 'real estate': '53', consultancy: '54', consulting: '54', headquarters: '55',
  cleaning: '56', waste: '56', 'administrative support': '56', education: '61', tutoring: '61', health: '62', healthcare: '62',
  arts: '71', recreation: '71', restaurant: '72', restaurants: '72', catering: '72', hospitality: '72',
  salon: '81', salons: '81', government: '92', procurement: '92',
  'non employers': 'nonemployers', 'non employer businesses': 'nonemployers',
  'businesses without employees': 'nonemployers', 'businesses with no employees': 'nonemployers',
  'businesses with no paid employees': 'nonemployers', 'self employed': 'nonemployers',
  'self employment': 'nonemployers', 'self employed businesses': 'nonemployers',
  'change in payroll jobs': 'jobsTrend',
  'job growth': 'jobsTrend', 'job change': 'jobsTrend', 'job trends': 'jobsTrend', 'employer openings and closings': 'openings',
};

const industrySpeechOptions = [
  ...Object.entries(NYC_SECTOR_NAMES).map(([id, label]) => ({ id, label })),
  ...Object.entries(industryMeasures).map(([id, label]) => ({ id, label })),
];
const industrySpeechAliases = Object.keys(SPOKEN_ALIASES).map(label => ({ id: label, label }));

function spokenIndustryOption(phrase: string) {
  const option = resolveSpokenChoice(phrase, industrySpeechOptions);
  if (option.certain) return option.choices[0].id;
  const alias = resolveSpokenChoice(phrase, industrySpeechAliases);
  return alias.certain ? SPOKEN_ALIASES[alias.choices[0].id] : '';
}

function isIndustryMeasure(id: string): id is IndustryMeasure {
  return Object.prototype.hasOwnProperty.call(industryMeasures, id);
}

export function industryVoiceChoice(phrase: string): { sector?: NYCSectorCode; measure?: IndustryMeasure } | null {
  const single = spokenIndustryOption(phrase);
  if (isNYCSectorCode(single)) return { sector: single };
  if (isIndustryMeasure(single)) return { measure: single };
  const pair = phrase.match(/^(.+)\s+(?:for|in)\s+(.+)$/i);
  if (!pair) return null;
  const measure = spokenIndustryOption(pair[1]);
  const sector = spokenIndustryOption(pair[2]);
  return isIndustryMeasure(measure) && isNYCSectorCode(sector) ? { sector, measure } : null;
}
