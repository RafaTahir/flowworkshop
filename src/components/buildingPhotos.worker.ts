import { pixels, type PhotoJob } from '../lib/earthPhotos';

self.onmessage = async ({ data }: MessageEvent<PhotoJob>) => {
  const result = await pixels(data).catch(() => undefined);
  self.postMessage({ name: data.name, result }, { transfer: result ? [result.typedArray.buffer] : [] });
};
