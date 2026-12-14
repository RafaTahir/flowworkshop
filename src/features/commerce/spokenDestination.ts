import { cityHubPath, cityHubPlanPath, releasedCities } from '../../data/cityReleases.ts';
import { cityWords, spokenGlobeCity } from '../../lib/globeLandingState.ts';
import { cityDataSections, cityReportPath, cityReportPresets, cityReportSections, type CityReportFormat } from '../cities/cityReportSections.ts';
import { spokenReportSections } from '../cities/spokenReportSections.ts';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from '../entry/boroughInvestingRoute.ts';
import { atlasPath, atlasBasePath, boroughGeography } from '../nyc/boroughAtlasRoute.ts';
import { comparisonSubject, comparisonTopics } from './comparisonTopics.ts';
import { guideFromComparison } from './comparisonLinks.ts';
import { marketWorkbookPricingPath } from './offer.ts';

function resolveCity(words: string) {
  const id = spokenGlobeCity(words, releasedCities);
  return releasedCities.find(city => city.id === id);
}

// Require one named location, on either side of the request. Opening a guide
// must never create a saved plan, pick a default borough or start a download.
function planOrMap(words: string) {
  const request = words.replace(/^(?:open|give me|take me to|show) /, '').replace(/^(?:the|a) /, '')
    .replace(/\b(?:ninety|90) days?\b/g, '90 day')
    .replace(/\b(?:shariah?(?: compliant)?|islamic) investing\b/g, 'halal investing');
  const after = request.match(/^(.+?) (?:in|for|of) (.+)$/);
  const before = after ? null : request.match(/^(.+?) ((?:halal investing )?(?:90 day )?(?:launch |market entry )?plan|halal investing(?: research)?|muslim markets?|borough map)$/);
  const location = after?.[2] ?? before?.[1];
  const action = after?.[1] ?? before?.[2];
  if (!location || !action) return null;
  const city = resolveCity(location);
  if (city && /^(?:90 day )?(?:launch |market entry )?plan$/.test(action)) {
    return { city: city.id, label: '90-day plan for ' + city.name, href: cityHubPlanPath(city.id) };
  }
  const area = location.replace(/^the (?:borough of )?/, '').replace(/^queen s$/, 'queens');
  const borough = boroughGeography.find(row => row.name.toLowerCase() === area);
  if (!borough && city?.id !== 'new-york') return null;
  const place = borough?.name ?? 'New York City';
  const nyc = 'new-york' as const;
  if (/^halal investing (?:90 day )?(?:launch )?plan$/.test(action)) {
    return { city: nyc, label: 'Halal investing launch plan for ' + place,
      href: borough ? boroughInvestingPlanPath(borough.id) : boroughInvestingPlansPath };
  }
  if (/^halal investing(?: research)?$/.test(action)) {
    return { city: nyc, label: 'Halal investing in ' + place,
      href: '/nyc/investing' + (borough ? '?borough=' + borough.id : '') };
  }
  if (/^(?:muslim markets?|muslim market map|borough map)$/.test(action)) {
    return { city: nyc, label: 'Muslim markets in ' + place,
      href: borough ? atlasPath({ borough: borough.id, layer: 'finance' }) : atlasBasePath };
  }
  return null;
}

const fileLabels = { pdf: 'PDF', excel: 'Excel', zip: 'PDF and Excel' };

function reportRequest(words: string) {
  const request = words.replace(/^(?:open|download|give me|prepare|make|show) /, '').replace(/^(?:the|a|an) /, '');
  const after = request.match(/^(.+?) (?:in|for|of) (.+)$/);
  const before = after ? null : request.match(/^(.+?) (pdf|excel|spreadsheet|workbook|zip|market brief|pilot kit|full report)$/);
  const location = after?.[2] ?? before?.[1];
  let action = after?.[1] ?? before?.[2];
  if (!action || !location) return null;
  const file = action.match(/^(pdf and excel|excel and pdf|pdf|excel|spreadsheet|workbook|zip)(?: |$)/);
  let format: CityReportFormat | undefined;
  if (file) {
    format = file[1] === 'pdf' ? 'pdf' : /^(excel|workbook|spreadsheet)$/.test(file[1]) ? 'excel' : 'zip';
    action = action.slice(file[0].length).replace(/^(?:report|workbook|file|guide)$/, '');
  }
  // Keep single topics on the guide unless the speaker explicitly asked for a file.
  if (!format && !/ and |^(?:market brief|pilot kit|full report)$/.test(action)) return null;
  const sections = action ? spokenReportSections(action) : cityDataSections;
  if (!sections?.length || (!format && sections.length < 2)) return null;
  const city = resolveCity(location);
  if (!city) return null;
  const preset = cityReportPresets.find(option => option.sections.join() === sections.join());
  const subjects = cityReportSections.filter(section => sections.includes(section.id))
    .map(section => section.label.toLowerCase()).join(' and ');
  const topic = sections.length === cityDataSections.length ? 'Full report'
    : preset?.label ?? subjects[0].toUpperCase() + subjects.slice(1);
  const label = format ? fileLabels[format] + (sections.length === cityDataSections.length ? '' : ' ' + topic.toLowerCase()) + ' for '
    : topic + ' in ';
  return { city: city.id, label: label + city.name, href: cityReportPath(city.id, sections, format) };
}

function requestWords(answer: string) {
  return cityWords(answer.replace(/&/g, ' and '))
    .replace(/^please /, '').replace(/ please$/, '')
    .replace(/^(?:can|could) you (?:please )?/, '').replace(/^show me /, '');
}

// Only return published destinations. The transcript never becomes part of a URL.
export function spokenDestination(answer: string) {
  const words = requestWords(answer);
  const shortcut = planOrMap(words);
  if (shortcut) return shortcut;
  const report = reportRequest(words) ?? (answer.includes(',') && reportRequest(requestWords(
    answer.replace(/,\s*please[.!?]*$/i, '').replace(/,\s*(?:and\s+)?/gi, ' and '))));
  if (report) return report;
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
