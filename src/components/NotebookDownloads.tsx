import { useState } from 'react';
import { ArrowUp } from 'lucide-react';
import type { PlannerState } from '../services/entryPlanner';
import { entryResearchJson, notebookOptions, spokenNotebookScope, type EntryResearchScope } from '../services/entryResearchScope';
import { downloadFile } from '../lib/downloadText';
import SpeakAnswer from '../features/voice/SpeakAnswer';
import CountryDownloads from './CountryDownloads';
import './NotebookDownloads.css';

export default function NotebookDownloads({ state, today, beforeExport, onBack }: {
  state: PlannerState; today: string; beforeExport: () => boolean; onBack: () => void;
}) {
  const [scope, setScope] = useState<EntryResearchScope>('both');
  const [speaking, setSpeaking] = useState(false);
  const [feedback, setFeedback] = useState('');
  const stem = 'flow-entry-research' + (scope === 'both' ? '' : '-' + scope);
  function choose(value: EntryResearchScope) {
    setScope(value);
    setFeedback('');
  }
  function answer(text: string) {
    const match = spokenNotebookScope(text);
    if (match) choose(match.id);
    else setFeedback('Selection unchanged. Say Jakarta, Manila or both cities.');
  }
  return <section className="notebook-files" id="notebook-downloads" tabIndex={-1} aria-label="Download saved research">
    <div className="notebook-file-scope">
      <strong>Download saved research</strong>
      <div className="notebook-city-picker">
        <div role="group" aria-label="Cities to download">
          {notebookOptions.map(item => <button type="button" key={item.id} aria-pressed={scope === item.id}
            disabled={speaking} onClick={() => choose(item.id)}>{item.name}</button>)}
        </div>
        <SpeakAnswer label="Say cities" maxLength={75} cancelOnEscape localOnly
          listeningHint="Say Jakarta, Manila or both cities." onActivityChange={setSpeaking}
          suggestAnswer={text => spokenNotebookScope(text)?.name ?? null} onAnswer={answer}/>
      </div>
      <div role="status">{feedback || 'Includes your business profile, ratings, notes and sources.'}</div>
    </div>
    <CountryDownloads key={scope} kind="notebook" filename={stem} disabled={speaking || !!feedback}
      beforeExport={beforeExport}
      pdf={async () => (await import('../services/entryResearchPdf')).buildEntryResearchPdf(state, today, scope)}
      workbook={async () => (await import('../services/seaWorkbooks')).entryPlannerWorkbook(state, today, scope)}
      json={() => downloadFile(stem + '.json', new Blob([JSON.stringify(entryResearchJson(state, today, scope), null, 2)], { type: 'application/json' }))}/>
    <button type="button" className="notebook-top" disabled={speaking} onClick={onBack}>
      <ArrowUp size={15} aria-hidden="true" />Back to research
    </button>
  </section>;
}
