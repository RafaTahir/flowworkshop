import type { Model } from 'vosk-browser';
import { SAMPLE_RATE } from './capture';

// Fetched only after an opted-in recording finishes. A fixed URL lets
// Vosk reuse the unpacked model from IndexedDB on subsequent visits.
const MODEL_URL = '/voice/vosk-en-us-0.15-f0b24bb9.bin';

export async function loadOfflineModel(signal: AbortSignal): Promise<Model> {
  const { Model } = await import('vosk-browser');
  if (signal.aborted) throw new Error('Canceled');
  const model = new Model(MODEL_URL, -2);
  return new Promise((resolve, reject) => {
    let settled = false;
    function finish(loaded: boolean) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      if (loaded && !signal.aborted) { resolve(model); return; }
      // In vosk-browser 0.0.8 the graceful shutdown message calls
      // model.delete() even when the worker is still downloading the model.
      if (!model.ready && model.worker?.terminate) model.worker.terminate();
      else model.terminate();
      reject(new Error('Model could not be loaded'));
    }
    function cancel() { finish(false); }
    const timeout = window.setTimeout(cancel, 120000);
    signal.addEventListener('abort', cancel, { once: true });
    model.on('error', cancel);
    model.on('load', message => finish(message.result === true));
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

