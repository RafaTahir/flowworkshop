import { useEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { ANSWER_SECONDS, answerWav, localRecognizer } from './capture';
import { loadOfflineModel, transcribeOffline } from './offline';
import type { Model } from 'vosk-browser';

type Phase = 'idle' | 'checking' | 'consent' | 'loading-model' | 'recording' | 'transcribing' | 'review' | 'device';
interface Props {
  onAnswer: (text: string) => void;
  label?: string;
  maxLength?: number;
  localOnly?: boolean;
}

function configuredEndpoint() {
  const raw = import.meta.env?.VITE_FLOW_VOICE_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname))) return url.href;
  } catch { /* Use device dictation when the hosted service is unavailable. */ }
  return null;
}

function resetSession(session: { stop?: () => void; cancel?: () => void; timer?: number }) {
  window.clearTimeout(session.timer);
  session.cancel?.();
}

export default function SpeakAnswer({ onAnswer, label = 'Speak your answer', maxLength = 3000, localOnly = false }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const session = useRef<{ stop?: () => void; cancel?: () => void; timer?: number }>({});
  const version = useRef(0);
  const controls = useRef<HTMLSpanElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const onDeviceChoice = useRef<HTMLButtonElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const restoreOpener = useRef(false);
  const endpoint = localOnly ? null : configuredEndpoint();
  useEffect(() => {
    function interrupt() {
      version.current++;
      resetSession(session.current);
      session.current = {};
    }
    function onHidden() {
      if (document.hidden && session.current.cancel) {
        interrupt();
        setPhase('idle');
        setMessage('Recording interrupted. Tap to try again.');
      }
    }
    document.addEventListener('visibilitychange', onHidden);
    return () => { interrupt(); document.removeEventListener('visibilitychange', onHidden); };
  }, []);
  useEffect(() => {
    if (phase === 'idle' && restoreOpener.current) {
      restoreOpener.current = false;
      opener.current?.focus();
      return;
    }
    const focused = document.activeElement;
    if (focused !== document.body && !controls.current?.contains(focused)) return;
    if (phase === 'consent') onDeviceChoice.current?.focus();
    if (phase === 'device' || phase === 'review') editor.current?.focus();
  }, [phase]);

  function clear() {
    version.current++;
    resetSession(session.current);
    session.current = {};
    setDraft('');
    setPhase('idle');
    setMessage('');
  }
  function fallback(reason: string) {
    resetSession(session.current);
    session.current = {};
    setPhase('device');
    setMessage(reason);
  }
  function review(text: string) {
    if (!text.trim()) { fallback('No speech was detected. Try device dictation or choose a tile.'); return; }
    setDraft(text.trim().slice(0, maxLength));
    setMessage('');
    setPhase('review');
  }

  async function begin() {
    clear();
    const attempt = version.current;
    setPhase('checking');
    const recognition = await localRecognizer();
    if (attempt !== version.current) return;
    if (!recognition) {
      if (typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined' && typeof OfflineAudioContext !== 'undefined') setPhase('consent');
      else fallback('Use your device’s dictation in the answer below, or return to the tiles.');
      return;
    }
    let text = '';
    session.current = {
      stop: () => recognition.stop(),
      cancel: () => {
        recognition.onend = null;
        recognition.onerror = null;
        recognition.onresult = null;
        recognition.abort();
      },
    };
    recognition.onresult = event => { text = Array.from(event.results, item => item[0]?.transcript ?? '').join(' '); };
    recognition.onend = () => {
      if (attempt !== version.current) return;
      window.clearTimeout(session.current.timer);
      session.current = {};
      review(text);
    };
    recognition.onerror = event => { if (attempt === version.current) fallback(event.error === 'not-allowed' ? 'Microphone access was declined. You can use a tile or your device keyboard.' : 'Local speech recognition was interrupted. You can use device dictation.'); };
    try {
      recognition.start();
      setPhase('recording');
      session.current.timer = window.setTimeout(() => recognition.stop(), ANSWER_SECONDS * 1000);
    } catch { fallback('Local recognition could not start. Try device dictation.'); }
  }

  async function record(mode: 'offline' | 'server') {
    if (mode === 'server' && !endpoint) return;
    const attempt = ++version.current;
    const controller = new AbortController();
    let model: Model | undefined;
    const disposeModel = () => { model?.terminate(); model = undefined; };
    session.current = { cancel: () => { controller.abort(); disposeModel(); } };
    setPhase(mode === 'offline' ? 'loading-model' : 'checking');
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    let chunks: Blob[] = [];
    const release = () => { stream?.getTracks().forEach(track => track.stop()); };
    try {
      if (mode === 'offline') {
        model = await loadOfflineModel(controller.signal);
        if (attempt !== version.current) { disposeModel(); return; }
        setPhase('checking');
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false });
      if (attempt !== version.current) { release(); return; }
      recorder = new MediaRecorder(stream);
      const activeRecorder = recorder;
      const stop = () => { if (activeRecorder.state !== 'inactive') activeRecorder.stop(); };
      const cancel = () => {
        controller.abort();
        disposeModel();
        activeRecorder.onstop = null;
        activeRecorder.ondataavailable = null;
        activeRecorder.onerror = null;
        stop();
        release();
        chunks = [];
      };
      session.current = { stop, cancel };
      activeRecorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      activeRecorder.onerror = () => { if (attempt === version.current) fallback('Recording was interrupted. Try device dictation.'); };
      activeRecorder.onstop = async () => {
        release();
        window.clearTimeout(session.current.timer);
        if (attempt !== version.current) return;
        setPhase('transcribing');
        session.current = { cancel: () => { controller.abort(); disposeModel(); }, timer: window.setTimeout(() => controller.abort(), mode === 'offline' ? 50000 : 25000) };
        try {
          const wav = await answerWav(new Blob(chunks, { type: activeRecorder.mimeType }));
          chunks = [];
          if (attempt !== version.current) return;
          if (model) {
            const text = await transcribeOffline(model, wav, controller.signal);
            if (attempt === version.current) review(text);
            return;
          }
          if (!endpoint) throw new Error('Voice service unavailable');
          const result = await fetch(endpoint, { method: 'POST', credentials: 'omit', redirect: 'error', headers: { 'Content-Type': 'audio/wav', 'X-Flow-Consent': 'voice-v1' }, body: wav, signal: controller.signal });
          if (!result.ok) throw new Error(result.status === 429 ? 'Voice service is busy. Try device dictation.' : 'Transcription is unavailable. Try device dictation.');
          const data = await result.json() as { transcript?: unknown };
          if (attempt === version.current) review(typeof data.transcript === 'string' ? data.transcript : '');
        } catch (error) {
          if (attempt === version.current) fallback(error instanceof Error && error.message.startsWith('Voice service') ? error.message : 'Transcription could not finish. Try device dictation.');
        } finally {
          chunks = [];
          disposeModel();
          if (attempt === version.current) { window.clearTimeout(session.current.timer); session.current = {}; }
        }
      };
      activeRecorder.start();
      setPhase('recording');
      session.current.timer = window.setTimeout(stop, ANSWER_SECONDS * 1000);
    } catch {
      release();
      disposeModel();
      if (attempt === version.current) fallback('Voice could not start. Check your connection and microphone permission, or use device dictation.');
    }
  }

  function accept() {
    if (!draft.trim()) return;
    const answer = draft.trim().slice(0, maxLength);
    clear();
    onAnswer(answer);
  }

  return <span className="flow-voice" ref={controls}>
    {phase === 'idle' && <button ref={opener} type="button" onClick={() => void begin()}><Mic size={15} aria-hidden="true"/>{label}</button>}
    {phase === 'consent' && <><span>Speak for up to 30 seconds. On-device English downloads a 41 MB model the first time. Your audio stays on this device. <a href="/licenses/voice-vosk.txt" target="_blank" rel="noreferrer">Model license</a></span><button ref={onDeviceChoice} type="button" onClick={() => void record('offline')}>Use on-device English</button>
      {endpoint && <><span>{['localhost','127.0.0.1'].includes(new URL(endpoint).hostname) ? 'Alternatively, let the local Flow speech service transcribe this recording on your computer.' : 'Alternatively, send this recording through Flow to Deepgram for transcription. The audio is discarded after processing.'}</span>
        <button type="button" onClick={() => void record('server')}>Allow this one recording</button></>}
      <button type="button" onClick={() => fallback('Use your keyboard’s dictation option.')}>Use device dictation</button></>}
    {phase === 'loading-model' && <span role="status">Preparing on-device English…</span>}
    {phase === 'checking' && <span role="status">Checking microphone…</span>}
    {phase === 'recording' && <><span role="status">Listening…</span><button type="button" onClick={() => session.current.stop?.()}>Finish speaking</button></>}
    {phase === 'transcribing' && <span role="status">Transcribing…</span>}
    {(phase === 'device' || phase === 'review') && <>
      {phase === 'device' && <span>Tap the keyboard microphone on a phone, use Windows + H, or start Mac Dictation. Your device controls how it processes speech.</span>}
      <textarea ref={editor} aria-label="Review your spoken answer" rows={2} maxLength={maxLength} value={draft} onChange={event => setDraft(event.target.value)} />
      <button type="button" disabled={!draft.trim()} onClick={accept}>Use this answer</button>
      <button type="button" onClick={() => void begin()}>Try again</button>
    </>}
    {phase !== 'idle' && <button type="button" onClick={() => { restoreOpener.current = true; clear(); }}>Cancel</button>}
    {message && <span role="status">{message}</span>}
  </span>;
}

