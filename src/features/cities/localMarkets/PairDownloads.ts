import { createElement as el, useEffect, useRef, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { pairPath, pairToken, type Pair } from './pairSelection.ts';

type Format = 'pdf' | 'xlsx';
const formats = {
  pdf: { mime: 'application/pdf', title: 'PDF brief', icon: FileDown },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', title: 'Excel workbook', icon: FileSpreadsheet },
};

export function PairDownloads({ pair }: { pair: Pair }) {
  const [busy, setBusy] = useState<Format>();
  const [failed, setFailed] = useState(false);
  const [file, setFile] = useState<{ name: string; url: string }>();
  const live = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => { live.current = false; };
  }, []);
  useEffect(() => () => {
    // Keep the most recent link usable on browsers that require another tap.
    if (file) window.setTimeout(() => URL.revokeObjectURL(file.url), 60000);
  }, [file]);

  async function generate(format: Format) {
    if (busy) return;
    setBusy(format);
    setFile(undefined);
    setFailed(false);
    try {
      const build = format === 'pdf' ? (await import('./comparisonPdf.ts')).comparisonPdf
        : (await import('./comparisonWorkbook.ts')).comparisonWorkbook;
      if (!live.current) return;
      const link = new URL(pairPath(pair), 'https://flowworkshop.vercel.app').href;
      const bytes = await build(pair.city, pair.first, pair.second, link);
      if (!live.current) return;
      const blob = new Blob([new Uint8Array(bytes).buffer], { type: formats[format].mime });
      const url = URL.createObjectURL(blob);
      const name = 'flow-' + pair.city + '-' + pairToken(pair) + '.' + format;
      setFile({ url, name });
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      document.body.append(anchor);
      try { anchor.click(); } finally { anchor.remove(); }
    } catch {
      if (live.current) setFailed(true);
    } finally {
      if (live.current) setBusy(undefined);
    }
  }

  return el('div', { className: 'nm-downloads' },
    el('p', null, 'Share the charts in a two-page brief or track visits and purchases in Excel. Both files include sources and coverage notes.'),
    el('div', { className: 'nm-buttons' }, (['pdf', 'xlsx'] as const).map(format => el('button', {
      key: format, type: 'button', disabled: !!busy, onClick: () => void generate(format),
    }, el(formats[format].icon, { size: 16, 'aria-hidden': true }),
    busy === format ? 'Preparing…' : formats[format].title))),
    el('div', { className: 'nm-feedback', role: 'status' },
      failed ? 'Couldn’t prepare the file. Check your connection and try again.' :
      file ? el('span', null, 'File ready.', el('a', { href: file.url, download: file.name }, 'Download again')) :
      busy ? 'Preparing ' + formats[busy].title + '…' : ''));
}
