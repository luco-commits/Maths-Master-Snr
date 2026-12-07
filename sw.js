const CACHE_NAME = 'maths-master-snr-v4-2027-curriculum';
const APP_ASSETS = ['./','./index.html','./css/styles.css?v=v4-2027','./js/app.js?v=v4-2027','./manifest.json','./assets/secondary-icon-192.png','./assets/secondary-icon-512.png','./assets/secondary-apple-touch-icon.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('maths-master-snr-') && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    if(event.request.mode==='navigate'){
      try{const response=await fetch(event.request);if(response.ok){await cache.put('./index.html',response.clone());return response;}return (await cache.match('./index.html'))||response;}
      catch(e){return (await cache.match('./index.html'))||Response.error();}
    }
    const cached=await cache.match(event.request);if(cached)return cached;
    try{const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}catch(e){return Response.error();}
  })());
});
