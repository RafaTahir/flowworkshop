import { useEffect, useRef, useState } from 'react';
import { Check, Download, FileSpreadsheet, SlidersHorizontal, X } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases';
import { cityDataSections, cityReportPdfFilename, cityReportPdfPath, cityReportSections, type CityReportSection } from './cityReportSections';

const allSections = cityReportSections.map(section => section.id);

function requestDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try { link.click(); } finally { link.remove(); }
}

export default function CityReportExport({ cityId, cityName }: { cityId: ReleasedCityId; cityName: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const version = useRef(0);
  const objectUrl = useRef<string | null>(null);
  const [selected, setSelected] = useState<readonly CityReportSection[]>(allSections);
  const [working, setWorking] = useState<'pdf' | 'xlsx' | null>(null);
  const [notice, setNotice] = useState('');
  const [retryPdf, setRetryPdf] = useState<string | null>(null);
  const [pdfFailed, setPdfFailed] = useState(false);
  const full = selected.length === allSections.length;
  const dataLabels = cityReportSections.filter(section =>
    cityDataSections.includes(section.id) && selected.includes(section.id)).map(section => section.label);
  const hasData = dataLabels.length > 0;
  const pdfFilename = cityReportPdfFilename(cityId);
  const customFilename = pdfFilename.replace(/\.pdf$/, '-selected.pdf');

  // Let browsers finish reading a file even if the dialog or route closes immediately afterwards.
  function releaseFile() {
    const url = objectUrl.current;
    if (url) window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    objectUrl.current = null;
  }

  useEffect(() => () => { version.current++; releaseFile(); }, []);

  function resetFeedback() {
    version.current++;
    releaseFile();
    setWorking(null);
    setNotice('');
    setRetryPdf(null);
    setPdfFailed(false);
  }

  function changeSelection(next: readonly CityReportSection[]) {
    resetFeedback();
    setSelected(next);
  }

  function toggle(id: CityReportSection) {
    changeSelection(allSections.filter(section => section === id ? !selected.includes(id) : selected.includes(section)));
  }

  async function download(format: 'pdf' | 'xlsx') {
    if (working || !selected.length || (format === 'xlsx' && !hasData)) return;
    const current = ++version.current;
    setWorking(format);
    setNotice(format === 'pdf' ? 'Preparing your PDF…' : 'Preparing your spreadsheet…');
    setPdfFailed(false);
    try {
      if (format === 'xlsx' && dataLabels.length === cityDataSections.length) {
        requestDownload('/cities/' + cityId + '/data.xlsx', 'flow-' + cityId + '-market-data.xlsx');
      } else if (format === 'xlsx') {
        const { downloadCityDataWorkbook } = await import('./cityDataWorkbook');
        if (current !== version.current) return;
        await downloadCityDataWorkbook(cityId, selected);
      } else if (full) {
        requestDownload(cityReportPdfPath(cityId), pdfFilename);
      } else {
        if (!objectUrl.current) {
          const { buildCityReportPdf } = await import('./cityReportPdf');
          if (current !== version.current) return;
          const bytes = await buildCityReportPdf(cityId, selected);
          if (current !== version.current) return;
          objectUrl.current = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }));
        }
        setRetryPdf(objectUrl.current);
        requestDownload(objectUrl.current, customFilename);
      }
      if (current === version.current) setNotice('Download requested. Check your browser’s downloads.');
    } catch {
      if (current !== version.current) return;
      setNotice(format === 'pdf' ? 'Your PDF could not be prepared. Try again or download the full guide.' : 'Your spreadsheet could not be prepared. Try again.');
      setPdfFailed(format === 'pdf');
    } finally {
      if (current === version.current) setWorking(null);
    }
  }

  return <>
    <button className="city-report-opener" type="button" ref={opener} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <SlidersHorizontal size={15} aria-hidden="true"/> Customize PDF or Excel
    </button>
    <dialog className="city-report-dialog" ref={dialog} aria-labelledby="city-report-title" onClose={() => {
      resetFeedback();
      opener.current?.focus({ preventScroll: true });
    }}>
      <div className="city-report-panel">
        <div className="city-report-heading">
          <h2 id="city-report-title">Customize PDF or Excel</h2>
          <button className="city-report-close" type="button" aria-label="Close download options" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
        </div>
        <p className="city-report-intro">Include the sections you need from the {cityName} guide. Each comes with its sources.</p>
        {cityId === 'new-york' && <a className="city-report-specialty" href="/nyc/investing#fi-costs">Compare Shariah investing fees in Excel</a>}
        <div className="city-report-selection">
          <span aria-live="polite">{selected.length} of {allSections.length} selected</span>
          <button type="button" disabled={full} onClick={() => changeSelection(allSections)}>Select all</button>
          <button type="button" disabled={!selected.length} onClick={() => changeSelection([])}>Clear</button>
        </div>
        <div role="group" aria-label="Report sections" className="city-report-tiles">
          {cityReportSections.map(section => <button key={section.id} type="button" aria-pressed={selected.includes(section.id)} title={section.description} onClick={() => toggle(section.id)}>
            <span className="city-report-check" aria-hidden="true">{selected.includes(section.id) && <Check size={13} strokeWidth={3}/>}</span>{section.label}
          </button>)}
        </div>
        <div className="city-report-downloads">
          <button className="city-report-save" type="button" disabled={!selected.length} aria-disabled={!selected.length || Boolean(working)} onClick={() => void download('pdf')}>
            <Download size={17} aria-hidden="true"/> Download PDF
          </button>
          <button className="city-report-sheet" type="button" disabled={!hasData} aria-disabled={!hasData || Boolean(working)} onClick={() => void download('xlsx')}>
            <FileSpreadsheet size={17} aria-hidden="true" /> Download Excel
          </button>
        </div>
        <p className="city-report-help">{hasData
          ? 'Excel includes ' + [...dataLabels, 'Sources'].join(', ') + '.'
          : 'For Excel, choose Demand, Spending, Competition or City atlas.'}</p>
        <div className="city-report-feedback" role="status">
          {notice || (!selected.length && 'Choose a section to download.')}
          {retryPdf && <a href={retryPdf} download={customFilename}>Save selected PDF again</a>}
          {pdfFailed && <a href={cityReportPdfPath(cityId)} download={pdfFilename}>Download the full PDF</a>}
        </div>
      </div>
    </dialog>
  </>;
}
