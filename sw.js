// FitPlan servis çalışanı: çevrimdışı çalışma + bildirime tıklayınca uygulamayı açma
const CACHE = 'fitplan-v21';
const IMG_CACHE = 'fitplan-img-v1';
const FILES = ['./', 'index.html', 'styles.css', 'library.js', 'anim.js', 'app.js', 'uyelik.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== IMG_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // hareket çizimleri: bir kez indirilince telefonda saklanır, internetsiz de görünür
  if (url.hostname === 'raw.githubusercontent.com' && url.pathname.startsWith('/everkinetic/')) {
    e.respondWith(caches.open(IMG_CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; }))));
    return;
  }
  // uygulama dosyaları: önce ağ, olmazsa önbellek (videolar parça parça istendiği için tarayıcıya bırakılır)
  if (url.origin !== location.origin || /\.(mp4|webm)$/.test(url.pathname)) return;
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
