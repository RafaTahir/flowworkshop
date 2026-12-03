declare module 'vosk-browser' {
  export interface ResultEvent { result: { text?: string } }
  interface Recognizer {
    on(event: 'result' | 'partialresult', listener: (result: ResultEvent) => void): void;
    acceptWaveformFloat(samples: Float32Array, sampleRate: number): void;
    retrieveFinalResult(): void;
    remove(): void;
  }
  export class Model {
    constructor(modelUrl: string, logLevel?: number);
    on(event: 'load' | 'error', listener: (result: { result?: boolean }) => void): void;
    KaldiRecognizer: new (sampleRate: number) => Recognizer;
    terminate(): void;
  }
}

