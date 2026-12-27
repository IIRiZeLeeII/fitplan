// FitPlan servis çalışanı: çevrimdışı çalışma + bildirime tıklayınca uygulamayı açma
const CACHE = 'fitplan-v23';
const IMG_CACHE = 'fitplan-img-v1';
const MEDYA = 'fitplan-medya'; // hareket videoları ve resimleri (cevrimdisi.js indirir)
const FILES = ['./', 'index.html', 'styles.css', 'library.js', 'yeni_liste.js', 'anim.js', 'app.js', 'cevrimdisi.js', 'uyelik.js', 'manifest.webmanifest', 'giris.jpg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => ![CACHE, IMG_CACHE, MEDYA].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// tarayıcı videoyu parça parça ister; telefondaki dosyadan istenen parçayı keser
async function parca(istek, r) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(istek.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return r;
  const b = await r.blob(), bas = m[1] ? +m[1] : Math.max(0, b.size - m[2]), son = m[1] && m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  if (bas > son) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(bas, son + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${bas}-${son}/${b.size}`, 'Content-Length': String(son - bas + 1), 'Accept-Ranges': 'bytes' } });
}
// önce telefondaki kopya, yoksa ağ; ikisi de olmazsa eski sürüm
async function medya(istek) {
  const c = await caches.open(MEDYA), hazir = await c.match(istek.url, { ignoreVary: true });
  if (hazir) return parca(istek, hazir);
  try {
    const r = await fetch(istek);
    if (r.status === 200 && /\.jpg$/.test(new URL(istek.url).pathname)) c.put(istek.url, r.clone()).catch(() => {});
    return r;
  } catch (h) { const eski = await c.match(istek.url, { ignoreSearch: true, ignoreVary: true }); return eski ? parca(istek, eski) : Response.error(); }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // hareket çizimleri: bir kez indirilince telefonda saklanır, internetsiz de görünür
  if (url.hostname === 'raw.githubusercontent.com' && url.pathname.startsWith('/everkinetic/')) {
    e.respondWith(caches.open(IMG_CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/video/')) { e.respondWith(medya(e.request)); return; }
  // uygulama dosyaları: önce ağ; ağ yoksa ya da 2,5 saniyede yanıt vermezse telefondaki kopya
  const ag = fetch(e.request).then(res => { if (res.ok) { const k = res.clone(); caches.open(CACHE).then(c => c.put(e.request, k)).catch(() => {}); } return res; });
  const kopya = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : undefined));
  e.waitUntil(ag.catch(() => {}));
  e.respondWith(Promise.race([ag.catch(() => null), new Promise(r => setTimeout(r, 2500, null))]).then(res => res || kopya()).then(res => res || ag));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
