const CACHE='drone-game-v0.7.3';
const FILES=["./","index.html","style.css","app.js","worker.js","landmarks.js","rules.js","data.js","levels.js","generator.js","difficulty.js","terrain-art.js","manifest.webmanifest","icon.svg","logo.svg","marker-assets.json","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/favicon.png"];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('drone-game-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreSearch:true})).then(hit=>hit||fetch(event.request)));
});
