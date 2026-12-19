import { cityHubPath, cityHubPlanPath, releasedCities } from '../../data/cityReleases.ts';
import { cityWords, spokenGlobeCity } from '../../lib/globeLandingState.ts';
import { businessAliases, businessLabel, businessTopics, cityBusinesses, screeningChoices, type Business } from '../cities/businessCatalog.ts';
import { businessAnchor, cityDataSections, cityReportPath, cityReportPresets, cityReportSections, householdNames, householdSection, mapNames, mapSection, reachNames, reachSection, type CityReportFormat } from '../cities/cityReportSections.ts';
import { spokenReportSections } from '../cities/spokenReportSections.ts';
import { boroughInvestingPlanPath, boroughInvestingPlansPath } from '../entry/boroughInvestingRoute.ts';
import { atlasPath, atlasBasePath, boroughGeography } from '../nyc/boroughAtlasRoute.ts';
import { screeningPilotPath } from '../pilot/screeningPilotRoute.ts';
import { comparisonSubject, comparisonTopics } from './comparisonTopics.ts';
import { guideFromComparison } from './comparisonLinks.ts';
import { marketWorkbookPricingPath } from './offer.ts';

function resolveCity(words: string) {
  const id = spokenGlobeCity(words, releasedCities);
  return releasedCities.find(city => city.id === id);
}

const businessGuides = new Map<string, { business: Business; label: string; href: string }>();
for (const business of Object.keys(businessAliases) as Business[]) {
  const label = businessLabel(business);
  const href = '#' + businessAnchor(business);
  for (const name of [cityWords(label), ...businessAliases[business]]) {
    businessGuides.set(name, { business, label, href });
    for (const topic of businessTopics) {
      const guide = { business, label: label + ' ' + topic, href: href + '-' + topic };
      businessGuides.set(name + ' ' + topic, guide);
      businessGuides.set(topic + ' for ' + name, guide);
    }
  }
}
// As on the guide, a specific screening shortcut takes precedence over a general finance alias.
for (const { label, aliases, href } of [
  { ...screeningChoices.annual, href: '#business-finance-costs' },
  { ...screeningChoices.test, href: screeningPilotPath() },
  { ...screeningChoices.prices, href: '#market-screening' },
]) {
  for (const name of [cityWords(label), ...aliases]) businessGuides.set(name, { business: 'finance', label, href });
}

function businessGuide(words: string) {
  const request = words.replace(/^(?:open|take me to|jump to|go to|show|explore) /, '').replace(/^the /, '');
  // Use the last preposition so “competition for retail in Toronto” stays intact.
  const after = request.match(/^(.+) (?:in|for|of) (.+)$/);
  let location = after?.[2];
  let guide = after && businessGuides.get(after[1]);
  if (!guide) {
    // City first. Try the longest complete subject first, including multiword aliases.
    for (let i = request.indexOf(' '); i !== -1; i = request.indexOf(' ', i + 1)) {
      guide = businessGuides.get(request.slice(i + 1));
      if (guide) {
        location = request.slice(0, i);
        break;
      }
    }
  }
  if (!location || !guide) return null;
  const city = resolveCity(location);
  if (!city || !cityBusinesses(city.id).includes(guide.business)) return null;
  const href = guide.href.startsWith('#') ? cityHubPath(city.id) + guide.href : guide.href;
  return { city: city.id, label: guide.label + ' in ' + city.name, href };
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

function reportSelection(request: string, withFile: boolean) {
  const after = request.match(/^(.+?) (?:in|for|of) (.+)$/);
  const before = after ? null : request.match(/^(.+?) (market brief|pilot kit|full report)$/);
  const action = after?.[1] ?? before?.[2];
  const location = after?.[2] ?? before?.[1];
  if (action && location) {
    // Keep single topics on the guide unless the speaker explicitly asked for a file.
    if (!withFile && !/ and |^(?:market brief|pilot kit|full report)$/.test(action)) return null;
    const sections = spokenReportSections(action);
    if (!sections?.length || (!withFile && sections.length < 2)) return null;
    return { city: resolveCity(location), sections };
  }
  if (!withFile) return null;
  // "Mexico City atlas" needs both a complete city name and a recognized section.
  for (let i = request.indexOf(' '); i !== -1; i = request.indexOf(' ', i + 1)) {
    const sections = spokenReportSections(request.slice(i + 1));
    if (!sections?.length) continue;
    const city = resolveCity(request.slice(0, i));
    if (city) return { city, sections };
  }
  return { city: resolveCity(request), sections: cityDataSections };
}

function reportRequest(words: string) {
  const request = words.replace(/^(?:open|download|give me|prepare|make|show) /, '').replace(/^(?:the|a|an) /, '')
    .replace(/\b(?:excel )?(?:spreadsheet|workbook)\b/g, 'excel')
    .replace(/\b(?:pdf and excel|excel and pdf)\b/g, 'zip')
    .replace(/\b(pdf|excel|zip) (?:report|file|guide|format)\b/g, '$1');
  // Read the format before splitting "PDF of demand in Dubai" at the city preposition.
  const prefix = request.match(/^(pdf|excel|zip) (?:(?:of|for|in) )?(.+)$/);
  const suffix = request.match(/^(.+?) (?:(?:as|in) (?:an? |the )?)?(pdf|excel|zip)$/);
  if (prefix && suffix) return null;
  const format = (prefix?.[1] ?? suffix?.[2]) as CityReportFormat | undefined;
  const selection = reportSelection(prefix?.[2] ?? suffix?.[1] ?? request, !!format);
  if (!selection?.city) return null;
  const { city, sections } = selection;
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
  const business = businessGuide(words);
  if (business) return business;
  const subjectRequest = words.replace(/^(?:open|take me to|jump to|go to|show|explore) /, '').replace(/^the /, '');
  for (const [section, aliases] of [[householdSection, householdNames], [reachSection, reachNames], [mapSection, mapNames]] as const) {
    for (const name of aliases) {
      const prefix = [' in ', ' for ', ' of '].map(join => name + join).find(start => subjectRequest.startsWith(start));
      const location = prefix ? subjectRequest.slice(prefix.length)
        : subjectRequest.endsWith(' ' + name) ? subjectRequest.slice(0, -name.length - 1) : null;
      if (!location) continue;
      const city = resolveCity(location);
      if (city) return { city: city.id, label: section.label + ' in ' + city.name, href: cityHubPath(city.id) + '#' + section.id };
    }
  }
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
