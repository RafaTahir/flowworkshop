import type { NYCSectorBrief } from './index.ts';
import { industryBriefFilename, industryMeasures, type IndustryMeasure, type NYCSectorCode } from './sectorNames.ts';

const slugs: Record<IndustryMeasure, string> = {
  employers: 'payroll-employers',
  jobsTrend: 'job-change',
  openings: 'openings-and-closings',
  nonemployers: 'nonemployers',
};

function downloadLink(code: NYCSectorCode, download: string, title: string) {
  return { title, url: '/nyc/industries/' + code + '/' + download, download };
}

export function industryPdfFile(code: NYCSectorCode) {
  return downloadLink(code, industryBriefFilename(code).replace(/\.txt$/, '.pdf'), 'Download brief (PDF)');
}

export function hasIndustryMeasure(brief: NYCSectorBrief, measure: IndustryMeasure) {
  // The page explains the Census exclusions. A missing borough within a covered sector
  // still belongs in the workbook, with its publication status instead of an invented zero.
  if (measure === 'openings') return brief.businessDynamics.status !== 'outside scope';
  if (measure === 'nonemployers') return brief.nonemployer.rows.some(row => row.status !== 'outside scope');
  return true;
}

export function industryExcelFile(brief: NYCSectorBrief, measure: IndustryMeasure) {
  if (!hasIndustryMeasure(brief, measure)) return;
  const name = 'flow-nyc-industry-' + brief.code + '-' + slugs[measure] + '.xlsx';
  return { ...downloadLink(brief.code, name, industryMeasures[measure] + ' (Excel)'), measure };
}

export function industryExcelFiles(brief: NYCSectorBrief) {
  const measures = Object.keys(industryMeasures) as IndustryMeasure[];
  return measures.map(measure => industryExcelFile(brief, measure)).filter(file => file !== undefined);
}
