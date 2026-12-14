import { cityWords } from '../../lib/globeLandingState.ts';
import { businessAliases, businessLabel, type Business } from './businessCatalog.ts';
import { sectorCities, sectorCityChoice } from './sectorSelection.ts';
import type { SectorFile } from './sectorFiles.ts';
import type { ReleasedCityId } from '../../data/cityReleases.ts';

export type SectorRequest = {
  business: Business; label: string; ids: ReleasedCityId[]; format: SectorFile;
};

const formats: Record<SectorFile, string> = { pdf: 'PDF', xlsx: 'Excel', zip: 'ZIP' };
const names = new Map<string, Business>();
for (const business of Object.keys(businessAliases) as Business[]) {
  for (const name of [cityWords(businessLabel(business)), ...businessAliases[business]]) names.set(name, business);
}
const requestText = (raw: string) => cityWords(raw.replace(/,\s*(?:and\s+)?|&/gi, ' and '))
  .replace(/^please /, '').replace(/ please$/, '').replace(/^(?:can|could) you (?:please )?/, '')
  .replace(/^(?:open|show me|show|browse|pick|choose|explore|find|list) /, '')
  .replace(/^(?:the|a|an) /, '');

export function spokenSector(raw: string) {
  const words = requestText(raw).replace(/^cities for /, '').replace(/ (?:sector|cities|opportunities)$/, '');
  const business = names.get(words);
  return business ? { business, label: businessLabel(business) + ' cities' } : null;
}

// Explicit file phrases only. Confirmation opens an editable preview, never a download.
export function spokenSectorFile(raw: string, saved: readonly string[]): SectorRequest | null {
  const words = requestText(raw).replace(/^(?:download|prepare|give me|make) /, '').replace(/^(?:the|a|an) /, '')
    .replace(/\bp d f\b/g, 'pdf').replace(/\b(?:excel )?(?:workbook|spreadsheet)\b/g, 'excel')
    .replace(/\b(?:excel and pdf|pdf and excel)\b/g, 'zip')
    .replace(/\b(pdf|excel|zip) (?:file|guide|report|brief)\b/g, '$1');
  const matches = [...words.matchAll(/\b(pdf|excel|zip)\b/g)];
  if (matches.length !== 1) return null;
  const kind = matches[0][1];
  const format = kind === 'excel' ? 'xlsx' : kind as SectorFile;
  const subject = words.replace(/^(?:pdf|excel|zip) (?:(?:for|of|on) )?/, '')
    .replace(/ (?:as (?:a |an )?)?(?:pdf|excel|zip)$/, '')
    .replace(/ (?:pdf|excel|zip) (?:for|in) /, ' in ');
  if (subject === words) return null;
  const parts = subject.match(/^(.+?) (?:in|for|of) (.+)$/);
  const business = names.get((parts?.[1] ?? subject).replace(/ (?:sector|opportunities)$/, ''));
  if (!business) return null;
  const selection = sectorCityChoice(parts?.[2] ?? 'all cities', business, saved);
  if (!selection) return null;
  const place = selection.ids.length === 1 && !selection.label.startsWith('Saved cities')
    ? sectorCities(business).find(city => city.id === selection.ids[0])!.name : selection.label;
  return { business, ids: selection.ids, format, label: businessLabel(business) + ' ' + formats[format] + ' for ' + place };
}
