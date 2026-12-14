import { marketRegionPath, marketRegions } from '../data/marketRegions.ts';
import { cityWords } from './globeLandingState.ts';

function fileType(words: string) {
  const label = words.replace(/^(?:a|an|the) /, '');
  if (/^pdf(?: report| file| brief)?$/.test(label)) return 'pdf';
  if (/^(?:excel(?: workbook| spreadsheet| file| tracker)?|workbook|spreadsheet)$/.test(label)) return 'xlsx';
  if (/^(?:zip(?: file)?|(?:market |research |market research )?kit|pdf and excel|excel and pdf)$/.test(label)) return 'zip';
  return null;
}

// Match a complete region and file format. A bare region or mixed request
// shouldn't select a report, and no part of the transcript is used as a URL.
export function spokenRegionReport(answer: string) {
  const words = cityWords(answer.replace(/&/g, ' and '))
    .replace(/^please /, '').replace(/ please$/, '')
    .replace(/^(?:can|could) you (?:please )?/, '')
    .replace(/^(?:download|show(?: me)?|open|give me|get(?: me)?|prepare) /, '')
    .replace(/^(?:the|a|an) /, '').replace(/\bp d f\b/g, 'pdf');
  for (const region of marketRegions) {
    const name = cityWords(region.name);
    const format = words.startsWith(name + ' ')
      ? fileType(words.slice(name.length + 1).replace(/^as /, ''))
      : words.endsWith(' ' + name)
        ? fileType(words.slice(0, -name.length - 1).replace(/ (?:for|of|on)(?: the)?$/, ''))
        : null;
    if (format) return {
      href: marketRegionPath(region, format),
      label: format === 'zip' ? region.name + ' market kit' : (format === 'pdf' ? 'PDF' : 'Excel') + ' for ' + region.name,
    };
  }
  return null;
}
