import { useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CityExportContext } from './CitySectionExport';
import { Check, Download, FileSpreadsheet, SlidersHorizontal, X } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases';
import { cityDataSections, cityReportPdfFilename, cityReportPdfPath, cityReportSections, type CityReportSection } from './cityReportSections';
import SpeakAnswer from '../voice/SpeakAnswer';
import '../voice/answers.css';
import { spokenReportSections, suggestedReportSections } from './spokenReportSections';

const allSections = cityDataSections;
type FileFormat = 'pdf' | 'xlsx';

function requestDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try { link.click(); } finally { link.remove(); }
}

export default function CityReportExport({ cityId, cityName }: { cityId: ReleasedCityId; cityName: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const openReport = useContext(CityExportContext);
  const version = useRef(0);
  const cached = useRef<Partial<Record<FileFormat, string>>>({});
  const [selected, setSelected] = useState<readonly CityReportSection[]>(allSections);
  const [working, setWorking] = useState<FileFormat | null>(null);
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState<{ format: FileFormat; url: string } | null>(null);
  const [failed, setFailed] = useState<FileFormat | null>(null);
  const [voiceSession, setVoiceSession] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const unavailable = listening || !selected.length;
  const full = selected.length === allSections.length;
  const single = selected.length === 1 && cityReportSections.find(section => section.id === selected[0]);
  const pdfFilename = cityReportPdfFilename(cityId);
  const names = {
    pdf: full ? pdfFilename : pdfFilename.replace(/\.pdf$/, '-selected.pdf'),
    xlsx: 'flow-' + cityId + '-market-data.xlsx',
  };
  const paths = { pdf: cityReportPdfPath(cityId), xlsx: '/cities/' + cityId + '/data.xlsx' };

  // Let browsers finish reading a file even if the dialog or route closes immediately afterwards.
  function releaseFile() {
    for (const url of Object.values(cached.current)) {
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
    cached.current = {};
  }

  useEffect(() => () => { version.current++; releaseFile(); }, []);

  useEffect(() => {
    if (listening) dialog.current?.querySelector('.city-report-voice')?.scrollIntoView({ block: 'center' });
  }, [listening]);

  function resetFeedback() {
    version.current++;
    releaseFile();
    setWorking(null);
    setNotice('');
    setRetry(null);
    setFailed(null);
  }

  function changeSelection(next: readonly CityReportSection[]) {
    resetFeedback();
    setListening(false);
    setVoiceSession(version.current);
    setSelected(next);
  }

  function acceptSections(answer: string) {
    if (!dialog.current?.open) return;
    const next = spokenReportSections(answer);
    if (next) changeSelection(next);
    else setNotice('Selection unchanged. Try saying “demand and spending” or tap a section.');
    requestAnimationFrame(() => {
      if (!dialog.current?.open) return;
      dialog.current.querySelector<HTMLButtonElement>(next ? '[aria-pressed="true"]' : '.city-report-voice button')?.focus();
    });
  }

  function show(trigger: HTMLButtonElement, sections: readonly CityReportSection[]) {
    opener.current = trigger;
    changeSelection(sections);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }

  useImperativeHandle(openReport, () => (section, trigger) => show(trigger, [section]));

  function toggle(id: CityReportSection) {
    changeSelection(allSections.filter(section => section === id ? !selected.includes(id) : selected.includes(section)));
  }

  async function download(format: FileFormat) {
    if (working || unavailable) return;
    const current = ++version.current;
    setWorking(format);
    setNotice(format === 'pdf' ? 'Preparing your PDF…' : 'Preparing your spreadsheet…');
    setFailed(null);
    setRetry(null);
    try {
      let url = full ? paths[format] : cached.current[format];
      if (!url) {
        const build = format === 'pdf'
          ? (await import('./cityReportPdf')).buildCityReportPdf
          : (await import('./cityDataWorkbook')).buildCityDataWorkbook;
        if (current !== version.current) return;
        const bytes = await build(cityId, selected);
        if (current !== version.current) return;
        const type = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type }));
        cached.current[format] = url;
      }
      if (!full) setRetry({ format, url });
      requestDownload(url, names[format]);
      if (current === version.current) setNotice('Download requested. Check your browser’s downloads.');
    } catch {
      if (current !== version.current) return;
      setNotice('Your file could not be prepared. Try again or download the full version.');
      setFailed(format);
    } finally {
      if (current === version.current) setWorking(null);
    }
  }

  return <>
    <button className="city-report-opener" type="button" aria-haspopup="dialog" onClick={event => show(event.currentTarget, allSections)}>
      <SlidersHorizontal size={15} aria-hidden="true"/> Customize PDF or Excel
    </button>
    <dialog className="city-report-dialog" ref={dialog} aria-labelledby="city-report-title" onClose={() => {
      if (dialog.current?.open) return;
      setVoiceSession(null);
      setListening(false);
      resetFeedback();
      opener.current?.focus({ preventScroll: true });
    }}>
      <div className="city-report-panel">
        <div className="city-report-heading">
          <h2 id="city-report-title">Customize PDF or Excel</h2>
          <button className="city-report-close" type="button" aria-label="Close download options" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
        </div>
        <p className="city-report-intro" aria-live="polite">{single
          ? <><strong>{cityName} · {single.label}</strong><br/>{cityId === 'new-york' && single.id === 'competition'
            ? 'Local competitors and Shariah screening subscriptions' : single.description}.</>
          : <>Choose sections from the {cityName} guide. Both formats include source links.</>}</p>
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
          {voiceSession !== null && !working && <div className="city-report-voice" data-active={listening} onFocus={event => {
            if (event.target instanceof HTMLTextAreaElement) event.currentTarget.scrollIntoView({ block: 'center' });
          }}>
            {listening && <span>Name the sections you want, like “demand and spending”.</span>}
            <SpeakAnswer key={voiceSession} localOnly label="Say sections" suggestAnswer={suggestedReportSections}
              onActivityChange={setListening} onAnswer={acceptSections} maxLength={400}/>
          </div>}
        </div>
        <div className="city-report-downloads">
          <button className="city-report-save" type="button" disabled={unavailable} aria-disabled={unavailable || Boolean(working)} onClick={() => void download('pdf')}>
            <Download size={17} aria-hidden="true"/> Download PDF
          </button>
          <button className="city-report-sheet" type="button" disabled={unavailable} aria-disabled={unavailable || Boolean(working)} onClick={() => void download('xlsx')}>
            <FileSpreadsheet size={17} aria-hidden="true" /> Download Excel
          </button>
        </div>
        <p className="city-report-help">Share a PDF or edit the gold cells in Excel.{selected.includes('opportunity') && ' Opportunity compares sales and costs for two offers.'}{selected.includes('plan') && ' The plan tracks milestones.'}</p>
        <div className="city-report-feedback" role="status" hidden={listening}>
          {notice || (!selected.length && 'Choose a section to download.')}
          {retry && <a href={retry.url} download={names[retry.format]}>Save selected {retry.format === 'pdf' ? 'PDF' : 'Excel file'} again</a>}
          {failed && <a href={paths[failed]} download={failed === 'pdf' ? pdfFilename : names.xlsx}>Download the full {failed === 'pdf' ? 'PDF' : 'workbook'}</a>}
        </div>
      </div>
    </dialog>
  </>;
}
