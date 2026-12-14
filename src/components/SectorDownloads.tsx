import { useEffect, useRef, useState } from 'react';
import { Check, Download, FileArchive, FileText, Sheet, X } from 'lucide-react';
import type { ReleasedCityId } from '../data/cityReleases';
import { businessLabel, type Business } from '../features/cities/businessCatalog';
import { savedSectorCities, sectorCities, sectorCityChoice, sectorFileStem } from '../features/cities/sectorSelection';
import type { SectorFile } from '../features/cities/sectorFiles';
import type { SectorRequest } from '../features/cities/spokenSector';
import SpeakAnswer from '../features/voice/SpeakAnswer';
import './sectorDownloads.css';

const formats = {
  pdf: { label: 'PDF', icon: FileText, mime: 'application/pdf' },
  xlsx: { label: 'Excel', icon: Sheet, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  zip: { label: 'Both (ZIP)', icon: FileArchive, mime: 'application/zip' },
};

type Props = { business: Business; shortlist: readonly string[]; request?: SectorRequest; onReview: () => void };

export default function SectorDownloads({ business, shortlist, request, onReview }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const version = useRef(0);
  const retry = useRef('');
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [file, setFile] = useState('');
  const cities = sectorCities(business);
  const saved = savedSectorCities(business, shortlist);
  const all = cities.map(city => city.id);
  const [ids, setIds] = useState<ReleasedCityId[]>(all);
  const [requested, setRequested] = useState<SectorFile>();
  const single = all.length === 1;
  const disabled = listening || busy;
  const regions = [...new Set(cities.map(city => city.region))];
  const choice = (text: string) => sectorCityChoice(text, business, shortlist);

  function discard() {
    version.current++;
    if (retry.current) {
      const url = retry.current;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      retry.current = '';
    }
  }
  useEffect(() => () => discard(), []);

  useEffect(() => {
    if (!request || request.business !== business || !dialog.current) return;
    setIds(request.ids);
    setRequested(request.format);
    setOpen(true);
    setNotice('');
    setFile('');
    discard();
    if (!dialog.current.open) {
      opener.current?.focus({ preventScroll: true });
      dialog.current.showModal();
    }
    dialog.current.querySelector('.sector-body')?.scrollTo(0, 0);
    onReview();
  }, [business, request, onReview]);

  function replace(next: ReleasedCityId[]) {
    discard();
    setFile('');
    setNotice('');
    setIds(next);
  }
  function toggle(id: ReleasedCityId) {
    replace(ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }
  async function save(format: SectorFile) {
    if (!ids.length || disabled) return;
    discard();
    const attempt = version.current;
    setBusy(true);
    setNotice('Preparing your files…');
    setFile('');
    try {
      const { sectorFile } = await import('../features/cities/sectorFiles');
      if (attempt !== version.current) return;
      const bytes = await sectorFile(business, ids, format);
      if (attempt !== version.current) return;
      const name = sectorFileStem(business, ids) + '.' + format;
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: formats[format].mime }));
      retry.current = url;
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      try { link.click(); } finally { link.remove(); }
      setFile(name);
      setNotice('Sent to downloads.');
    } catch {
      if (attempt === version.current) setNotice('Could not prepare this file. Check your connection and try again.');
    } finally {
      if (attempt === version.current) setBusy(false);
    }
  }

  const summary = !ids.length ? 'Choose at least one city' : ids.length === 1
    ? cities.find(city => city.id === ids[0])!.name + ' · 1 page and an editable tracker'
    : ids.length + ' cities · ' + (ids.length + 1) + ' PDF pages and an editable workbook';
  return <>
    <button ref={opener} className="gl-sector-save" type="button" aria-haspopup="dialog" onClick={() => {
      setOpen(true);
      dialog.current?.showModal();
      dialog.current?.querySelector('.sector-body')?.scrollTo(0, 0);
      dialog.current?.scrollTo(0, 0);
    }}><Download size={16} aria-hidden="true"/>Downloads</button>
    <dialog className="sector-dialog" ref={dialog} aria-labelledby="sector-title"
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
      onCancel={event => { if (listening) event.preventDefault(); }}
      onClose={() => {
        discard();
        setFile('');
        setBusy(false);
        setNotice('');
        setListening(false);
        setRequested(undefined);
        setOpen(false);
      }}>
      <div className="sector-sheet">
        <header>
          <div><span>Market research</span>
            <h2 id="sector-title">{businessLabel(business)} {single ? 'in ' + cities[0].name : 'by city'}</h2>
          </div>
          <button type="button" aria-label="Close downloads" onClick={() => dialog.current?.close()}><X size={21}/></button>
        </header>
        <div className="sector-body">
          {single ? <p>Take the Shariah stock screening brief and a tracker for prices and interview results.</p> : <>
            <p>Pick one region or tap cities to add or remove them. Each brief covers demand, competitors, costs and rules.</p>
            <div className="sector-tools">
              <button type="button" disabled={disabled} onClick={() => replace(all)}>All {all.length}</button>
              {saved.ids.length > 0 && <button type="button" disabled={disabled} onClick={() => replace(saved.ids)}>Saved ({saved.ids.length})</button>}
              <button type="button" disabled={disabled || !ids.length} onClick={() => replace([])}>Clear</button>
              {open && !busy && <SpeakAnswer localOnly cancelOnEscape label="Say cities" maxLength={450}
                listeningHint="Try a region or say two cities, such as London and Paris."
                onActivityChange={setListening} suggestAnswer={text => choice(text)?.label ?? null}
                onAnswer={text => {
                  const next = choice(text);
                  if (next) replace(next.ids);
                  else setNotice('Some choices are unavailable here. Your list is unchanged.');
                  requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('.sector-tools .flow-voice button')?.focus());
                }}/>}
            </div>
            {!!saved.missing.length && <p className="sector-missing">
              {saved.missing.join(', ')} {saved.missing.length === 1 ? 'has' : 'have'} no {businessLabel(business).toLowerCase()} guide. Saved includes {saved.ids.length} of {shortlist.length} cities here.
            </p>}
            {regions.map(region => {
              const group = cities.filter(city => city.region === region);
              const selected = group.filter(city => ids.includes(city.id)).length;
              return <section key={region} aria-label={region}>
                <button type="button" className="sector-region" disabled={disabled} aria-label={'Only ' + region}
                  onClick={() => replace(group.map(city => city.id))}>
                  <strong>{region}</strong><span>{selected}/{group.length}</span><u>Only this region</u>
                </button>
                <div className="sector-cities">
                  {group.map(city => <button type="button" key={city.id} disabled={disabled}
                    aria-pressed={ids.includes(city.id)} onClick={() => toggle(city.id)}>
                    <span aria-hidden="true">{ids.includes(city.id) && <Check size={13}/>}</span>{city.name}
                  </button>)}
                </div>
              </section>;
            })}
          </>}
        </div>
        <footer>
          <strong role="status">{summary}</strong>
          <div className="sector-files">{(Object.keys(formats) as SectorFile[]).map(key => {
            const { label, icon: Icon } = formats[key];
            return <button type="button" key={key} data-requested={key === requested || undefined} disabled={disabled || !ids.length} onClick={() => save(key)}>
              <Icon size={17} aria-hidden="true"/>{label}
            </button>;
          })}</div>
          {notice ? <p role="status">{notice} {file && !disabled && <a href={retry.current} download={file}>Save again</a>}</p>
            : requested && <p role="status">Review your selection, then choose {formats[requested].label} to save it.</p>}
        </footer>
      </div>
    </dialog>
  </>;
}
