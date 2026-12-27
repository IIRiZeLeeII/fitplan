'use strict';
/* FitPlan üyelik: giriş ekranı, her üyenin programını sunucuda ayrı saklama, yönetici paneli.
   Kayıt önce telefona yazılır, internet varsa hemen sunucuya da gönderilir. */
const SUNUCU = 'https://adochktxdckvuffrwhhf.supabase.co';
const SUNUCU_ANAHTARI = 'sb_publishable_P_ZR1_VSOtfBTYZqHmFdZg_zWpfdbTe'; // herkese açık anahtar: yalnızca oturum denetleyen fp_... işlevlerini çağırabilir

const UYE = (() => {
  const OTURUM = 'fitplan.oturum', SONAD = 'fitplan.sonad', ESKI = 'fitplan.v1';
  const HATA = {
    yanlis: 'Ad, soyad ya da şifre yanlış. Kontrol edip tekrar dene.',
    cok_deneme: 'Çok fazla yanlış deneme oldu. 15 dakika sonra tekrar dene.',
    pasif: 'Üyeliğin kapalı. Açılması için yöneticine haber ver.',
    suresi_doldu: 'Üyelik süren doldu. Uzatmak için yöneticine haber ver.',
    oturum: 'Oturumun kapandı. Tekrar giriş yap.',
    sifre_kisa: 'Şifre en az 6 karakter olmalı.', sifre_kisa8: 'Şifre en az 8 karakter olmalı.',
    isim: 'Ad ve soyad gerekli.', isim_var: 'Bu ad ve soyadla bir üye zaten var. Ayırmak için ikinci ad ekleyebilirsin.',
    kendin: 'Yönetici hesabı kapatılamaz, silinemez ve süresi sınırlanamaz.', yetki: 'Bu işlem yalnızca yöneticiye açık.',
    uye_yok: 'Bu üye bulunamadı, silinmiş olabilir.', kod: 'Bu kurulum bağlantısı geçersiz ya da daha önce kullanılmış.',
    davet: 'Bu bağlantı kullanılmış ya da süresi dolmuş. Yöneticinden yeni bağlantı iste.',
    veri: 'Kayıt sunucuya gönderilemedi.', ag: 'Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.',
  };
  const mesaj = h => HATA[h] || HATA.ag;
  const oku = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const yaz = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  let oturum = oku(OTURUM);      // { anahtar, uye, engel }
  let esit = null;               // { surum, kirli, temel }: sunucuyla eşitlenme bilgisi
  let acik = false, degisim = 0, gonderiliyor = null, bekle = null, sonOkuma = 0, agVar = true;
  const veriAnahtari = () => `${ESKI}.${oturum.uye.id}`, esitAnahtari = () => `fitplan.esit.${oturum.uye.id}`;

  async function cagir(ad, govde) {
    const kes = new AbortController(), sure = setTimeout(() => kes.abort(), 15000);
    try {
      const r = await fetch(`${SUNUCU}/rest/v1/rpc/${ad}`, { method: 'POST', signal: kes.signal, headers: { apikey: SUNUCU_ANAHTARI, 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
      if (!r.ok) return { hata: 'ag' };
      return await r.json();
    } catch (e) { return { hata: 'ag' }; } finally { clearTimeout(sure); }
  }

  // ---------- kayıt ve eşitleme ----------
  function yerelYaz() { yaz(veriAnahtari(), S); yaz(esitAnahtari(), esit); }
  function degisti() { if (!acik) return; degisim++; esit.kirli = true; yerelYaz(); clearTimeout(bekle); bekle = setTimeout(gonder, 1200); durumYaz(); }
  const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // iki telefonda birden değişmişse: bu telefonda değişen yerler bizden, kalanı sunucudan
  function birlestir(temel, yerel, uzak) {
    const sec = (t, y, u) => { const c = { ...u }; for (const k of new Set([...Object.keys(t || {}), ...Object.keys(y || {})])) if (!ayni(t?.[k], y?.[k])) { if (y?.[k] === undefined) delete c[k]; else c[k] = y[k]; } return c; };
    const c = sec(temel, yerel, uzak); c.log = sec(temel?.log, yerel.log, uzak.log); return c;
  }
  const sayfaBos = () => !$('#sheet').classList.contains('open') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  function gonder() { return gonderiliyor || (gonderiliyor = gonderIc().finally(() => { gonderiliyor = null; durumYaz(); })); }
  async function gonderIc() {
    for (let i = 0; i < 5 && acik && esit.kirli; i++) {
      const o = oturum, n = degisim, metin = JSON.stringify(S);
      const r = await cagir('fp_kaydet', { p_oturum: o.anahtar, p_veri: S, p_surum: esit.surum });
      if (o !== oturum || !acik) return;
      agVar = r.hata !== 'ag';
      if (r.cakisma) {
        const uzak = r.veri ? hazirla(r.veri) : defaultState();
        S = hazirla(birlestir(esit.temel, S, uzak)); esit.surum = r.surum; esit.temel = uzak; yerelYaz();
        if (sayfaBos() && TAB !== 'admin') render();
        continue;
      }
      if (r.hata) { if (r.hata !== 'ag' && r.hata !== 'veri') engelle(r.hata); return; }
      esit.surum = r.surum; esit.temel = JSON.parse(metin);
      if (n === degisim) esit.kirli = false;
      yerelYaz();
    }
  }
  async function yenile(zorla) {
    if (!oturum || (!zorla && Date.now() - sonOkuma < 30000)) return;
    sonOkuma = Date.now();
    const o = oturum, n = degisim, r = await cagir('fp_oku', { p_oturum: o.anahtar });
    if (o !== oturum) return;
    agVar = r.hata !== 'ag'; durumYaz();
    if (r.hata) { if (r.hata !== 'ag') engelle(r.hata); return r.hata; }
    oturum.uye = r.uye; delete oturum.engel; yaz(OTURUM, oturum); yaz(SONAD, { ad: r.uye.ad, soyad: r.uye.soyad }); basligiAyarla();
    if (!acik) { basla(); return; }
    if (esit.kirli) { gonder(); return; }
    if (r.surum !== esit.surum && r.veri && n === degisim && sayfaBos()) {
      S = hazirla(r.veri); esit = { surum: r.surum, kirli: false, temel: JSON.parse(JSON.stringify(S)) }; yerelYaz();
      if (TAB !== 'admin') render();
    }
  }
  function engelle(h) {
    acik = false; closeSheet(); clearTimeout(bekle);
    if (h === 'oturum') { oturum = null; localStorage.removeItem(OTURUM); girisEkrani(mesaj(h)); return; }
    oturum.engel = h; yaz(OTURUM, oturum); engelEkrani(h);
  }

  // ---------- açılış ----------
  // giriş ekranlarının canlı arka planı: önce resim, sonra sessiz döngü videosu (az hareket ya da veri tasarrufu isteyene yalnız resim)
  function zemin(var_) {
    let z = $('#gzemin');
    if (!var_) { z?.remove(); return; }
    if (z) return;
    z = document.createElement('div'); z.id = 'gzemin'; z.setAttribute('aria-hidden', 'true');
    const sade = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
    z.innerHTML = '<img src="giris.jpg" alt="">' + (sade ? '' : '<video autoplay loop muted playsinline poster="giris.jpg"><source src="giris.webm" type="video/webm"><source src="giris.mp4" type="video/mp4"></video>');
    const v = z.querySelector('video'); if (v) { v.muted = true; v.addEventListener('playing', () => v.classList.add('hazir'), { once: true }); }
    document.body.prepend(z);
  }
  function kilit(var_) { document.body.classList.toggle('kilitli', var_); zemin(var_); if (var_) window.scrollTo(0, 0); }
  function basligiAyarla() { $('#btnYonetici').hidden = !oturum?.uye.yonetici; }
  function basla() {
    S = hazirla(oku(veriAnahtari())); esit = oku(esitAnahtari()) || { surum: 0, kirli: true, temel: null };
    acik = true; kilit(false); basligiAyarla(); yerelYaz(); go('today'); scheduleReminder(); gonder(); setTimeout(INDIR.basla, 3000);
  }
  function acilis() {
    const kod = /^#kurulum=([\w-]+)$/.exec(location.hash), davet = /^#davet=(\w+)$/.exec(location.hash);
    if (davet) { davetEkrani(davet[1]); return; }
    if (kod && !oturum) { kurulumEkrani(kod[1]); return; }
    if (!oturum) { girisEkrani(); return; }
    const h = oturum.engel || (oturum.uye.bitis && oturum.uye.bitis < todayKey() ? 'suresi_doldu' : null);
    if (h) { engelEkrani(h); yenile(true); return; }
    if (!localStorage.getItem(veriAnahtari())) { icerikGetir(); return; }
    basla(); yenile(true);
  }
  // bu telefonda ilk giriş: üyenin kaydını sunucudan getir
  async function icerikGetir() {
    kilit(true); $('#view').innerHTML = kapak + '<div class="gkart"><p class="muted" role="status">Programın yükleniyor…</p></div>';
    const r = await cagir('fp_oku', { p_oturum: oturum.anahtar });
    if (r.hata) {
      if (r.hata !== 'ag') { engelle(r.hata); return; }
      $('#view').innerHTML = `${kapak}<div class="gkart"><h2>Programın yüklenemedi</h2><p class="muted">${mesaj('ag')}</p><button class="btn block primary" data-act="utekrar">Tekrar dene</button></div>`; return;
    }
    oturum.uye = r.uye; yaz(OTURUM, oturum);
    const eski = oku(ESKI); hesapta = r;
    if (eski && (eski.weeks || eski.program)) {
      const gun = Object.values(eski.log || {}).filter(l => l && l.status).length;
      $('#view').innerHTML = `${kapak}<div class="gkart"><h2>Bu telefonda eski bir program var</h2>
        <p class="muted">${gun ? `İçinde ${gun} günlük kayıt da var. ` : ''}${esc(oturum.uye.ad)} ${esc(oturum.uye.soyad)} hesabında ${r.veri ? 'şu anki program yerine bu kullanılsın mı?' : 'bu program kullanılsın mı?'}</p>
        <button class="btn block primary" data-act="ueski" data-v="1">Evet, bu telefondakini kullan</button>
        <button class="btn block" style="margin-top:10px" data-act="ueski" data-v="">Hayır, ${r.veri ? 'hesabımdakini kullan' : 'hazır programla başla'}</button></div>`; return;
    }
    hesaptakiyleBasla();
  }
  let hesapta = null; // giriş anında sunucudaki kayıt
  function hesaptakiyleBasla() {
    if (!hesapta.veri) { ilkKayit(defaultState()); return; }
    S = hazirla(hesapta.veri); esit = { surum: hesapta.surum, kirli: false, temel: JSON.parse(JSON.stringify(S)) }; yerelYaz(); basla();
  }
  function ilkKayit(d) { S = hazirla(d); esit = { surum: hesapta.surum, kirli: true, temel: null }; yerelYaz(); basla(); }
  function girdi(r) {
    oturum = { anahtar: r.oturum, uye: r.uye }; yaz(OTURUM, oturum); yaz(SONAD, { ad: r.uye.ad, soyad: r.uye.soyad });
    navigator.storage?.persist?.().catch(() => {}); // giriş kalıcı olsun: telefon yer açarken silmesin
    acilis();
  }

  // ---------- giriş ekranları ----------
  const alan = (id, etiket, ek = '') => `<label class="f" for="${id}">${etiket}<input id="${id}" ${ek}></label>`;
  const sifreAlani = (id, etiket, ek) => `<div class="f2w"><label class="f" for="${id}">${etiket}<input id="${id}" type="password" maxlength="64" ${ek}></label><button type="button" class="goster" data-act="ugoster" data-id="${id}" aria-pressed="false">Göster</button></div>`;
  const kapak = '<div class="gkapak"><i><svg viewBox="0 0 24 24"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg></i><b>FitPlan</b><span>Programın, takibin ve 3D hareketlerin tek yerde</span></div>';
  function form(html, gonderince) {
    kilit(true); $('#view').innerHTML = html;
    $('#gform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#gform [type=submit]'), h = $('#ghata'), yazi = d.textContent;
      h.textContent = ''; d.disabled = true; d.textContent = 'Bekle…';
      const hata = await gonderince();
      if (hata && $('#ghata')) { d.disabled = false; d.textContent = yazi; $('#ghata').textContent = hata; }
    });
  }
  // tarayıcının şifre kaydı tek bir kullanıcı adı ister: gizli gKul alanı "Ad Soyad" taşır, dolunca iki kutuya bölünür
  function girisEkrani(not = '') {
    const son = oku(SONAD) || {};
    form(`${kapak}<form class="gkart" id="gform"><h2>Giriş yap</h2>
      <input class="gkul" id="gKul" name="username" autocomplete="username" tabindex="-1" aria-hidden="true" value="${esc([son.ad, son.soyad].filter(Boolean).join(' '))}">
      <div class="grid2">${alan('gAd', 'Ad', `autocomplete="given-name" autocapitalize="words" required maxlength="40" value="${esc(son.ad || '')}"`)}${alan('gSoyad', 'Soyad', `autocomplete="family-name" autocapitalize="words" required maxlength="40" value="${esc(son.soyad || '')}"`)}</div>
      ${sifreAlani('gSifre', 'Şifre', 'autocomplete="current-password" required')}
      <p class="ghata" id="ghata" role="alert">${esc(not)}</p>
      <button class="btn block primary" type="submit">Giriş yap</button>
      <p class="muted small" style="margin:14px 0 0;text-align:center">Girişin bu telefonda hatırlanır, çıkış yapmadıkça şifre tekrar sorulmaz.</p>
      <p class="muted small" style="margin:8px 0 0;text-align:center">Üyeliğin yoksa ya da şifreni unuttuysan yöneticine haber ver.</p></form>`, async () => {
      const r = await cagir('fp_giris', { p_ad: $('#gAd').value, p_soyad: $('#gSoyad').value, p_sifre: $('#gSifre').value });
      if (r.hata) return mesaj(r.hata);
      girdi(r);
    });
    const kul = $('#gKul'), esle = () => { kul.value = `${$('#gAd').value.trim()} ${$('#gSoyad').value.trim()}`.trim(); };
    $('#gAd').addEventListener('input', esle); $('#gSoyad').addEventListener('input', esle);
    kul.addEventListener('input', () => { const p = kul.value.trim().split(/\s+/); if (p.length > 1) { $('#gSoyad').value = p.pop(); $('#gAd').value = p.join(' '); } });
  }
  function kurulumEkrani(kod) {
    form(`${kapak}<form class="gkart" id="gform"><h2>Yönetici hesabını oluştur</h2>
      <p class="muted small" style="margin-top:0">Üyeleri bu hesapla yöneteceksin. Şifreni unutmayacağın bir yere yaz.</p>
      <div class="grid2">${alan('gAd', 'Ad', 'autocomplete="given-name" autocapitalize="words" required maxlength="40"')}${alan('gSoyad', 'Soyad', 'autocomplete="family-name" autocapitalize="words" required maxlength="40"')}</div>
      ${sifreAlani('gSifre', 'Şifre (en az 8 karakter)', 'autocomplete="new-password" required minlength="8"')}
      ${sifreAlani('gSifre2', 'Şifre tekrar', 'autocomplete="new-password" required')}
      <p class="ghata" id="ghata" role="alert"></p>
      <button class="btn block primary" type="submit">Hesabı oluştur</button></form>`, async () => {
      if ($('#gSifre').value !== $('#gSifre2').value) return 'İki şifre aynı değil.';
      const r = await cagir('fp_ilk_kurulum', { p_kod: kod, p_ad: $('#gAd').value, p_soyad: $('#gSoyad').value, p_sifre: $('#gSifre').value });
      if (r.hata) return mesaj(r.hata);
      adresiTemizle(); girdi(r);
    });
  }
  const adresiTemizle = () => history.replaceState(null, '', location.pathname);
  // üyeye özel bağlantı: üye şifresini kendisi belirler ve doğrudan girer
  async function davetEkrani(kod) {
    if (acik && esit.kirli) await gonder();
    acik = false; clearTimeout(bekle); closeSheet(); kilit(true);
    const kal = oturum ? '<button type="button" class="btn block ghost" style="margin-top:8px" data-act="udavetsiz">Vazgeç, hesabımda kal</button>' : '<button type="button" class="btn block ghost" style="margin-top:8px" data-act="udavetsiz">Şifremi biliyorum, giriş yap</button>';
    $('#view').innerHTML = `${kapak}<div class="gkart"><p class="muted" role="status">Davetin açılıyor…</p></div>`;
    const r = await cagir('fp_davet_bak', { p_kod: kod });
    if (r.hata) { $('#view').innerHTML = `${kapak}<div class="gkart"><h2>Bağlantı açılamadı</h2><p class="muted">${mesaj(r.hata)}</p>${r.hata === 'ag' ? '<button class="btn block primary" data-act="udavet">Tekrar dene</button>' : ''}${kal}</div>`; return; }
    form(`${kapak}<form class="gkart" id="gform"><h2>Hoş geldin ${esc(r.ad)}</h2>
      <p class="muted" style="margin-top:0">Kendine bir şifre belirle. Sonraki girişlerinde adın, soyadın ve bu şifre yeterli.</p>
      ${oturum ? `<p class="note">Bu telefonda şu an ${esc(oturum.uye.ad)} ${esc(oturum.uye.soyad)} hesabı açık. Devam edersen ${esc(r.ad)} ${esc(r.soyad)} hesabına geçilir.</p>` : ''}
      <input type="text" name="username" autocomplete="username" value="${esc(r.ad)} ${esc(r.soyad)}" hidden>
      ${sifreAlani('gSifre', 'Şifre (en az 6 karakter)', 'autocomplete="new-password" required minlength="6"')}
      <p class="ghata" id="ghata" role="alert"></p>
      <button class="btn block primary" type="submit">Şifremi kaydet ve başla</button>${kal}</form>`, async () => {
      const g = await cagir('fp_davet_kabul', { p_kod: kod, p_sifre: $('#gSifre').value });
      if (g.hata) return mesaj(g.hata);
      sessionStorage.removeItem('cardio'); adresiTemizle(); girdi(g);
    });
  }
  function engelEkrani(h) {
    kilit(true);
    $('#view').innerHTML = `${kapak}<div class="gkart"><h2>${h === 'pasif' ? 'Üyeliğin kapalı' : 'Üyelik süren doldu'}</h2><p class="muted">${mesaj(h).split('. ')[1]} Programın ve kayıtların silinmedi.</p>
      <button class="btn block primary" data-act="utekrar">Tekrar kontrol et</button><button class="btn block ghost" style="margin-top:8px" data-act="ucikis">Çıkış yap</button></div>`;
  }
  async function cikis() {
    if (acik && esit.kirli) await gonder();
    const kaldi = !acik || esit.kirli, o = oturum;
    acik = false; clearTimeout(bekle); closeSheet(); sessionStorage.removeItem('cardio');
    // gönderilmemiş kayıt varsa telefonda kalsın; tekrar girince gönderilir
    if (!kaldi) { localStorage.removeItem(veriAnahtari()); localStorage.removeItem(esitAnahtari()); }
    oturum = null; localStorage.removeItem(OTURUM); S = defaultState(); basligiAyarla();
    girisEkrani(); cagir('fp_cikis', { p_oturum: o.anahtar });
  }

  // ---------- ayarlardaki hesap kartı ----------
  const tarih = k => { const d = fromKey(k); return `${fmtDate(d)} ${d.getFullYear()}`; };
  const durumMetni = () => !esit?.kirli ? 'Kayıtların sunucuda güvende.' : agVar ? 'Kaydediliyor…' : 'İnternet yok. Kayıtların telefonda; bağlanınca gönderilecek.';
  function durumYaz() { const e = $('#esitDurum'); if (e && acik) e.textContent = durumMetni(); }
  const hesapKarti = () => { const u = oturum.uye; return `<section class="card"><h2>Hesabım</h2>
    <div class="row" style="gap:12px;margin-bottom:12px"><span class="bas">${esc(u.ad[0] + u.soyad[0])}</span><div class="grow"><div style="font-weight:800">${esc(u.ad)} ${esc(u.soyad)}</div>
    <div class="muted small">${u.yonetici ? 'Yönetici' : u.bitis ? `Üyelik bitişi: ${tarih(u.bitis)}` : 'Süresiz üyelik'}</div></div></div>
    <p class="muted small" id="esitDurum" role="status" style="margin:0 0 12px">${durumMetni()}</p>
    ${u.yonetici ? '<button class="btn block primary" style="margin-bottom:10px" data-act="upanel">Yönetici paneli</button>' : ''}
    <div class="grid2"><button class="btn" data-act="usifre">Şifremi değiştir</button><button class="btn" data-act="ucikis">Çıkış yap</button></div></section>`; };
  function sifreSayfasi() {
    openSheet(`<div class="grab"></div><h2>Şifremi değiştir</h2><form id="sform">${sifreAlani('sEski', 'Şimdiki şifre', 'autocomplete="current-password" required')}${sifreAlani('sYeni', 'Yeni şifre (en az 6 karakter)', 'autocomplete="new-password" required minlength="6"')}
      <p class="ghata" id="shata" role="alert"></p><div class="grid2"><button type="button" class="btn" data-act="close">Vazgeç</button><button class="btn primary" type="submit">Değiştir</button></div></form>`);
    $('#sform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#sform [type=submit]'); d.disabled = true;
      const r = await cagir('fp_sifre_degistir', { p_oturum: oturum.anahtar, p_eski: $('#sEski').value, p_yeni: $('#sYeni').value });
      if (r.hata) { d.disabled = false; $('#shata').textContent = r.hata === 'yanlis' ? 'Şimdiki şifre yanlış.' : mesaj(r.hata); return; }
      closeSheet(); toast('Şifren değişti');
    });
  }

  // ---------- yönetici paneli ----------
  const WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.1A8 8 0 1 1 8.300 18.900z"/><path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l1-1.600-2.200-1.200-1 .8a5 5 0 0 1-2.300-2.300l.8-1L10.600 7.500z"/></svg>';
  let liste = null, arama = '', suzgec = 'hepsi';
  const kalan = u => u.bitis ? Math.round((fromKey(u.bitis) - fromKey(todayKey())) / 864e5) : null;
  const durum = u => u.yonetici ? ['Yönetici', '#7c2fe0'] : !u.aktif ? ['Kapalı', '#5d5a6b'] : !u.bitis ? ['Süresiz', '#08804f'] : kalan(u) < 0 ? ['Süresi doldu', '#b3261e'] : kalan(u) <= 7 ? [kalan(u) === 0 ? 'Bugün bitiyor' : `${kalan(u)} gün kaldı`, '#b45309'] : ['Aktif', '#08804f'];
  const girebilir = u => u.aktif && (!u.bitis || kalan(u) >= 0);
  const once = z => { if (!z) return 'Henüz giriş yapmadı'; const g = Math.round((fromKey(todayKey()) - fromKey(keyOf(new Date(z)))) / 864e5); return `Son giriş: ${g <= 0 ? 'bugün' : g === 1 ? 'dün' : g < 30 ? g + ' gün önce' : fmtDate(new Date(z))}`; };
  function yoneticiHatasi(h) { if (['oturum', 'pasif', 'suresi_doldu'].includes(h)) { engelle(h); return true; } return false; }
  function panel(v) {
    if (!oturum?.uye.yonetici) { go('today'); return; }
    v.innerHTML = `<div class="sec-title" style="margin-top:4px"><h2>Yönetici paneli</h2><div class="muted small">Üye ekle, süresini ayarla, şifresini yenile.</div></div>
      <button class="btn block primary" style="margin-bottom:14px" data-act="uyeni">+ Yeni üye ekle</button><div id="uozet"></div>
      <input id="uara" placeholder="Üye ara…" aria-label="Üye ara" value="${esc(arama)}" autocomplete="off" style="margin-bottom:10px"><div id="uliste"></div>`;
    $('#uara').addEventListener('input', e => { arama = e.target.value; listeCiz(); });
    listeCiz(); listeGetir();
  }
  async function listeGetir() {
    const r = await cagir('fp_uyeler', { p_oturum: oturum.anahtar });
    if (r.hata) { if (!yoneticiHatasi(r.hata) && $('#uliste')) $('#uliste').innerHTML = `<section class="card"><p style="margin-top:0">${mesaj(r.hata)}</p><button class="btn block" data-act="upanel">Tekrar dene</button></section>`; return; }
    liste = r.uyeler; listeCiz();
  }
  function listeCiz() {
    const y = $('#uliste'); if (!y) return;
    if (!liste) { y.innerHTML = '<p class="muted small" role="status">Üyeler yükleniyor…</p>'; return; }
    const uye = liste.filter(u => !u.yonetici), grup = { hepsi: uye, aktif: uye.filter(girebilir), biten: uye.filter(u => !girebilir(u)) };
    $('#uozet').innerHTML = `<div class="seg">${[['hepsi', 'Hepsi'], ['aktif', 'Aktif'], ['biten', 'Kapalı']].map(([k, t]) => `<button class="${suzgec === k ? 'on' : ''}" aria-pressed="${suzgec === k}" data-act="usuz" data-v="${k}">${t} (${grup[k].length})</button>`).join('')}</div>`;
    const q = arama.toLocaleLowerCase('tr').trim(), g = grup[suzgec].filter(u => `${u.ad} ${u.soyad}`.toLocaleLowerCase('tr').includes(q));
    y.innerHTML = g.length ? `<div class="moves">${g.map(u => { const [t, c] = durum(u); return `<button class="uye" style="--c:${c}" data-act="uduzenle" data-id="${u.id}"><span class="bas">${esc(u.ad[0] + u.soyad[0])}</span>
      <span class="grow"><b>${esc(u.ad)} ${esc(u.soyad)}</b><small>${u.bitis ? `Bitiş: ${tarih(u.bitis)}` : 'Süresiz üyelik'}</small><small>${once(u.son_giris)}</small></span><span class="udurum">${t}</span></button>`; }).join('')}</div>`
      : `<p class="muted small" style="text-align:center;margin:24px 0">${uye.length ? 'Bu aramada üye bulunamadı.' : 'Henüz üye yok. Yukarıdaki düğmeyle ilk üyeni ekle.'}</p>`;
  }
  const sifreUret = () => { const h = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint32Array(8)); return [...b].map(x => h[x % h.length]).join(''); };
  function uyeSayfasi(id) {
    const u = id ? liste.find(x => x.id === id) : null; if (id && !u) return;
    const yon = u?.yonetici;
    openSheet(`<div class="grab"></div><h2>${u ? `${esc(u.ad)} ${esc(u.soyad)}` : 'Yeni üye'}</h2><form id="uform" data-id="${id || ''}" autocomplete="off">
      <div class="grid2">${alan('uAd', 'Ad', `required maxlength="40" autocapitalize="words" autocomplete="off" value="${esc(u?.ad)}"`)}${alan('uSoyad', 'Soyad', `required maxlength="40" autocapitalize="words" autocomplete="off" value="${esc(u?.soyad)}"`)}</div>
      ${yon ? '<p class="note">Bu senin yönetici hesabın. Şifreni Ayarlar bölümünden değiştirebilirsin.</p>' : `
      ${u ? `<button type="button" class="btn block wa" style="margin-bottom:16px" data-act="ubaglanti" data-id="${u.id}">${WA} Giriş bağlantısı gönder</button>` : ''}
      ${alan('uBitis', 'Üyelik bitişi (boşsa süresiz)', `type="date" value="${u?.bitis || ''}"`)}
      <div class="chips" style="margin:-2px 0 14px">${[['1', '+1 ay'], ['3', '+3 ay'], ['6', '+6 ay'], ['12', '+1 yıl'], ['', 'Süresiz']].map(([v, t]) => `<button type="button" class="chip" data-act="usure" data-v="${v}">${t}</button>`).join('')}</div>
      ${u ? `<label class="anahtar"><input type="checkbox" id="uAktif" ${u.aktif ? 'checked' : ''}><span><b>Üyelik açık</b><small>Kapatırsan giremez, programı silinmez.</small></span></label>` : ''}`}
      ${u && !yon ? `<details class="elle"><summary>Şifreyi elle belirle</summary><div class="f2w">${alan('uSifre', 'Yeni şifre (en az 6 karakter)', 'type="text" minlength="6" maxlength="64" autocomplete="off" autocapitalize="none" spellcheck="false"')}<button type="button" class="goster" data-act="uuret">Üret</button></div></details>` : ''}
      ${u ? '' : '<p class="muted small" style="margin-top:0">Ekleyince üyeye özel bir bağlantı oluşur. Üye bağlantıya dokunup şifresini kendisi belirler.</p>'}
      <p class="ghata" id="uhata" role="alert"></p>
      <div class="grid2"><button type="button" class="btn" data-act="close">Vazgeç</button><button class="btn primary" type="submit">${u ? 'Kaydet' : 'Ekle, bağlantı oluştur'}</button></div>
      ${u && !yon ? `<button type="button" class="btn block danger" style="margin-top:18px" data-act="usil" data-id="${u.id}">Üyeyi sil</button>` : ''}</form>`);
    $('#uform').addEventListener('submit', async e => {
      e.preventDefault(); const d = $('#uform [type=submit]'), sifre = $('#uSifre')?.value || ''; d.disabled = true; $('#uhata').textContent = '';
      const r = await cagir('fp_uye_kaydet', { p_oturum: oturum.anahtar, p_id: id || null, p_ad: $('#uAd').value, p_soyad: $('#uSoyad').value, p_sifre: sifre || null, p_bitis: $('#uBitis')?.value || null, p_aktif: $('#uAktif')?.checked ?? true });
      if (r.hata) { if (yoneticiHatasi(r.hata)) return; d.disabled = false; $('#uhata').textContent = mesaj(r.hata); return; }
      if (yon) { oturum.uye = r.uye; yaz(OTURUM, oturum); }
      listeGetir();
      if (!u) await davetGonder(r.uye, true); else if (sifre) sifreSonrasi(r.uye, sifre); else { closeSheet(); toast('Kaydedildi'); }
    });
  }
  // ---------- WhatsApp'tan gönderme ----------
  let bilgi = '';
  const adres = () => location.origin + location.pathname;
  function gonderSayfasi(baslik, ozet, not) {
    openSheet(`<div class="grab"></div><h2>${baslik}</h2>${ozet}<p class="muted small">${not}</p>
      <a class="btn block wa" href="https://wa.me/?text=${encodeURIComponent(bilgi)}" target="_blank" rel="noopener">${WA} WhatsApp'tan gönder</a>
      <button class="btn block" style="margin-top:10px" data-act="ukopya">Mesajı kopyala</button><button class="btn block ghost" style="margin-top:6px" data-act="close">Kapat</button>`);
  }
  const kisi = u => `<div class="ubilgi"><span>Üye</span><b>${esc(u.ad)} ${esc(u.soyad)}</b><span>Bitiş</span><b>${u.bitis ? tarih(u.bitis) : 'Süresiz'}</b>`;
  async function davetGonder(u, yeni) {
    const r = await cagir('fp_davet', { p_oturum: oturum.anahtar, p_id: u.id });
    if (r.hata) { if (yoneticiHatasi(r.hata)) return; closeSheet(); toast(yeni ? 'Üye eklendi ama bağlantı oluşmadı. Üyeye dokunup tekrar dene.' : mesaj(r.hata)); return; }
    bilgi = `Merhaba ${u.ad}, FitPlan ${yeni ? 'üyeliğin hazır' : 'giriş bağlantın'}. Bağlantıya dokun, şifreni belirle ve başla:\n${adres()}#davet=${r.kod}\n\nBağlantı sana özel ve 7 gün geçerli. Sonraki girişlerinde adın, soyadın ve belirlediğin şifre yeterli.${u.bitis ? `\nÜyelik bitişi: ${tarih(u.bitis)}` : ''}`;
    gonderSayfasi(yeni ? 'Üye eklendi' : 'Bağlantı hazır', kisi(u) + '</div>', 'Bağlantı yalnızca bu üye için. 7 gün geçerli ve şifre belirlenince kapanır. Yenisini oluşturursan eskisi geçersiz olur.');
  }
  // elle verilen şifre yalnızca bu anda görünür; sunucuda okunamaz biçimde saklanır
  function sifreSonrasi(u, sifre) {
    bilgi = `Merhaba ${u.ad}, FitPlan giriş bilgilerin:\n${adres()}\nAd: ${u.ad}\nSoyad: ${u.soyad}\nŞifre: ${sifre}`;
    gonderSayfasi('Yeni şifre kaydedildi', `${kisi(u)}<span>Şifre</span><b>${esc(sifre)}</b></div>`, 'Bu ekran kapanınca şifre bir daha gösterilmez, unutulursa yenisini verirsin.');
  }

  // ---------- düğmeler ----------
  async function tikla(a, t) {
    switch (a) {
      case 'ugoster': { const i = $('#' + t.dataset.id), ac = i.type === 'password'; i.type = ac ? 'text' : 'password'; t.textContent = ac ? 'Gizle' : 'Göster'; t.setAttribute('aria-pressed', ac); break; }
      case 'utekrar': { t.disabled = true; t.textContent = 'Bekle…'; if (!oturum.engel) { icerikGetir(); break; } const h = await yenile(true); if (h === 'ag') { t.disabled = false; t.textContent = 'Tekrar kontrol et'; toast('Sunucuya ulaşılamadı'); } break; }
      case 'ueski': { const eski = oku(ESKI); if (t.dataset.v) { ilkKayit(eski); localStorage.setItem('fitplan.eski-yedek', JSON.stringify(eski)); localStorage.removeItem(ESKI); toast('Eski programın aktarıldı'); } else hesaptakiyleBasla(); break; }
      case 'ucikis': t.disabled = true; cikis(); break;
      case 'usifre': sifreSayfasi(); break;
      case 'upanel': closeSheet(); go('admin'); break;
      case 'uyeni': uyeSayfasi(); break;
      case 'uduzenle': uyeSayfasi(t.dataset.id); break;
      case 'usuz': suzgec = t.dataset.v; listeCiz(); break;
      case 'uuret': $('#uSifre').value = sifreUret(); break;
      case 'usure': {
        if (!t.dataset.v) { $('#uBitis').value = ''; break; }
        const b = $('#uBitis').value, d = fromKey(b && b > todayKey() ? b : todayKey()), gun = d.getDate();
        d.setMonth(d.getMonth() + +t.dataset.v); if (d.getDate() !== gun) d.setDate(0); // 31 Ocak + 1 ay = 28 Şubat
        $('#uBitis').value = keyOf(d); break;
      }
      case 'usil': {
        const u = liste.find(x => x.id === t.dataset.id);
        if (!confirm(`${u.ad} ${u.soyad} silinsin mi? Programı ve bütün kayıtları da silinir, geri alınamaz.`)) break;
        t.disabled = true; const r = await cagir('fp_uye_sil', { p_oturum: oturum.anahtar, p_id: u.id });
        if (r.hata) { if (!yoneticiHatasi(r.hata)) { t.disabled = false; $('#uhata').textContent = mesaj(r.hata); } break; }
        closeSheet(); toast('Üye silindi'); listeGetir(); break;
      }
      case 'ubaglanti': { t.disabled = true; await davetGonder(liste.find(x => x.id === t.dataset.id)); break; }
      case 'ukopya': try { await navigator.clipboard.writeText(bilgi); toast('Mesaj kopyalandı'); } catch (e) { toast('Kopyalanamadı'); } break;
      case 'udavet': acilis(); break;
      case 'udavetsiz': adresiTemizle(); acilis(); break;
    }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); else if (acik && esit.kirli) { clearTimeout(bekle); gonder(); } });
  window.addEventListener('online', () => yenile(true));
  window.addEventListener('hashchange', () => { if (!acik || location.hash.startsWith('#davet=')) acilis(); });
  return { acilis, degisti, tikla, panel, hesapKarti, acikMi: () => acik };
})();
UYE.acilis();
