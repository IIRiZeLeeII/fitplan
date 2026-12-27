'use strict';
/* FitPlan internetsiz kullanım: bütün hareket videolarını ve resimlerini telefona indirir.
   Dosyaları sw.js buradan okur; yarım kalan indirme internet gelince kaldığı yerden sürer. */
const INDIR = (() => {
  const DEPO = 'fitplan-medya', ONAY = 'fitplan.medya';
  const destek = 'caches' in window && 'serviceWorker' in navigator && location.protocol !== 'file:';
  const boyut = ANIM.MP4 ? '18 MB' : '15 MB';
  let hal = 'bos', biten = 0, toplam = 0, suren = null; // bos | veri | iniyor | yarim | yer | tamam

  const METIN = {
    bos: () => 'Kontrol ediliyor…',
    veri: () => `Mobil veri kullandığın için videolar indirilmedi. Wi-Fi'da kendiliğinden iner ya da şimdi indirebilirsin (yaklaşık ${boyut}).`,
    iniyor: () => `Videolar telefona iniyor: ${biten} / ${toplam}. Bu sırada uygulamayı kullanabilirsin.`,
    yarim: () => `İndirme yarım kaldı: ${biten} / ${toplam}. İnternet gelince kaldığı yerden devam eder.`,
    yer: () => `Telefonda yeterli yer yok. Yaklaşık ${boyut} yer açıp tekrar dene.`,
    tamam: () => 'Hazır. Bütün hareket videoları ve programın telefonda; internet olmadan da kullanabilirsin.',
  };
  function ciz() {
    const k = document.querySelector('#medyaKart'); if (!k) return;
    k.querySelector('p').textContent = METIN[hal]();
    const c = k.querySelector('.medcubuk'); c.hidden = !(hal === 'iniyor' || hal === 'yarim'); c.firstChild.style.width = (toplam ? biten / toplam * 100 : 0) + '%';
    k.querySelector('button').hidden = !['veri', 'yarim', 'yer'].includes(hal);
  }
  const kart = () => !destek ? '' : `<section class="card" id="medyaKart"><h2>İnternetsiz kullanım</h2><p class="muted small" style="margin:0"></p>
    <div class="medcubuk" hidden><i></i></div><button class="btn block" style="margin-top:12px" data-act="medya" hidden>Şimdi indir</button></section>`;

  async function indir() {
    const depo = await caches.open(DEPO), hepsi = ANIM.medya().map(u => new URL(u, location.href).href);
    const varolan = new Set((await depo.keys()).map(r => r.url)), eksik = hepsi.filter(u => !varolan.has(u));
    toplam = hepsi.length; biten = toplam - eksik.length;
    if (eksik.length) {
      const b = navigator.connection;
      if (localStorage.getItem(ONAY) !== '1' && b && (b.saveData || b.type === 'cellular')) { hal = 'veri'; ciz(); return; }
      hal = 'iniyor'; ciz();
      navigator.storage?.persist?.().catch(() => {}); // telefon yer açarken bu dosyaları silmesin
      let hata = null;
      const isci = async () => {
        while (eksik.length && !hata) {
          const u = eksik.shift();
          try { const r = await fetch(u); if (r.status !== 200) throw new Error(r.status); await depo.put(u, r); biten++; ciz(); }
          catch (e) { hata = e; }
        }
      };
      await Promise.all([isci(), isci(), isci(), isci()]);
      if (hata) { hal = hata.name === 'QuotaExceededError' ? 'yer' : 'yarim'; ciz(); return; }
      toast('Uygulama internetsiz kullanıma hazır');
    }
    const gerekli = new Set(hepsi);
    for (const u of varolan) if (!gerekli.has(u)) await depo.delete(u); // yenilenen videoların eski sürümleri
    hal = 'tamam'; ciz();
  }
  function basla(elle) {
    if (!destek) return;
    if (elle) localStorage.setItem(ONAY, '1');
    if (hal !== 'tamam' && !suren) suren = indir().catch(() => { hal = 'yarim'; ciz(); }).finally(() => { suren = null; });
  }
  window.addEventListener('online', () => { if (UYE.acikMi()) basla(); });
  return { basla, kart, ciz };
})();
