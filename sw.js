const CACHE_NAME = 'maths-master-snr-v3-2027-ratio-hotfix-2';
const APP_SHELL = './index.html?v=ratio-hotfix-2';
const APP_ASSETS = [APP_SHELL,'./css/styles.css','./js/app.js?v=ratio-hotfix-2','./manifest.json','./assets/secondary-icon-192.png','./assets/secondary-icon-512.png','./assets/secondary-apple-touch-icon.png'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_ASSETS);
  // Serve the versioned shell even when the unversioned URL is still cached.
  const shell = await cache.match(APP_SHELL);
  await Promise.all([cache.put('./', shell.clone()), cache.put('./index.html', shell)]);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('maths-master-snr-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy=response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request,copy)); return response;
  }).catch(() => event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)));
});
