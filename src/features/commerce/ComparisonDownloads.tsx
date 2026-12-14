import { useEffect, useRef, useState } from 'react';
import { Check, FileArchive, FileSpreadsheet, FileText, Link2, Plus, SlidersHorizontal } from 'lucide-react';
import { downloadFile } from '../../lib/downloadText';
import SpeakAnswer from '../voice/SpeakAnswer';
import { comparisonResearch, comparisonTopics, type ComparisonTopic, type ResearchComparison } from './comparisonResearch';
import { comparisonFilename, comparisonShareLink, readIncludedTopics, spokenTopics, topicOrder } from './comparisonSelection';
import type { MarketWorkbookPair } from './offer';

type Format = 'pdf' | 'xlsx' | 'zip';
type Props = { pair: MarketWorkbookPair; comparison: ResearchComparison };
const fileTypes = {
  pdf: { label: 'PDF', mime: 'application/pdf' },
  xlsx: { label: 'Excel file', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  zip: { label: 'ZIP', mime: 'application/zip' },
};

async function prepare(pair: MarketWorkbookPair, topics: ComparisonTopic[], format: Format, signal: AbortSignal) {
  const reports = topics.map(topic => comparisonResearch(pair, topic));
  const files: Record<string, Uint8Array> = {};
  if (format !== 'xlsx') {
    const { buildSelectedComparisonPdf } = await import('./comparisonPdf');
    signal.throwIfAborted();
    const pdf = buildSelectedComparisonPdf(reports);
    if (format === 'pdf') return pdf;
    files[comparisonFilename(pair, topics, 'pdf')] = pdf;
  }
  const [{ selectedComparisonWorkbook }, { buildSelectionWorkbook }] = await Promise.all([
    import('./comparisonWorkbook'), import('../../lib/selectionWorkbook'),
  ]);
  signal.throwIfAborted();
  const xlsx = await buildSelectionWorkbook(selectedComparisonWorkbook(reports));
  if (format === 'xlsx') return xlsx;
  signal.throwIfAborted();
  const { zipSync } = await import('fflate');
  files[comparisonFilename(pair, topics, 'xlsx')] = xlsx;
  return zipSync(files, { level: 0 });
}

export default function ComparisonDownloads({ comparison, pair }: Props) {
  const [custom, setCustom] = useState(() => readIncludedTopics(new URLSearchParams(location.search)));
  const [open, setOpen] = useState(!!custom);
  const [working, setWorking] = useState<Format>();
  const [status, setStatus] = useState('');
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const selection = custom ?? [comparison.topic];
  const busy = !!working || speaking;
  const unavailable = busy || !selection.length;
  const request = useRef<AbortController>();
  const opener = useRef<HTMLButtonElement>(null);
  const sharing = useRef<AbortController>();
  const labels = comparisonTopics.filter(item => selection.includes(item.key)).map(item => item.label);

  useEffect(() => {
    if (location.hash === '#comparison-downloads' && !new URLSearchParams(location.search).has('session_id')) {
      opener.current?.focus({ preventScroll: true });
      opener.current?.scrollIntoView({ block: 'start' });
    }
    return () => { request.current?.abort(); sharing.current?.abort(); };
  }, []);

  function change(next: ComparisonTopic[] | null) {
    setStatus('');
    setCopied(false);
    setShareUrl('');
    sharing.current?.abort();
    setCustom(next);
    // Reflect only confirmed choices. Keep the selected research when switching topic tabs.
    const url = new URL(location.href);
    if (next?.length) url.searchParams.set('include', next.join(','));
    else url.searchParams.delete('include');
    try { history.replaceState(history.state, '', url); } catch { /* Continue locally. */ }
  }

  function toggle(topic: ComparisonTopic) {
    change(topicOrder.filter(key => key === topic ? !selection.includes(key) : selection.includes(key)));
  }

  async function download(format: Format) {
    if (unavailable) return;
    const controller = new AbortController();
    request.current = controller;
    const { label, mime } = fileTypes[format];
    setWorking(format);
    setStatus('Preparing your ' + label + '…');
    try {
      const bytes = await prepare(pair, selection, format, controller.signal);
      if (controller.signal.aborted) return;
      downloadFile(comparisonFilename(pair, selection, format), new Blob([new Uint8Array(bytes).buffer], { type: mime }));
      setStatus(label + ' sent to downloads.');
    } catch {
      if (!controller.signal.aborted) setStatus('Couldn’t prepare the file. Try again or choose another format.');
    } finally {
      if (!controller.signal.aborted) setWorking(undefined);
    }
  }

  async function copyLink() {
    const url = comparisonShareLink(location.origin, pair, comparison.topic, selection);
    sharing.current?.abort();
    const attempt = new AbortController();
    sharing.current = attempt;
    try {
      await navigator.clipboard.writeText(url);
      if (!attempt.signal.aborted) { setCopied(true); setShareUrl(''); }
    } catch {
      if (!attempt.signal.aborted) setShareUrl(url);
    }
  }

  return <div className="comparison-actions">
    <button type="button" className="topic-opener" id="comparison-downloads" ref={opener}
      aria-expanded={open} aria-controls="report-topics" onClick={() => {
        if (open && !selection.length) change(null);
        setSpeaking(false);
        setOpen(!open);
      }}>
      <SlidersHorizontal size={17} aria-hidden="true"/>Customize downloads
      <span>{selection.length} {selection.length === 1 ? 'topic' : 'topics'}</span>
    </button>
    <div id="report-topics" hidden={!open}>
      {open && <>
        <div className="export-heading"><strong>{comparison.cities.map(c => c.name).join(' and ')}</strong>
          <button type="button" disabled={busy} onClick={() => change(selection.length === topicOrder.length ? null : [...topicOrder])}>
            {selection.length === topicOrder.length ? 'Current topic only' : 'Select all'}
          </button>
        </div>
        <div className="export-topics" role="group" aria-label="Download topics">
          {comparisonTopics.map(({ key, label }) => {
            const selected = selection.includes(key);
            const Icon = selected ? Check : Plus;
            return <button type="button" key={key} disabled={busy} aria-pressed={selected} aria-label={'Include ' + label}
              onClick={() => toggle(key)}><Icon size={16} aria-hidden="true"/>{label}</button>;
          })}
        </div>
        {!working && <SpeakAnswer localOnly label="Say topics" onActivityChange={setSpeaking} maxLength={250}
          onAnswer={answer => {
            const next = spokenTopics(answer);
            if (next) change(next);
            else setStatus('Selection unchanged. Say the topic names or tap the tiles.');
          }}/>}
      </>}
    </div>
    <div className="comparison-files">
      <button type="button" className="button report-button" disabled={unavailable} onClick={() => void download('pdf')}>
        <FileText size={17} />Download PDF
      </button>
      <button type="button" className="button outline" disabled={unavailable} onClick={() => void download('xlsx')}>
        <FileSpreadsheet size={17} />Download Excel
      </button>
      {open && <button type="button" className="button outline" disabled={unavailable} onClick={() => void download('zip')}>
        <FileArchive size={17}/>Both files (ZIP)
      </button>}
      <button type="button" className="button copy-comparison" disabled={unavailable} onClick={() => void copyLink()}>
        {copied ? <Check size={17} /> : <Link2 size={17} />}{copied ? 'Link copied' : 'Copy link'}
      </button>
    </div>
    <p className="small" role="status">{status || (!selection.length ? 'Choose at least one topic.'
      : custom ? 'Included for both cities · ' + labels.join(' · ')
      : comparison.topic === 'opportunity'
        ? 'Excel includes a results tab for each city. Compare two offers and track sales and costs.'
        : comparison.label + ' for both cities, with sources.')}</p>
    {shareUrl && <p className="small">Copy this link <a href={shareUrl}>{shareUrl}</a></p>}
  </div>;
}
