import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { ANSWER_SECONDS, answerWav, localRecognizer } from './capture';
import { loadOfflineModel, transcribeOffline } from './offline';
import type { Model } from 'vosk-browser';

type Phase = 'idle' | 'checking' | 'consent' | 'loading-model' | 'recording' | 'transcribing' | 'review' | 'device' | 'recovery';
interface Props {
  onAnswer: (text: string) => void;
  suggestAnswer?: (transcript: string) => string | null;
  onActivityChange?: (active: boolean) => void;
  label?: string;
  maxLength?: number;
  localOnly?: boolean;
  cancelOnEscape?: boolean;
  listeningHint?: string;
  localizedInput?: {
    language: string;
    method: 'native' | 'keyboard';
    copy: {
      voiceChecking: string; voiceListening: string; voiceFinish: string; voiceReview: string;
      voiceUse: string; voiceRetry: string; voiceCancel: string; facilitatorFallback: string;
      keyboardHelp: string; keyboardReview: string; keyboardChoice: string;
    };
  };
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

export default function SpeakAnswer({ onAnswer, suggestAnswer, onActivityChange, label = 'Speak your answer', maxLength = 3000, localOnly = false, cancelOnEscape = false, listeningHint, localizedInput }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const session = useRef<{ stop?: () => void; cancel?: () => void; timer?: number }>({});
  const version = useRef(0);
  const controls = useRef<HTMLSpanElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const onDeviceChoice = useRef<HTMLButtonElement>(null);
  const closeVoice = useRef<HTMLButtonElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const restoreOpener = useRef(false);
  const endpoint = localOnly || localizedInput ? null : configuredEndpoint();
  const copy = localizedInput?.copy;
  const active = phase !== 'idle';
  const reviewing = phase === 'device' || phase === 'review';
  const suggestion = reviewing ? suggestAnswer?.(draft) : null;
  // Keep the parent confirmation button in sync before a rapid keyboard or
  // touch action can count the old choice or miss the newly accepted one.
  useLayoutEffect(() => { onActivityChange?.(active); }, [active, onActivityChange]);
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
        setMessage(copy?.facilitatorFallback ?? 'Recording interrupted. Tap to try again.');
      }
    }
    document.addEventListener('visibilitychange', onHidden);
    return () => { interrupt(); document.removeEventListener('visibilitychange', onHidden); };
  }, [copy]);
  useEffect(() => {
    if (phase === 'idle' && restoreOpener.current) {
      restoreOpener.current = false;
      opener.current?.focus();
      return;
    }
    const focused = document.activeElement;
    if (focused !== document.body && !controls.current?.contains(focused)) return;
    if (phase === 'consent') onDeviceChoice.current?.focus();
    if (phase === 'recovery') closeVoice.current?.focus();
    if (phase === 'device' || phase === 'review') editor.current?.focus();
  }, [phase]);

  const clear = useCallback(() => {
    version.current++;
    resetSession(session.current);
    session.current = {};
    setDraft('');
    setPhase('idle');
    setMessage('');
  }, []);
  function fallback(reason: string, next: 'device' | 'recovery' = 'recovery') {
    resetSession(session.current);
    session.current = {};
    setPhase(next);
    setMessage(localizedInput ? (next === 'device' ? '' : localizedInput.copy.facilitatorFallback) : reason);
  }
  function review(text: string) {
    if (!text.trim()) { fallback('No speech was detected. Try device dictation or choose a tile.'); return; }
    setDraft(text.trim().slice(0, maxLength));
    setMessage('');
    setPhase('review');
  }

  async function begin() {
    clear();
    if (localizedInput?.method === 'keyboard') {
      setPhase('device');
      return;
    }
    const attempt = version.current;
    setPhase('checking');
    const recognition = await localRecognizer(localizedInput?.language);
    if (attempt !== version.current) return;
    if (!recognition) {
      if (localizedInput) fallback(localizedInput.copy.facilitatorFallback);
      else if (typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof MediaRecorder !== 'undefined' && typeof OfflineAudioContext !== 'undefined') setPhase('consent');
      else fallback('', 'device');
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
    recognition.onerror = event => { if (attempt === version.current) fallback(event.error === 'not-allowed' ? 'Microphone access was declined. Choose a tile or use device dictation.' : 'Local speech recognition was interrupted. Choose a tile or use device dictation.'); };
    try {
      recognition.start();
      setPhase('recording');
      session.current.timer = window.setTimeout(() => recognition.stop(), ANSWER_SECONDS * 1000);
    } catch { fallback('Local recognition could not start. Try device dictation.'); }
  }

  async function record(mode: 'offline' | 'server') {
    if (localizedInput) return;
    if (mode === 'server' && !endpoint) return;
    const attempt = ++version.current;
    const controller = new AbortController();
    let model: Model | undefined;
    const disposeModel = () => { model?.terminate(); model = undefined; };
    session.current = { cancel: () => { controller.abort(); disposeModel(); } };
    setPhase('checking');
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    let chunks: Blob[] = [];
    const release = () => { stream?.getTracks().forEach(track => track.stop()); };
    try {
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
        let wav: Blob | undefined;
        setPhase(mode === 'offline' ? 'loading-model' : 'transcribing');
        session.current = { cancel: () => {
          chunks = [];
          wav = undefined;
          controller.abort();
          disposeModel();
        } };
        if (mode === 'server') session.current.timer = window.setTimeout(() => controller.abort(), 25000);
        try {
          wav = await answerWav(new Blob(chunks, { type: activeRecorder.mimeType }));
          chunks = [];
          if (attempt !== version.current) return;
          if (mode === 'offline') {
            try { model = await loadOfflineModel(controller.signal); }
            catch {
              if (attempt === version.current) fallback('On-device English could not load. Choose a tile, use device dictation, or try voice again when connected.');
              return;
            }
            if (attempt !== version.current) return;
            setPhase('transcribing');
            session.current.timer = window.setTimeout(() => controller.abort(), 50000);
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
          wav = undefined;
          disposeModel();
          if (attempt === version.current) { window.clearTimeout(session.current.timer); session.current = {}; }
        }
      };
      activeRecorder.start();
      setPhase('recording');
      session.current.timer = window.setTimeout(stop, ANSWER_SECONDS * 1000);
    } catch (error) {
      release();
      disposeModel();
      if (attempt === version.current) fallback(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Microphone access was declined. Choose a tile or use device dictation.'
        : 'The microphone could not start. Choose a tile or use device dictation.');
    }
  }

  function accept(text: string) {
    const answer = text.trim().slice(0, maxLength);
    if (!answer) return;
    clear();
    onAnswer(answer);
  }

  const close = useCallback(() => {
    restoreOpener.current = true;
    clear();
  }, [clear]);

  useEffect(() => {
    if (!active || !cancelOnEscape) return;
    function cancel(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return;
      event.preventDefault();
      close();
    }
    document.addEventListener('keydown', cancel);
    return () => document.removeEventListener('keydown', cancel);
  }, [active, cancelOnEscape, close]);

  return <span className="flow-voice" ref={controls}>
    {phase === 'idle' && <button ref={opener} type="button" onClick={() => void begin()}><Mic size={15} aria-hidden="true"/>{label}</button>}
    {phase === 'consent' && <><span>Speak for up to 30 seconds. The first time you use on-device English, a 41 MB model downloads after you finish speaking. Your audio stays on this device. <a href="/licenses/voice-vosk.txt" target="_blank" rel="noreferrer">Model license</a></span><button ref={onDeviceChoice} type="button" onClick={() => void record('offline')}>Use on-device English</button>
      {endpoint && <><span>{['localhost','127.0.0.1'].includes(new URL(endpoint).hostname) ? 'Alternatively, let the local Flow speech service transcribe this recording on your computer.' : 'Alternatively, send this recording through Flow to Deepgram for transcription. The audio is discarded after processing.'}</span>
        <button type="button" onClick={() => void record('server')}>Allow this one recording</button></>}
      <button type="button" onClick={() => fallback('', 'device')}>Use device dictation</button></>}
    {phase === 'loading-model' && <span role="status">Microphone off. Preparing on-device English…</span>}
    {phase === 'checking' && <span role="status">{copy?.voiceChecking ?? 'Checking microphone…'}</span>}
    {phase === 'recording' && <><span role="status">{copy?.voiceListening ?? 'Listening…'}{listeningHint && ' ' + listeningHint}</span><button type="button" onClick={() => session.current.stop?.()}>{copy?.voiceFinish ?? 'Finish speaking'}</button></>}
    {phase === 'transcribing' && <span role="status">Transcribing…</span>}
    {reviewing && <>
      {phase === 'device' && <span>{copy?.keyboardHelp ?? 'Tap the keyboard microphone on a phone, use Windows + H, or start Mac Dictation. Your device controls how it processes speech.'}</span>}
      <textarea ref={editor} lang={localizedInput?.language} aria-label={phase === 'device' && copy ? copy.keyboardReview : (copy?.voiceReview ?? 'Review your spoken answer')}
        rows={2} maxLength={maxLength} value={draft} onChange={event => setDraft(event.target.value)} />
      <button type="button" disabled={!draft.trim()} onClick={() => accept(suggestion ?? draft)}>
        {suggestion == null ? (copy?.voiceUse ?? 'Use this answer') : 'Use ' + suggestion}
      </button>
      <button type="button" onClick={() => void begin()}>{copy?.voiceRetry ?? 'Try again'}</button>
    </>}
    {phase !== 'idle' && phase !== 'recovery' && <button type="button" onClick={close}>{copy?.voiceCancel ?? 'Cancel'}</button>}
    {message && <span role="status">{message}</span>}
    {phase === 'recovery' && <>
      <button type="button" ref={closeVoice} onClick={close}>{copy?.voiceCancel ?? 'Close voice input'}</button>
      <button type="button" onClick={() => fallback('', 'device')}>{copy?.keyboardChoice ?? 'Use device dictation'}</button>
    </>}
  </span>;
}

