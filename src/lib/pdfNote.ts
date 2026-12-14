// The embedded report fonts cover the static guide copy. Let the browser shape
// private notes in other scripts locally, using fonts already on the device.
type Segmenter = new (locale?: string, options?: { granularity: 'word' | 'grapheme' }) => {
  segment: (text: string) => Iterable<{ segment: string }>;
};

function unavailable(): never {
  const error = new Error('This device cannot display every character in the PDF. Download Excel or JSON to keep the original notes.');
  error.name = 'ReportLanguageError';
  throw error;
}

export function drawNoteLines(text: string, widthMm: number, write: (image: string | null, height: number) => void) {
  const Split = (Intl as typeof Intl & { Segmenter?: Segmenter }).Segmenter;
  if (typeof document === 'undefined' || !Split) unavailable();
  const words = new Split(undefined, { granularity: 'word' });
  const glyphs = new Split(undefined, { granularity: 'grapheme' });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) unavailable();
  const scale = 12;
  const height = 7;
  canvas.width = Math.round(widthMm * scale);
  canvas.height = height * scale;
  ctx.font = '44px system-ui, sans-serif';
  ctx.fillStyle = '#132030';

  // Compare the drawn shapes with a known unassigned character. Do not export
  // a row of replacement boxes if the device has no font for this script.
  const sample = (glyph: string) => {
    ctx.clearRect(0, 0, 96, canvas.height);
    ctx.fillText(glyph, 8, 54);
    return ctx.getImageData(0, 0, 96, canvas.height).data;
  };
  const missing = sample('\u0378');
  for (const glyph of new Set(text)) {
    if (/[\p{L}\p{N}\p{S}]/u.test(glyph) && glyph.codePointAt(0)! > 255) {
      const pixels = sample(glyph);
      if (pixels.every((value, i) => value === missing[i])) unavailable();
    }
  }

  const max = canvas.width - 24;
  for (const paragraph of text.split('\n')) {
    if (!paragraph) { write(null, height); continue; }
    const first = paragraph.match(/\p{L}/u)?.[0] ?? '';
    const rtl = /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'start';
    const emit = (line: string) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillText(line, rtl ? canvas.width - 12 : 12, 54);
      write(canvas.toDataURL('image/png'), height);
    };
    let line = '';
    for (const { segment } of words.segment(paragraph)) {
      if (ctx.measureText(line + segment).width <= max) { line += segment; continue; }
      if (line.trim()) emit(line.trimEnd());
      line = '';
      if (!segment.trim()) continue;
      for (const part of glyphs.segment(segment)) {
        if (ctx.measureText(line + part.segment).width > max) {
          if (!line) unavailable();
          emit(line);
          line = '';
        }
        line += part.segment;
      }
    }
    if (line.trim()) emit(line);
  }
}
