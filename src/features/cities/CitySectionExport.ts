import { createContext, createElement as el, useContext, type MouseEvent, type RefObject } from 'react';
import { Download } from 'lucide-react';
import type { CityReportSection } from './cityReportSections.ts';

export type OpenCityExport = (section: CityReportSection, trigger: HTMLButtonElement) => void;
export const CityExportContext = createContext<RefObject<OpenCityExport> | null>(null);

export function CitySectionExport({ section, label }: { section: CityReportSection; label: string }) {
  const open = useContext(CityExportContext);
  if (!open) return null;
  return el('button', {
    className: 'city-export-section', type: 'button', 'aria-haspopup': 'dialog',
    onClick: (event: MouseEvent<HTMLButtonElement>) => open.current?.(section, event.currentTarget),
  }, el(Download, { size: 15, 'aria-hidden': true }), label);
}
