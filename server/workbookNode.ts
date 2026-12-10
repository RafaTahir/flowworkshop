import type { IncomingMessage, ServerResponse } from 'node:http';
import { TLSSocket } from 'node:tls';
import { maxCheckoutBodyBytes } from './workbookCheckout.ts';

function requestUrl(request: IncomingMessage) {
  const host = request.headers.host;
  if (!host || /[\\/@?#\s]/.test(host)) throw new TypeError('Missing request host');
  const secure = request.headers['x-forwarded-proto'] === 'https'
    || (request.socket instanceof TLSSocket && request.socket.encrypted);
  const url = new URL((secure ? 'https://' : 'http://') + host);
  const path = new URL(request.url ?? '/', url);
  // The request target supplies the path and query. The hosting adapter supplies the origin.
  url.pathname = path.pathname;
  url.search = path.search;
  return url;
}

function requestHeaders(request: IncomingMessage) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) headers.set(name, value.join(name === 'cookie' ? '; ' : ', '));
    else if (value !== undefined) headers.set(name, value);
  }
  return headers;
}

async function checkoutBody(request: IncomingMessage) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = typeof chunk === 'string' ? Buffer.from(chunk) : chunk as Buffer;
    size += bytes.byteLength;
    if (size > maxCheckoutBodyBytes) {
      request.resume();
      return null;
    }
    chunks.push(bytes);
  }
  return new Uint8Array(Buffer.concat(chunks, size));
}

function adapterError(error: string, status: number) {
  return Response.json({ error }, { status, headers: {
    'Cache-Control': 'private, no-store, max-age=0',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
  } });
}

async function invoke(request: IncomingMessage, handler: (request: Request) => Promise<Response>) {
  const method = request.method ?? 'GET';
  const options: RequestInit = { method, headers: requestHeaders(request) };
  const url = requestUrl(request);
  if (method === 'POST') {
    const body = await checkoutBody(request);
    if (body === null) return adapterError('The checkout request is too large.', 413);
    options.body = body;
  }
  return handler(new Request(url, options));
}

export function nodeWorkbookHandler(handler: (request: Request) => Promise<Response>) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    const output = await invoke(request, handler).catch(() => adapterError('The workbook request could not be processed.', 400));
    response.statusCode = output.status;
    output.headers.forEach((value, name) => {
      if (name !== 'set-cookie') response.setHeader(name, value);
    });
    const cookies = output.headers.getSetCookie();
    if (cookies.length) response.setHeader('set-cookie', cookies);
    response.end(Buffer.from(await output.arrayBuffer()));
  };
}
