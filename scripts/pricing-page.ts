import type { Plugin } from 'vite';

// The pricing entry is a separate, small page. Keep its query string intact
// when Vite serves the slashless URL used by Stripe and the city guides.
export function pricingPage(): Plugin {
  return {
    name: 'flow-pricing-page',
    configureServer(server) { server.middlewares.use(route); },
    configurePreviewServer(server) { server.middlewares.use(route); },
  };
}

const route: import('vite').Connect.NextHandleFunction = (req, _res, next) => {
  if (req.url && /^\/pricing\/?(?:\?|$)/.test(req.url)) req.url = req.url.replace(/^\/pricing\/?/, '/pricing/index.html');
  next();
};
