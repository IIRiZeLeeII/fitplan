'use strict';
/* FitPlan hareket kütüphanesi.
   Çizimler: Everkinetic (Greg Priday, everkinetic.com), github.com/everkinetic/data, CC BY-SA 4.0.
   Her hareket için başlangıç ve bitiş karesi sırayla gösterilir. */

const ANIM = (() => {
  const E = 'https://raw.githubusercontent.com/everkinetic/data/main/dist/svg/';
  const W = 'https://raw.githubusercontent.com/everkinetic/data/main/src/images-web/';
  const ek = id => [E + id + '-relaxation.svg', E + id + '-tension.svg'];
  const web = n => [W + n + '-1.png', W + n + '-2.png'];
  const D = {};
  const def = (id, o) => { D[id] = { id, img: null, note: '', ...o }; };

  def('inclineDB', { img: ek('0080'), name: 'Eğimli Dambıl Press', muscles: 'Üst göğüs, ön omuz, arka kol',
    steps: ['Bankı 30–45° eğime ayarla, sırtını ve kalçanı tam yasla, ayaklar yerde.', 'Dambılları göğüs hizasında tut; dirsekler gövdeden yaklaşık 45° açıda.', 'Nefes vererek dambılları yukarı it; tepede kollar neredeyse düz.', 'Nefes alarak 2–3 saniyede kontrollü şekilde göğüs hizasına indir.'],
    tips: ['Belini banktan kaldırma.', 'Dirsekleri tam yana (90°) açma; omzu zorlar.'] });
  def('machineChest', { img: ek('0066'), name: 'Makinede Göğüs Press', muscles: 'Orta göğüs, ön omuz, arka kol',
    steps: ['Koltuğu, tutamaçlar göğsünün orta hizasına gelecek şekilde ayarla.', 'Sırtını pede tam yasla, tutamaçları kavra.', 'Nefes vererek tutamaçları ileri it; kolları tam kilitlemeden dur.', 'Nefes alarak yavaşça geri gel, göğüste esneme hisset.'],
    tips: ['Omuzlarını kulaklarına doğru kaldırma.', 'Sırtını pedden ayırma.'] });
  def('declinePress', { img: ek('0085'), name: 'Makinede Alt Göğüs (Decline) Press', muscles: 'Alt göğüs, arka kol',
    steps: ['Makineye otur, tutamaçlar göğsünün alt hizasında olsun.', 'Sırtını pede yasla, tutamaçları kavra.', 'Nefes vererek tutamaçları ileri ve hafif aşağı doğru it.', 'Kontrollü şekilde başlangıca dön.'],
    tips: ['Hareket aşağı doğru bir yay çizer.', 'Ağırlığı düşürmeden yavaş indir.'] });
  def('pecDeck', { img: web('butterfly-machine'), name: 'Pec Deck (Makinede Göğüs Açma)', muscles: 'Göğüs (iç kısım), ön omuz',
    steps: ['Koltuğu, kolların omuz hizasında olacak şekilde ayarla.', 'Ön kollarını pedlere yasla ya da tutamaçları kavra; sırtın pedde.', 'Nefes vererek kolları önde birleştir, göğsünü sık.', 'Nefes alarak yavaşça aç, göğüste esneme hissedince dur.'],
    tips: ['Kolları çok geriye açıp omzu zorlama.', 'Gücü kollardan değil göğüsten ver.'] });
  def('lateralRaise', { img: ek('0018'), name: 'Dambıl ile Yana Açış', muscles: 'Yan omuz',
    steps: ['Ayakta, ayaklar omuz genişliğinde; dambıllar yanlarda.', 'Dirsekler hafif bükük, kolları yana doğru kaldır.', 'Omuz hizasına gelince dur.', '2–3 saniyede yavaşça indir.'],
    tips: ['Gövdeyi sallayarak ivme alma; hafif ağırlık yeterli.', 'Omuzlarını kulağa doğru silkme.'] });
  def('uprightRow', { img: ek('0014'), name: 'EZ Bar ile Dik Çekiş', muscles: 'Yan ve ön omuz, trapez', note: 'Görselde düz bar kullanılmış; EZ bar ile hareket aynıdır.',
    steps: ['Barı omuz genişliğinden biraz dar tut, kollar aşağıda.', 'Dirsekleri yana ve yukarı kaldırarak barı göğüs hizasına çek.', 'Dirsekler her zaman ellerden yukarıda olsun.', 'Kontrollü şekilde indir.'],
    tips: ['Barı vücuda yakın tut.', 'Omuzda ağrı olursa çekişi göğüs hizasında bitir.'] });
  def('facePull', { name: 'Face Pull (Halatla Yüze Çekiş)', muscles: 'Arka omuz, üst sırt', note: 'Bu hareket için çizim yok; videolu anlatımı izlemeni öneririz.',
    steps: ['Kablo makarasını baş hizasına ayarla, halat ucunu tak.', 'Halatı avuçlar içe bakacak şekilde tut, bir adım geri çekil.', 'Dirsekleri yukarıda tutarak halatı yüzüne doğru çek, elleri kulak yanına ayır.', 'Kürek kemiklerini sık, sonra yavaşça kolları uzat.'],
    tips: ['Belinden geriye yaslanma.', 'Dirsekler omuz hizasının altına düşmesin.'] });
  def('deadlift', { img: ek('0099'), name: 'Deadlift', muscles: 'Bel, kalça, arka bacak, sırt',
    steps: ['Bar ayak ortasının üstünde, ayaklar kalça genişliğinde.', 'Kalçayı geriye it, dizleri bük, barı omuz genişliğinde kavra. Sırt düz, göğüs önde.', 'Ayaklarla yeri iterek barı bacaklarına yakın kaldır.', 'Tepede dik dur, sonra kalçayı geriye iterek aynı yoldan indir.'],
    tips: ['Sırtını asla kamburlaştırma; en önemli kural bu.', 'İlk haftalarda sadece barla ya da çok hafif çalış.'] });
  def('seatedRow', { img: ek('0025'), name: 'Geniş Tutuş Oturarak Kablo Çekiş', muscles: 'Orta sırt, kanatlar, arka omuz', note: 'Görselde dar tutamaç var; sen geniş tutamaç takarak aynı şekilde yap.',
    steps: ['Oturup ayaklarını platforma koy, dizler hafif bükük.', 'Tutamacı kavra; sırt dik, göğüs önde.', 'Dirsekleri geriye çekerek tutamacı karnına getir, kürek kemiklerini sık.', 'Kolları kontrollü uzat.'],
    tips: ['Gövdeyle geriye sallanarak çekme.', 'Omuzları aşağıda tut.'] });
  def('latPulldown', { img: web('wide-grip-lat-pull-down'), name: 'Geniş Tutuş Lat Pulldown', muscles: 'Kanat kasları (lat), pazı',
    steps: ['Diz pedini, bacakların sıkıca altında kalacak şekilde ayarla.', 'Barı omuz genişliğinden geniş kavra, kollar yukarıda düz.', 'Göğsünü hafif öne çıkar, dirsekleri aşağı çekerek barı göğsün üstüne indir.', 'Kontrollü şekilde kolları yukarı bırak.'],
    tips: ['Barı ensenin arkasına çekme.', 'Geriye fazla yaslanıp sallanma.'] });
  def('straightArm', { img: ek('0092'), name: 'Düz Kol Kablo Pulldown', muscles: 'Kanat kasları (lat)',
    steps: ['Makarayı en üste ayarla, düz bar ya da halat tak.', 'Bir adım geri çekil, kollar önde neredeyse düz.', 'Kolları bükmeden barı kalçana doğru aşağı it.', 'Yavaşça göz hizasına geri bırak.'],
    tips: ['Dirsekleri bükerek triceps hareketine çevirme.', 'Sırtın düz kalsın.'] });
  def('altCurl', { img: ek('0223'), name: 'Dönüşümlü Dambıl Biceps Curl', muscles: 'Pazı (biceps)',
    steps: ['Ayakta dur, dambıllar yanlarda.', 'Dirseği gövdeye yapışık tutarak bir kolu omza doğru kaldır.', 'Tepede pazıyı sık, yavaşça indir.', 'Sonra diğer kolla tekrarla.'],
    tips: ['Gövdeni sallama.', 'İnerken de kontrolü bırakma.'] });
  def('cableCurl', { img: ek('0212'), name: 'Kablo Biceps Curl', muscles: 'Pazı (biceps)',
    steps: ['Makarayı en alta ayarla, düz bar tak, makaraya dönük dur.', 'Barı avuçlar yukarı bakacak şekilde kavra.', 'Dirsekleri sabit tutarak barı göğsüne doğru kaldır.', 'Yavaşça indir.'],
    tips: ['Belinden geriye yaslanma.', 'Bileklerini bükme.'] });
  def('bayesian', { img: ek('0247'), name: 'Tek Kol Bayesian Kablo Curl', muscles: 'Pazı (biceps), uzun baş', note: 'Görselde kişi makaraya dönük. Bayesian curl’de makaraya sırtını dönersin; kol vücudun biraz arkasından başlar.',
    steps: ['Makarayı alta ayarla, tek tutamaç tak; makaraya sırtını dön.', 'Tutamacı tutup bir adım öne çık; kol vücudunun biraz arkasında gergin kalsın.', 'Dirseği sabit tutarak eli omza doğru kaldır.', 'Yavaşça aç, sonra diğer kola geç.'],
    tips: ['Dirsek öne kaçmasın.', 'Ağırlığı hafif seç.'] });
  def('legExt', { img: ek('0142'), name: 'Leg Extension (Ön Bacak Açma)', muscles: 'Ön bacak (quadriceps)',
    steps: ['Sırtını pede yasla, dizlerin koltuğun ucuyla aynı hizada olsun.', 'Ayak pedi bileğinin hemen üstüne gelsin, yan tutamaçları kavra.', 'Bacaklarını düzleşene kadar kaldır, tepede 1 saniye sık.', 'Yavaşça indir.'],
    tips: ['Kalçanı koltuktan kaldırma.', 'Tekmeleme yapma, kontrollü kaldır.'] });
  def('hackSquat', { img: ek('0123'), name: 'Hack Squat', muscles: 'Ön bacak, kalça',
    steps: ['Sırtını pede, omuzlarını omuz pedlerinin altına yerleştir.', 'Ayakları platformda omuz genişliğinde tut.', 'Dizleri bükerek uyluklar yere paralel olana kadar in.', 'Topuklardan iterek yukarı çık.'],
    tips: ['Dizler içe kapanmasın.', 'Topukların platformdan kalkmasın.'] });
  def('legPress', { img: ek('0127'), name: 'Yatay Leg Press', muscles: 'Ön bacak, kalça, arka bacak', note: 'Görselde 45° eğimli makine var; yatay makinede hareket aynıdır.',
    steps: ['Sırtını ve kalçanı pede tam yasla.', 'Ayaklarını platforma omuz genişliğinde koy.', 'Dizleri yaklaşık 90° bükülene kadar kontrollü bük.', 'Topuklardan iterek bacakları uzat.'],
    tips: ['Altta kalçan pedden kalkmasın.', 'Dizleri tam kilitleme.'] });
  def('calfRaise', { img: ek('0282'), name: 'Makinede Baldır Kaldırma', muscles: 'Baldır',
    steps: ['Omuzlarını pedlerin altına yerleştir, ayak uçlarını basamağa koy.', 'Topukları aşağı bırakıp baldırını esnet.', 'Parmak uçlarında olabildiğince yükseğe kalk, 1 saniye sık.', 'Yavaşça indir.'],
    tips: ['Dizlerini bükerek ittirme.', 'Hareketi yavaş ve tam aralıkta yap.'] });
  def('pushdown', { img: ek('0205'), name: 'Triceps Pushdown', muscles: 'Arka kol (triceps)',
    steps: ['Makarayı en üste ayarla, kısa bar ya da halat tak.', 'Dirsekleri gövdenin yanına yapıştır.', 'Sadece ön kolu hareket ettirerek tutamacı aşağı it, kolu düzleştir.', 'Dirsekleri oynatmadan yavaşça geri bırak.'],
    tips: ['Dirsekler öne-arkaya gitmesin.', 'Omuzla bastırma.'] });
  def('overheadExt', { img: ek('0199'), name: 'Kablo ile Baş Üstü Triceps Uzatma', muscles: 'Arka kol (triceps), uzun baş', note: 'Görselde tek kolla yapılıyor; halat ile iki kolla da aynı hareket yapılır.',
    steps: ['Makaraya sırtını dön, halatı ensenin arkasında tut.', 'Bir adım öne çık, hafif öne eğil.', 'Dirsekleri baş yanında sabit tutarak kolları yukarı-öne düzleştir.', 'Yavaşça ensenin arkasına geri bırak.'],
    tips: ['Dirsekler yana açılmasın.', 'Karnını sıkı tut.'] });
  def('dips', { img: ek('0172'), name: 'Paralel Barda Dips', muscles: 'Arka kol, alt göğüs, ön omuz',
    steps: ['Paralel barları kavra, kollarını düzleştirerek kendini kaldır.', 'Gövdeyi dik tut.', 'Dirsekleri geriye bükerek omuzlar dirsek hizasına gelene kadar in.', 'Avuçlardan iterek tekrar yukarı çık.'],
    tips: ['Çok derine inip omzu zorlama.', 'Zor gelirse destekli dips makinesini kullan.'] });
  def('cardio', { name: 'Kardiyo (Koşu Bandı / Yürüyüş)', muscles: 'Kalp-damar, bacaklar',
    steps: ['İlk 5 dakika yavaş tempoda yürüyerek ısın.', 'Hızı, konuşabildiğin ama şarkı söyleyemeyeceğin tempoya çıkar.', 'Eğim ekleyerek yürümek eklemlere daha dosttur.', 'Son 5 dakika tempoyu düşürerek soğu.'],
    tips: ['Bant tutamaçlarına asılarak yürüme.', 'Bisiklet ya da eliptik de olur.'] });

  const MATCH = [
    ['incline dumbbell press', 'inclineDB'], ['decline', 'declinePress'], ['machine chest press', 'machineChest'],
    ['pec deck', 'pecDeck'], ['machine fly', 'pecDeck'], ['lateral raise', 'lateralRaise'], ['upright row', 'uprightRow'], ['face pull', 'facePull'],
    ['deadlift', 'deadlift'], ['seated cable row', 'seatedRow'], ['lat pulldown', 'latPulldown'], ['straight arm', 'straightArm'],
    ['alternating dumbbell', 'altCurl'], ['dumbbell biceps curl', 'altCurl'], ['bayesian', 'bayesian'], ['cable biceps curl', 'cableCurl'], ['cable curl', 'cableCurl'],
    ['leg extension', 'legExt'], ['hack squat', 'hackSquat'], ['leg press', 'legPress'], ['calf raise', 'calfRaise'],
    ['pushdown', 'pushdown'], ['overhead', 'overheadExt'], ['dips', 'dips'], ['dip', 'dips'], ['kardiyo', 'cardio'],
  ];
  function find(name) {
    const n = String(name || '').toLocaleLowerCase('tr').replace(/ı/g, 'i');
    for (const [k, id] of MATCH) if (n.includes(k)) return D[id];
    return null;
  }
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>';
  // liste küçük resmi: bitiş karesi
  const thumb = d => d && d.img ? `<img src="${d.img[1]}" alt="" loading="lazy">` : `<span class="noimg">${ICON}</span>`;
  // büyük sahne: başlangıç ve bitiş kareleri üst üste, CSS ile sırayla görünür
  const stage = d => d.img
    ? `<div class="frames"><img src="${d.img[0]}" alt="${d.name}: başlangıç pozisyonu"><img src="${d.img[1]}" alt="${d.name}: bitiş pozisyonu" class="f2"></div><div class="phase"><span class="p1">Başlangıç</span><span class="p2">Bitiş</span></div>`
    : `<div class="noimg big">${ICON}<div>Bu hareket için çizim yok</div></div>`;
  const CREDIT = 'Çizimler: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a> (Greg Priday), <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.tr" target="_blank" rel="noopener">CC BY-SA 4.0</a>';
  return { D, find, thumb, stage, CREDIT, list: () => Object.values(D) };
})();
