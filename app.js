'use strict';
/* FitPlan — kişisel antrenman, devam takibi, kalori ve rapor uygulaması.
   Kayıtlar önce telefona yazılır, uyelik.js bunları üyenin hesabına gönderir. */

// ---------- sabitler ----------
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const MET = { strength: 5.0, cardio: 7.0 };
const TYPE_COLOR = { cardio: '#0e7490', rest: '#4b4a63' };
const STRENGTH_COLORS = ['#d91a55', '#2456f5', '#08804f', '#c2410c', '#7c2fe0', '#0e7490', '#a3216f'];
// her kas grubunun kendi rengi (kütüphane, etiketler, hareket sayfası)
const GROUP_COLOR = { 'Göğüs': '#d91a55', 'Omuz': '#c2410c', 'Sırt': '#2456f5', 'Biceps': '#7c2fe0', 'Triceps': '#a3216f', 'Bacak': '#08804f', 'Karın': '#96600a', 'Kardiyo': '#0e7490' };
const gc = g => GROUP_COLOR[g] || '#17131f';

const ex = (name) => ({ name, sets: 3, reps: 8, lastFailure: true });
const DEFAULT_PROGRAM = {
  1: { title: 'Göğüs + Omuz', type: 'strength', minutes: 60, exercises: ['Incline Dumbbell Press', 'Machine Chest Press', 'Machine Decline Chest Press', 'Machine Fly (Pec Deck)', 'Dumbbell Lateral Raise', 'EZ Bar Upright Row', 'Face Pull'].map(ex) },
  2: { title: 'Kardiyo', type: 'cardio', minutes: 45, exercises: [] },
  3: { title: 'Sırt + Biceps', type: 'strength', minutes: 60, exercises: ['Deadlift', 'Wide Grip Seated Cable Row', 'Wide Grip Lat Pulldown', 'Straight Arm Cable Pulldown', 'Alternating Dumbbell Biceps Curl', 'Cable Biceps Curl', 'Single Arm Bayesian Cable Curl'].map(ex) },
  4: { title: 'Kardiyo', type: 'cardio', minutes: 45, exercises: [] },
  5: { title: 'Bacak + Triceps', type: 'strength', minutes: 60, exercises: ['Leg Extension', 'Hack Squat', 'Horizontal Leg Press', 'Machine Calf Raise', 'Triceps Pushdown', 'Overhead Cable Triceps Extension', 'Dips (Parallel Bar)'].map(ex) },
  6: { title: 'Kardiyo', type: 'cardio', minutes: 45, exercises: [] },
  0: { title: 'Dinlenme', type: 'rest', minutes: 0, exercises: [] },
};

// porsiyon başına yaklaşık değerler: [ad, kcal, protein g, karbonhidrat g]
const FOODS = [
  ['Yumurta (1 adet)', 75, 6, 0.6], ['Yumurta beyazı (1)', 17, 4, 0.2], ['Beyaz peynir (30 g)', 80, 5, 0.5],
  ['Kaşar peyniri (30 g)', 110, 7, 0.4], ['Lor peyniri (100 g)', 90, 12, 3], ['Yoğurt (200 g)', 120, 7, 9],
  ['Süzme yoğurt (150 g)', 150, 15, 6], ['Süt (1 bardak)', 120, 7, 10], ['Ayran (1 bardak)', 75, 4, 5],
  ['Tam buğday ekmek (1 dilim)', 70, 3, 12], ['Beyaz ekmek (1 dilim)', 80, 2.5, 15], ['Yulaf (50 g)', 190, 7, 33],
  ['Pirinç pilavı (1 porsiyon)', 260, 5, 52], ['Bulgur pilavı (1 porsiyon)', 200, 6, 38], ['Makarna (1 porsiyon)', 300, 10, 58],
  ['Tavuk göğsü ızgara (150 g)', 250, 46, 0], ['Köfte (4 adet)', 300, 22, 6], ['Kırmızı et ızgara (150 g)', 330, 38, 0],
  ['Ton balığı (1 kutu)', 180, 38, 0], ['Somon (150 g)', 310, 32, 0], ['Kuru fasulye (1 porsiyon)', 280, 15, 40],
  ['Mercimek çorbası (1 kase)', 180, 9, 27], ['Nohut yemeği (1 porsiyon)', 270, 13, 38], ['Zeytinyağlı sebze (1 porsiyon)', 160, 3, 14],
  ['Salata (yağlı)', 120, 2, 8], ['Muz (1 orta)', 105, 1.3, 27], ['Elma (1 orta)', 95, 0.5, 25],
  ['Ceviz (30 g)', 195, 4.5, 4], ['Badem (30 g)', 175, 6, 6], ['Fıstık ezmesi (1 yk)', 95, 4, 3],
  ['Protein tozu (1 ölçek)', 120, 24, 3], ['Zeytin (10 adet)', 50, 0.4, 1], ['Bal (1 tk)', 64, 0, 17],
  ['Döner dürüm', 650, 30, 60], ['Lahmacun (1 adet)', 280, 12, 35], ['Simit (1 adet)', 320, 10, 58],
  ['Patates haşlama (1 orta)', 130, 3, 30], ['Kola (330 ml)', 140, 0, 35], ['Türk kahvesi (şekersiz)', 5, 0, 1],
];

// ---------- simgeler ----------
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3.1 4.5 6.7 4.5c2.1 0 3.7 1.2 5.3 3 1.6-1.8 3.2-3 5.3-3 3.6 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>',
  yt: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v5h14v-5"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0"/></svg>',
};

// ---------- durum ----------
const defaultState = () => ({
  profile: { sex: 'm', age: 30, height: 178, weight: 80, activity: 1.55, goal: 'maintain' },
  weeks: [{ days: JSON.parse(JSON.stringify(DEFAULT_PROGRAM)) }],
  rotStart: null, // döngünün 1. haftasının pazartesi tarihi
  log: {},
  settings: { notify: false, remindTime: '18:00', lastNotified: '' },
});
let S = defaultState();
// kayıtlı veriyi eksiksiz hale getirir (eski tek haftalık kayıtları da taşır)
function hazirla(d) {
  const def = defaultState(); if (!d || typeof d !== 'object') d = {};
  const weeks = Array.isArray(d.weeks) && d.weeks.length ? d.weeks : [{ days: d.program || def.weeks[0].days }];
  const out = { ...def, ...d, profile: { ...def.profile, ...d.profile }, settings: { ...def.settings, ...d.settings }, weeks, log: d.log || {} };
  delete out.program;
  if (!out.rotStart) out.rotStart = keyOf(startOfWeek(new Date()));
  return out;
}
function save() { UYE.degisti(); }

// ---------- yardımcılar ----------
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfWeek = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); };
const fmt = n => Math.round(n).toLocaleString('tr-TR');
const fmtDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };

function dayLog(k, create = false) {
  if (!S.log[k] && create) S.log[k] = { status: null, cardioMin: 0, burned: null, food: [], minutes: null };
  return S.log[k];
}
// ---------- haftalık döngü ----------
const weekName = w => `${w + 1}. Hafta`;
function weekIdx(d) { // bu tarih döngünün kaçıncı haftasına düşüyor
  const n = S.weeks.length; if (n < 2) return 0;
  const diff = Math.round((startOfWeek(d) - fromKey(S.rotStart)) / (7 * 864e5));
  return ((diff % n) + n) % n;
}
const REST = { type: 'rest', title: 'Dinlenme', minutes: 0, exercises: [] };
const planOf = (w, i) => S.weeks[w]?.days[i] || REST;
const planFor = d => planOf(weekIdx(d), d.getDay());
function dayColor(i, w = weekIdx(new Date())) {
  const p = planOf(w, i);
  if (p.type !== 'strength') return TYPE_COLOR[p.type];
  const order = [1, 2, 3, 4, 5, 6, 0].filter(j => planOf(w, j).type === 'strength');
  return STRENGTH_COLORS[order.indexOf(i) % STRENGTH_COLORS.length];
}
const colorFor = d => dayColor(d.getDay(), weekIdx(d));
function setCurrentWeek(w) { // bu haftayı w. hafta yapacak şekilde döngü başlangıcını kaydır
  S.rotStart = keyOf(addDays(startOfWeek(new Date()), -7 * w));
}
const typeName = t => t === 'strength' ? 'Ağırlık' : t === 'cardio' ? 'Kardiyo' : 'Dinlenme';

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

// ---------- kalori ----------
const bmr = () => { const p = S.profile; return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161); };
const tdee = () => bmr() * num(S.profile.activity);
const targetKcal = () => tdee() + (S.profile.goal === 'cut' ? -500 : S.profile.goal === 'bulk' ? 300 : 0);
const proteinTarget = () => S.profile.weight * (S.profile.goal === 'cut' ? 2.0 : 1.8);
const estimateBurn = (type, minutes) => (!minutes || type === 'rest') ? 0 : MET[type] * S.profile.weight * minutes / 60;
function keytelPerMin(hr) { // Keytel ve ark. (2005)
  const p = S.profile;
  const v = p.sex === 'm' ? (-55.0969 + 0.6309 * hr + 0.1988 * p.weight + 0.2017 * p.age) / 4.184 : (-20.4022 + 0.4472 * hr - 0.1263 * p.weight + 0.074 * p.age) / 4.184;
  return Math.max(0, v);
}
function minutesFor(k) {
  const l = S.log[k] || {}, plan = planFor(fromKey(k));
  if (l.minutes != null && l.minutes !== '') return num(l.minutes);
  return plan.type === 'cardio' ? (l.cardioMin || plan.minutes) : plan.minutes;
}
function burnedFor(k) {
  const l = S.log[k]; if (!l || l.status !== 'done') return 0;
  if (l.burned != null && l.burned !== '') return num(l.burned);
  const plan = planFor(fromKey(k));
  return estimateBurn(plan.type === 'rest' ? 'cardio' : plan.type, minutesFor(k));
}
const intakeFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.kcal), 0);
const proteinFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.p), 0);
const carbFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.c), 0);
// karbonhidrat hedefi: günlük kalorinin yaklaşık %45'i (1 g = 4 kcal)
const carbTarget = (burned = 0) => (targetKcal() + burned) * 0.45 / 4;

// ---------- yönlendirme ----------
let TAB = 'today';
let calMonth = new Date(); calMonth.setDate(1);
let repMode = 'week', repAnchor = new Date();
let foodDay = todayKey();

function go(tab) {
  TAB = tab;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  render(); window.scrollTo(0, 0); gecmis();
}
function render() {
  if (!UYE.acikMi()) return; // giriş yapılmadan hiçbir ekran çizilmez
  const d = new Date();
  $('#topDate').textContent = `${DAY_NAMES[d.getDay()]}, ${fmtDate(d)}`;
  document.documentElement.style.setProperty('--day', dayColor(d.getDay()));
  ({ today: renderToday, track: renderTrack, food: renderFood, program: renderProgram, library: renderLibrary, settings: renderSettings, admin: UYE.panel }[TAB])($('#view'));
}
// Takip sekmesi: takvim + haftalık/aylık rapor
let trackMode = 'cal';
function renderTrack(v) {
  const seg = `<div class="seg">${[['cal', 'Takvim'], ['week', 'Haftalık'], ['month', 'Aylık']].map(([k, t]) => `<button class="${trackMode === k ? 'on' : ''}" data-act="track" data-v="${k}">${t}</button>`).join('')}</div>`;
  if (trackMode === 'cal') { renderCalendar(v); } else { repMode = trackMode; renderReport(v); }
  v.insertAdjacentHTML('afterbegin', seg);
}

// ---------- BUGÜN ----------
let cardioTimer = null;

function moveRow(name, i, color) {
  const d = ANIM.find(name);
  return `<button class="move" data-act="move" data-name="${esc(name)}" style="--day:${color}">
    <div class="thumb">${ANIM.thumb(d)}<span class="n">${i + 1}</span></div>
    <div class="grow"><div class="mt">${esc(d ? d.name : name)}</div><div class="ms">${esc(d ? d.muscles : name)}</div></div>
    <span class="play">${I.play}</span></button>`;
}

// bu haftanın yedi günü: renk = günün programı, işaret = gidildi
function weekStrip(d) {
  const s = startOfWeek(d), tk = todayKey();
  return `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(n => {
    const x = addDays(s, n), k = keyOf(x), st = S.log[k]?.status;
    return `<button class="${k === tk ? 'on' : ''} ${st || ''}" style="--c:${colorFor(x)}" data-act="day" data-k="${k}" aria-label="${DAY_NAMES[x.getDay()]}, ${esc(planFor(x).title)}${st === 'done' ? ', gidildi' : st === 'missed' ? ', gidilmedi' : ''}">${DAY_SHORT[x.getDay()]}<b>${st === 'done' ? I.check : st === 'missed' ? I.x : x.getDate()}</b></button>`;
  }).join('')}</div>`;
}
function kcalRing(val, goal) {
  const r = 57, len = 2 * Math.PI * r, left = goal - val, p = goal > 0 ? Math.min(1, val / goal) : 0;
  return `<div class="ring" style="--rc:${left < 0 ? 'var(--bad)' : 'var(--ok)'}"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="${r}"/>${p > 0 ? `<circle class="v" cx="64" cy="64" r="${r}" stroke-dasharray="${len}" stroke-dashoffset="${len * (1 - p)}"/>` : ''}</svg><div><b>${fmt(Math.abs(left))}</b>${left < 0 ? 'kcal fazla' : 'kcal kaldı'}</div></div>`;
}

function renderToday(v) {
  const k = todayKey(), d = new Date(), plan = planFor(d), l = dayLog(k) || {}, status = l.status;
  const color = dayColor(d.getDay());
  const tIdx = addDays(d, 1).getDay(), tomorrow = planFor(addDays(d, 1));
  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const late = d.getHours() * 60 + d.getMinutes() >= hh * 60 + mm;
  let html = '';
  if (plan.type !== 'rest' && !status && late) html += `<div class="banner">Bugün ${esc(plan.title)} günü ve henüz işaretlenmedi.</div>`;

  const ilk = plan.type === 'rest' ? null : ANIM.find(plan.type === 'cardio' ? 'Kardiyo' : plan.exercises[0]?.name);
  html += weekStrip(d) + `<section class="hero${plan.type === 'rest' ? ' rest' : ''}">${ilk && ilk.video ? `<img src="${ANIM.kapak(ilk)}" alt="">` : ''}
    ${status === 'done' ? '<span class="status" style="color:var(--ok)">Tamamlandı</span>' : status === 'missed' ? '<span class="status" style="color:var(--bad)">Gidilmedi</span>' : ''}
    <div class="eyebrow">Bugün, ${plan.type === 'rest' ? 'mola' : typeName(plan.type).toLocaleLowerCase('tr') + ' günü'}</div>
    <div class="title">${esc(plan.title)}</div>
    <div class="meta">${plan.type === 'strength' ? `${plan.exercises.length} hareket, 3 set × 8 tekrar` : plan.type === 'cardio' ? `${plan.minutes} dakika` : 'Bugün dinlen, kasların toparlansın.'}</div>
  </section>`;

  if (plan.type === 'strength') {
    html += `<div class="sec-title"><h2>Bugünkü hareketler</h2><div class="muted small">Nasıl yapıldığını görmek için harekete dokun</div></div>
      <div class="moves">${plan.exercises.map((e, i) => moveRow(e.name, i, color)).join('')}</div>`;
  }
  if (plan.type === 'cardio') {
    const goal = plan.minutes || 45, el = cardioElapsed();
    html += `<div class="moves">${moveRow('Kardiyo', 0, color)}</div>
    <section class="card"><h3>Kardiyo sayacı</h3>
      <div class="timer" id="cardioT">${mmss(el)}</div>
      <div class="bar"><i id="cardioBar" style="width:${Math.min(100, el / (goal * 60) * 100)}%"></i></div>
      <div class="muted small" style="margin:8px 0 14px;text-align:center">Hedef ${goal} dakika</div>
      <div class="grid2"><button class="btn primary" data-act="cardio">${cardioTimer ? 'Durdur' : 'Başlat'}</button><button class="btn" data-act="cardiosave">Bitir ve kaydet</button></div>
    </section>`;
  }
  if (plan.type !== 'rest') {
    html += `<div class="attend">
      <button class="btn ${status === 'done' ? 'sel-ok' : ''}" data-act="mark" data-v="done">${I.check} Gittim</button>
      <button class="btn ${status === 'missed' ? 'sel-bad' : ''}" data-act="mark" data-v="missed">${I.x} Gitmedim</button></div>`;
  }

  const intake = intakeFor(k), burned = burnedFor(k), target = targetKcal();
  html += `<section class="card kcal">${kcalRing(intake, target + burned)}
    <div class="klist"><div style="--c:#2456f5"><i></i>Alınan<b>${fmt(intake)}</b></div><div style="--c:#ff6b2c"><i></i>Yakılan<b>${fmt(burned)}</b></div><div style="--c:#d6d5e2"><i></i>Hedef<b>${fmt(target + burned)}</b></div>
    <button class="btn sm" data-act="gotab" data-tab="food">Yemek ekle</button></div></section>`;

  if (plan.type !== 'rest') {
    html += `<section class="card"><h3>Yakılan kalori</h3>
      <label class="f">Saatinin gösterdiği kalori (isteğe bağlı)<input inputmode="numeric" value="${esc(l.burned ?? '')}" placeholder="Tahmini: ${fmt(estimateBurn(plan.type, minutesFor(k)))} kcal" data-act="burned"></label>
      <button class="btn block" data-act="hr">${I.heart} Nabız cihazı bağla</button>
      <div id="hrBox"></div></section>`;
  }
  html += `<section class="card"><div class="row between"><div><h3 style="margin:0 0 2px">Yarın</h3><div style="font-weight:700;color:${colorFor(addDays(d, 1))}">${esc(tomorrow.title)}</div></div>
    <button class="btn sm" data-act="gotab" data-tab="program">Haftalık program</button></div></section>`;
  v.innerHTML = html;
  if (HR.device) renderHR();
}

function mmss(sec) { sec = Math.max(0, Math.round(sec)); return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }
function cardioElapsed() {
  const c = JSON.parse(sessionStorage.getItem('cardio') || 'null');
  if (!c || c.day !== todayKey()) return 0;
  return c.acc + (c.start ? (Date.now() - c.start) / 1000 : 0);
}
function toggleCardio() {
  let c = JSON.parse(sessionStorage.getItem('cardio') || 'null');
  if (!c || c.day !== todayKey()) c = { day: todayKey(), acc: 0, start: null };
  if (c.start) { c.acc += (Date.now() - c.start) / 1000; c.start = null; clearInterval(cardioTimer); cardioTimer = null; }
  else { c.start = Date.now(); startCardioTick(); }
  sessionStorage.setItem('cardio', JSON.stringify(c));
  render();
}
function startCardioTick() {
  clearInterval(cardioTimer);
  cardioTimer = setInterval(() => {
    const plan = planFor(new Date()), e = cardioElapsed(), goal = (plan.minutes || 45) * 60;
    const el = $('#cardioT'); if (el) { el.textContent = mmss(e); const b = $('#cardioBar'); if (b) b.style.width = Math.min(100, e / goal * 100) + '%'; }
    if (!cardioTimer._done && e >= goal) { cardioTimer._done = true; vibrate([300, 150, 300]); notify('Kardiyo hedefi tamamlandı', `${plan.minutes} dakikayı doldurdun.`); }
  }, 1000);
}
(function resumeCardio() { const c = JSON.parse(sessionStorage.getItem('cardio') || 'null'); if (c && c.start && c.day === todayKey()) startCardioTick(); })();

// ---------- hareket detayı (animasyon) ----------
function openMove(name, byId) {
  const d = byId ? ANIM.D[byId] : ANIM.find(name);
  if (byId && d) name = d.en || d.name;
  const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent((d ? name.replace(/\(.*?\)/g, '') : name) + ' nasıl yapılır');
  if (!d) {
    openSheet(`<div class="grab"></div><h2>${esc(name)}</h2><p class="muted">Bu hareket için hazır animasyon yok. Videolu anlatımı YouTube'da izleyebilirsin.</p>
      <a class="btn block primary" href="${yt}" target="_blank" rel="noopener">${I.yt} YouTube'da izle</a><button class="btn block ghost" data-act="close" style="margin-top:8px">Kapat</button>`);
    return;
  }
  openSheet(`<div class="grab"></div>
    <div class="stage" id="stage">${ANIM.stage(d)}${ANIM.anim(d) ? '<span class="hint">Durdurmak için dokun</span>' : ''}</div>
    <div class="row between" style="margin:14px 0 6px"><h2 style="margin:0">${esc(d.name)}</h2>${ANIM.anim(d) ? '<button class="btn sm" data-act="slow">Yavaş</button>' : ''}</div>
    <div class="muted small" style="margin-bottom:10px">${esc(name)}</div>
    <div style="margin-bottom:10px">${d.muscles.split(',').map(m => `<span class="tag">${esc(m.trim())}</span>`).join('')}</div>
    <h3 style="margin-top:6px">Nasıl yapılır</h3>
    <ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="tips"><b>Dikkat</b><ul>${d.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
    ${d.id === 'cardio' ? '' : `<button class="btn block primary" style="margin-top:14px" data-act="addone" data-id="${d.id}">+ Programa ekle</button>`}
    <a class="btn block" style="margin-top:8px" href="${yt}" target="_blank" rel="noopener">${I.yt} Videolu anlatımı YouTube'da ara</a>
    <button class="btn block ghost" data-act="close" style="margin-top:4px">Kapat</button>`);
  $('#sheet').style.setProperty('--day', gc(d.group));
}

// ---------- Bluetooth nabız ----------
const HR = { device: null, bpm: 0, samples: [], kcal: 0, lastT: 0, avg: 0, max: 0 };
async function connectHR() {
  if (!navigator.bluetooth) {
    openSheet(`<div class="grab"></div><h2>Bluetooth desteklenmiyor</h2><p class="muted">Nabız cihazına bağlanmak için uygulamayı Android telefonda <b>Chrome</b> ile aç. iPhone bu özelliği desteklemiyor.</p>
      <p class="muted">Alternatif: antrenman bitince saatinin gösterdiği kaloriyi “Saatinin gösterdiği kalori” alanına yaz.</p><button class="btn block primary" data-act="close">Tamam</button>`);
    return;
  }
  try {
    const device = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
    const ch = await (await (await device.gatt.connect()).getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
    await ch.startNotifications();
    Object.assign(HR, { device, samples: [], kcal: 0, lastT: Date.now(), max: 0 });
    ch.addEventListener('characteristicvaluechanged', ev => {
      const dv = ev.target.value, bpm = dv.getUint8(0) & 1 ? dv.getUint16(1, true) : dv.getUint8(1);
      const now = Date.now(), dtMin = (now - HR.lastT) / 60000; HR.lastT = now;
      if (bpm > 0) { HR.bpm = bpm; HR.samples.push(bpm); HR.max = Math.max(HR.max, bpm); if (dtMin < 0.5) HR.kcal += keytelPerMin(bpm) * dtMin; }
      HR.avg = HR.samples.reduce((a, b) => a + b, 0) / HR.samples.length;
      renderHR();
    });
    device.addEventListener('gattserverdisconnected', () => { toast('Nabız cihazı bağlantısı koptu'); renderHR(true); });
    toast(`${device.name || 'Cihaz'} bağlandı`); renderHR();
  } catch (e) { if (e.name !== 'NotFoundError') toast('Bağlanılamadı: ' + e.message); }
}
function renderHR(off) {
  const box = $('#hrBox'); if (!box || !HR.device) return;
  box.innerHTML = `<div class="note" style="margin-top:12px"><div class="hr"><span class="heart" style="${off ? 'animation:none;opacity:.4' : ''}">${I.heart}</span><span class="bpm">${HR.bpm || '--'}</span><span class="muted">bpm</span>
    <span class="grow"></span><div style="text-align:right"><div style="font-weight:800;font-size:20px;color:var(--text)">${fmt(HR.kcal)} kcal</div><div class="tiny">ort ${fmt(HR.avg)} · max ${HR.max}</div></div></div>
    <button class="btn block sm primary" style="margin-top:10px" data-act="hrsave">Bu kaloriyi kaydet</button></div>`;
}

// ---------- TAKVİM ----------
function renderCalendar(v) {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const days = new Date(y, m + 1, 0).getDate(), offset = (new Date(y, m, 1).getDay() + 6) % 7, tk = todayKey();
  let cells = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(d => `<div class="wd">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) cells += '<div class="d out"></div>';
  let done = 0, missed = 0, planned = 0;
  for (let dd = 1; dd <= days; dd++) {
    const date = new Date(y, m, dd), k = keyOf(date), l = S.log[k], plan = planFor(date), cls = ['d'];
    if (k === tk) cls.push('today');
    if (k > tk) cls.push('future');
    if (plan.type !== 'rest') { cls.push('planned'); if (k <= tk) planned++; }
    if (l?.status === 'done') { cls.push('done'); done++; }
    if (l?.status === 'missed') { cls.push('missed'); missed++; }
    cells += `<button class="${cls.join(' ')}" style="--dc:${colorFor(date)}" data-act="day" data-k="${k}">${dd}</button>`;
  }
  v.innerHTML = `<section class="card">
    <div class="row between" style="margin-bottom:14px">
      <button class="btn sm" data-act="calnav" data-n="-1" aria-label="Önceki ay">‹</button><h2 style="margin:0">${MONTHS[m]} ${y}</h2><button class="btn sm" data-act="calnav" data-n="1" aria-label="Sonraki ay">›</button></div>
    <div class="cal">${cells}</div>
    <div class="legend"><span><i style="background:var(--ok)"></i>Gittim</span><span><i style="background:var(--bad)"></i>Gitmedim</span><span><i style="background:var(--soft);border-radius:50%;width:7px;height:7px"></i>Antrenman günü</span></div>
  </section>
  <section class="grid3">
    <div class="stat" style="--c:var(--ok)"><div class="v">${done}</div><div class="l">Gidilen</div></div>
    <div class="stat" style="--c:var(--bad)"><div class="v">${missed}</div><div class="l">Gidilmeyen</div></div>
    <div class="stat" style="--c:var(--brand)"><div class="v">${planned ? Math.round(done / planned * 100) : 0}<small>%</small></div><div class="l">Devam oranı</div></div>
  </section>
  <p class="muted small" style="margin:14px 4px">Bir güne dokunarak gittim / gitmedim olarak işaretleyebilirsin.</p>`;
}
function openDay(k) {
  const d = fromKey(k), plan = planFor(d), l = S.log[k] || {}, isFuture = k > todayKey();
  openSheet(`<div class="grab"></div><h2 style="margin-bottom:2px">${DAY_NAMES[d.getDay()]}, ${fmtDate(d)}</h2>
    <div style="color:${colorFor(d)};font-weight:700;margin-bottom:14px">${esc(plan.title)}</div>
    ${isFuture ? '<div class="note">Gelecek bir gün. İşaretleme o gün geldiğinde yapılabilir.</div>' : `
    <div class="attend">
      <button class="btn ${l.status === 'done' ? 'sel-ok' : ''}" data-act="markday" data-k="${k}" data-v="done">${I.check} Gittim</button>
      <button class="btn ${l.status === 'missed' ? 'sel-bad' : ''}" data-act="markday" data-k="${k}" data-v="missed">${I.x} Gitmedim</button></div>
    ${l.status ? `<button class="btn block ghost sm" data-act="markday" data-k="${k}" data-v="">İşareti kaldır</button>` : ''}
    <div class="grid2" style="margin-top:10px">
      <div class="stat" style="--c:#d9480f"><div class="v">${fmt(burnedFor(k))}</div><div class="l">Yakılan kcal</div></div>
      <div class="stat" style="--c:#2456f5"><div class="v">${fmt(intakeFor(k))}</div><div class="l">Alınan kcal</div></div></div>
    <button class="btn block" style="margin-top:12px" data-act="editfood" data-k="${k}">Bu günün beslenmesini düzenle</button>`}
    <button class="btn block ghost" style="margin-top:6px" data-act="close">Kapat</button>`);
}

// ---------- KALORİ ----------
function renderFood(v) {
  const k = foodDay, d = fromKey(k), l = S.log[k] || { food: [] };
  const intake = intakeFor(k), burned = burnedFor(k), target = targetKcal(), goal = target + burned;
  const isToday = k === todayKey();
  v.innerHTML = `<section class="card">
    <div class="row between" style="margin-bottom:12px">
      <button class="btn sm" data-act="foodnav" data-n="-1" aria-label="Önceki gün">‹</button>
      <div style="text-align:center"><div style="font-weight:800">${isToday ? 'Bugün' : DAY_NAMES[d.getDay()]}</div><div class="muted tiny">${fmtDate(d)}</div></div>
      <button class="btn sm" data-act="foodnav" data-n="1" ${isToday ? 'disabled' : ''} aria-label="Sonraki gün">›</button></div>
    <div class="kcal">${kcalRing(intake, goal)}<div class="klist"><div style="--c:#2456f5"><i></i>Alınan<b>${fmt(intake)}</b></div><div style="--c:#d6d5e2"><i></i>Günlük hedef<b>${fmt(target)}</b></div><div style="--c:#ff6b2c"><i></i>Antrenman<b>+${fmt(burned)}</b></div></div></div>
  </section>
  <section class="grid2" style="margin-bottom:14px">
    ${macroBox('Protein', proteinFor(k), proteinTarget(), '#a3216f')}
    ${macroBox('Karbonhidrat', carbFor(k), carbTarget(burned), '#b45309')}
  </section>
  <section class="card"><h3>Yemek ekle</h3>
    <input id="foodSearch" placeholder="Ara: yumurta, tavuk, pilav…" autocomplete="off">
    <div class="chips" id="foodChips" style="margin:12px 0"></div>
    <details><summary class="muted small" style="font-weight:600">Listede yoksa elle ekle</summary>
    <input id="fName" placeholder="Yemek adı" style="margin-top:10px">
    <div class="grid3" style="margin-top:8px"><input id="fKcal" inputmode="numeric" placeholder="kcal"><input id="fP" inputmode="decimal" placeholder="protein g"><input id="fC" inputmode="decimal" placeholder="karb. g"></div>
    <button class="btn block primary" style="margin-top:8px" data-act="addcustom">Ekle</button></details>
  </section>
  <section class="card"><h3>Günün öğünleri</h3>
    ${(l.food || []).length ? `<div class="li tiny muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.04em"><span class="grow">Yemek</span><span class="mc">Prot.</span><span class="mc">Karb.</span><span class="mc">kcal</span><span style="width:30px"></span></div>` +
      l.food.map((f, i) => `<div class="li"><div class="grow" style="font-weight:600">${esc(f.n)}</div><span class="mc" style="color:#a3216f">${fmt1(f.p)} g</span><span class="mc" style="color:#b45309">${fmt1(f.c)} g</span><b class="mc">${fmt(f.kcal)}</b><button class="x" data-act="delfood" data-i="${i}" aria-label="Sil">×</button></div>`).join('') +
      `<div class="li" style="border-top:2px solid var(--text);font-weight:800"><span class="grow">Günlük toplam</span><span class="mc" style="color:#a3216f">${fmt1(proteinFor(k))} g</span><span class="mc" style="color:#b45309">${fmt1(carbFor(k))} g</span><span class="mc">${fmt(intake)}</span><span style="width:30px"></span></div>`
      : '<div class="muted small">Henüz bir şey eklenmedi.</div>'}
  </section>
  <section class="card"><div class="row between"><div><h3 style="margin:0 0 2px">Hesaplama</h3><div class="small muted">Bazal ${fmt(bmr())} · Günlük harcama ${fmt(tdee())} kcal</div></div><button class="btn sm" data-act="gotab" data-tab="settings">Profil</button></div></section>`;
  drawFoodChips('');
  $('#foodSearch').addEventListener('input', e => drawFoodChips(e.target.value));
}
function drawFoodChips(q) {
  q = q.toLocaleLowerCase('tr');
  const list = FOODS.filter(f => !q || f[0].toLocaleLowerCase('tr').includes(q)).slice(0, q ? 20 : 12);
  $('#foodChips').innerHTML = list.map(f => `<button class="chip" data-act="addfood" data-n="${esc(f[0])}" data-k="${f[1]}" data-p="${f[2]}" data-c="${f[3]}">${esc(f[0])}<b>${f[1]}</b></button>`).join('') || '<span class="muted small">Bulunamadı, elle ekleyebilirsin.</span>';
}
function addFood(k, n, kcal, p, c) { dayLog(k, true).food.push({ n, kcal: num(kcal), p: num(p), c: num(c) }); save(); }
const fmt1 = n => (Math.round(num(n) * 10) / 10).toLocaleString('tr-TR');
function macroBox(label, val, target, color) {
  const pct = target ? Math.min(100, val / target * 100) : 0;
  return `<div class="stat" style="--c:${color}"><div class="l" style="margin:0 0 2px">${label}</div>
    <div class="v">${fmt(val)} <small>/ ${fmt(target)} g</small></div>
    <div class="bar" style="margin-top:8px;--day:${color}"><i style="width:${pct}%"></i></div></div>`;
}

// ---------- RAPOR ----------
function rangeFor(mode, a) {
  if (mode === 'week') { const s = startOfWeek(a); return { start: s, end: addDays(s, 6), label: `${fmtDate(s)} – ${fmtDate(addDays(s, 6))}` }; }
  const s = new Date(a.getFullYear(), a.getMonth(), 1);
  return { start: s, end: new Date(a.getFullYear(), a.getMonth() + 1, 0), label: `${MONTHS[s.getMonth()]} ${s.getFullYear()}` };
}
function stats(start, end) {
  const tk = todayKey(), r = { planned: 0, done: 0, missed: 0, unmarked: 0, strength: 0, cardio: 0, burned: 0, intake: 0, foodDays: 0, cardioMin: 0, days: [] };
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const k = keyOf(d), l = S.log[k], plan = planFor(d);
    const day = { k, d: new Date(d), plan, status: l?.status || null, burned: burnedFor(k), intake: intakeFor(k) };
    r.days.push(day);
    if (k > tk) continue;
    if (plan.type !== 'rest') { r.planned++; if (!l?.status) r.unmarked++; }
    if (l?.status === 'done') { r.done++; if (plan.type === 'cardio') { r.cardio++; r.cardioMin += minutesFor(k); } else r.strength++; }
    if (l?.status === 'missed') r.missed++;
    r.burned += day.burned;
    if (day.intake > 0) { r.intake += day.intake; r.foodDays++; }
  }
  r.rate = r.planned ? Math.round(r.done / r.planned * 100) : 0;
  return r;
}
function streak() {
  let n = 0, d = new Date();
  if (!S.log[keyOf(d)]?.status) d = addDays(d, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    const st = S.log[keyOf(d)]?.status;
    if (planFor(d).type === 'rest' && st !== 'done') continue;
    if (st === 'done') n++; else break;
  }
  return n;
}
function renderReport(v) {
  const { start, end, label } = rangeFor(repMode, repAnchor), r = stats(start, end);
  const pa = repMode === 'week' ? addDays(repAnchor, -7) : new Date(repAnchor.getFullYear(), repAnchor.getMonth() - 1, 15);
  const pr = rangeFor(repMode, pa), p = stats(pr.start, pr.end);
  const delta = (a, b) => b ? `<span class="tiny" style="font-weight:700;color:${a >= b ? 'var(--ok)' : 'var(--bad)'}">${a >= b ? '▲' : '▼'} ${fmt(Math.abs(a - b))}</span>` : '';
  const avgIntake = r.foodDays ? r.intake / r.foodDays : 0;
  v.innerHTML = `
  <section class="card"><div class="row between"><button class="btn sm" data-act="repnav" data-n="-1" aria-label="Önceki">‹</button><h2 style="margin:0">${label}</h2><button class="btn sm" data-act="repnav" data-n="1" aria-label="Sonraki">›</button></div></section>
  <section class="grid2" style="margin-bottom:14px">
    <div class="stat" style="--c:var(--brand)"><div class="v">${r.rate}<small>%</small> ${delta(r.rate, p.rate)}</div><div class="l">Devam oranı · ${r.done}/${r.planned} gün</div></div>
    <div class="stat" style="--c:#7c2fe0"><div class="v">${streak()} <small>gün</small></div><div class="l">Kesintisiz seri</div></div>
    <div class="stat" style="--c:var(--ok)"><div class="v">${r.strength} <small>ağırlık</small> ${r.cardio} <small>kardiyo</small></div><div class="l">Yapılan antrenman</div></div>
    <div class="stat" style="--c:var(--bad)"><div class="v">${r.missed}</div><div class="l">Gidilmeyen${r.unmarked ? ` · ${r.unmarked} işaretsiz` : ''}</div></div>
    <div class="stat" style="--c:#d9480f"><div class="v">${fmt(r.burned)} ${delta(r.burned, p.burned)}</div><div class="l">Yakılan kcal</div></div>
    <div class="stat" style="--c:#0e7490"><div class="v">${fmt(avgIntake)}</div><div class="l">Günlük ort. alınan kcal</div></div>
  </section>
  <section class="card"><h3>Kalori</h3>${chartKcal(r.days)}
    <div class="legend"><span><i style="background:#2456f5"></i>Alınan</span><span><i style="background:#ff6b2c"></i>Yakılan</span><span><i style="background:var(--soft);height:2px"></i>Hedef</span></div></section>
  <section class="card"><h3>Devam</h3>${attendanceStrip(r.days)}</section>
  <button class="btn block primary" data-act="share">${I.share} Raporu paylaş</button>`;
  v._summary = { label, r, avgIntake };
}
function chartKcal(days) {
  const W = 320, H = 150, pb = 18, pt = 8, n = days.length, target = targetKcal();
  const max = Math.max(target * 1.15, ...days.map(d => Math.max(d.intake, d.burned))) || 1;
  const bw = W / n, y = v => H - pb - (v / max) * (H - pb - pt);
  let bars = '';
  days.forEach((d, i) => {
    const x = i * bw, w = Math.max(1.5, bw * 0.34);
    if (d.intake) bars += `<rect x="${x + bw * 0.14}" y="${y(d.intake)}" width="${w}" height="${H - pb - y(d.intake)}" rx="2" fill="#2456f5"><title>${fmtDate(d.d)}: ${fmt(d.intake)} kcal alındı</title></rect>`;
    if (d.burned) bars += `<rect x="${x + bw * 0.14 + w + 1}" y="${y(d.burned)}" width="${w}" height="${H - pb - y(d.burned)}" rx="2" fill="#ff6b2c"><title>${fmtDate(d.d)}: ${fmt(d.burned)} kcal yakıldı</title></rect>`;
    if (n <= 7 || i % 5 === 0) bars += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${n <= 7 ? DAY_SHORT[d.d.getDay()] : d.d.getDate()}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalori grafiği"><line x1="0" x2="${W}" y1="${y(target)}" y2="${y(target)}" stroke="#cbd5e1" stroke-dasharray="4 4"/><text x="${W - 2}" y="${y(target) - 4}" text-anchor="end">${fmt(target)}</text>${bars}</svg>`;
}
function attendanceStrip(days) {
  const tk = todayKey();
  return `<div class="cal">${days.map(d => {
    const cls = ['d']; if (d.k === tk) cls.push('today'); if (d.k > tk) cls.push('future');
    if (d.plan.type !== 'rest') cls.push('planned'); if (d.status) cls.push(d.status);
    return `<button class="${cls.join(' ')}" style="--dc:${colorFor(d.d)};font-size:12px" data-act="day" data-k="${d.k}"><span>${d.d.getDate()}</span><span class="tiny" style="opacity:.7;font-size:10px">${DAY_SHORT[d.d.getDay()]}</span></button>`;
  }).join('')}</div>`;
}
async function shareReport() {
  const s = $('#view')._summary; if (!s) return;
  const r = s.r;
  const txt = `FitPlan raporu: ${s.label}\nDevam: %${r.rate} (${r.done}/${r.planned} gün)\nAğırlık: ${r.strength}, kardiyo: ${r.cardio} (${fmt(r.cardioMin)} dk)\nGidilmeyen: ${r.missed}\nYakılan: ${fmt(r.burned)} kcal\nGünlük ort. alınan: ${fmt(s.avgIntake)} kcal\nSeri: ${streak()} gün`;
  try { if (navigator.share) { await navigator.share({ title: 'FitPlan raporu', text: txt }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(txt); toast('Rapor panoya kopyalandı'); } catch (e) { openSheet(`<div class="grab"></div><h2>Rapor</h2><textarea rows="9">${esc(txt)}</textarea><button class="btn block" data-act="close" style="margin-top:10px">Kapat</button>`); }
}

// ---------- PROGRAM ----------
let progWeek = null;
function renderProgram(v) {
  const today = new Date().getDay(), cur = weekIdx(new Date()), n = S.weeks.length;
  if (progWeek == null || progWeek >= n) progWeek = cur;
  const w = progWeek, isCur = w === cur;
  v.innerHTML = `<section class="card">
      <div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Haftalık döngü</h2><span class="muted small">${n} haftalık</span></div>
      <div class="wtabs">${S.weeks.map((_, i) => `<button class="${i === w ? 'on' : ''}" data-act="pweek" data-w="${i}">${weekName(i)}${i === cur ? '<i>bu hafta</i>' : ''}</button>`).join('')}<button data-act="weekadd" aria-label="Hafta ekle">+ Hafta</button></div>
      <p class="muted small" style="margin:10px 0">${n > 1 ? `Haftalar sırayla döner: ${S.weeks.map((_, i) => weekName(i)).join(' → ')} → tekrar başa. Bugün ${weekName(cur)} uygulanıyor.` : 'Tek haftalık program her hafta tekrar eder. Farklı bölgeler çalıştığın haftalar için “+ Hafta” ile yeni hafta ekle.'}</p>
      <div class="row" style="flex-wrap:wrap;gap:8px">
        ${isCur ? '' : `<button class="btn sm primary" data-act="weekcur">${weekName(w)} bu hafta olsun</button>`}
        <button class="btn sm" data-act="weekcopy">Bu haftayı kopyala</button>
        ${n > 1 ? '<button class="btn sm danger" data-act="weekdel">Haftayı sil</button>' : ''}</div>
    </section>` +
    [1, 2, 3, 4, 5, 6, 0].map(i => {
      const p = planOf(w, i), c = dayColor(i, w);
      const satir = (ad, metin) => `<li><button data-act="move" data-name="${esc(ad)}"><span class="thumb">${ANIM.thumb(ANIM.find(ad))}</span><span class="grow">${esc(metin)}</span></button></li>`;
      return `<section class="card pcard" style="--c:${c};--day:${c}"><div class="phead"><div class="grow"><div class="pd">${DAY_NAMES[i]}${i === today && isCur ? ' (bugün)' : ''}</div><div class="pt">${esc(p.title)}</div></div>
          <button class="btn sm" data-act="editday" data-i="${i}" aria-label="${DAY_NAMES[i]} gününü düzenle">Düzenle</button></div>
        ${p.type === 'strength' ? `<ul class="plist">${p.exercises.map(e => { const d = ANIM.find(e.name); return satir(e.name, d ? d.name : e.name); }).join('')}</ul>`
          : p.type === 'cardio' ? `<ul class="plist">${satir('Kardiyo', p.minutes + ' dakika kardiyo')}</ul>` : '<div class="prest">Bugün antrenman yok, kasların toparlansın.</div>'}</section>`;
    }).join('') + `<div class="note">Tüm ağırlık hareketleri 3 set × 8 tekrar. Her hareketin son setinde zorlanana kadar devam et.</div>`;
}
function editDay(i) {
  const w = progWeek ?? weekIdx(new Date());
  const p = JSON.parse(JSON.stringify(planOf(w, i)));
  const draw = () => openSheet(`<div class="grab"></div><h2>${weekName(w)} · ${DAY_NAMES[i]}</h2>
    <label class="f">Başlık<input id="pdTitle" value="${esc(p.title)}"></label>
    <div class="grid2"><label class="f">Gün türü<select id="pdType">
      <option value="strength" ${p.type === 'strength' ? 'selected' : ''}>Ağırlık</option>
      <option value="cardio" ${p.type === 'cardio' ? 'selected' : ''}>Kardiyo</option>
      <option value="rest" ${p.type === 'rest' ? 'selected' : ''}>Dinlenme</option></select></label>
    <label class="f">Süre (dk)<input id="pdMin" inputmode="numeric" value="${p.minutes || ''}"></label></div>
    ${p.type === 'strength' ? `<h3>Hareketler</h3>` + p.exercises.map((e, j) => { const d = ANIM.find(e.name); return `<div class="exrow"><div class="thumb sm">${ANIM.thumb(d)}</div>
        <div class="grow">${d ? `<div style="font-weight:650">${esc(d.name)}</div><input type="hidden" value="${esc(e.name)}" data-pe="name" data-j="${j}">` : `<input value="${esc(e.name)}" data-pe="name" data-j="${j}" placeholder="Hareket adı">`}</div>
        <button class="btn sm" data-act="exup" data-j="${j}" aria-label="Yukarı taşı">↑</button><button class="btn sm danger" data-act="exdel" data-j="${j}" aria-label="Sil">×</button></div>`; }).join('') +
      `<div class="grid2"><button class="btn primary" data-act="expick">+ Kütüphaneden ekle</button><button class="btn" data-act="exadd">+ Elle yaz</button></div>` : ''}
    <div class="grid2" style="margin-top:16px"><button class="btn" data-act="close">Vazgeç</button><button class="btn primary" data-act="pdsave">Kaydet</button></div>`);
  const sync = () => {
    p.title = $('#pdTitle').value.trim() || p.title; p.minutes = num($('#pdMin').value);
    $$('[data-pe]').forEach(el => { const e = p.exercises[+el.dataset.j]; if (e) e.name = el.value; });
  };
  editDay.ctx = {
    exadd: () => { sync(); p.exercises.push(ex('')); draw(); },
    pick: () => { sync(); openPicker(ds => { for (const d of ds) p.exercises.push(ex(d.en || d.name)); draw(); }, draw); },
    exdel: j => { sync(); p.exercises.splice(j, 1); draw(); },
    exup: j => { sync(); if (j > 0) [p.exercises[j - 1], p.exercises[j]] = [p.exercises[j], p.exercises[j - 1]]; draw(); },
    type: () => { sync(); p.type = $('#pdType').value; if (p.type === 'strength' && !p.exercises.length) p.exercises.push(ex('')); if (p.type === 'cardio' && !p.minutes) p.minutes = 45; draw(); },
    save: () => { sync(); p.exercises = p.exercises.filter(e => e.name.trim()); S.weeks[w].days[i] = p; save(); closeSheet(); render(); toast('Program kaydedildi'); },
  };
  draw();
}

// ---------- KÜTÜPHANE ----------
let libGroup = 'Tümü', libQuery = '';
const libSel = new Set();                       // programa eklenmek üzere işaretlenen hareketler (kimlik)
// arama: Türkçe harf ve ek farkına takılmaz, kelimelerin sırası önemsizdir ("makine göğüs fly" bulur)
const sadeles = t => t.toLocaleLowerCase('tr').replace(/[ığüşöçâîû]/g, c => 'igusocaiu'['ığüşöçâîû'.indexOf(c)]);
const ES = [[/\b(flys|flye|flyes)\b/g, 'fly'], [/\bmachine\b/g, 'makine'], [/\b(dumbell|dumbel|dumbbell)\b/g, 'dambil'], [/\bcable\b/g, 'kablo'], [/\bomuzlar\b/g, 'omuz'], [/\bmakina/g, 'makine'], [/\b(kelebek|butterfly)\b/g, 'pec deck']];
const aranan = t => ES.reduce((m, [a, b]) => m.replace(a, b), sadeles(t));
function libItems(group, q) {
  const kelime = aranan(q).split(/[^a-z0-9]+/).filter(Boolean).map(k => k.length > 5 ? k.replace(/(lari|leri|lar|ler|de|da|si|i)$/, '') : k);
  const uyar = m => kelime.every(k => m.includes(k)), ad = d => aranan(d.name + ' ' + (d.en || '') + ' ' + (d.ara || ''));
  const l = ANIM.list().filter(d => (group === 'Tümü' || d.group === group) && uyar(ad(d) + ' ' + aranan(d.group + ' ' + d.muscles)));
  return kelime.length ? [...l.filter(d => uyar(ad(d))), ...l.filter(d => !uyar(ad(d)))] : l; // adı uyanlar önce
}
function libGrid(items, act, sel = libSel) {
  return items.length ? `<div class="lib">${items.map(d => `<div class="libw ${sel.has(d.id) ? 'sel' : ''}" data-w="${d.id}" style="--c:${gc(d.group)}"><button class="libcard" data-act="${act}" data-id="${d.id}">
      <div class="lthumb">${ANIM.thumb(d, true)}</div>
      <div class="lt">${esc(d.name)}</div><div class="ls">${esc(d.group)}</div></button>${d.id === 'cardio' ? '' : `<button class="lsel" data-act="${act === 'libopen' ? 'libsel' : act}" data-id="${d.id}" aria-pressed="${sel.has(d.id)}" aria-label="${esc(d.name)} seç">${sel.has(d.id) ? '✓' : '+'}</button>`}</div>`).join('')}</div>`
    : '<p class="muted small" style="text-align:center;margin:24px 0">Bu aramada hareket bulunamadı.</p>';
}
function libFilters(prefix) {
  return `<input id="${prefix}Q" placeholder="Hareket ara…" value="${esc(libQuery)}" autocomplete="off" style="margin-bottom:10px">
    <div class="chips gchips">${['Tümü', ...ANIM.GROUPS].map(g => `<button class="chip ${g === libGroup ? 'on' : ''}" style="--c:${gc(g)}" data-act="${prefix}grp" data-g="${g}">${g}</button>`).join('')}</div>`;
}
// yana kayan kas grubu şeridinde seçili olanı görünür tut
function showGroup() { $$('.gchips').forEach(g => { const o = $('.on', g); if (o) g.scrollLeft = o.offsetLeft - (g.clientWidth - o.offsetWidth) / 2; }); }
function renderLibrary(v) {
  const items = libItems(libGroup, libQuery);
  v.innerHTML = `<div class="sec-title" style="margin-top:4px"><h2>Hareket kütüphanesi</h2><div class="muted small">${ANIM.list().length} hareket · resme dokun, nasıl yapıldığını izle. Programına eklemek istediklerini <b>+</b> ile seç.</div></div>
    ${libFilters('lib')}<div id="libOut">${libGrid(items, 'libopen')}</div><div id="selBar"></div>`;
  drawSelBar(); showGroup();
  $('#libQ').addEventListener('input', e => { libQuery = e.target.value; $('#libOut').innerHTML = libGrid(libItems(libGroup, libQuery), 'libopen'); });
}
// seçim çubuğu: en az bir hareket seçilince altta görünür
function drawSelBar() {
  const b = $('#selBar'); if (!b) return;
  b.innerHTML = libSel.size ? `<div class="selbar"><button class="btn sm ghost" data-act="selclear">Temizle</button><div class="grow"><b>${libSel.size}</b> hareket seçildi</div><button class="btn sm primary" data-act="seladd">Programa ekle</button></div>` : '';
}
function markCard(id, on) {
  $$(`.libw[data-w="${id}"]`).forEach(w => { w.classList.toggle('sel', on); const b = $('.lsel', w); if (b) { b.textContent = on ? '✓' : '+'; b.setAttribute('aria-pressed', on); } });
}
// seçilen hareketleri hangi güne/günlere ekleyeceğini sorar
function openAddTo(ids, onDone, ust) {
  const list = [...ids], days = new Set(); let w = progWeek != null && progWeek < S.weeks.length ? progWeek : weekIdx(new Date());
  const draw = () => {
    openSheet(`<div class="grab"></div><h2>Programa ekle</h2>
      <div class="selist">${list.map(id => `<span class="chip">${esc(ANIM.D[id].name)}${list.length > 1 ? `<button data-act="addrm" data-id="${id}" aria-label="Çıkar">×</button>` : ''}</span>`).join('')}</div>
      ${S.weeks.length > 1 ? `<h3>Hangi hafta?</h3><div class="wtabs">${S.weeks.map((_, i) => `<button class="${i === w ? 'on' : ''}" data-act="addweek" data-w="${i}">${weekName(i)}</button>`).join('')}</div>` : ''}
      <h3>Hangi gün?</h3><p class="muted small" style="margin:0 0 8px">Birden fazla gün seçebilirsin.</p>
      <div class="daypick">${[1, 2, 3, 4, 5, 6, 0].map(i => { const p = planOf(w, i), on = days.has(i); return `<button class="${on ? 'on' : ''}" style="--c:${dayColor(i, w)}" data-act="addday" data-i="${i}" aria-pressed="${on}"><b>${DAY_NAMES[i]}</b><span>${esc(p.title)}${p.type === 'strength' ? ' · ' + p.exercises.length + ' hareket' : ''}</span><i>${on ? '✓' : ''}</i></button>`; }).join('')}</div>
      ${[...days].some(i => planOf(w, i).type !== 'strength') ? '<div class="note">Seçtiğin günlerden biri dinlenme ya da kardiyo günü. Eklersen ağırlık gününe dönüşür.</div>' : ''}
      <div class="grid2" style="margin-top:16px"><button class="btn" data-act="close">Vazgeç</button><button class="btn primary" data-act="addok" ${days.size ? '' : 'disabled'}>Ekle</button></div>`, ust);
  };
  openAddTo.ctx = {
    rm: id => { list.splice(list.indexOf(id), 1); draw(); },
    week: i => { w = i; days.clear(); draw(); },
    day: i => { const y = $('#sheet').scrollTop; days.has(i) ? days.delete(i) : days.add(i); draw(); $('#sheet').scrollTop = y; },
    ok: () => {
      let n = 0, var_ = 0;
      for (const i of days) {
        const p = JSON.parse(JSON.stringify(planOf(w, i)));
        if (p.type !== 'strength') { p.type = 'strength'; p.exercises = []; p.title = [...new Set(list.map(id => ANIM.D[id].group))].slice(0, 3).join(' + '); }
        for (const id of list) {
          const d = ANIM.D[id];
          if (p.exercises.some(e => { const f = ANIM.find(e.name); return f && f.id === id; })) { var_++; continue; }
          p.exercises.push(ex(d.en || d.name)); n++;
        }
        S.weeks[w].days[i] = p;
      }
      save(); closeSheet(); if (onDone) onDone(); progWeek = w; render();
      toast(n ? `${n} hareket eklendi${var_ ? `, ${var_} tanesi zaten vardı` : ''}` : 'Bu hareketler o günde zaten var');
    },
  };
  draw();
}
function openPicker(onPick, onBack) {
  const sel = new Set();
  const btn = () => { const b = $('#pickOk'); if (b) { b.disabled = !sel.size; b.textContent = sel.size ? `${sel.size} hareketi ekle` : 'Hareket seç'; } };
  const draw = () => {
    openSheet(`<div class="grab"></div><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Kütüphaneden seç</h2><button class="btn sm" data-act="pickback">‹ Geri</button></div>
      ${libFilters('pick')}<div id="pickOut">${libGrid(libItems(libGroup, libQuery), 'pickone', sel)}</div><div class="pickfoot"><button class="btn block primary" id="pickOk" data-act="pickok"></button></div>`, onBack); btn();
    showGroup();
    $('#pickQ').addEventListener('input', e => { libQuery = e.target.value; $('#pickOut').innerHTML = libGrid(libItems(libGroup, libQuery), 'pickone', sel); });
  };
  openPicker.ctx = {
    onPick: id => { sel.has(id) ? sel.delete(id) : sel.add(id); markCard(id, sel.has(id)); btn(); },
    onOk: () => { const n = sel.size; onPick([...sel].map(id => ANIM.D[id])); toast(`${n} hareket eklendi; Kaydet'e basmayı unutma`); },
    onBack, redraw: draw };
  draw();
}

// ---------- AYARLAR ----------
function renderSettings(v) {
  const p = S.profile, st = S.settings;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  v.innerHTML = UYE.hesapKarti() + INDIR.kart() + `<section class="card"><h2>Profil</h2>
    <div class="grid2">
      <label class="f">Cinsiyet<select data-prof="sex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Erkek</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Kadın</option></select></label>
      <label class="f">Yaş<input inputmode="numeric" data-prof="age" value="${p.age}"></label>
      <label class="f">Boy (cm)<input inputmode="numeric" data-prof="height" value="${p.height}"></label>
      <label class="f">Kilo (kg)<input inputmode="decimal" data-prof="weight" value="${p.weight}"></label></div>
    <label class="f">Aktivite düzeyi<select data-prof="activity">
      ${[[1.2, 'Hareketsiz (masa başı)'], [1.375, 'Hafif aktif (haftada 1-3 gün)'], [1.55, 'Orta aktif (haftada 3-5 gün)'], [1.725, 'Çok aktif (haftada 6-7 gün)'], [1.9, 'Ağır fiziksel iş + spor']].map(([a, t]) => `<option value="${a}" ${num(p.activity) === a ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Hedef<select data-prof="goal"><option value="cut" ${p.goal === 'cut' ? 'selected' : ''}>Yağ yakmak (−500 kcal)</option><option value="maintain" ${p.goal === 'maintain' ? 'selected' : ''}>Kilomu korumak</option><option value="bulk" ${p.goal === 'bulk' ? 'selected' : ''}>Kas kazanmak (+300 kcal)</option></select></label>
    <div class="grid3"><div class="stat" style="--c:#94a3b8"><div class="v" style="font-size:18px">${fmt(bmr())}</div><div class="l">Bazal</div></div><div class="stat" style="--c:#0e7490"><div class="v" style="font-size:18px">${fmt(tdee())}</div><div class="l">Günlük harcama</div></div><div class="stat" style="--c:var(--ok)"><div class="v" style="font-size:18px">${fmt(targetKcal())}</div><div class="l">Hedef kcal</div></div></div>
    <p class="muted tiny" style="margin:12px 0 0">Mifflin-St Jeor formülüyle hesaplanan bir tahmindir; tıbbi öneri değildir.</p>
  </section>
  <section class="card"><h2>Hatırlatmalar</h2>
    <label class="f">Antrenman saati<input type="time" id="remindTime" value="${esc(st.remindTime)}"></label>
    <button class="btn block ${perm === 'default' ? 'primary' : ''}" data-act="perm" ${perm === 'unsupported' ? 'disabled' : ''}>${I.bell} ${perm === 'granted' ? 'Bildirimler açık (test et)' : perm === 'denied' ? 'Bildirimler engelli, tarayıcı ayarından aç' : perm === 'unsupported' ? 'Bu tarayıcı bildirim desteklemiyor' : 'Bildirimlere izin ver'}</button>
    <hr>
    <div style="font-weight:700;margin-bottom:4px">Telefon takvimine ekle (önerilen)</div>
    <p class="muted small" style="margin-top:0">Programın tekrarlayan takvim etkinliği olarak eklenir. Uygulama kapalıyken bile telefonun takvimi her antrenman günü hatırlatır.</p>
    <label class="f">Hatırlatma zamanı<select id="icsAlarm"><option value="0">Tam saatinde</option><option value="15">15 dk önce</option><option value="30" selected>30 dk önce</option><option value="60">1 saat önce</option></select></label>
    <button class="btn block" data-act="ics">${I.cal} Takvim dosyasını indir</button>
  </section>
  <section class="card"><h2>Akıllı saat</h2>
    <p class="muted small" style="margin-top:0">Tarayıcı uygulamaları Samsung Health, Health Connect veya Apple Sağlık verilerini okuyamaz. İki seçenek var:</p>
    <ol class="small muted" style="padding-left:18px;margin:0"><li style="margin-bottom:6px"><b>Canlı nabız:</b> Bugün ekranında “Nabız cihazı bağla” ile Bluetooth nabız yayını yapan saatine bağlan (Android + Chrome).</li>
    <li><b>Elle giriş:</b> Antrenman sonunda saatin gösterdiği kaloriyi yaz; raporlar bu değeri kullanır.</li></ol>
  </section>
  <section class="card"><h2>Veriler</h2>
    <p class="muted small" style="margin-top:0">Kayıtların hesabında saklanır; başka telefonda giriş yapınca programın gelir. İstersen ayrıca yedek dosyası da indirebilirsin.</p>
    <div class="grid2"><button class="btn" data-act="export">Yedek indir</button><label class="btn">Yedek yükle<input type="file" accept="application/json" id="importFile" hidden></label></div>
    <button class="btn block danger" style="margin-top:10px" data-act="reset">Programı varsayılana döndür</button>
  </section>
  <div class="credit">${ANIM.CREDIT}</div>
  <button class="btn block ghost" data-act="gotab" data-tab="today">‹ Geri</button>`;
  $$('[data-prof]', v).forEach(el => el.addEventListener('change', () => { const f = el.dataset.prof; S.profile[f] = (f === 'sex' || f === 'goal') ? el.value : num(el.value); save(); render(); }));
  $('#remindTime').addEventListener('change', e => { S.settings.remindTime = e.target.value; save(); scheduleReminder(); toast('Hatırlatma saati kaydedildi'); });
  $('#importFile').addEventListener('change', importData); INDIR.ciz();
}
function exportData() { download(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), `fitplan-yedek-${todayKey()}.json`); }
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try { const d = JSON.parse(rd.result); if (!(d.weeks || d.program) || !d.log) throw new Error('format'); S = hazirla(d); save(); render(); toast('Yedek yüklendi'); }
    catch (err) { toast('Bu dosya geçerli bir FitPlan yedeği değil'); }
  };
  rd.readAsText(f);
}
function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function buildICS(alarmMin) {
  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const fold = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FitPlan//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:FitPlan Antrenman'];
  const nW = S.weeks.length;
  for (let w = 0; w < nW; w++) for (let i = 0; i < 7; i++) {
    const p = planOf(w, i); if (p.type === 'rest') continue;
    // bu günün bu haftaya düşen ilk tarihi; çok haftalı döngüde her nW haftada bir tekrarlar
    let d = new Date(); while (d.getDay() !== i || weekIdx(d) !== w) d = addDays(d, 1);
    const ds = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    const desc = p.type === 'strength' ? p.exercises.map((e, j) => `${j + 1}. ${e.name}`).join('\n') + '\nHer hareket 3 set x 8 tekrar' : `${p.minutes} dakika kardiyo`;
    out.push('BEGIN:VEVENT', `UID:fitplan-${w}-${i}-${stamp}@fitplan.local`, `DTSTAMP:${stamp}`, `DTSTART:${ds}`, `DURATION:PT${Math.max(30, p.minutes || 60)}M`,
      `RRULE:FREQ=WEEKLY;INTERVAL=${nW};BYDAY=${ICS_DAYS[i]}`, `SUMMARY:${fold('Antrenman: ' + p.title)}`, `DESCRIPTION:${fold(desc)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${fold(p.title + ' zamanı')}`, `TRIGGER:-PT${alarmMin}M`, 'END:VALARM', 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}

// ---------- bildirimler ----------
let SWREG = null;
async function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'fitplan', vibrate: [200, 100, 200] };
  try { if (SWREG) await SWREG.showNotification(title, opts); else new Notification(title, opts); } catch (e) { try { new Notification(title, opts); } catch (_) {} }
}
let remindTO = null;
function scheduleReminder() {
  clearTimeout(remindTO);
  const now = new Date(), plan = planFor(now), k = todayKey();
  if (plan.type === 'rest' || S.log[k]?.status || S.settings.lastNotified === k) return;
  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const ms = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm) - now;
  const fire = () => {
    if (S.log[todayKey()]?.status) return;
    S.settings.lastNotified = todayKey(); save();
    notify(`Bugün: ${plan.title}`, plan.type === 'strength' ? plan.exercises.slice(0, 3).map(e => e.name).join(', ') + '…' : `${plan.minutes} dakika kardiyo seni bekliyor.`);
  };
  if (ms <= 0) fire(); else if (ms < 2 ** 31) remindTO = setTimeout(fire, ms);
}

// ---------- alt sayfa ----------
let ustSayfa = null; // iç içe açılan sayfada geri gidince çağrılır (bir önceki sayfayı yeniden açar)
function openSheet(html, ust) { const s = $('#sheet'); s.style.removeProperty('--day'); s.innerHTML = html; s.scrollTop = 0; s.classList.add('open'); $('#sheetBg').classList.add('open'); ustSayfa = ust || null; gecmis(); }
function closeSheet() { $('#sheet').classList.remove('open'); $('#sheetBg').classList.remove('open'); ustSayfa = null; gecmis(); setTimeout(() => { if (!$('#sheet').classList.contains('open')) $('#sheet').innerHTML = ''; }, 300); }

// ---------- telefonun geri tuşu ----------
// Açık her ekran tarayıcı geçmişinde bir basamaktır: Bugün 0, diğer sekmeler +1, açık sayfa +1, onun içinden açılan +1.
// Geri tuşu bir basamak iner; düğmeyle kapatılan ekranın basamağı da geçmişten silinir.
let basamak = history.state?.fp || 0, geriAlinan = false, gecmisSaat = 0;
const olmasiGereken = () => (UYE.acikMi() && TAB !== 'today' ? 1 : 0) + ($('#sheet').classList.contains('open') ? (ustSayfa ? 2 : 1) : 0);
function gecmis() { clearTimeout(gecmisSaat); gecmisSaat = setTimeout(gecmisEsitle, 0); }
function gecmisEsitle() {
  if (geriAlinan) return; // önceki geri alma bitince popstate yeniden çağırır
  const n = olmasiGereken();
  while (basamak < n) history.pushState({ fp: ++basamak }, '');
  if (basamak > n) { geriAlinan = true; history.go(n - basamak); }
}
window.addEventListener('popstate', e => {
  basamak = e.state?.fp || 0;
  if (geriAlinan) geriAlinan = false;
  else while (olmasiGereken() > basamak) {
    if (ustSayfa) { const f = ustSayfa; ustSayfa = null; f(); }
    else if ($('#sheet').classList.contains('open')) closeSheet();
    else go('today');
  }
  gecmis();
});
window.addEventListener('load', gecmis);
$('#sheetBg').addEventListener('click', closeSheet);

// ---------- olaylar ----------
document.addEventListener('click', async e => {
  const stage = e.target.closest('#stage');
  if (stage && ($('.f2', stage) || $('video', stage))) {
    const paused = stage.classList.toggle('is-paused');
    const v = $('video', stage); if (v) { paused ? v.pause() : v.play(); }
    stage.querySelector('.paused')?.remove();
    if (paused) stage.insertAdjacentHTML('beforeend', `<div class="paused"><span>${I.play}</span></div>`);
    $('.hint', stage).textContent = paused ? 'Oynatmak için dokun' : 'Durdurmak için dokun';
    return;
  }
  const t = e.target.closest('[data-act], [data-tab]'); if (!t) return;
  if (t.closest('#tabs')) { go(t.dataset.tab); return; }
  const a = t.dataset.act, k = todayKey();
  switch (a) {
    case 'gotab': closeSheet(); go(t.dataset.tab); break;
    case 'close': closeSheet(); break;
    case 'move': openMove(t.dataset.name); break;
    case 'medya': INDIR.basla(true); break;
    case 'slow': { const st = $('#stage'); if (!st) break; const slow = st.classList.toggle('is-slow'); const v = $('video', st); if (v) v.playbackRate = slow ? 0.5 : 1; t.textContent = slow ? 'Normal hız' : 'Yavaş'; t.classList.toggle('primary', slow); break; }
    case 'mark': { const l = dayLog(k, true); l.status = l.status === t.dataset.v ? null : t.dataset.v; save(); render(); if (l.status === 'done') { vibrate(60); toast('Kaydedildi, iyi iş!'); } break; }
    case 'markday': { const l = dayLog(t.dataset.k, true); l.status = t.dataset.v || null; save(); closeSheet(); render(); break; }
    case 'cardio': toggleCardio(); break;
    case 'cardiosave': {
      const l = dayLog(k, true), m = Math.round(cardioElapsed() / 60);
      if (m < 1) { toast('Önce sayacı başlat'); break; }
      l.cardioMin = m; l.status = 'done';
      let c = JSON.parse(sessionStorage.getItem('cardio') || 'null'); if (c?.start) toggleCardio();
      save(); render(); toast(`${m} dakika kaydedildi`); break;
    }
    case 'hr': connectHR(); break;
    case 'hrsave': { const l = dayLog(k, true); l.burned = Math.round(HR.kcal); save(); render(); toast('Kalori kaydedildi'); break; }
    case 'day': openDay(t.dataset.k); break;
    case 'calnav': calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +t.dataset.n, 1); render(); break;
    case 'editfood': foodDay = t.dataset.k; closeSheet(); go('food'); break;
    case 'foodnav': { const d = addDays(fromKey(foodDay), +t.dataset.n); if (keyOf(d) <= todayKey()) { foodDay = keyOf(d); render(); } break; }
    case 'addfood': addFood(foodDay, t.dataset.n, t.dataset.k, t.dataset.p, t.dataset.c); render(); toast('Eklendi'); break;
    case 'addcustom': { const n = $('#fName').value.trim(), kc = num($('#fKcal').value); if (!n || !kc) { toast('Yemek adı ve kalori gerekli'); break; } addFood(foodDay, n, kc, $('#fP').value, $('#fC').value); render(); break; }
    case 'delfood': S.log[foodDay].food.splice(+t.dataset.i, 1); save(); render(); break;
    case 'repmode': repMode = t.dataset.v; render(); break;
    case 'repnav': repAnchor = repMode === 'week' ? addDays(repAnchor, 7 * t.dataset.n) : new Date(repAnchor.getFullYear(), repAnchor.getMonth() + +t.dataset.n, 15); render(); break;
    case 'share': shareReport(); break;
    case 'editday': editDay(+t.dataset.i); break;
    case 'pweek': progWeek = +t.dataset.w; render(); break;
    case 'weekadd': { const n = S.weeks.length; S.weeks.push({ days: JSON.parse(JSON.stringify(S.weeks[progWeek ?? 0].days)) }); progWeek = n; save(); render(); toast(`${weekName(n)} eklendi; günleri düzenleyebilirsin`); break; }
    case 'weekcopy': { const n = S.weeks.length; S.weeks.push({ days: JSON.parse(JSON.stringify(S.weeks[progWeek].days)) }); progWeek = n; save(); render(); toast(`${weekName(n)} olarak kopyalandı`); break; }
    case 'weekdel': {
      if (S.weeks.length < 2 || !confirm(`${weekName(progWeek)} silinsin mi? (Geçmiş kayıtlar silinmez)`)) break;
      const cur = weekIdx(new Date()); S.weeks.splice(progWeek, 1);
      setCurrentWeek(Math.min(cur > progWeek ? cur - 1 : cur, S.weeks.length - 1)); progWeek = null; save(); render(); break;
    }
    case 'weekcur': setCurrentWeek(progWeek); save(); render(); toast(`Bu hafta artık ${weekName(progWeek)}`); break;
    case 'expick': editDay.ctx.pick(); break;
    case 'pickone': openPicker.ctx.onPick(t.dataset.id); break;
    case 'pickok': openPicker.ctx.onOk(); break;
    case 'libsel': { const id = t.dataset.id; libSel.has(id) ? libSel.delete(id) : libSel.add(id); markCard(id, libSel.has(id)); drawSelBar(); break; }
    case 'selclear': libSel.clear(); render(); break;
    case 'seladd': openAddTo(libSel, () => libSel.clear()); break;
    case 'addone': { const id = t.dataset.id; openAddTo([id], () => libSel.delete(id), () => openMove(null, id)); break; }
    case 'addrm': openAddTo.ctx.rm(t.dataset.id); break;
    case 'addweek': openAddTo.ctx.week(+t.dataset.w); break;
    case 'addday': openAddTo.ctx.day(+t.dataset.i); break;
    case 'addok': openAddTo.ctx.ok(); break;
    case 'pickback': openPicker.ctx.onBack(); break;
    case 'pickgrp': libGroup = t.dataset.g; openPicker.ctx.redraw(); break;
    case 'libgrp': libGroup = t.dataset.g; render(); break;
    case 'libopen': openMove(null, t.dataset.id); break;
    case 'track': trackMode = t.dataset.v; render(); break;
    case 'exadd': editDay.ctx.exadd(); break;
    case 'exdel': editDay.ctx.exdel(+t.dataset.j); break;
    case 'exup': editDay.ctx.exup(+t.dataset.j); break;
    case 'pdsave': editDay.ctx.save(); break;
    case 'perm': {
      if (!('Notification' in window)) break;
      const r = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (r === 'granted') { S.settings.notify = true; save(); notify('FitPlan bildirimleri açık', 'Antrenman günlerinde hatırlatma alacaksın.'); scheduleReminder(); }
      render(); break;
    }
    case 'ics': download(new Blob([buildICS(+$('#icsAlarm').value)], { type: 'text/calendar' }), 'fitplan-antrenman.ics'); toast('Dosyayı açıp takvimine ekle'); break;
    case 'export': exportData(); break;
    case 'reset': if (confirm('Program varsayılana (tek hafta) dönsün mü? (Geçmiş kayıtlar silinmez)')) { S.weeks = [{ days: JSON.parse(JSON.stringify(DEFAULT_PROGRAM)) }]; progWeek = null; save(); render(); toast('Program sıfırlandı'); } break;
    default: if (a) UYE.tikla(a, t);
  }
});
document.addEventListener('change', e => {
  const t = e.target, a = t.dataset.act, k = todayKey();
  if (t.id === 'pdType') { editDay.ctx.type(); return; }
  if (a === 'burned') { const l = dayLog(k, true); l.burned = t.value === '' ? null : num(t.value); save(); render(); }
});
$('#btnSettings').addEventListener('click', () => go('settings'));
$('#btnYonetici').addEventListener('click', () => go('admin'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && UYE.acikMi()) { scheduleReminder(); if (!$('#sheet').classList.contains('open') && TAB !== 'admin' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) render(); } });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => { SWREG = r; }).catch(() => {});
  navigator.serviceWorker.ready.then(r => { SWREG = r; });
}
// açılış uyelik.js içinde: önce giriş denetlenir
