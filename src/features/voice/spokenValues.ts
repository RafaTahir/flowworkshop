const units = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = ['twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const scales: Record<string, number> = { thousand: 1000, million: 1000000, billion: 1000000000, trillion: 1000000000000 };
const ordinals = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
const months = 'january february march april may june july august september october november december'.split(' ');
const digitSuggestions = new Map([['for', '4'], ['fore', '4'], ['to', '2'], ['too', '2'], ['won', '1'], ['ate', '8']]);

function integer(tokens: string[]): number | null {
  if (!tokens.length) return null;
  let total = 0, group = 0, lastScale = Infinity;
  let state: 'start' | 'tens' | 'unit' | 'hundred' = 'start';
  for (const word of tokens) {
    if (word === 'and') continue;
    const unit = units.indexOf(word);
    const ten = tens.indexOf(word);
    if (unit !== -1) {
      if (state === 'unit' || (state === 'tens' && (unit === 0 || unit > 9))) return null;
      group += unit; state = 'unit';
    } else if (ten !== -1) {
      if (state === 'unit' || state === 'tens') return null;
      group += (ten + 2) * 10; state = 'tens';
    } else if (word === 'hundred' && group >= 1 && group <= 9 && state === 'unit') {
      group *= 100; state = 'hundred';
    } else if (Object.prototype.hasOwnProperty.call(scales, word) && group > 0 && scales[word] < lastScale) {
      total += group * scales[word]; group = 0; state = 'start'; lastScale = scales[word];
    } else return null;
  }
  return total + group;
}

/** Preserve explicit zero and reject ambiguous speech instead of guessing a financial input. */
export function spokenNumber(input: string): string | null {
  const text = input.toLowerCase().trim().replace(/^[£$€]\s*/, '').replace(/\s*(?:months?|percent|dollars?|%)\.?$/, '').replace(/[,.]$/, '').replace(/,/g, '').trim();
  return bareNumber(text);
}

function bareNumber(text: string): string | null {
  if (/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return text;
  const words = text.replace(/-/g, ' ').split(/\s+/);
  const negative = ['minus','negative'].includes(words[0]);
  if (negative) words.shift();
  if (!words.length || words.every(word => word === 'and')) return null;
  const point = words.indexOf('point');
  const whole = point === 0 ? 0 : integer(point === -1 ? words : words.slice(0, point));
  if (whole === null) return null;
  let decimals = '';
  if (point !== -1) {
    const digits = words.slice(point + 1).map(token => /^\d$/.test(token) ? Number(token) : units.indexOf(token));
    if (!digits.length || digits.some(digit => digit < 0 || digit > 9)) return null;
    decimals = '.' + digits.join('');
  }
  return (negative ? '-' : '') + whole + decimals;
}

export type NumericTileLimits = {
  min?: string;
  max?: string;
  step?: string;
  quantity?: 'usd' | 'count';
};

// Validate grouping before removing commas. A decimal comma can change the amount by 100x.
function quantityPart(text: string, allowCents = false): string | null {
  if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(text)) text = text.replace(/,/g, '');
  if (/^and | and$| and and |\.$/.test(text)) return null;
  const parsed = bareNumber(text);
  const format = allowCents ? /^(?:\d+|\d*\.\d{1,2})$/ : /^\d+$/;
  return parsed !== null && format.test(parsed) ? parsed : null;
}

function spokenQuantity(input: string, quantity: 'usd' | 'count'): string | null {
  const text = input.trim().toLowerCase().replace(/\s+/g, ' ').replace(/([a-z])[.!?]$/, '$1');
  if (quantity === 'count') return quantityPart(text);
  const usd = text.replace(/\bu\.s\./g, 'us');
  const amount = usd.replace(/^(?:us\s*\$|\$|usd\b)\s*/, '');
  if (/ cents?$/.test(amount)) {
    // Dictation can produce either “five dollars and ten cents” or “$5 and 10 cents”.
    const pair = /^(.+?) (?:us )?dollars? (?:and )?(.+) cents?$/.exec(amount)
      ?? (amount !== usd ? /^([\d,]+) and (.+) cents?$/.exec(amount) : null);
    if (pair) {
      const whole = quantityPart(pair[1]);
      const cents = quantityPart(pair[2]);
      return whole === null || cents === null || cents.length > 2 ? null : whole + '.' + cents.padStart(2, '0');
    }
    const cents = quantityPart(usd.replace(/ cents?$/, ''));
    return cents === null ? null : (cents.slice(0, -2) || '0') + '.' + cents.slice(-2).padStart(2, '0');
  }
  return quantityPart(amount.replace(/ (?:usd|(?:us )?dollars?)$/, ''), true);
}

export function numericTileValue(input: string, { min, max, step, quantity }: NumericTileLimits): number | null {
  const numeric = quantity ? spokenQuantity(input, quantity) : spokenNumber(input);
  if (numeric === null || !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(numeric)) return null;
  const value = Number(numeric);
  if (!Number.isFinite(value) || (step === '1' && !Number.isInteger(value))) return null;
  if (quantity && !Number.isSafeInteger(Math.round(value * (quantity === 'usd' ? 100 : 1)))) return null;
  if (min !== undefined && value < Number(min)) return null;
  if (max !== undefined && value > Number(max)) return null;
  return value;
}

/** Offer a separate confirmation choice for an isolated speech homophone. */
export function spokenDigitSuggestion(input: string): string | null {
  const word = input.trim().toLowerCase().replace(/[.!?]$/, '');
  return digitSuggestions.get(word) ?? null;
}

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const counts = new Intl.NumberFormat('en-US');

/** The confirmation label is also the value passed back to the tile after review. */
export function numericTileSuggestion(transcript: string, limits: NumericTileLimits): string | null {
  const digit = spokenDigitSuggestion(transcript);
  if (!limits.quantity && digit === null) return null;
  const input = digit ?? transcript.trim().replace(/(\d)[.!?]$/, '$1');
  const amount = numericTileValue(input, limits);
  if (amount === null) return null;
  if (!limits.quantity) return digit;
  return (limits.quantity === 'usd' ? dollars : counts).format(amount);
}

function dayOfMonth(words: string[]) {
  const text = words.join(' ');
  if (/^\d{1,2}(st|nd|rd|th)?$/.test(text)) return parseInt(text, 10);
  const last = ordinals.indexOf(words[words.length - 1]);
  if (last !== -1) return integer([...words.slice(0, -1), units[last + 1] || 'twenty']);
  if (text === 'thirtieth') return 30;
  return integer(words);
}

function year(words: string[]): number | null {
  if (/^\d{4}$/.test(words.join(''))) return Number(words.join(''));
  if (['nineteen','twenty'].includes(words[0]) && words.length > 1 && !words.includes('hundred') && !words.includes('thousand')) {
    const rest = words.slice(words[1] === 'oh' ? 2 : 1);
    const tail = integer(rest);
    if (tail !== null && tail <= 99) return Number(words[0] === 'twenty' ? 2000 : 1900) + tail;
  }
  return integer(words);
}

function dateString(y: number | null, m: number, d: number | null) {
  if (y === null || d === null || y < 1000 || y > 9999 || d < 1 || d > 31 || m < 1 || m > 12) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : null;
}

export function spokenDate(input: string): string | null {
  const raw = input.trim().toLowerCase().replace(/[.,]$/, '');
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (iso) return dateString(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const tokens = raw.replace(/[-,]/g, ' ').split(/\s+/).filter(word => !['the','of'].includes(word));
  const month = tokens.findIndex(word => months.includes(word));
  if (month === -1) return null;
  const m = months.indexOf(tokens[month]) + 1;
  if (month > 0) return dateString(year(tokens.slice(month + 1)), m, dayOfMonth(tokens.slice(0, month)));
  for (const n of [1, 2]) {
    const date = dateString(year(tokens.slice(n + 1)), m, dayOfMonth(tokens.slice(1, n + 1)));
    if (date) return date;
  }
  return null;
}

