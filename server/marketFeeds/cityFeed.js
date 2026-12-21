import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const guides = {
  ...require('../../src/features/cities/localMarkets/us.json'),
  ...require('../../src/features/cities/localMarkets/west.json'),
  ...require('../../src/features/cities/localMarkets/east.json'),
  ...require('../../src/features/cities/localMarkets/asia.json'),
};

export const markets = new Map(Object.entries(guides).map(([city, guide]) => [city, guide.places]));

function send(request, response, status, data, ttl = 0) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', ttl ? 'public, max-age=0, must-revalidate' : 'no-store');
  if (ttl) response.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=' + ttl + (ttl > 1800 ? ', stale-while-revalidate=3600' : ''));
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(data));
}

// Only known guide locations. No account data, device coordinates or client-supplied queries reach a publisher.
export function cityFeed(load, ttl = 21600) {
  return async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD');
      return send(request, response, 405, {});
    }
    const query = request.url?.split('?');
    const city = query?.length === 2 && /^city=([a-z-]+)$/.exec(query[1])?.[1];
    if (!markets.has(city)) return send(request, response, 400, {});
    try {
      const data = await load({ city, places: markets.get(city), now: Date.now(), signal: AbortSignal.timeout(12000) });
      if (!data) throw new Error('No report');
      const maxAge = typeof ttl === 'function' ? ttl(city) : ttl;
      return send(request, response, 200, { city, checked: new Date().toISOString(), ...data }, data.partial ? 600 : maxAge);
    } catch {
      response.setHeader('Retry-After', '120');
      return send(request, response, 503, {});
    }
  };
}
