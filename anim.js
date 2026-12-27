'use strict';
/* FitPlan hareket kütüphanesi.
   Görseller: kullanıcının kendi program posterinden (img/ klasörü).
   Her hareket için başlangıç ve bitiş karesi sırayla gösterilir. */

const ANIM = (() => {
  const pic = id => ['img/' + id + '-1.png', 'img/' + id + '-2.png'];
  const D = {};
  const def = (id, o) => { D[id] = { id, img: null, ...o }; };

  def('inclineDB', { img: pic('inclineDB'), name: 'Eğimli Dambıl Press', muscles: 'Üst göğüs, ön omuz, arka kol',
    steps: ['Bankı 30–45° eğime ayarla, sırtını ve kalçanı tam yasla, ayaklar yerde.', 'Dambılları göğüs hizasında tut; dirsekler gövdeden yaklaşık 45° açıda.', 'Nefes vererek dambılları yukarı it; tepede kollar neredeyse düz.', 'Nefes alarak 2–3 saniyede kontrollü şekilde göğüs hizasına indir.'],
    tips: ['Belini banktan kaldırma.', 'Dirsekleri tam yana (90°) açma; omzu zorlar.'] });
  def('machineChest', { img: pic('machineChest'), name: 'Makinede Göğüs Press', muscles: 'Orta göğüs, ön omuz, arka kol',
    steps: ['Koltuğu, tutamaçlar göğsünün orta hizasına gelecek şekilde ayarla.', 'Sırtını pede tam yasla, tutamaçları kavra.', 'Nefes vererek tutamaçları ileri it; kolları tam kilitlemeden dur.', 'Nefes alarak yavaşça geri gel, göğüste esneme hisset.'],
    tips: ['Omuzlarını kulaklarına doğru kaldırma.', 'Sırtını pedden ayırma.'] });
  def('declinePress', { img: pic('declinePress'), name: 'Makinede Alt Göğüs (Decline) Press', muscles: 'Alt göğüs, arka kol',
    steps: ['Makineye otur, tutamaçlar göğsünün alt hizasında olsun.', 'Sırtını pede yasla, tutamaçları kavra.', 'Nefes vererek tutamaçları ileri ve hafif aşağı doğru it.', 'Kontrollü şekilde başlangıca dön.'],
    tips: ['Hareket aşağı doğru bir yay çizer.', 'Ağırlığı düşürmeden yavaş indir.'] });
  def('pecDeck', { img: pic('pecDeck'), name: 'Makinede Göğüs Fly (Pec Deck)', muscles: 'Göğüs (iç kısım), ön omuz',
    steps: ['Koltuğu, kolların omuz hizasında olacak şekilde ayarla.', 'Ön kollarını pedlere yasla ya da tutamaçları kavra; sırtın pedde.', 'Nefes vererek kolları önde birleştir, göğsünü sık.', 'Nefes alarak yavaşça aç, göğüste esneme hissedince dur.'],
    tips: ['Kolları çok geriye açıp omzu zorlama.', 'Gücü kollardan değil göğüsten ver.'] });
  def('overheadPress', { name: 'Ayakta Bar ile Overhead Press', muscles: 'Ön ve yan omuz, arka kol',
    steps: ['Barı omuz genişliğinden biraz geniş tut, köprücük kemiğinin hizasına al.', 'Ayaklar kalça genişliğinde; karnını ve kalçanı sık, dik dur.', 'Nefes vererek barı yüzünün önünden dümdüz yukarı it.', 'Bar başını geçince kollarını uzat; bar başının tam üstünde dursun.', 'Nefes alarak kontrollü şekilde omuz hizasına indir.'],
    tips: ['Belini geriye bükerek itme; ağırlık fazlaysa azalt.', 'Bar yükselirken çeneni hafif geri çek, yüzüne çarpmasın.', 'Dizlerinden yaylanma, hareket omuzdan gelsin.'] });
  def('machineShoulder', { name: 'Makinede Omuz Press', muscles: 'Ön ve yan omuz, arka kol',
    steps: ['Koltuğu, tutamaçlar omuz hizana gelecek şekilde ayarla.', 'Sırtını pede tam yasla, tutamaçları kavra.', 'Nefes vererek tutamaçları yukarı it; dirsekleri tam kilitleme.', 'Nefes alarak yavaşça omuz hizasına indir.'],
    tips: ['Belini pedden ayırma.', 'Omuzlarını kulaklarına doğru kaldırma.', 'Ağırlıkları alta çarptırma.'] });
  def('lateralRaise', { img: pic('lateralRaise'), name: 'Dambıl ile Yana Açış', muscles: 'Yan omuz',
    steps: ['Ayakta, ayaklar omuz genişliğinde; dambıllar yanlarda.', 'Dirsekler hafif bükük, kolları yana doğru kaldır.', 'Omuz hizasına gelince dur.', '2–3 saniyede yavaşça indir.'],
    tips: ['Gövdeyi sallayarak ivme alma; hafif ağırlık yeterli.', 'Omuzlarını kulağa doğru silkme.'] });
  def('uprightRow', { img: pic('uprightRow'), name: 'EZ Bar ile Dik Çekiş', muscles: 'Yan ve ön omuz, trapez',
    steps: ['Barı omuz genişliğinden biraz dar tut, kollar aşağıda.', 'Dirsekleri yana ve yukarı kaldırarak barı göğüs hizasına çek.', 'Dirsekler her zaman ellerden yukarıda olsun.', 'Kontrollü şekilde indir.'],
    tips: ['Barı vücuda yakın tut.', 'Omuzda ağrı olursa çekişi göğüs hizasında bitir.'] });
  def('facePull', { img: pic('facePull'), name: 'Face Pull (Halatla Yüze Çekiş)', muscles: 'Arka omuz, üst sırt',
    steps: ['Kablo makarasını baş hizasına ayarla, halat ucunu tak.', 'Halatı avuçlar içe bakacak şekilde tut, bir adım geri çekil.', 'Dirsekleri yukarıda tutarak halatı yüzüne doğru çek, elleri kulak yanına ayır.', 'Kürek kemiklerini sık, sonra yavaşça kolları uzat.'],
    tips: ['Belinden geriye yaslanma.', 'Dirsekler omuz hizasının altına düşmesin.'] });
  def('deadlift', { img: pic('deadlift'), name: 'Deadlift', muscles: 'Bel, kalça, arka bacak, sırt',
    steps: ['Bar ayak ortasının üstünde, ayaklar kalça genişliğinde.', 'Kalçayı geriye it, dizleri bük, barı omuz genişliğinde kavra. Sırt düz, göğüs önde.', 'Ayaklarla yeri iterek barı bacaklarına yakın kaldır.', 'Tepede dik dur, sonra kalçayı geriye iterek aynı yoldan indir.'],
    tips: ['Sırtını asla kamburlaştırma; en önemli kural bu.', 'İlk haftalarda sadece barla ya da çok hafif çalış.'] });
  def('seatedRow', { img: pic('seatedRow'), name: 'Geniş Tutuş Oturarak Kablo Çekiş', muscles: 'Orta sırt, kanatlar, arka omuz',
    steps: ['Oturup ayaklarını platforma koy, dizler hafif bükük.', 'Tutamacı kavra; sırt dik, göğüs önde.', 'Dirsekleri geriye çekerek tutamacı karnına getir, kürek kemiklerini sık.', 'Kolları kontrollü uzat.'],
    tips: ['Gövdeyle geriye sallanarak çekme.', 'Omuzları aşağıda tut.'] });
  def('latPulldown', { img: pic('latPulldown'), name: 'Geniş Tutuş Lat Pulldown', muscles: 'Kanat kasları (lat), pazı',
    steps: ['Diz pedini, bacakların sıkıca altında kalacak şekilde ayarla.', 'Barı omuz genişliğinden geniş kavra, kollar yukarıda düz.', 'Göğsünü hafif öne çıkar, dirsekleri aşağı çekerek barı göğsün üstüne indir.', 'Kontrollü şekilde kolları yukarı bırak.'],
    tips: ['Barı ensenin arkasına çekme.', 'Geriye fazla yaslanıp sallanma.'] });
  def('straightArm', { img: pic('straightArm'), name: 'Düz Kol Kablo Pulldown', muscles: 'Kanat kasları (lat)',
    steps: ['Makarayı en üste ayarla, düz bar ya da halat tak.', 'Bir adım geri çekil, kollar önde neredeyse düz.', 'Kolları bükmeden barı kalçana doğru aşağı it.', 'Yavaşça göz hizasına geri bırak.'],
    tips: ['Dirsekleri bükerek triceps hareketine çevirme.', 'Sırtın düz kalsın.'] });
  def('altCurl', { img: pic('altCurl'), name: 'Dönüşümlü Dambıl Biceps Curl', muscles: 'Pazı (biceps)',
    steps: ['Ayakta dur, dambıllar yanlarda.', 'Dirseği gövdeye yapışık tutarak bir kolu omza doğru kaldır.', 'Tepede pazıyı sık, yavaşça indir.', 'Sonra diğer kolla tekrarla.'],
    tips: ['Gövdeni sallama.', 'İnerken de kontrolü bırakma.'] });
  def('cableCurl', { img: pic('cableCurl'), name: 'Kablo Biceps Curl', muscles: 'Pazı (biceps)',
    steps: ['Makarayı en alta ayarla, düz bar tak, makaraya dönük dur.', 'Barı avuçlar yukarı bakacak şekilde kavra.', 'Dirsekleri sabit tutarak barı göğsüne doğru kaldır.', 'Yavaşça indir.'],
    tips: ['Belinden geriye yaslanma.', 'Bileklerini bükme.'] });
  def('bayesian', { img: pic('bayesian'), name: 'Tek Kol Bayesian Kablo Curl', muscles: 'Pazı (biceps), uzun baş',
    steps: ['Makarayı alta ayarla, tek tutamaç tak; makaraya sırtını dön.', 'Tutamacı tutup bir adım öne çık; kol vücudunun biraz arkasında gergin kalsın.', 'Dirseği sabit tutarak eli omza doğru kaldır.', 'Yavaşça aç, sonra diğer kola geç.'],
    tips: ['Dirsek öne kaçmasın.', 'Ağırlığı hafif seç.'] });
  def('legExt', { img: pic('legExt'), name: 'Leg Extension (Ön Bacak Açma)', muscles: 'Ön bacak (quadriceps)',
    steps: ['Sırtını pede yasla, dizlerin koltuğun ucuyla aynı hizada olsun.', 'Ayak pedi bileğinin hemen üstüne gelsin, yan tutamaçları kavra.', 'Bacaklarını düzleşene kadar kaldır, tepede 1 saniye sık.', 'Yavaşça indir.'],
    tips: ['Kalçanı koltuktan kaldırma.', 'Tekmeleme yapma, kontrollü kaldır.'] });
  def('hackSquat', { img: pic('hackSquat'), name: 'Hack Squat', muscles: 'Ön bacak, kalça',
    steps: ['Sırtını pede, omuzlarını omuz pedlerinin altına yerleştir.', 'Ayakları platformda omuz genişliğinde tut.', 'Dizleri bükerek uyluklar yere paralel olana kadar in.', 'Topuklardan iterek yukarı çık.'],
    tips: ['Dizler içe kapanmasın.', 'Topukların platformdan kalkmasın.'] });
  def('legPress', { img: pic('legPress'), name: 'Yatay Leg Press', muscles: 'Ön bacak, kalça, arka bacak',
    steps: ['Sırtını ve kalçanı pede tam yasla.', 'Ayaklarını platforma omuz genişliğinde koy.', 'Dizleri yaklaşık 90° bükülene kadar kontrollü bük.', 'Topuklardan iterek bacakları uzat.'],
    tips: ['Altta kalçan pedden kalkmasın.', 'Dizleri tam kilitleme.'] });
  def('calfRaise', { img: pic('calfRaise'), name: 'Makinede Baldır Kaldırma', muscles: 'Baldır',
    steps: ['Omuzlarını pedlerin altına yerleştir, ayak uçlarını basamağa koy.', 'Topukları aşağı bırakıp baldırını esnet.', 'Parmak uçlarında olabildiğince yükseğe kalk, 1 saniye sık.', 'Yavaşça indir.'],
    tips: ['Dizlerini bükerek ittirme.', 'Hareketi yavaş ve tam aralıkta yap.'] });
  def('pushdown', { img: pic('pushdown'), name: 'Triceps Pushdown', muscles: 'Arka kol (triceps)',
    steps: ['Makarayı en üste ayarla, kısa bar ya da halat tak.', 'Dirsekleri gövdenin yanına yapıştır.', 'Sadece ön kolu hareket ettirerek tutamacı aşağı it, kolu düzleştir.', 'Dirsekleri oynatmadan yavaşça geri bırak.'],
    tips: ['Dirsekler öne-arkaya gitmesin.', 'Omuzla bastırma.'] });
  def('overheadExt', { img: pic('overheadExt'), name: 'Kablo ile Baş Üstü Triceps Uzatma', muscles: 'Arka kol (triceps), uzun baş',
    steps: ['Makaraya sırtını dön, halatı ensenin arkasında tut.', 'Bir adım öne çık, hafif öne eğil.', 'Dirsekleri baş yanında sabit tutarak kolları yukarı-öne düzleştir.', 'Yavaşça ensenin arkasına geri bırak.'],
    tips: ['Dirsekler yana açılmasın.', 'Karnını sıkı tut.'] });
  def('dips', { img: pic('dips'), name: 'Paralel Barda Dips', muscles: 'Arka kol, alt göğüs, ön omuz',
    steps: ['Paralel barları kavra, kollarını düzleştirerek kendini kaldır.', 'Gövdeyi dik tut.', 'Dirsekleri geriye bükerek omuzlar dirsek hizasına gelene kadar in.', 'Avuçlardan iterek tekrar yukarı çık.'],
    tips: ['Çok derine inip omzu zorlama.', 'Zor gelirse destekli dips makinesini kullan.'] });
  def('cardio', { img: ['img/cardio-1.png'], name: 'Kardiyo (Koşu Bandı / Yürüyüş)', muscles: 'Kalp-damar, bacaklar',
    steps: ['İlk 5 dakika yavaş tempoda yürüyerek ısın.', 'Hızı, konuşabildiğin ama şarkı söyleyemeyeceğin tempoya çıkar.', 'Eğim ekleyerek yürümek eklemlere daha dosttur.', 'Son 5 dakika tempoyu düşürerek soğu.'],
    tips: ['Bant tutamaçlarına asılarak yürüme.', 'Bisiklet ya da eliptik de olur.'] });

  // kütüphane bilgileri: kas grubu ve programda saklanan (İngilizce) ad
  const META = {
    inclineDB: ['Göğüs', 'Incline Dumbbell Press'], machineChest: ['Göğüs', 'Machine Chest Press'], declinePress: ['Göğüs', 'Machine Decline Chest Press'],
    pecDeck: ['Göğüs', 'Machine Fly (Pec Deck)'], overheadPress: ['Omuz', 'Standing Barbell Overhead Press'], machineShoulder: ['Omuz', 'Machine Shoulder Press'], lateralRaise: ['Omuz', 'Dumbbell Lateral Raise'], uprightRow: ['Omuz', 'EZ Bar Upright Row'],
    facePull: ['Omuz', 'Face Pull'], deadlift: ['Sırt', 'Deadlift'], seatedRow: ['Sırt', 'Wide Grip Seated Cable Row'], latPulldown: ['Sırt', 'Wide Grip Lat Pulldown'],
    straightArm: ['Sırt', 'Straight Arm Cable Pulldown'], altCurl: ['Biceps', 'Alternating Dumbbell Biceps Curl'], cableCurl: ['Biceps', 'Cable Biceps Curl'],
    bayesian: ['Biceps', 'Single Arm Bayesian Cable Curl'], legExt: ['Bacak', 'Leg Extension'], hackSquat: ['Bacak', 'Hack Squat'], legPress: ['Bacak', 'Horizontal Leg Press'],
    calfRaise: ['Bacak', 'Machine Calf Raise'], pushdown: ['Triceps', 'Triceps Pushdown'], overheadExt: ['Triceps', 'Overhead Cable Triceps Extension'],
    dips: ['Triceps', 'Dips (Parallel Bar)'], cardio: ['Kardiyo', 'Kardiyo'],
  };
  for (const [id, [group, en]] of Object.entries(META)) Object.assign(D[id], { group, en, color: true });
  // 3D döngü videoları (Blender'da üretildi): video/<id>.mp4 ve .webm
  const VIDEO = ['machineChest', 'inclineDB', 'declinePress', 'pecDeck', 'overheadPress', 'machineShoulder', 'lateralRaise', 'uprightRow', 'facePull', 'deadlift', 'seatedRow', 'latPulldown', 'straightArm', 'altCurl', 'cableCurl', 'bayesian', 'legExt', 'hackSquat', 'legPress', 'calfRaise', 'pushdown', 'overheadExt', 'dips', 'cardio'];
  for (const id of VIDEO) if (D[id]) D[id].video = 'video/' + id;

  // ek kütüphane (Everkinetic çizimleri, CC BY-SA 4.0) — library.js içinde LIB_EXTRA tanımlıysa eklenir
  const EK = 'https://raw.githubusercontent.com/everkinetic/data/main/';
  for (const x of (typeof LIB_EXTRA !== 'undefined' ? LIB_EXTRA : [])) {
    const img = x.svg === false && x.web ? [EK + 'src/images-web/' + x.web + '-1.png', EK + 'src/images-web/' + x.web + '-2.png'] : [EK + 'dist/svg/' + x.ek + '-relaxation.svg', EK + 'dist/svg/' + x.ek + '-tension.svg'];
    D['ek' + x.ek] = { id: 'ek' + x.ek, img, name: x.tr, en: x.en, group: x.group, muscles: x.muscles, steps: x.steps, tips: x.tips, video: 'video/ek' + x.ek };
  }
  // FitPlan'ın kendi yeni hareketleri — yeni_liste.js
  for (const x of (typeof LIB_YENI !== 'undefined' ? LIB_YENI : [])) D[x.id] = { ...x, img: null, video: 'video/' + x.id };
  const GROUPS = ['Göğüs', 'Omuz', 'Sırt', 'Biceps', 'Triceps', 'Bacak', 'Karın', 'Kardiyo'];

  const MATCH = [
    ['machine shoulder press', 'machineShoulder'], ['makinede omuz press', 'machineShoulder'], ['overhead press', 'overheadPress'], ['military press', 'overheadPress'],
    ['incline dumbbell press', 'inclineDB'], ['decline', 'declinePress'], ['machine chest press', 'machineChest'],
    ['pec deck', 'pecDeck'], ['machine fly', 'pecDeck'], ['lateral raise', 'lateralRaise'], ['upright row', 'uprightRow'], ['face pull', 'facePull'],
    ['deadlift', 'deadlift'], ['seated cable row', 'seatedRow'], ['lat pulldown', 'latPulldown'], ['straight arm', 'straightArm'],
    ['alternating dumbbell', 'altCurl'], ['dumbbell biceps curl', 'altCurl'], ['bayesian', 'bayesian'], ['cable biceps curl', 'cableCurl'], ['cable curl', 'cableCurl'],
    ['leg extension', 'legExt'], ['hack squat', 'hackSquat'], ['leg press', 'legPress'], ['calf raise', 'calfRaise'],
    ['pushdown', 'pushdown'], ['overhead', 'overheadExt'], ['dips', 'dips'], ['dip', 'dips'], ['kardiyo', 'cardio'],
  ];
  const norm = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').trim();
  function find(name) {
    const n = norm(name);
    for (const d of Object.values(D)) if (norm(d.en) === n || norm(d.name) === n) return d;
    for (const [k, id] of MATCH) if (n.includes(k)) return D[id];
    return null;
  }
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>';
  const SURUM = '?v=6';                                                        // videolar yenilenince artır
  // iPhone/Safari mp4'ü, diğerleri daha küçük olan webm'i kullanır; internetsiz kullanım için de yalnızca bu tür iner
  const MP4 = /^Apple/.test(navigator.vendor || '') || !document.createElement('video').canPlayType('video/webm');
  const BICIM = MP4 ? ['mp4', 'webm'] : ['webm', 'mp4'];
  const kapak = d => d.video + '.jpg' + SURUM;
  const medya = () => Object.values(D).flatMap(d => d.video ? [kucuk(d, 1), kucuk(d, 2), kapak(d), `${d.video}.${BICIM[0]}${SURUM}`] : d.img || []);
  const kucuk = (d, n) => d.video.replace('video/', 'video/k/') + '-' + n + '.jpg' + SURUM;
  // küçük resim: bitiş karesi; "live" ise üzerine gelince/dokununca iki kare sırayla oynar
  const thumb = (d, live) => d && d.video
    ? `<img src="${kucuk(d, 1)}" alt="" loading="lazy">${live ? `<img src="${kucuk(d, 2)}" alt="" loading="lazy" class="f2">` : ''}`
    : d && d.img
    ? (live && d.img.length > 1 ? `<img src="${d.img[0]}" alt="" loading="lazy"><img src="${d.img[1]}" alt="" loading="lazy" class="f2">` : `<img src="${d.img[d.img.length - 1]}" alt="" loading="lazy">`)
    : `<span class="noimg">${ICON}</span>`;
  const CREDIT = 'Bazı hareketlerin listesi: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a> (Greg Priday), <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.tr" target="_blank" rel="noopener">CC BY-SA 4.0</a>';
  // büyük sahne: başlangıç ve bitiş kareleri üst üste, CSS ile sırayla görünür
  const anim = d => d && (d.video || (d.img && d.img.length > 1));
  const stage = d => d.video
    ? `<video class="vid" autoplay loop muted playsinline preload="auto" poster="${kapak(d)}">${BICIM.map(b => `<source src="${d.video}.${b}${SURUM}" type="video/${b}">`).join('')}</video><div class="phase"><span class="p3">3D animasyon</span></div>${d.group === 'Kardiyo' ? '' : '<div class="kasl"><span><i class="k1"></i>Çalışan kas</span><span><i class="k2"></i>Yardımcı</span></div>'}`
    : anim(d)
    ? `<div class="frames"><img src="${d.img[0]}" alt="${d.name}: başlangıç pozisyonu"><img src="${d.img[1]}" alt="${d.name}: bitiş pozisyonu" class="f2"></div><div class="phase"><span class="p1">Başlangıç</span><span class="p2">Bitiş</span></div>`
    : d.img ? `<div class="frames"><img src="${d.img[0]}" alt="${d.name}"></div>`
    : `<div class="noimg big">${ICON}<div>Bu hareket için görsel yok</div></div>`;
  return { D, MP4, medya, kapak, find, thumb, stage, anim, GROUPS, CREDIT, list: () => Object.values(D) };
})();
