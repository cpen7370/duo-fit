// Turns the Expo web export in dist/ into an installable PWA.
// Adds a manifest, iPhone home screen tags, a small offline service worker,
// and a 404.html copy so deep links work on GitHub Pages.
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';

const base = (process.env.EXPO_BASE_URL || '').replace(/\/$/, '');
const dist = 'dist';
const indexPath = `${dist}/index.html`;
if (!existsSync(indexPath)) throw new Error('Run "expo export -p web" first');

for (const f of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
  if (!existsSync(`${dist}/${f}`)) copyFileSync(`public/${f}`, `${dist}/${f}`);
}

const manifest = {
  name: 'Duo Fit',
  short_name: 'Duo Fit',
  description: 'HYROX doubles training tracker',
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#F6F4F1',
  theme_color: '#6C3BD1',
  icons: [
    { src: `${base}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: `${base}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
};
writeFileSync(`${dist}/manifest.json`, JSON.stringify(manifest, null, 2));

const sw = `// Network first, fall back to cache when offline.
const CACHE = 'duo-fit-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('${base}/')))
  );
});
`;
writeFileSync(`${dist}/sw.js`, sw);

const head = `
    <link rel="manifest" href="${base}/manifest.json" />
    <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png" />
    <meta name="theme-color" content="#6C3BD1" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="Duo Fit" />
    <script>if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' }));</script>
`;
let html = readFileSync(indexPath, 'utf8');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}</head>`);
// iPhone notch friendly viewport
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
writeFileSync(indexPath, html);
copyFileSync(indexPath, `${dist}/404.html`);
writeFileSync(`${dist}/.nojekyll`, '');
console.log(`PWA files written (base "${base || '/'}")`);
