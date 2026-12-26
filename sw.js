const CACHE_PREFIX = 'dronna-pwa-9aac5f36d317dfcf';
const SHELL_CACHE = CACHE_PREFIX + '-shell';
const IMAGE_CACHE = CACHE_PREFIX + '-images';
const PAGE_CACHE = CACHE_PREFIX + '-pages';
const shell = "<!DOCTYPE html>\r\n<html lang=\"en\">\r\n  <head>\r\n    <meta charset=\"UTF-8\" />\r\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, viewport-fit=cover\" />\n    <title>Dronna - UKPSC & UKSSSC Exam Preparation</title>\r\n    <meta\r\n      name=\"description\"\r\n      content=\"Dronna is an installable exam-prep app for UKPSC and UKSSSC with practice sets and AI-based performance analysis.\"\r\n    />\r\n    <meta name=\"application-name\" content=\"Dronna\" />\r\n    <meta name=\"theme-color\" content=\"#0D1B3E\" />\r\n    <meta name=\"mobile-web-app-capable\" content=\"yes\" />\r\n    <meta name=\"apple-mobile-web-app-capable\" content=\"yes\" />\r\n    <meta name=\"apple-mobile-web-app-status-bar-style\" content=\"default\" />\r\n    <meta name=\"apple-mobile-web-app-title\" content=\"Dronna\" />\r\n    <link rel=\"manifest\" href=\"/manifest.webmanifest\" />\r\n    <link rel=\"icon\" href=\"/favicon.svg\" type=\"image/svg+xml\" />\r\n    <link rel=\"apple-touch-icon\" href=\"/icons/apple-touch-icon.png\" />\r\n    <link rel=\"preload\" as=\"font\" type=\"font/woff2\" crossorigin href=\"/assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2\" />\n    <link rel=\"preload\" as=\"font\" type=\"font/woff2\" crossorigin href=\"/assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2\" />\n    <link rel=\"preload\" as=\"font\" type=\"font/woff2\" crossorigin href=\"/assets/noto-sans-devanagari-devanagari-wght-normal-CRxw3WK1.woff2\" />\n    <script type=\"module\" crossorigin src=\"/assets/index-CbHYH86K.js\"></script>\n    <link rel=\"modulepreload\" crossorigin href=\"/assets/vendor-Dz-9gUhl.js\">\n    <link rel=\"modulepreload\" crossorigin href=\"/assets/react-vendor-DyVpPJGV.js\">\n    <link rel=\"stylesheet\" crossorigin href=\"/assets/index-CaaD4QGf.css\">\n  </head>\r\n  <body>\r\n    <div id=\"root\"></div>\r\r\n  </body>\r\n</html>\r\n";
const buildFiles = ["/assets/charting-CJzC9KyY.js","/assets/index-CaaD4QGf.css","/assets/index-CbHYH86K.js","/assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","/assets/math-DNHFC3KG.js","/assets/math-kcikWTSf.css","/assets/noto-sans-devanagari-devanagari-wght-normal-CRxw3WK1.woff2","/assets/noto-sans-devanagari-latin-wght-normal-vY6S3hfo.woff2","/assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2","/assets/react-vendor-DyVpPJGV.js","/assets/vendor-Dz-9gUhl.js"];
const staticPaths = [
  '/manifest.webmanifest', '/offline.html', '/legal.css', '/favicon.svg',
  '/privacy-policy.html', '/terms.html', '/refund-policy.html',
  '/icons/apple-touch-icon.png', '/icons/icon-192.png', '/icons/icon-512.png',
  '/icons/icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll([...staticPaths, ...buildFiles].map(path => new Request(path, {cache:'no-cache'})));
    if (shell) await cache.put('/index.html', new Response(shell, {
      headers:{'Content-Type':'text/html; charset=utf-8'}
    }));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('dronna-pwa-') && !name.startsWith(CACHE_PREFIX))
      .map(name => caches.delete(name)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    clients.forEach(client => client.postMessage({type:'DRONNA_SW_UPDATED'}));
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

async function cached(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200) await cache.put(request,response.clone()).catch(() => {});
  return response;
}

async function page(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) await cache.put(request,response.clone()).catch(() => {});
    return response;
  } catch {
    const app = await caches.open(SHELL_CACHE);
    return await cache.match(request) || await app.match(request) || await app.match('/offline.html');
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range') || request.headers.has('authorization')) return;
  const url = new URL(request.url);
  // Only public cover art may be cached off-origin. API calls and protected PDFs bypass the worker.
  if (url.origin !== self.location.origin) {
    if (request.destination === 'image' && url.hostname.endsWith('.supabase.co') &&
        url.pathname.startsWith('/storage/v1/object/public/cover/')) {
      const cache = caches.open(IMAGE_CACHE);
      const hit = cache.then(store => store.match(request));
      const update = fetch(request).then(async response => {
        if (response.ok || response.type === 'opaque') {
          await (await cache).put(request, response.clone()).catch(() => {});
        }
        return response;
      });
      event.waitUntil(update.catch(() => {}));
      event.respondWith(hit.then(response => response || update));
    }
    return;
  }
  if (request.mode === 'navigate') {
    if (shell && (url.pathname === '/' || url.pathname === '/index.html')) {
      event.respondWith(caches.open(SHELL_CACHE).then(cache => cache.match('/index.html'))
        .then(response => response || fetch(request)));
    } else if (staticPaths.includes(url.pathname) || url.pathname.startsWith('/syllabus/') || url.pathname.endsWith('.html')) {
      event.respondWith(page(request));
    }
    return;
  }
  if (url.pathname.startsWith('/assets/') || staticPaths.includes(url.pathname)) {
    event.respondWith(cached(request,SHELL_CACHE));
  } else if (request.destination === 'image') {
    event.respondWith(cached(request,IMAGE_CACHE));
  }
});
