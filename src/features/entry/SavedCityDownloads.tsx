import { useEffect, useRef, useState } from 'react';
import { Check, Download, FileArchive, FileSpreadsheet, FileText, X } from 'lucide-react';
import { releasedCities, type ReleasedCityId } from '../../data/cityReleases';
import SpeakAnswer from '../voice/SpeakAnswer';
import '../voice/answers.css';
import { shortlistFilename, spokenShortlist } from './shortlistSelection';

type Format = 'pdf' | 'xlsx' | 'zip';
type Props = { ids: readonly ReleasedCityId[] };
const formats = {
  pdf: { title: 'Market brief', label: 'PDF', icon: FileText, type: 'application/pdf' },
  xlsx: { title: 'Editable tracker', label: 'Excel', icon: FileSpreadsheet, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  zip: { title: 'Both files', label: 'ZIP', icon: FileArchive, type: 'application/zip' },
};
const names = new Map(releasedCities.map(city => [city.id, city.name]));

async function prepare(ids: ReleasedCityId[], format: Format, signal: AbortSignal) {
  const files: Record<string, Uint8Array> = {};
  if (format !== 'xlsx') {
    const { buildShortlistPdf } = await import('./shortlistPdf');
    signal.throwIfAborted();
    const pdf = await buildShortlistPdf(ids);
    if (format === 'pdf') return pdf;
    files[shortlistFilename(ids, 'pdf')] = pdf;
  }
  signal.throwIfAborted();
  const { buildShortlistWorkbook } = await import('./shortlistWorkbook');
  signal.throwIfAborted();
  const xlsx = await buildShortlistWorkbook(ids);
  if (format === 'xlsx') return xlsx;
  files[shortlistFilename(ids, 'xlsx')] = xlsx;
  signal.throwIfAborted();
  const { zipSync } = await import('fflate');
  return zipSync(files, { level: 0 });
}

function DownloadOptions({ ids }: Props) {
  const [selected, setSelected] = useState([...ids]);
  const [speaking, setSpeaking] = useState(false);
  const [working, setWorking] = useState<Format>();
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState<{ url: string; name: string }>();
  const request = useRef<AbortController>();
  const status = useRef<HTMLDivElement>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => () => {
    if (ready) window.setTimeout(() => URL.revokeObjectURL(ready.url), 60_000);
  }, [ready]);

  function choose(next: ReleasedCityId[]) {
    setReady(undefined);
    setNotice('');
    setSelected(next);
  }

  async function download(format: Format) {
    if (!selected.length || working || speaking) return;
    const controller = new AbortController();
    request.current = controller;
    setReady(undefined);
    setWorking(format);
    setNotice('Preparing your ' + formats[format].label + '…');
    try {
      const bytes = await prepare(selected, format, controller.signal);
      if (controller.signal.aborted) return;
      const name = shortlistFilename(selected, format);
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: formats[format].type }));
      setReady({ url, name });
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      status.current?.append(a);
      try { a.click(); } finally { a.remove(); }
      setNotice('Check your downloads.');
    } catch {
      if (!controller.signal.aborted) setNotice('Couldn’t prepare the file. Try again or choose another format.');
    } finally {
      if (!controller.signal.aborted) setWorking(undefined);
    }
  }

  const all = selected.length === ids.length;
  return <>
    <p>See local demand, spending and competitors in the PDF. Use Excel to assign next steps and track progress.</p>
    {ids.length > 1 && <>
      <div className="fe-files-select">
        <strong aria-live="polite">{selected.length} of {ids.length} cities</strong>
        <button type="button" disabled={!!working || speaking} onClick={() => choose(all ? [] : [...ids])}>
          {all ? 'Clear selection' : 'Select all'}
        </button>
      </div>
      <div role="group" aria-label="Cities to download" className="fe-files-choices">
        {ids.map(id => {
          const active = selected.includes(id);
          return <button key={id} type="button" aria-pressed={active} disabled={!!working || speaking}
            onClick={() => choose(ids.filter(city => city === id ? !active : selected.includes(city)))}>
            <Check size={15} aria-hidden="true"/>{names.get(id)}
          </button>;
        })}
      </div>
      {!working && <SpeakAnswer localOnly label="Say city names" maxLength={450} onActivityChange={setSpeaking}
        onAnswer={answer => {
          const next = spokenShortlist(answer, ids);
          if (next) choose(next);
          else setNotice('Selection unchanged. Say saved city names separated by “and”, or tap a city.');
        }}/>}
    </>}
    {ids.length === 1 && <strong>{names.get(ids[0])}</strong>}
    <div className="fe-files-formats">
      {(Object.keys(formats) as Format[]).map(format => {
        const { icon: Icon, title, label } = formats[format];
        return <button type="button" key={format} aria-label={'Download ' + title + ' as ' + label}
          disabled={!selected.length || !!working || speaking} onClick={() => download(format)}>
          <Icon size={21} aria-hidden="true"/><span>{title}</span><b>{label}</b>
        </button>;
      })}
    </div>
    <div role="status" ref={status}>{notice || (!selected.length && 'Select at least one city.')}
      {ready && <> <a href={ready.url} download={ready.name}>Save again</a></>}
    </div>
  </>;
}

export default function SavedCityDownloads({ ids }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="fe-button fe-files-open" aria-haspopup="dialog" onClick={() => {
      setOpen(true);
      modal.current?.showModal();
    }}><Download size={16} aria-hidden="true"/>Download</button>
    <dialog ref={modal} className="fe-files" aria-labelledby="fe-files-title" onClose={event => {
      if (!event.currentTarget.open) setOpen(false);
    }}>
      <header>
        <h2 id="fe-files-title">Your shortlist</h2>
        <button type="button" aria-label="Close downloads" onClick={() => modal.current?.close()}><X size={20} aria-hidden="true"/></button>
      </header>
      {open && <DownloadOptions key={ids.join(',')} ids={ids}/>}
    </dialog>
  </>;
}
