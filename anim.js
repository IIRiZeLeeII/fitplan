'use strict';
/* FitPlan hareket animasyonları — çöp adam + ekipman, SVG ile çizilir.
   Açı kuralı (SVG): 0 = sağ, 90 = aşağı, -90 = yukarı, 180 = sol. Figür sağa bakar. */

const ANIM = (() => {
  const L = { torso: 50, neck: 5, head: 9, ua: 27, fa: 25, th: 34, sh: 34 };
  const C = { near: '#e8eef4', far: '#6f8297', hi: '#3ddc97', eq: '#4a5d70', metal: '#9fb0c2', cable: '#f2b84b', floor: '#2a3846' };
  const rad = a => a * Math.PI / 180;
  const pt = (p, a, l) => [p[0] + l * Math.cos(rad(a)), p[1] + l * Math.sin(rad(a))];
  const f = n => Math.round(n * 10) / 10;
  const line = (a, b, col, w, extra = '') => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;
  const circ = (p, r, fill, stroke = 'none', w = 0) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const poly = (pts, col, w) => `<polyline points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // ---- ekipman parçaları ----
  const P = {
    floor: () => line([8, 176], [212, 176], C.floor, 3),
    dumbbell: h => `<g>${line([h[0] - 8, h[1]], [h[0] + 8, h[1]], C.metal, 3)}<rect x="${f(h[0] - 10)}" y="${f(h[1] - 6)}" width="5" height="12" rx="1.5" fill="${C.metal}"/><rect x="${f(h[0] + 5)}" y="${f(h[1] - 6)}" width="5" height="12" rx="1.5" fill="${C.metal}"/></g>`,
    plate: (h, r = 15) => circ(h, r, '#22303d', C.metal, 3) + circ(h, 3, C.metal),
    grip: h => circ(h, 4, C.metal),
    cable: (a, b) => line(a, b, C.cable, 1.6) + circ(a, 4, C.eq, C.metal, 1.5),
    bar: (a, b, ext = 10) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; return line([a[0] - ux * ext, a[1] - uy * ext], [b[0] + ux * ext, b[1] + uy * ext], C.metal, 4); },
    pad: (a, b, w = 9) => line(a, b, C.eq, w),
    post: (a, b) => line(a, b, '#33465a', 5),
  };

  // ---- iskelet ----
  const mirA = arr => [180 - arr[0], 180 - arr[1], arr[2] ?? 1, arr[3] ?? 1];
  const mirL = arr => [180 - arr[0], 180 - arr[1], 180 - (arr[2] ?? 0), arr[3] ?? 1, arr[4] ?? 1];
  function norm(k, view) {
    const arm = a => [a[0], a[1], a[2] ?? 1, a[3] ?? 1];
    const leg = a => [a[0], a[1], a[2] ?? 0, a[3] ?? 1, a[4] ?? 1];
    const armR = arm(k.armR), legR = leg(k.legR);
    const front = view === 'front';
    return {
      hip: [...k.hip], torso: k.torso, head: k.head ?? 0,
      armR, armL: k.armL ? arm(k.armL) : front ? mirA(armR) : [...armR],
      legR, legL: k.legL ? leg(k.legL) : front ? mirL(legR) : [...legR],
    };
  }
  function lerp(a, b, t) {
    if (typeof a === 'number') return a + (b - a) * t;
    if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], t));
    const o = {}; for (const key in a) o[key] = lerp(a[key], b[key], t); return o;
  }
  function joints(k, view) {
    const front = view === 'front';
    const so = front ? 17 : 0, ho = front ? 9 : 0;
    const sh = pt(k.hip, k.torso, L.torso);
    const head = pt(sh, k.torso + k.head, L.neck + L.head);
    const limb = (base, a, s1, s2, l1, l2) => { const m = pt(base, a[0], l1 * s1); return [base, m, pt(m, a[1], l2 * s2)]; };
    const J = { view, hip: k.hip, sh, head, torsoA: k.torso };
    for (const [side, sg] of [['R', 1], ['L', -1]]) {
      const shp = [sh[0] + sg * so, sh[1]], hp = [k.hip[0] + sg * ho, k.hip[1]];
      const ar = k['arm' + side], lg = k['leg' + side];
      const [s, e, h] = limb(shp, ar, ar[2], ar[3], L.ua, L.fa);
      const [hh, kn, an] = limb(hp, lg, lg[3], lg[4], L.th, L.sh);
      J['arm' + side] = { sh: s, el: e, ha: h };
      J['leg' + side] = { hip: hh, kn, an, to: pt(an, lg[2], front ? 6 : 12) };
    }
    J.hR = J.armR.ha; J.hL = J.armL.ha;
    return J;
  }
  function figure(J, hi) {
    const has = s => hi.includes(s);
    const armSvg = (side, col) => {
      const a = J['arm' + side];
      return line(a.sh, a.el, has('ua') || has('ua' + side) ? C.hi : col, 7) + line(a.el, a.ha, has('fa') ? C.hi : col, 6.5) + circ(a.ha, 3.5, col);
    };
    const legSvg = (side, col) => {
      const g = J['leg' + side];
      return line(g.hip, g.kn, has('th') ? C.hi : col, 8.5) + line(g.kn, g.an, has('sh') ? C.hi : col, 7.5) + line(g.an, g.to, col, 5);
    };
    const front = J.view === 'front';
    const farCol = front ? C.near : C.far;
    let s = '';
    s += legSvg('L', farCol) + armSvg('L', farCol);
    if (!front) s += legSvg('R', C.near);
    // gövde
    if (front) {
      const l = J.armL.sh, r = J.armR.sh, hl = J.legL.hip, hr = J.legR.hip;
      s += `<polygon points="${f(l[0])},${f(l[1] - 2)} ${f(r[0])},${f(r[1] - 2)} ${f(hr[0] + 2)},${f(hr[1])} ${f(hl[0] - 2)},${f(hl[1])}" fill="${has('torso') ? C.hi : C.near}" stroke="${has('torso') ? C.hi : C.near}" stroke-width="5" stroke-linejoin="round"/>`;
      s += legSvg('R', C.near);
    } else {
      s += line(J.hip, J.sh, has('torso') ? C.hi : C.near, 14);
    }
    s += line(J.sh, pt(J.sh, J.torsoA, 4), C.near, 6);
    s += circ(J.head, L.head, C.near);
    if (has('delt')) { s += circ(J.armR.sh, 6, C.hi); if (front) s += circ(J.armL.sh, 6, C.hi); }
    s += armSvg('R', C.near);
    return s;
  }

  // ---- hareket tanımları ----
  const D = {};
  const def = (id, o) => { D[id] = { id, view: 'side', dur: 1300, hi: [], back: () => '', front: () => '', ...o }; };
  const stand = { hip: [110, 104], torso: -90, legR: [90, 90, 0] };

  def('inclineDB', {
    name: 'Eğimli Dambıl Press', muscles: 'Üst göğüs, ön omuz, arka kol',
    frames: [{ hip: [118, 134], torso: -130, legR: [5, 85, 0], armR: [115, -70] }, { hip: [118, 134], torso: -130, legR: [5, 85, 0], armR: [-65, -65] }],
    hi: ['torso'],
    back: J => P.pad([J.hip[0] + 3, J.hip[1] + 9], pt([J.hip[0] + 3, J.hip[1] + 9], -130, 62), 10) + P.pad([J.hip[0] - 4, J.hip[1] + 9], [J.hip[0] + 22, J.hip[1] + 9], 9) + P.post([J.hip[0] + 6, J.hip[1] + 12], [J.hip[0] + 6, 176]) + P.post([J.hip[0] - 30, J.hip[1] - 20], [J.hip[0] - 34, 176]) + P.floor(),
    front: J => P.dumbbell(J.hR),
    steps: ['Bankı 30–45° eğime ayarla, sırtını ve kalçanı tam yasla, ayaklar yerde.', 'Dambılları göğüs hizasında tut; dirsekler gövdeden yaklaşık 45° açıda.', 'Nefes vererek dambılları yukarı it; tepede kollar neredeyse düz, dambıllar birbirine yaklaşır.', 'Nefes alarak 2–3 saniyede kontrollü şekilde göğüs hizasına indir.'],
    tips: ['Belini banktan kaldırma.', 'Dirsekleri tam yana (90°) açma; omzu zorlar.'],
  });
  const chestSeat = (J) => P.post([78, 176], [78, 18]) + P.post([78, 18], [100, 18]) + P.pad([90, 140], [88, 74], 11) + P.pad([84, 140], [118, 140], 9) + P.post([100, 142], [100, 176]) + P.floor();
  def('machineChest', {
    name: 'Makinede Göğüs Press', muscles: 'Orta göğüs, ön omuz, arka kol',
    frames: [{ hip: [100, 132], torso: -92, legR: [0, 95, 0], armR: [165, 5] }, { hip: [100, 132], torso: -92, legR: [0, 95, 0], armR: [3, 2] }],
    hi: ['torso'],
    back: chestSeat,
    front: J => line([100, 18], J.hR, C.metal, 3) + line([J.hR[0], J.hR[1] - 9], [J.hR[0], J.hR[1] + 9], C.metal, 5),
    steps: ['Koltuğu, tutamaçlar göğsünün orta hizasına gelecek şekilde ayarla.', 'Sırtını pede tam yasla, tutamaçları kavra; dirsekler hafif aşağıda.', 'Nefes vererek tutamaçları ileri it; kolları tam kilitlemeden dur.', 'Nefes alarak yavaşça geri gel, göğüste esneme hisset.'],
    tips: ['Omuzlarını kulaklarına doğru kaldırma.', 'Sırtını pedden ayırma.'],
  });
  def('declinePress', {
    name: 'Makinede Alt Göğüs (Decline) Press', muscles: 'Alt göğüs, arka kol',
    frames: [{ hip: [100, 132], torso: -92, legR: [0, 95, 0], armR: [165, 15] }, { hip: [100, 132], torso: -92, legR: [0, 95, 0], armR: [28, 25] }],
    hi: ['torso'],
    back: chestSeat,
    front: J => line([100, 18], J.hR, C.metal, 3) + line([J.hR[0], J.hR[1] - 9], [J.hR[0], J.hR[1] + 9], C.metal, 5),
    steps: ['Koltuğu, tutamaçlar göğsünün alt hizasına gelecek şekilde ayarla.', 'Sırtını pede yasla, tutamaçları kavra.', 'Nefes vererek tutamaçları ileri ve hafif aşağı doğru it.', 'Kontrollü şekilde başlangıca dön.'],
    tips: ['Hareket aşağı doğru bir yay çizer; yukarı itme.', 'Ağırlığı düşürmeden yavaş indir.'],
  });
  const seatFront = J => P.pad([86, 134], [134, 134], 9) + P.post([110, 136], [110, 176]) + P.floor();
  const seatLegs = [80, 90, 0, 0.35, 1];
  def('pecDeck', {
    name: 'Pec Deck (Makinede Göğüs Açma)', muscles: 'Göğüs (iç kısım), ön omuz', view: 'front',
    frames: [{ hip: [110, 128], torso: -90, legR: seatLegs, armR: [0, -90] }, { hip: [110, 128], torso: -90, legR: seatLegs, armR: [0, -90, 0.25] }],
    hi: ['torso'],
    back: J => `<rect x="96" y="58" width="28" height="74" rx="5" fill="${C.eq}"/>` + seatFront(J),
    front: J => P.pad(J.armR.el, J.hR, 10) + P.pad(J.armL.el, J.hL, 10),
    steps: ['Koltuğu, kolların omuz hizasında olacak şekilde ayarla.', 'Ön kollarını pedlere yasla (ya da tutamaçları kavra), sırtın pedde.', 'Nefes vererek kolları önde birleştir; göğsünü sık.', 'Nefes alarak yavaşça aç, göğüste esneme hissedince dur.'],
    tips: ['Kolları çok geriye açıp omzu zorlama.', 'Gücü kollardan değil göğüsten ver.'],
  });
  def('lateralRaise', {
    name: 'Dambıl ile Yana Açış', muscles: 'Yan omuz', view: 'front',
    frames: [{ ...stand, legR: [86, 90, 0], armR: [82, 86] }, { ...stand, legR: [86, 90, 0], armR: [-8, 0] }],
    hi: ['delt'],
    back: () => P.floor(),
    front: J => P.dumbbell(J.hR) + P.dumbbell(J.hL),
    steps: ['Ayakta, ayaklar omuz genişliğinde; dambıllar yanlarda.', 'Dirsekler hafif bükük, kolları yana doğru kaldır.', 'Omuz hizasına gelince dur (daha yukarı gerek yok).', '2–3 saniyede yavaşça indir.'],
    tips: ['Gövdeyi sallayarak ivme alma; hafif ağırlık yeterli.', 'Omuzlarını kulağa doğru silkme.'],
  });
  def('uprightRow', {
    name: 'EZ Bar ile Dik Çekiş', muscles: 'Yan ve ön omuz, trapez', view: 'front',
    frames: [{ ...stand, legR: [86, 90, 0], armR: [97, 92] }, { ...stand, legR: [86, 90, 0], armR: [-25, 170] }],
    hi: ['delt'],
    back: () => P.floor(),
    front: J => P.bar(J.hL, J.hR, 14) + circ([J.hL[0] - 16, J.hL[1]], 6, C.metal) + circ([J.hR[0] + 16, J.hR[1]], 6, C.metal),
    steps: ['EZ barı omuz genişliğinden biraz dar tut, kollar aşağıda.', 'Dirsekleri yana ve yukarı kaldırarak barı göğüs/çene hizasına çek.', 'Dirsekler her zaman ellerden yukarıda olsun.', 'Kontrollü şekilde indir.'],
    tips: ['Barı vücuda yakın tut.', 'Omuzda ağrı olursa çekişi göğüs hizasında bitir.'],
  });
  def('facePull', {
    name: 'Face Pull (Halatla Yüze Çekiş)', muscles: 'Arka omuz, üst sırt',
    frames: [{ hip: [105, 104], torso: -90, legR: [80, 95, 0], legL: [100, 85, 0], armR: [-8, -8] }, { hip: [105, 104], torso: -90, legR: [80, 95, 0], legL: [100, 85, 0], armR: [-172, -20] }],
    hi: ['delt'],
    back: J => P.post([208, 8], [208, 176]) + P.floor(),
    front: J => P.cable([204, 44], J.hR) + P.grip(J.hR),
    steps: ['Kablo makarasını baş hizasına ayarla, halat ucunu tak.', 'Halatı avuçlar içe bakacak şekilde tut, bir adım geri çekil.', 'Dirsekleri yukarıda tutarak halatı yüzüne doğru çek, elleri kulak yanına ayır.', 'Kürek kemiklerini sık, sonra yavaşça kolları uzat.'],
    tips: ['Belinden geriye yaslanma.', 'Dirsekler omuz hizasının altına düşmesin.'],
  });
  def('deadlift', {
    name: 'Deadlift', muscles: 'Bel, kalça, arka bacak, sırt',
    frames: [{ hip: [90, 120], torso: -30, legR: [30, 100, 0], armR: [90, 90] }, { hip: [110, 102], torso: -90, legR: [90, 90, 0], armR: [90, 90] }],
    dur: 1500, hi: ['torso', 'th'],
    back: () => P.floor(),
    front: J => P.plate(J.hR, 15),
    steps: ['Bar ayak ortasının üstünde, ayaklar kalça genişliğinde.', 'Kalçayı geriye it, dizleri bük, barı omuz genişliğinde kavra. Sırt düz, göğüs önde.', 'Ayaklarla yeri iterek barı bacaklara yakın şekilde kaldır; kalça ve omuz birlikte yükselsin.', 'Tepede dik dur, sonra kalçayı geriye iterek aynı yoldan indir.'],
    tips: ['Sırtını asla kamburlaştırma — en önemli kural.', 'İlk haftalarda sadece barla ya da çok hafif çalış, tekniği öğren.'],
  });
  def('seatedRow', {
    name: 'Geniş Tutuş Oturarak Kablo Çekiş', muscles: 'Orta sırt, kanatlar, arka omuz',
    frames: [{ hip: [80, 140], torso: -65, legR: [-12, 15, -75], armR: [-2, -2] }, { hip: [80, 140], torso: -95, legR: [-12, 15, -75], armR: [150, 0] }],
    hi: ['torso'],
    back: J => P.pad([45, 148], [122, 148], 8) + P.post([60, 150], [60, 176]) + P.post([110, 150], [110, 176]) + P.pad([153, 118], [153, 150], 6) + P.post([200, 100], [200, 176]) + P.floor(),
    front: J => P.cable([198, 128], J.hR) + line([J.hR[0], J.hR[1] - 7], [J.hR[0], J.hR[1] + 7], C.metal, 4),
    steps: ['Oturup ayaklarını platforma koy, dizler hafif bükük.', 'Geniş tutamacı kavra; sırt dik, göğüs önde.', 'Dirsekleri geriye çekerek tutamacı karnına getir; kürek kemiklerini birbirine sık.', 'Kolları kontrollü uzat, sırtı yuvarlamadan hafifçe öne esne.'],
    tips: ['Gövdeyle geriye sallanarak çekme.', 'Omuzları aşağıda tut.'],
  });
  def('latPulldown', {
    name: 'Geniş Tutuş Lat Pulldown', muscles: 'Kanat kasları (lat), arka kol (biceps)', view: 'front',
    frames: [{ hip: [110, 128], torso: -90, legR: seatLegs, armR: [-62, -75] }, { hip: [110, 128], torso: -90, legR: seatLegs, armR: [55, -95] }],
    hi: ['torso'],
    back: J => seatFront(J) + P.pad([88, 120], [132, 120], 7),
    front: J => line([110, 2], [110, J.hR[1]], C.cable, 1.6) + P.bar(J.hL, J.hR, 12),
    steps: ['Diz pedini, bacakların sıkıca altında kalacak şekilde ayarla.', 'Barı omuz genişliğinden geniş kavra, kollar yukarıda düz.', 'Göğsünü hafif öne çıkar, dirsekleri aşağı ve yana çekerek barı göğsün üstüne indir.', 'Kontrollü şekilde kolları yukarı bırak.'],
    tips: ['Barı ensenin arkasına çekme.', 'Geriye fazla yaslanıp sallanma.'],
  });
  def('straightArm', {
    name: 'Düz Kol Kablo Pulldown', muscles: 'Kanat kasları (lat)',
    frames: [{ hip: [100, 104], torso: -75, legR: [85, 95, 0], armR: [-40, -40] }, { hip: [100, 104], torso: -75, legR: [85, 95, 0], armR: [80, 80] }],
    hi: ['torso'],
    back: () => P.post([204, 6], [204, 176]) + P.floor(),
    front: J => P.cable([200, 8], J.hR) + circ(J.hR, 4, C.metal),
    steps: ['Makarayı en üste ayarla, düz bar ya da halat tak.', 'Bir adım geri çekil, kalçadan hafif öne eğil, kollar önde neredeyse düz.', 'Kolları bükmeden barı kalçana doğru aşağı it.', 'Yavaşça göz hizasına geri bırak.'],
    tips: ['Dirsekleri bükerek triceps hareketine çevirme.', 'Sırtın düz kalsın.'],
  });
  def('altCurl', {
    name: 'Dönüşümlü Dambıl Biceps Curl', muscles: 'Pazı (biceps)',
    frames: [
      { ...stand, armR: [92, 90], armL: [92, 90] },
      { ...stand, armR: [82, -75], armL: [92, 90] },
      { ...stand, armR: [92, 90], armL: [92, 90] },
      { ...stand, armR: [92, 90], armL: [82, -75] },
    ],
    dur: 1100, hi: ['ua'],
    back: () => P.floor(),
    front: J => P.dumbbell(J.hL) + P.dumbbell(J.hR),
    steps: ['Ayakta dur, dambıllar yanlarda, avuçlar öne bakıyor.', 'Dirseği gövdeye yapışık tutarak bir kolu omza doğru kaldır.', 'Tepede pazıyı sık, yavaşça indir.', 'Sonra diğer kolla tekrarla. Her kol = 1 tekrar.'],
    tips: ['Gövdeni sallama, dirsekler öne-arkaya gitmesin.', 'İnerken de kontrolü bırakma.'],
  });
  def('cableCurl', {
    name: 'Kablo Biceps Curl', muscles: 'Pazı (biceps)',
    frames: [{ ...stand, armR: [92, 85] }, { ...stand, armR: [85, -70] }],
    hi: ['ua'],
    back: () => P.post([196, 120], [196, 176]) + P.floor(),
    front: J => P.cable([192, 166], J.hR) + circ(J.hR, 4, C.metal),
    steps: ['Makarayı en alta ayarla, düz bar tak, makaraya dönük dur.', 'Barı avuçlar yukarı bakacak şekilde kavra.', 'Dirsekleri sabit tutarak barı göğsüne doğru kaldır.', 'Yavaşça indir; kablo gerginliği hiç bırakmasın.'],
    tips: ['Belinden geriye yaslanma.', 'Bileklerini bükme, düz tut.'],
  });
  def('bayesian', {
    name: 'Tek Kol Bayesian Kablo Curl', muscles: 'Pazı (biceps) – uzun baş',
    frames: [{ hip: [110, 104], torso: -90, legR: [80, 95, 0], legL: [100, 85, 0], armR: [115, 115], armL: [92, 88] }, { hip: [110, 104], torso: -90, legR: [80, 95, 0], legL: [100, 85, 0], armR: [115, -40], armL: [92, 88] }],
    hi: ['uaR'],
    back: () => P.post([18, 100], [18, 176]) + P.floor(),
    front: J => P.cable([22, 150], J.hR) + P.grip(J.hR),
    steps: ['Makarayı alta ayarla, tek tutamaç tak; makaraya sırtını dön.', 'Tutamacı tutup bir adım öne çık; kol vücudunun biraz arkasında gergin kalsın.', 'Dirseği geride sabit tutarak eli omza doğru kaldır.', 'Yavaşça aç, kolun arkada esnediğini hisset. Diğer kola geç.'],
    tips: ['Dirsek öne kaçmasın, geride sabit kalsın.', 'Ağırlığı hafif seç, esneme hissi önemli.'],
  });
  def('legExt', {
    name: 'Leg Extension (Ön Bacak Açma)', muscles: 'Ön bacak (quadriceps)',
    frames: [{ hip: [100, 124], torso: -100, legR: [0, 95, 0], armR: [100, 70] }, { hip: [100, 124], torso: -100, legR: [0, -3, -70], armR: [100, 70] }],
    hi: ['th'],
    back: J => P.pad([80, 131], [138, 131], 9) + P.pad([88, 134], pt([88, 134], -100, 58), 11) + P.post([100, 134], [100, 176]) + P.floor(),
    front: J => line([138, 121], J.legR.an, C.metal, 3) + circ(J.legR.an, 6.5, C.eq, C.metal, 2),
    steps: ['Sırtını pede yasla, dizlerin koltuğun ucuyla aynı hizada olsun.', 'Ayak pedi bileğinin hemen üstüne gelsin, yan tutamaçları kavra.', 'Bacaklarını tamamen düzleşene kadar kaldır, tepede 1 sn sık.', 'Yavaşça indir, ağırlıkları birbirine vurdurma.'],
    tips: ['Kalçanı koltuktan kaldırma.', 'Hızlı tekmeleme yapma, kontrollü kaldır.'],
  });
  def('hackSquat', {
    name: 'Hack Squat', muscles: 'Ön bacak, kalça',
    frames: [{ hip: [92, 96], torso: -112, legR: [60, 65, -20], armR: [75, -95] }, { hip: [103, 124], torso: -112, legR: [2, 113, -20], armR: [75, -95] }],
    dur: 1500, hi: ['th'],
    back: J => line([62, 34], [116, 172], '#33465a', 5) + P.pad([J.hip[0] - 8, J.hip[1] + 3], [J.sh[0] - 8, J.sh[1] + 3], 9) + line([116, 172], [146, 136], C.metal, 5) + P.floor(),
    front: J => P.pad([J.sh[0] - 6, J.sh[1] - 4], [J.sh[0] + 6, J.sh[1] - 4], 7),
    steps: ['Sırtını pede, omuzlarını omuz pedlerinin altına yerleştir.', 'Ayakları platformda omuz genişliğinde, biraz önde tut.', 'Güvenlik kolunu aç, dizleri bükerek uyluklar paralele gelene kadar in.', 'Topuklardan iterek yukarı çık, dizleri tam kilitleme.'],
    tips: ['Dizler içe kapanmasın, ayak ucu yönünde olsun.', 'Topukların platformdan kalkmasın.'],
  });
  def('legPress', {
    name: 'Yatay Leg Press', muscles: 'Ön bacak, kalça, arka bacak',
    frames: [{ hip: [70, 128], torso: -150, legR: [-55, 25, -70], armR: [70, 20] }, { hip: [70, 128], torso: -150, legR: [-15, -8, -75], armR: [70, 20] }],
    hi: ['th'],
    back: J => P.pad([74, 136], pt([74, 136], -150, 62), 10) + P.pad([58, 136], [90, 136], 9) + P.post([40, 152], [205, 152]) + P.post([70, 140], [70, 176]) + P.post([190, 152], [190, 176]) + P.floor(),
    front: J => P.pad([J.legR.an[0] + 6, 92], [J.legR.an[0] + 6, 130], 7) + line([J.legR.an[0] + 6, 130], [J.legR.an[0] + 6, 152], C.metal, 3),
    steps: ['Sırtını ve kalçanı pede tam yasla.', 'Ayaklarını platforma omuz genişliğinde koy.', 'Dizleri göğsüne doğru yaklaşık 90° bükülene kadar kontrollü bük.', 'Topuklardan iterek bacakları uzat, dizleri kilitleme.'],
    tips: ['Altta kalçan pedden kalkmasın (bel yuvarlanır).', 'Dizleri tam kilitleyip ağırlığı eklemde taşıma.'],
  });
  def('calfRaise', {
    name: 'Makinede Baldır Kaldırma', muscles: 'Baldır',
    frames: [{ hip: [100, 106], torso: -90, legR: [90, 90, -15], armR: [100, -80] }, { hip: [103.9, 93.7], torso: -90, legR: [90, 90, 50], armR: [100, -80] }],
    dur: 1000, hi: ['sh'],
    back: J => `<rect x="104" y="171" width="30" height="7" rx="1.5" fill="${C.eq}"/>` + P.post([70, 8], [70, 176]) + line([70, J.sh[1] - 5], [J.sh[0] - 10, J.sh[1] - 5], C.metal, 3) + P.floor(),
    front: J => P.pad([J.sh[0] - 11, J.sh[1] - 5], [J.sh[0] + 9, J.sh[1] - 5], 7),
    steps: ['Omuzlarını pedlerin altına yerleştir, ayak uçlarını basamağa koy; topuklar boşta.', 'Topukları aşağı bırakıp baldırını esnet.', 'Parmak uçlarında olabildiğince yükseğe kalk, tepede 1 sn sık.', 'Yavaşça topukları tekrar aşağı indir.'],
    tips: ['Dizlerini bükerek ittirme, bacaklar düz.', 'Hareketi tam aralıkta ve yavaş yap.'],
  });
  def('pushdown', {
    name: 'Triceps Pushdown', muscles: 'Arka kol (triceps)',
    frames: [{ hip: [100, 104], torso: -80, legR: [88, 92, 0], armR: [95, -35] }, { hip: [100, 104], torso: -80, legR: [88, 92, 0], armR: [95, 85] }],
    dur: 1100, hi: ['ua'],
    back: () => P.post([176, 4], [176, 176]) + P.floor(),
    front: J => P.cable([170, 8], J.hR) + line([J.hR[0] - 6, J.hR[1]], [J.hR[0] + 6, J.hR[1]], C.metal, 4),
    steps: ['Makarayı en üste ayarla, kısa bar ya da halat tak.', 'Dirsekleri gövdenin yanına yapıştır, hafif öne eğil.', 'Sadece ön kolu hareket ettirerek tutamacı aşağı it, kolu tam düzleştir.', 'Dirsekleri oynatmadan yavaşça göğüs hizasına geri bırak.'],
    tips: ['Dirsekler öne-arkaya gitmesin.', 'Omuzla bastırma, işi arka kol yapsın.'],
  });
  def('overheadExt', {
    name: 'Kablo ile Baş Üstü Triceps Uzatma', muscles: 'Arka kol (triceps) – uzun baş',
    frames: [{ hip: [95, 108], torso: -55, legR: [70, 95, 0], legL: [110, 80, 0], armR: [-60, 130] }, { hip: [95, 108], torso: -55, legR: [70, 95, 0], legL: [110, 80, 0], armR: [-60, 300] }],
    hi: ['ua'],
    back: () => P.post([12, 30], [12, 176]) + P.floor(),
    front: J => P.cable([16, 64], J.hR) + P.grip(J.hR),
    steps: ['Makarayı göğüs hizasına ayarla, halat tak; makaraya sırtını dön.', 'Halatı ensenin arkasında tut, bir adım öne çık ve hafif öne eğil.', 'Dirsekleri baş yanında sabit tutarak kolları öne-yukarı doğru düzleştir.', 'Yavaşça halatı ensenin arkasına geri bırak.'],
    tips: ['Dirsekler yana açılmasın.', 'Belini fazla bükme, karın sıkı.'],
  });
  def('dips', {
    name: 'Paralel Barda Dips', muscles: 'Arka kol, alt göğüs, ön omuz',
    frames: [{ hip: [105.6, 95.8], torso: -85, legR: [100, 150, 90], armR: [90, 90] }, { hip: [97.3, 121.2], torso: -80, legR: [100, 150, 90], armR: [150, 26] }],
    dur: 1400, hi: ['ua', 'torso'],
    back: () => P.post([82, 101], [150, 101]) + P.post([145, 101], [145, 176]) + P.floor(),
    front: () => '',
    steps: ['Paralel barları kavra, kollarını düzleştirerek kendini yukarı kaldır.', 'Gövdeyi hafif öne eğ, bacakları arkada çaprazla.', 'Dirsekleri geriye bükerek omuzlar dirsek hizasına gelene kadar in.', 'Avuçlardan iterek tekrar kolları düzleştir.'],
    tips: ['Çok derine inip omzu zorlama.', 'Zor gelirse destekli dips makinesini (assisted dip) kullan.'],
  });
  def('cardio', {
    name: 'Kardiyo (Koşu Bandı / Yürüyüş)', muscles: 'Kalp-damar, bacaklar',
    frames: [
      { hip: [110, 102], torso: -82, legR: [50, 115, 0], legL: [115, 150, 70], armR: [120, 40], armL: [60, -40] },
      { hip: [110, 102], torso: -82, legR: [115, 150, 70], legL: [50, 115, 0], armR: [60, -40], armL: [120, 40] },
    ],
    dur: 420,
    back: () => line([30, 176], [182, 176], '#33465a', 8) + line([182, 176], [168, 78], '#33465a', 4) + line([168, 78], [150, 76], C.metal, 4),
    front: () => '',
    steps: ['Isınma: ilk 5 dakika yavaş tempoda yürü.', 'Hızı, konuşabildiğin ama şarkı söyleyemeyeceğin tempoya çıkar (orta yoğunluk).', 'Eğim ekleyerek yürümek eklemlere daha dosttur.', 'Son 5 dakika tempoyu düşürerek soğu.'],
    tips: ['Bant tutamaçlarına asılarak yürüme.', 'Toplam 45 dakikayı hedefle; bisiklet ya da eliptik de olur.'],
  });

  const MATCH = [
    ['incline dumbbell press', 'inclineDB'], ['machine decline chest press', 'declinePress'], ['decline', 'declinePress'], ['machine chest press', 'machineChest'],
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

  // ---- çizim ve oynatma ----
  const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * t);
  function frameAt(d, t) { // t: saniye
    const fr = d._n || (d._n = d.frames.map(k => norm(k, d.view)));
    const seg = d.dur / 1000, n = fr.length;
    const pos = (((Math.max(0, t) / seg) % n) + n) % n, i = Math.floor(pos) % n, u = ease(pos - Math.floor(pos));
    return lerp(fr[i], fr[(i + 1) % n], u);
  }
  function svgAt(d, t) {
    const J = joints(frameAt(d, t), d.view);
    return d.back(J) + figure(J, d.hi) + d.front(J);
  }
  function svg(d, t = 0, cls = '') {
    return `<svg class="${cls}" viewBox="0 0 220 182" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${d.name} animasyonu"><g>${svgAt(d, t)}</g></svg>`;
  }
  const players = new Set();
  let raf = 0;
  function loop(now) {
    for (const p of players) {
      if (!p.el.isConnected) { players.delete(p); continue; }
      if (p.playing) { p.t += Math.max(0, now - p.last) / 1000 * p.speed; p.el.querySelector('g').innerHTML = svgAt(p.d, p.t); }
      p.last = now;
    }
    raf = players.size ? requestAnimationFrame(loop) : 0;
  }
  function play(el, d, speed = 1) {
    const p = { el, d, t: 0, last: performance.now(), playing: true, speed };
    players.add(p); if (!raf) raf = requestAnimationFrame(loop);
    return p;
  }
  return { D, find, svg, play, list: () => Object.values(D) };
})();
