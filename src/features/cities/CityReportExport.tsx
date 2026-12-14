import { useCallback, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CityExportContext } from './CitySectionExport';
import { Check, Download, FileArchive, FileSpreadsheet, Link2, SlidersHorizontal, X } from 'lucide-react';
import type { ReleasedCityId } from '../../data/cityReleases';
import { cityDataSections, cityReportDownloads, cityReportPresets, cityReportSections, cityReportShareLink, readCityReportRequest, type CityReportFormat, type CityReportSection } from './cityReportSections';
import SpeakAnswer from '../voice/SpeakAnswer';
import '../voice/answers.css';
import { spokenReportSections, suggestedReportSections } from './spokenReportSections';
import { investingGuidePdf } from '../entry/investingFiles';

const allSections = cityDataSections;
type FileFormat = 'pdf' | 'xlsx' | 'zip';
const formats = {
  pdf: { message: 'Preparing your PDF…', mime: 'application/pdf', retry: 'Save selected PDF again' },
  xlsx: { message: 'Preparing your spreadsheet…', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', retry: 'Save selected Excel file again' },
  zip: { message: 'Preparing your PDF and Excel workbook…', mime: 'application/zip', retry: 'Save ZIP again' },
};

function requestDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try { link.click(); } finally { link.remove(); }
}

export default function CityReportExport({ cityId, cityName }: { cityId: ReleasedCityId; cityName: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mainTrigger = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const openReport = useContext(CityExportContext);
  const version = useRef(0);
  const pairRequest = useRef<AbortController | null>(null);
  const cached = useRef<Partial<Record<FileFormat, string>>>({});
  const [selected, setSelected] = useState<readonly CityReportSection[]>(allSections);
  const [requested, setRequested] = useState<CityReportFormat | null>(null);
  const [working, setWorking] = useState<FileFormat | null>(null);
  const [notice, setNotice] = useState('');
  const [retry, setRetry] = useState<{ format: FileFormat; url: string } | null>(null);
  const [failed, setFailed] = useState<FileFormat | null>(null);
  const [voiceSession, setVoiceSession] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [share, setShare] = useState<'copied' | 'manual' | null>(null);
  const shareLink = cityReportShareLink(window.location.origin, cityId, selected);
  const unavailable = listening || !selected.length;
  const single = selected.length === 1 && cityReportSections.find(section => section.id === selected[0]);
  const { full, preset, names, paths } = cityReportDownloads(cityId, selected);
  const fullNames = cityReportDownloads(cityId).names;

  function describeSelection() {
    if (preset) return preset.description;
    if (single) {
      if (cityId === 'new-york' && single.id === 'competition') return 'Local competitors and Shariah screening subscriptions.';
      if (cityId === 'sydney' && single.id === 'competition') return 'Family buffet prices and an editable room comparison in Excel.';
      return single.description + '.';
    }
    if (full) return 'Full guide with research, a pilot worksheet and a 90-day plan.';
    if (!selected.length) return 'Choose a shortcut, tap sections or say what you need.';
    return 'Your selected sections and their source links.';
  }

  // Let browsers finish reading a file even if the dialog or route closes immediately afterwards.
  const releaseFile = useCallback(() => {
    pairRequest.current?.abort();
    pairRequest.current = null;
    for (const url of Object.values(cached.current)) {
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
    cached.current = {};
  }, []);

  useEffect(() => () => { version.current++; releaseFile(); }, [releaseFile]);

  useEffect(() => {
    if (listening) dialog.current?.querySelector('.city-report-voice')?.scrollIntoView({ block: 'center' });
  }, [listening]);

  const resetFeedback = useCallback(() => {
    version.current++;
    releaseFile();
    setShare(null);
    setWorking(null);
    setNotice('');
    setRetry(null);
    setFailed(null);
  }, [releaseFile]);

  const changeSelection = useCallback((next: readonly CityReportSection[]) => {
    resetFeedback();
    setListening(false);
    setVoiceSession(version.current);
    setSelected(next);
  }, [resetFeedback]);

  function acceptSections(answer: string) {
    if (!dialog.current?.open) return;
    const next = spokenReportSections(answer);
    if (next) changeSelection(next);
    else setNotice('Selection unchanged. Try saying “demand and spending” or tap a section.');
    requestAnimationFrame(() => {
      if (!dialog.current?.open) return;
      dialog.current.querySelector<HTMLButtonElement>(next ? '.city-report-tiles [aria-pressed="true"]' : '.city-report-voice button')?.focus();
    });
  }

  const show = useCallback((trigger: HTMLButtonElement, sections: readonly CityReportSection[], format: CityReportFormat | null = null) => {
    opener.current = trigger;
    setRequested(format);
    changeSelection(sections);
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }, [changeSelection]);

  useEffect(() => {
    function openFromLink() {
      const request = readCityReportRequest(window.location.hash);
      if (request && mainTrigger.current) show(mainTrigger.current, request.sections, request.format);
      else if (dialog.current?.open) dialog.current.close();
    }
    openFromLink();
    window.addEventListener('hashchange', openFromLink);
    return () => window.removeEventListener('hashchange', openFromLink);
  }, [show]);

  async function copySelection() {
    const current = version.current;
    try {
      await navigator.clipboard.writeText(shareLink);
      if (current === version.current) setShare('copied');
    } catch {
      if (current === version.current) setShare('manual');
    }
  }

  useImperativeHandle(openReport, () => (section, trigger) => show(trigger, [section]));

  function toggle(id: CityReportSection) {
    changeSelection(allSections.filter(section => section === id ? !selected.includes(id) : selected.includes(section)));
  }

  async function download(format: FileFormat) {
    if (working || unavailable) return;
    const current = ++version.current;
    setWorking(format);
    setNotice(formats[format].message);
    setFailed(null);
    setRetry(null);
    try {
      let url = full && format !== 'zip' ? paths[format] : cached.current[format];
      if (!url) {
        let bytes: Uint8Array;
        if (format === 'zip') {
          const controller = new AbortController();
          pairRequest.current = controller;
          const { buildCityReportPair } = await import('./cityReportPair');
          if (current !== version.current) return;
          bytes = await buildCityReportPair(cityId, selected, controller.signal);
        } else {
          const build = format === 'pdf'
            ? (await import('./cityReportPdf')).buildCityReportPdf
            : (await import('./cityDataWorkbook')).buildCityDataWorkbook;
          if (current !== version.current) return;
          bytes = await build(cityId, selected);
        }
        if (current !== version.current) return;
        url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: formats[format].mime }));
        cached.current[format] = url;
      }
      if (!full || format === 'zip') setRetry({ format, url });
      requestDownload(url, names[format]);
      if (current === version.current) setNotice('Download requested. Check your browser’s downloads.');
    } catch {
      if (current !== version.current) return;
      setNotice(format === 'zip' ? 'Couldn’t prepare both files. Try again or download each file separately.'
        : 'Your file could not be prepared. Try again or download the full version.');
      setFailed(format);
    } finally {
      if (current === version.current) setWorking(null);
    }
  }

  return <>
    <button ref={mainTrigger} className="city-report-opener" type="button" aria-haspopup="dialog" onClick={event => show(event.currentTarget, allSections)}>
      <SlidersHorizontal size={15} aria-hidden="true"/> Customize PDF or Excel
    </button>
    <dialog className="city-report-dialog" ref={dialog} aria-labelledby="city-report-title" onClose={() => {
      if (dialog.current?.open) return;
      if (readCityReportRequest(window.location.hash)) {
        window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      }
      setVoiceSession(null);
      setListening(false);
      resetFeedback();
      opener.current?.focus({ preventScroll: true });
    }}>
      <div className="city-report-panel">
        <div className="city-report-heading">
          <h2 id="city-report-title">{requested ? 'Customize ' + (requested === 'excel' ? 'Excel' : requested.toUpperCase()) : 'Customize PDF or Excel'}</h2>
          <button className="city-report-close" type="button" aria-label="Close download options" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true"/></button>
        </div>
        <p className="city-report-intro" aria-live="polite" aria-atomic="true">
          <strong>{cityName}{single ? ' · ' + single.label : preset ? ' · ' + preset.label : ''}</strong>
          <span>{selected.length} of {allSections.length} selected</span>
          <span>{describeSelection()}</span>
        </p>
        {cityId === 'new-york' && <div className="city-report-specialty">
          <a href={investingGuidePdf} download>Halal investing guide (PDF)</a>
          <a href="/nyc/investing#fi-costs">Compare Shariah investing fees in Excel</a>
        </div>}
        <div className="city-report-selection" role="group" aria-label="Quick selections">
          {cityReportPresets.map(pick => <button type="button" key={pick.label} aria-pressed={pick === preset}
            title={pick.description} onClick={() => changeSelection(pick.sections)}>{pick.label}</button>)}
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
            {listening && <span>Say “market brief”, “pilot kit” or name sections like “demand and spending”.</span>}
            <SpeakAnswer key={voiceSession} localOnly label="Say sections" suggestAnswer={suggestedReportSections}
              onActivityChange={setListening} onAnswer={acceptSections} maxLength={400}/>
          </div>}
        </div>
        <div className="city-report-downloads" role="group" aria-label="Download selection">
          <button className={!requested || requested === 'pdf' ? 'city-report-save' : 'city-report-sheet'} type="button" aria-label="Download PDF" disabled={unavailable} aria-disabled={unavailable || Boolean(working)} onClick={() => void download('pdf')}>
            <Download size={18} aria-hidden="true"/>PDF
          </button>
          <button className={requested === 'excel' ? 'city-report-save' : 'city-report-sheet'} type="button" aria-label="Download Excel" disabled={unavailable} aria-disabled={unavailable || Boolean(working)} onClick={() => void download('xlsx')}>
            <FileSpreadsheet size={18} aria-hidden="true" />Excel
          </button>
          <button className={requested === 'zip' ? 'city-report-save' : 'city-report-sheet city-report-pair'} type="button" aria-label="Download both (ZIP)" disabled={unavailable} aria-disabled={unavailable || Boolean(working)} onClick={() => void download('zip')}>
            <FileArchive size={18} aria-hidden="true" />Both (ZIP)
          </button>
        </div>
        <div className="city-report-share" hidden={listening}>
          <p className="city-report-help">Edit gold cells in Excel. Both files include sources.</p>
          <button type="button" aria-label="Copy selection link" disabled={unavailable || Boolean(working)} onClick={() => void copySelection()}>
            {share === 'copied' ? <Check size={16} aria-hidden="true"/> : <Link2 size={16} aria-hidden="true"/>}
            <span aria-live="polite">{share === 'copied' ? 'Link copied' : 'Copy selection link'}</span>
          </button>
          {share === 'manual' && <p role="status">Copy this link to share your selection.<br/><a href={shareLink}>{shareLink}</a></p>}
        </div>
        <div className="city-report-feedback" role="status" hidden={listening}>
          {notice || (!selected.length && 'Choose a section to download.')}
          {retry && <a href={retry.url} download={names[retry.format]}>{formats[retry.format].retry}</a>}
          {failed && failed !== 'xlsx' && <a href={paths.pdf} download={fullNames.pdf}>Download the full PDF</a>}
          {failed && failed !== 'pdf' && <a href={paths.xlsx} download={fullNames.xlsx}>Download the full workbook</a>}
        </div>
      </div>
    </dialog>
  </>;
}
