/** Encode a short microphone answer as bounded mono PCM so the server can check its duration. */
export const ANSWER_SECONDS = 30;
export const SAMPLE_RATE = 16_000;
export async function answerWav(recording: Blob): Promise<Blob> {
  const decoder = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const buffer = await decoder.decodeAudioData(await recording.arrayBuffer());
  const length = Math.min(buffer.length, ANSWER_SECONDS * SAMPLE_RATE);
  if (!length) throw new Error('Empty recording');
  const bytes = new ArrayBuffer(44 + length * 2);
  const view = new DataView(bytes);
  function label(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  }
  label(0, 'RIFF');
  view.setUint32(4, bytes.byteLength - 8, true);
  label(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  label(36, 'data');
  view.setUint32(40, length * 2, true);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  for (let index = 0; index < length; index++) {
    let total = 0;
    for (const channel of channels) total += channel[index];
    const sample = Math.max(-1, Math.min(1, total / channels.length));
    view.setInt16(44 + index * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

interface LocalRecognition {
  processLocally: boolean;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface RecognitionFactory {
  new(): LocalRecognition;
  available?(options: { langs: string[]; processLocally: true }): Promise<string>;
}

export async function localRecognizer(language = 'en-US'): Promise<LocalRecognition | null> {
  const browser = window as Window & { SpeechRecognition?: RecognitionFactory; webkitSpeechRecognition?: RecognitionFactory };
  const Factory = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  if (!Factory?.available) return null;
  try {
    if (await Factory.available({ langs: [language], processLocally: true }) !== 'available') return null;
    const recognition = new Factory();
    if (!('processLocally' in recognition)) return null;
    recognition.processLocally = true;
    if (!recognition.processLocally) return null;
    recognition.lang = language;
    if (recognition.lang !== language) return null;
    recognition.continuous = false;
    recognition.interimResults = false;
    return recognition;
  } catch {
    return null;
  }
}

