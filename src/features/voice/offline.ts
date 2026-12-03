import type { Model } from 'vosk-browser';
import { SAMPLE_RATE } from './capture';

const MODEL_URL = 'https://raw.githubusercontent.com/ccoreilly/vosk-browser/a4b0d0fe60359e5ea9800f810f6b6f6c1d2b03c6/models/vosk-model-small-en-us-0.15.tar.gz';

export async function loadOfflineModel(signal: AbortSignal): Promise<Model> {
  const { Model } = await import('vosk-browser');
  if (signal.aborted) throw new Error('Canceled');
  const model = new Model(MODEL_URL, -2);
  return new Promise((resolve, reject) => {
    function stop() { model.terminate(); reject(new Error('Model could not be loaded')); }
    function finish() { clearTimeout(timeout); signal.removeEventListener('abort', cancel); }
    function cancel() { finish(); stop(); }
    const timeout = window.setTimeout(cancel, 120000);
    signal.addEventListener('abort', cancel, { once: true });
    model.on('error', cancel);
    model.on('load', message => {
      finish();
      if (message.result && !signal.aborted) resolve(model);
      else stop();
    });
  });
}

export async function transcribeOffline(model: Model, wav: Blob, signal: AbortSignal): Promise<string> {
  const bytes = await wav.arrayBuffer();
  if (signal.aborted) throw new Error('Canceled');
  const pcm = new Int16Array(bytes, 44);
  const samples = Float32Array.from(pcm, value => value / 32768);
  const recognizer = new model.KaldiRecognizer(SAMPLE_RATE);
  return new Promise((resolve, reject) => {
    let flushing = false;
    let settled = false;
    const segments: string[] = [];
    function finish() {
      settled = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      recognizer.remove();
    }
    function cancel() { if (!settled) { finish(); reject(new Error('Recognition interrupted')); } }
    const timeout = window.setTimeout(cancel, 45000);
    signal.addEventListener('abort', cancel, { once: true });
    function flush() { if (!flushing) { flushing = true; recognizer.retrieveFinalResult(); } }
    recognizer.on('partialresult', flush);
    recognizer.on('result', event => {
      if (settled) return;
      if (event.result.text) segments.push(event.result.text);
      if (flushing) { finish(); resolve(segments.join(' ')); }
      else flush();
    });
    recognizer.acceptWaveformFloat(samples, SAMPLE_RATE);
  });
}

