# FitPlan – Telefona kurulum

FitPlan bir **PWA** (yüklenebilir web uygulaması). Chrome'da açılır, "Ana ekrana ekle" ile telefonda normal bir uygulama gibi simge olarak durur, internet olmadan da açılır.

## 1. İnternete koy (ücretsiz, 2 dakika)

Telefonun uygulamayı açabilmesi için dosyaların bir HTTPS adreste olması gerekir.

**En kolayı – Netlify Drop**
1. Bilgisayarda https://app.netlify.com/drop adresine git (ücretsiz hesap aç).
2. `fitness-app` klasörünü sayfaya sürükle-bırak.
3. Sana `https://xxxx.netlify.app` gibi bir adres verir. Bu adres senin uygulaman.

(Alternatif: GitHub Pages – klasörü bir depoya yükleyip Settings → Pages'i aç.)

## 2. Telefona yükle

**Android (önerilen):** Chrome'da adresi aç → sağ üst ⋮ → **Ana ekrana ekle / Uygulamayı yükle**.
**iPhone:** Safari'de aç → Paylaş → **Ana Ekrana Ekle**. (Bildirimler iOS 16.4+ ve ana ekrandan açılınca çalışır.)

## 3. İlk ayarlar
1. ⚙ Ayarlar → Profil: yaş, boy, kilo, aktivite, hedef → günlük kalori hedefi otomatik hesaplanır.
2. Hatırlatma saatini seç → **Bildirimlere izin ver**.
3. **Takvim dosyasını indir (.ics)** → açıp Google Takvim / telefon takvimine ekle. Bu, uygulama kapalıyken bile her antrenman günü bildirim almanın en güvenilir yolu.

## Bilinmesi gerekenler
- **Veriler yalnızca o telefonda** saklanır. Ayarlar → *Yedek indir* ile ara ara yedek al.
- **Akıllı saat:** Web uygulamaları Samsung Health / Health Connect / Apple Sağlık'ı okuyamaz.
  - Saatin veya göğüs bandın Bluetooth nabız yayını yapıyorsa (Polar, Garmin "nabız yayını", Coros, birçok Amazfit/Huawei modeli) Android Chrome'da *Bugün → Nabız cihazı bağla* ile canlı nabız ve kalori alınır.
  - Diğer durumlarda saatin gösterdiği kaloriyi *Saatten (kcal)* alanına yazman yeterli.
  - Health Connect'ten otomatik veri çekmek istenirse uygulama ileride Android uygulamasına (APK) dönüştürülebilir.
- Uygulama içi bildirimler, uygulama arka planda açıkken çalışır; kapalıyken hatırlatmayı takvim (.ics) yapar.
