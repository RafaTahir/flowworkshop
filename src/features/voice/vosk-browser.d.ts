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
    readonly ready: boolean;
    /** Vosk 0.0.8 exposes this at runtime for aborting an unfinished load. */
    readonly worker?: Worker;
    on(event: 'load' | 'error', listener: (result: { result?: boolean }) => void): void;
    KaldiRecognizer: new (sampleRate: number) => Recognizer;
    terminate(): void;
  }
}

