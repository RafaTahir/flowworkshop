import { useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import type { SelectionWorkbook } from '../lib/selectionWorkbook';

export default function WorkbookDownload({ filename, makeReport, className, beforeExport, disabled }: {
  filename: string;
  makeReport: () => Promise<SelectionWorkbook>;
  className?: string;
  beforeExport?: () => boolean;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  async function save() {
    if (busy || (beforeExport && !beforeExport())) return;
    setBusy(true);
    setFeedback('');
    try {
      const [{ downloadSelectionWorkbook }, report] = await Promise.all([import('../lib/selectionWorkbook'), makeReport()]);
      await downloadSelectionWorkbook(filename, report);
      setFeedback('Spreadsheet download requested.');
    } catch { setFeedback('The spreadsheet could not be prepared. Try again.'); }
    finally { setBusy(false); }
  }
  return <>
    <button type="button" className={className} disabled={disabled || busy} onClick={() => void save()} aria-label="Download Excel workbook">
      <ArrowDownToLine size={15} aria-hidden="true"/><span>{busy ? 'Preparing…' : 'Excel (.xlsx)'}</span>
    </button>
    {feedback && <small role="status">{feedback}</small>}
  </>;
}
