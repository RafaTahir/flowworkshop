import { useState } from 'react';
import { Braces, FileSpreadsheet, FileText } from 'lucide-react';
import { downloadFile } from '../lib/downloadText';
import type { SelectionWorkbook } from '../lib/selectionWorkbook';
import './CountryDownloads.css';

type Props = {
  kind: 'plan' | 'shortlist' | 'notebook';
  filename?: string;
  beforeExport?: () => boolean;
  disabled?: boolean;
  pdf: () => Promise<Uint8Array>;
  workbook: () => Promise<SelectionWorkbook>;
  json: () => void;
};
type Format = 'pdf' | 'xlsx' | 'json';

export default function CountryDownloads({ kind, disabled, pdf, workbook, json, filename, beforeExport }: Props) {
  const [busy, setBusy] = useState<Format | null>(null);
  const [message, setMessage] = useState('');
  const title = { plan: 'market plan', shortlist: 'country comparison', notebook: 'notebook' }[kind];
  const choices = [
    { id: 'pdf', label: 'PDF', name: 'Download ' + title + ' PDF', icon: FileText },
    { id: 'xlsx', label: 'Excel', name: 'Download Excel workbook', icon: FileSpreadsheet },
    { id: 'json', label: 'JSON', name: { plan: 'Export market plan', shortlist: 'Export shortlist', notebook: 'Export research' }[kind], icon: Braces },
  ] as const;

  async function save(format: Format) {
    if (busy || disabled || (beforeExport && !beforeExport())) return;
    setBusy(format);
    setMessage('');
    const name = (filename ?? 'flow-market-' + kind) + '.' + format;
    try {
      if (format === 'pdf') {
        const bytes = await pdf();
        downloadFile(name, new Blob([bytes], { type: 'application/pdf' }));
      } else if (format === 'xlsx') {
        const [{ downloadSelectionWorkbook }, report] = await Promise.all([import('../lib/selectionWorkbook'), workbook()]);
        await downloadSelectionWorkbook(name, report);
      } else json();
      setMessage((format === 'xlsx' ? 'Excel' : format.toUpperCase()) + ' download requested.');
    } catch (error) {
      setMessage(error instanceof Error && error.name === 'ReportLanguageError' ? error.message
        : 'The file could not be prepared. Try again or choose another format.');
    } finally { setBusy(null); }
  }

  return <div className="country-files" role="group" aria-label={'Download ' + title}>
    <div>
      {choices.map(({ id, label, name, icon: Icon }) => <button
        type="button" key={id} disabled={disabled || !!busy} aria-label={name}
        title={id === 'json' ? 'Export data as JSON' : name} onClick={() => void save(id)}>
        <Icon size={16} aria-hidden="true" />{busy === id ? '…' : label}
      </button>)}
    </div>
    <small role="status">{message}</small>
  </div>;
}
