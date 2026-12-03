const MAX_BYTES = 44 + 30 * 16000 * 2;

export function validWave(bytes: Uint8Array) {
  if (bytes.length <= 44 || bytes.length > MAX_BYTES || (bytes.length - 44) % 2 !== 0) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number, length: number) => new TextDecoder().decode(bytes.subarray(at, at + length));
  return tag(0, 4) === 'RIFF' && tag(8, 8) === 'WAVEfmt ' && tag(36, 4) === 'data' &&
    view.getUint32(4, true) === bytes.length - 8 && view.getUint32(16, true) === 16 &&
    view.getUint16(20, true) === 1 && view.getUint16(22, true) === 1 && view.getUint32(24, true) === 16000 &&
    view.getUint32(28, true) === 32000 && view.getUint16(32, true) === 2 && view.getUint16(34, true) === 16 &&
    view.getUint32(40, true) === bytes.length - 44;
}

async function shortRecording(request: Request) {
  if (Number(request.headers.get('content-length')) > MAX_BYTES || !request.body) return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(MAX_BYTES);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > buffer.length) { await reader.cancel(); return null; }
      buffer.set(value, size);
      size += value.length;
    }
    return buffer.subarray(0, size);
  } finally { reader.releaseLock(); }
}

interface Config {
  origins: string[];
  providerKey: string;
  quotaKey: string;
  reserve: (requestKey: string) => Promise<boolean>;
  send?: typeof fetch;
}

export function makeVoiceHandler(config: Config) {
  return async (request: Request) => {
    const origin = request.headers.get('origin') ?? '';
    if (!config.origins.includes(origin)) return new Response(null, { status: 403 });
    const headers = {
      'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Flow-Consent', 'Cache-Control': 'no-store', Vary: 'Origin',
    };
    const respond = (status: number, message: object) => Response.json(message, { status, headers });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return respond(405, { error: 'POST required' });
    if (request.headers.get('x-flow-consent') !== 'voice-v1') return respond(400, { error: 'Consent required' });
    if (request.headers.get('content-type') !== 'audio/wav') return respond(415, { error: 'WAV required' });
    if (!config.providerKey || !config.quotaKey) return respond(503, { error: 'Voice unavailable' });
    try {
      const bytes = await shortRecording(request);
      if (!bytes || !validWave(bytes)) return respond(400, { error: 'Invalid or overlong recording' });
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(config.quotaKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const client = request.headers.get('cf-connecting-ip') || 'shared';
      const day = new Date().toISOString().slice(0, 10);
      const rawHash = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(day + '/' + client));
      const hash = Array.from(new Uint8Array(rawHash), byte => byte.toString(16).padStart(2, '0')).join('');
      if (!await config.reserve(hash)) return respond(429, { error: 'Voice limit reached' });
      const response = await (config.send ?? fetch)('https://api.deepgram.com/v1/listen?model=nova-3&language=en-US&smart_format=true&mip_opt_out=true', {
        method: 'POST', headers: { Authorization: 'Token ' + config.providerKey, 'Content-Type': 'audio/wav' },
        body: bytes, redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(18000)]),
      });
      if (!response.ok) return respond(502, { error: 'Transcription unavailable' });
      const json = await response.json();
      const text = json.results?.channels?.[0]?.alternatives?.[0]?.transcript;
      return respond(200, { transcript: typeof text === 'string' ? text.slice(0, 12000) : '' });
    } catch { return respond(503, { error: 'Voice temporarily unavailable' }); }
  };
}

