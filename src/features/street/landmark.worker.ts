import { unpackLandmark } from './unpackLandmark';

self.onmessage = async ({ data }: MessageEvent<{ input: ArrayBuffer; budget: number }>) => {
  try {
    const result = await unpackLandmark(data.input, data.budget);
    self.postMessage(result, { transfer: [result.data.buffer] });
  } catch {
    self.postMessage(null);
  }
};
