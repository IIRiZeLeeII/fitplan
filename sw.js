// FitPlan taşındı: eski uygulamanın telefondaki kopyasını siler, yerine taşınma sayfasını gösterir.
// Üyenin kayıtlarına (localStorage) dokunmaz.
const CACHE = 'fitplan-tasindi-v1', FILES = ['./', 'giris.jpg', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const eski = (await caches.keys()).filter(k => k.startsWith('fitplan') && k !== CACHE);
  await Promise.all(eski.map(k => caches.delete(k)));
  await self.clients.claim();
  // eski uygulama açık kaldıysa taşınma sayfasına geçir
  if (eski.length) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request.mode === 'navigate' ? './' : e.request).then(r => r || Response.error())));
});
