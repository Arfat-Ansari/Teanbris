/**
 * Teanbris Studio — Optional Cloudflare Worker API Proxy
 *
 * Keeps Firebase Cloud Functions (us-central1) as the single backend while
 * routing teanbrisstudio.in/api/* seamlessly through Cloudflare's edge.
 *
 * Route to attach in Cloudflare Dashboard (or wrangler.toml):
 *   teanbrisstudio.in/api/*
 *
 * Replace FIREBASE_FUNCTIONS_ORIGIN in wrangler.toml [vars] with your actual
 * deployed Firebase project region/ID URL if different.
 */

const ROUTE_MAP = [
  { prefix: '/api/contact', target: '/contactHttp' },
  { prefix: '/api/health', target: '/healthHttp' },
  { prefix: '/api/vendor-ops', target: '/vendorOpsHttp', keepSuffix: true }
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = (env.FIREBASE_FUNCTIONS_ORIGIN || 'https://us-central1-teanbris-studio.cloudfunctions.net').replace(/\/+$/, '');

    for (const rule of ROUTE_MAP) {
      if (url.pathname === rule.prefix || url.pathname.startsWith(`${rule.prefix}/`)) {
        const suffix = rule.keepSuffix ? url.pathname.slice(rule.prefix.length) : '';
        const upstreamUrl = `${origin}${rule.target}${suffix}${url.search}`;

        const headers = new Headers(request.headers);
        headers.set('x-forwarded-host', url.host);

        const init = {
          method: request.method,
          headers,
          redirect: 'manual'
        };
        if (!['GET', 'HEAD'].includes(request.method.toUpperCase())) {
          init.body = request.body;
        }
        return fetch(upstreamUrl, init);
      }
    }

    // Everything outside /api/* continues straight to Cloudflare Pages / origin
    return fetch(request);
  }
};
