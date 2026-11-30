'use strict';
/* FitPlan — kişisel antrenman, devam takibi, kalori ve rapor uygulaması.
   Tüm veriler bu cihazda (localStorage) saklanır. */

// ---------- sabitler ----------
const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const MET = { strength: 5.0, cardio: 7.0 }; // yaklaşık MET değerleri
const STORE_KEY = 'fitplan.v1';

const ex = (name, sets = 3, reps = 8) => ({ name, sets, reps, lastFailure: true });

const DEFAULT_PROGRAM = {
  1: { title: 'Göğüs + Omuz', type: 'strength', color: '#5aa9ff', minutes: 60, exercises: [
    ex('Incline Dumbbell Press'), ex('Machine Chest Press'), ex('Machine Decline Chest Press'),
    ex('Machine Fly (Pec Deck)'), ex('Dumbbell Lateral Raise'), ex('EZ Bar Upright Row'),
    ex('Face Pull (halat ile yüze çekiş)')] },
  2: { title: 'Kardiyo', type: 'cardio', color: '#a98bff', minutes: 45, exercises: [] },
  3: { title: 'Sırt + Biceps', type: 'strength', color: '#3ddc97', minutes: 60, exercises: [
    ex('Deadlift'), ex('Wide Grip Seated Cable Row'), ex('Wide Grip Lat Pulldown'),
    ex('Straight Arm Cable Pulldown'), ex('Alternating Dumbbell Biceps Curl'), ex('Cable Biceps Curl'),
    ex('Single Arm Bayesian Cable Curl')] },
  4: { title: 'Kardiyo', type: 'cardio', color: '#f2b84b', minutes: 45, exercises: [] },
  5: { title: 'Bacak + Triceps', type: 'strength', color: '#ef6b6b', minutes: 60, exercises: [
    ex('Leg Extension'), ex('Hack Squat'), ex('Horizontal Leg Press'), ex('Machine Calf Raise'),
    ex('Triceps Pushdown'), ex('Overhead Cable Triceps Extension'), ex('Dips (Parallel Bar)')] },
  6: { title: 'Kardiyo', type: 'cardio', color: '#19a5a5', minutes: 45, exercises: [] },
  0: { title: 'Dinlenme', type: 'rest', color: '#8a9aab', minutes: 0, exercises: [] },
};

// porsiyon başına yaklaşık değerler
const FOODS = [
  ['Yumurta (1 adet)', 75, 6], ['Haşlanmış yumurta beyazı (1)', 17, 4], ['Beyaz peynir (30 g)', 80, 5],
  ['Kaşar peyniri (30 g)', 110, 7], ['Lor peyniri (100 g)', 90, 12], ['Yoğurt (200 g)', 120, 7],
  ['Süzme yoğurt (150 g)', 150, 15], ['Süt (1 bardak)', 120, 7], ['Ayran (1 bardak)', 75, 4],
  ['Tam buğday ekmek (1 dilim)', 70, 3], ['Beyaz ekmek (1 dilim)', 80, 2.5], ['Yulaf (50 g)', 190, 7],
  ['Pirinç pilavı (1 porsiyon)', 260, 5], ['Bulgur pilavı (1 porsiyon)', 200, 6], ['Makarna (1 porsiyon)', 300, 10],
  ['Tavuk göğsü ızgara (150 g)', 250, 46], ['Köfte (4 adet)', 300, 22], ['Kırmızı et ızgara (150 g)', 330, 38],
  ['Ton balığı (1 kutu, süzülmüş)', 180, 38], ['Somon (150 g)', 310, 32], ['Kuru fasulye (1 porsiyon)', 280, 15],
  ['Mercimek çorbası (1 kase)', 180, 9], ['Nohut yemeği (1 porsiyon)', 270, 13], ['Zeytinyağlı sebze (1 porsiyon)', 160, 3],
  ['Salata (yağlı)', 120, 2], ['Muz (1 orta)', 105, 1.3], ['Elma (1 orta)', 95, 0.5],
  ['Ceviz (30 g)', 195, 4.5], ['Badem (30 g)', 175, 6], ['Fıstık ezmesi (1 yk)', 95, 4],
  ['Protein tozu (1 ölçek)', 120, 24], ['Zeytin (10 adet)', 50, 0.4], ['Bal (1 tk)', 64, 0],
  ['Döner dürüm', 650, 30], ['Lahmacun (1 adet)', 280, 12], ['Simit (1 adet)', 320, 10],
  ['Kola (330 ml)', 140, 0], ['Türk kahvesi (şekersiz)', 5, 0],
];

// ---------- durum ----------
const defaultState = () => ({
  profile: { sex: 'm', age: 30, height: 178, weight: 80, activity: 1.55, goal: 'maintain' },
  program: JSON.parse(JSON.stringify(DEFAULT_PROGRAM)),
  log: {},
  settings: { notify: false, remindTime: '18:00', lastNotified: '' },
});

let S = load();
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const d = JSON.parse(raw), def = defaultState();
    return { ...def, ...d, profile: { ...def.profile, ...d.profile }, settings: { ...def.settings, ...d.settings }, program: d.program || def.program, log: d.log || {} };
  } catch (e) { return defaultState(); }
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }

// ---------- yardımcılar ----------
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const todayKey = () => keyOf(new Date());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfWeek = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); };
const fmt = n => Math.round(n).toLocaleString('tr-TR');
const fmtDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };

function dayLog(k, create = false) {
  if (!S.log[k] && create) S.log[k] = { status: null, sets: {}, cardioMin: 0, burned: null, burnedSrc: null, food: [], minutes: null };
  return S.log[k];
}
const planFor = d => S.program[d.getDay()] || { type: 'rest', title: 'Dinlenme', exercises: [] };

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

// ---------- kalori hesapları ----------
function bmr() { // Mifflin-St Jeor
  const p = S.profile;
  return 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
}
function tdee() { return bmr() * num(S.profile.activity); }
function targetKcal() {
  const g = S.profile.goal;
  return tdee() + (g === 'cut' ? -500 : g === 'bulk' ? 300 : 0);
}
function proteinTarget() { return S.profile.weight * (S.profile.goal === 'cut' ? 2.0 : 1.8); }
function estimateBurn(type, minutes) {
  if (!minutes || type === 'rest') return 0;
  return MET[type] * S.profile.weight * minutes / 60;
}
// Keytel ve ark. (2005) nabız tabanlı kalori formülü — kcal/dk
function keytelPerMin(hr) {
  const p = S.profile;
  const v = p.sex === 'm'
    ? (-55.0969 + 0.6309 * hr + 0.1988 * p.weight + 0.2017 * p.age) / 4.184
    : (-20.4022 + 0.4472 * hr - 0.1263 * p.weight + 0.074 * p.age) / 4.184;
  return Math.max(0, v);
}
function burnedFor(k) {
  const l = S.log[k]; if (!l || l.status !== 'done') return 0;
  if (l.burned != null && l.burned !== '') return num(l.burned);
  const plan = planFor(fromKey(k));
  const mins = l.minutes != null ? l.minutes : (plan.type === 'cardio' ? (l.cardioMin || plan.minutes) : plan.minutes);
  return estimateBurn(plan.type === 'rest' ? 'cardio' : plan.type, mins);
}
const intakeFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.kcal), 0);
const proteinFor = k => (S.log[k]?.food || []).reduce((a, f) => a + num(f.p), 0);

// ---------- yönlendirme ----------
let TAB = 'today';
let calMonth = new Date(); calMonth.setDate(1);
let repMode = 'week', repAnchor = new Date();
let foodDay = todayKey();

function go(tab) {
  TAB = tab;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  render();
  window.scrollTo(0, 0);
}
function render() {
  const d = new Date();
  $('#topDate').textContent = `${DAY_NAMES[d.getDay()]}, ${fmtDate(d)} ${d.getFullYear()}`;
  const v = $('#view');
  ({ today: renderToday, calendar: renderCalendar, food: renderFood, report: renderReport, program: renderProgram, settings: renderSettings }[TAB])(v);
}

// ---------- BUGÜN ----------
let restTimer = null, restLeft = 0;
let cardioTimer = null;

function lastPerformance(name, beforeKey) {
  const keys = Object.keys(S.log).filter(k => k < beforeKey).sort().reverse();
  for (const k of keys) {
    const l = S.log[k]; const plan = planFor(fromKey(k));
    const idx = plan.exercises.findIndex(e => e.name === name);
    if (idx < 0 || !l.sets) continue;
    const sets = (l.sets[name] || []).filter(s => s && (s.w || s.r));
    if (sets.length) return { key: k, sets };
  }
  return null;
}

function renderToday(v) {
  const k = todayKey(), d = new Date(), plan = planFor(d), l = dayLog(k) || {};
  const status = l.status;
  const tomorrow = planFor(addDays(d, 1));
  let html = '';

  const [hh, mm] = (S.settings.remindTime || '18:00').split(':').map(Number);
  const late = d.getHours() * 60 + d.getMinutes() >= hh * 60 + mm;
  if (plan.type !== 'rest' && !status && late) html += `<div class="banner">⏰ Bugün <b>${esc(plan.title)}</b> günü ve henüz işaretlenmedi.</div>`;

  html += `<section class="card hero">
    <div class="row between"><span class="daytype">${plan.type === 'strength' ? 'Ağırlık' : plan.type === 'cardio' ? 'Kardiyo' : 'Dinlenme'} günü</span>
    ${status === 'done' ? '<span class="pill done">✓ Gittim</span>' : status === 'missed' ? '<span class="pill missed">✕ Gitmedim</span>' : ''}</div>
    <div class="big">${esc(plan.title)}</div>
    <div class="muted small">${plan.type === 'strength' ? `${plan.exercises.length} hareket · ${plan.exercises[0]?.sets || 3}×${plan.exercises[0]?.reps || 8} · son set tükeniş` : plan.type === 'cardio' ? `${plan.minutes} dakika kardiyo` : 'Bugün antrenman planlı değil. Toparlanma günü.'}</div>
    ${plan.type !== 'rest' ? `<div class="grid2" style="margin-top:12px">
      <button class="btn ${status === 'done' ? 'primary' : ''}" data-act="mark" data-v="done">✓ Gittim</button>
      <button class="btn ${status === 'missed' ? 'danger' : ''}" data-act="mark" data-v="missed">✕ Gitmedim</button></div>` : ''}
  </section>`;

  // kalori özeti
  const intake = intakeFor(k), burned = burnedFor(k), target = targetKcal();
  html += `<section class="grid3" style="margin-bottom:12px">
    <div class="stat"><div class="v">${fmt(intake)}</div><div class="l">Alınan kcal</div></div>
    <div class="stat"><div class="v">${fmt(burned)}</div><div class="l">Yakılan (antr.)</div></div>
    <div class="stat"><div class="v">${fmt(target + burned - intake)}</div><div class="l">Kalan kcal</div></div>
  </section>`;

  if (plan.type === 'strength') {
    let doneEx = 0;
    const exHtml = plan.exercises.map((e, i) => {
      const sets = (l.sets && l.sets[e.name]) || [];
      const complete = sets.length >= e.sets && sets.slice(0, e.sets).every(s => s && s.done);
      if (complete) doneEx++;
      const prev = lastPerformance(e.name, k);
      const prevTxt = prev ? `Geçen sefer: ${prev.sets.map(s => `${s.w || 0}kg×${s.r || 0}`).join(', ')}` : '';
      let rows = '';
      for (let si = 0; si < e.sets; si++) {
        const s = sets[si] || {};
        const ph = prev?.sets[si] || {};
        const isFail = e.lastFailure && si === e.sets - 1;
        rows += `<span class="sl">${isFail ? '<span class="fail">Set ' + (si + 1) + ' 🔥</span>' : 'Set ' + (si + 1)}</span>
          <input inputmode="decimal" placeholder="${esc(ph.w || 'kg')}" value="${esc(s.w ?? '')}" data-act="set" data-ex="${esc(e.name)}" data-si="${si}" data-f="w" aria-label="kg">
          <input inputmode="numeric" placeholder="${isFail ? 'max' : e.reps}" value="${esc(s.r ?? '')}" data-act="set" data-ex="${esc(e.name)}" data-si="${si}" data-f="r" aria-label="tekrar">
          <button class="chk ${s.done ? 'on' : ''}" data-act="setdone" data-ex="${esc(e.name)}" data-si="${si}" aria-label="Set tamam">✓</button>`;
      }
      return `<div class="ex ${complete ? 'complete' : ''}">
        <div class="ex-h"><div class="ex-n">${complete ? '✓' : i + 1}</div><div class="grow"><div class="ex-t">${esc(e.name)}</div>
        <div class="muted tiny">${e.sets} set × ${e.reps} tekrar${e.lastFailure ? ' · son set tükenişe kadar' : ''}</div></div></div>
        ${prevTxt ? `<div class="prev muted tiny">${esc(prevTxt)}</div>` : ''}
        <div class="sets"><span class="sl"></span><span class="sl" style="text-align:center">kg</span><span class="sl" style="text-align:center">tekrar</span><span></span>${rows}</div>
      </div>`;
    }).join('');
    html += `<section class="card">
      <div class="row between"><h2 style="margin:0">Hareketler</h2><span class="muted small">${doneEx}/${plan.exercises.length}</span></div>
      <div class="bar" style="margin:10px 0 4px"><i style="width:${plan.exercises.length ? doneEx / plan.exercises.length * 100 : 0}%"></i></div>
      ${exHtml}
    </section>
    <section class="card"><div class="row between"><div><h3 style="margin:0">Set arası dinlenme</h3><div class="timer" id="restT" style="font-size:30px;text-align:left">${restTimer ? mmss(restLeft) : '00:00'}</div></div>
      <div class="row"><button class="btn sm" data-act="rest" data-s="60">60 sn</button><button class="btn sm" data-act="rest" data-s="90">90 sn</button><button class="btn sm" data-act="rest" data-s="120">2 dk</button></div></div></section>`;
  }

  if (plan.type === 'cardio') {
    const mins = l.cardioMin || 0, goal = plan.minutes || 45;
    html += `<section class="card"><h2>Kardiyo sayacı</h2>
      <div class="timer" id="cardioT">${mmss(cardioElapsed())}</div>
      <div class="bar"><i id="cardioBar" style="width:${Math.min(100, cardioElapsed() / (goal * 60) * 100)}%"></i></div>
      <div class="muted small" style="margin:6px 0 12px">Hedef: ${goal} dk · Kaydedilen: ${mins} dk</div>
      <div class="grid2"><button class="btn primary" data-act="cardio">${cardioTimer ? '⏸ Durdur' : '▶ Başlat'}</button>
      <button class="btn" data-act="cardiosave">Süreyi kaydet</button></div>
      <label class="f" style="margin-top:12px">Ya da süreyi elle gir (dk)<input inputmode="numeric" value="${mins || ''}" placeholder="${goal}" data-act="cardiomin"></label>
    </section>`;
  }

  if (plan.type !== 'rest') {
    html += `<section class="card"><h2>Yakılan kalori</h2>
      <div class="muted small" style="margin-bottom:10px">Akıllı saatinin gösterdiği değeri girebilir, nabız bandını/saatini Bluetooth ile bağlayabilir ya da tahmini değeri kullanabilirsin.</div>
      <div class="grid2"><label class="f">Saatten (kcal)<input inputmode="numeric" value="${esc(l.burned ?? '')}" placeholder="${fmt(estimateBurn(plan.type, plan.type === 'cardio' ? (l.cardioMin || plan.minutes) : (l.minutes ?? plan.minutes)))}" data-act="burned"></label>
      <label class="f">Süre (dk)<input inputmode="numeric" value="${esc(l.minutes ?? '')}" placeholder="${plan.type === 'cardio' ? (l.cardioMin || plan.minutes) : plan.minutes}" data-act="minutes"></label></div>
      <button class="btn block" data-act="hr">❤ Nabız cihazı bağla (Bluetooth)</button>
      <div id="hrBox"></div>
    </section>`;
  }

  html += `<section class="card"><div class="row between"><div><h3 style="margin:0">Yarın</h3><div style="font-weight:650">${esc(tomorrow.title)}</div></div>
    <button class="btn sm" data-act="gotab" data-tab="program">Programı gör</button></div></section>`;

  v.innerHTML = html;
  if (HR.device) renderHR();
}

function mmss(sec) { sec = Math.max(0, Math.round(sec)); return `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }

// kardiyo sayacı (sayfa yenilense de devam eder)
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
    const el = $('#cardioT'); const plan = planFor(new Date()); const e = cardioElapsed();
    if (el) { el.textContent = mmss(e); const b = $('#cardioBar'); if (b) b.style.width = Math.min(100, e / ((plan.minutes || 45) * 60) * 100) + '%'; }
    if (!cardioTimer._done && e >= (plan.minutes || 45) * 60) { cardioTimer._done = true; vibrate([300, 150, 300]); notify('Kardiyo hedefi tamam! 🎉', `${plan.minutes} dakikayı doldurdun.`); }
  }, 1000);
}
(function resumeCardio() { const c = JSON.parse(sessionStorage.getItem('cardio') || 'null'); if (c && c.start && c.day === todayKey()) startCardioTick(); })();

function startRest(sec) {
  clearInterval(restTimer); restLeft = sec;
  const tick = () => {
    const el = $('#restT'); if (el) el.textContent = mmss(restLeft);
    if (restLeft <= 0) { clearInterval(restTimer); restTimer = null; vibrate([200, 100, 200]); toast('Dinlenme bitti — sıradaki set!'); return; }
    restLeft--;
  };
  restTimer = setInterval(tick, 1000); tick();
}

// ---------- Bluetooth nabız ----------
const HR = { device: null, bpm: 0, samples: [], kcal: 0, lastT: 0, avg: 0, max: 0 };
async function connectHR() {
  if (!navigator.bluetooth) {
    openSheet(`<h2>Bluetooth desteklenmiyor</h2><p class="muted">Bu tarayıcı Web Bluetooth desteklemiyor. Android'de <b>Chrome</b> ile açarsan nabız cihazına bağlanabilirsin. iPhone Safari bu özelliği desteklemez.</p>
      <p class="muted">Alternatif: antrenman bitince saatinin uygulamasında görünen kaloriyi “Saatten (kcal)” alanına yaz.</p><button class="btn block" data-act="close">Tamam</button>`);
    return;
  }
  try {
    const device = await navigator.bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
    const server = await device.gatt.connect();
    const svc = await server.getPrimaryService('heart_rate');
    const ch = await svc.getCharacteristic('heart_rate_measurement');
    await ch.startNotifications();
    HR.device = device; HR.samples = []; HR.kcal = 0; HR.lastT = Date.now(); HR.max = 0;
    ch.addEventListener('characteristicvaluechanged', ev => {
      const dv = ev.target.value; const flags = dv.getUint8(0);
      const bpm = flags & 1 ? dv.getUint16(1, true) : dv.getUint8(1);
      const now = Date.now(); const dtMin = (now - HR.lastT) / 60000; HR.lastT = now;
      if (bpm > 0) { HR.bpm = bpm; HR.samples.push(bpm); HR.max = Math.max(HR.max, bpm); if (dtMin < 0.5) HR.kcal += keytelPerMin(bpm) * dtMin; }
      HR.avg = HR.samples.reduce((a, b) => a + b, 0) / HR.samples.length;
      renderHR();
    });
    device.addEventListener('gattserverdisconnected', () => { toast('Nabız cihazı bağlantısı koptu'); renderHR(true); });
    toast(`${device.name || 'Cihaz'} bağlandı`);
    renderHR();
  } catch (e) {
    if (e.name !== 'NotFoundError') toast('Bağlanılamadı: ' + e.message);
  }
}
function renderHR(disconnected) {
  const box = $('#hrBox'); if (!box || !HR.device) return;
  box.innerHTML = `<div class="card" style="margin:12px 0 0;background:var(--panel2)">
    <div class="hr"><span class="heart" style="${disconnected ? 'animation:none;opacity:.4' : ''}">♥</span><span class="bpm">${HR.bpm || '--'}</span><span class="muted">bpm</span>
    <span class="grow"></span><div style="text-align:right"><div style="font-weight:800;font-size:20px">${fmt(HR.kcal)} kcal</div><div class="muted tiny">ort ${fmt(HR.avg)} · max ${HR.max}</div></div></div>
    <button class="btn block sm" style="margin-top:10px" data-act="hrsave">Bu kaloriyi bugüne kaydet</button></div>`;
}

// ---------- TAKVİM ----------
function renderCalendar(v) {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const tk = todayKey();
  let cells = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(d => `<div class="wd">${d}</div>`).join('');
  for (let i = 0; i < offset; i++) cells += '<div class="d out"></div>';
  let done = 0, missed = 0, planned = 0;
  for (let dd = 1; dd <= days; dd++) {
    const date = new Date(y, m, dd), k = keyOf(date), l = S.log[k], plan = planFor(date);
    const cls = ['d'];
    if (k === tk) cls.push('today');
    if (k > tk) cls.push('future');
    if (plan.type !== 'rest') { cls.push('planned'); if (k <= tk) planned++; }
    if (l?.status === 'done') { cls.push('done'); done++; }
    if (l?.status === 'missed') { cls.push('missed'); missed++; }
    cells += `<button class="${cls.join(' ')}" data-act="day" data-k="${k}">${dd}</button>`;
  }
  v.innerHTML = `<section class="card">
    <div class="row between" style="margin-bottom:12px">
      <button class="btn sm" data-act="calnav" data-n="-1" aria-label="Önceki ay">‹</button>
      <h2 style="margin:0">${MONTHS[m]} ${y}</h2>
      <button class="btn sm" data-act="calnav" data-n="1" aria-label="Sonraki ay">›</button></div>
    <div class="cal">${cells}</div>
    <div class="legend"><span><i style="background:rgba(61,220,151,.5)"></i>Gittim</span><span><i style="background:rgba(239,107,107,.5)"></i>Gitmedim</span><span><i style="background:var(--muted);border-radius:50%;width:6px;height:6px"></i>Planlı gün</span></div>
  </section>
  <section class="grid3">
    <div class="stat"><div class="v" style="color:var(--accent)">${done}</div><div class="l">Gidilen</div></div>
    <div class="stat"><div class="v" style="color:var(--bad)">${missed}</div><div class="l">Gidilmeyen</div></div>
    <div class="stat"><div class="v">${planned ? Math.round(done / planned * 100) : 0}<small>%</small></div><div class="l">Devam oranı</div></div>
  </section>
  <p class="muted small" style="margin-top:12px">Bir güne dokunarak “gittim / gitmedim” işaretleyebilir, o günün detayını görebilirsin.</p>`;
}

function openDay(k) {
  const d = fromKey(k), plan = planFor(d), l = S.log[k] || {}, isFuture = k > todayKey();
  const vol = volumeFor(k), sets = setsFor(k);
  openSheet(`<div class="grab"></div><h2>${DAY_NAMES[d.getDay()]}, ${fmtDate(d)}</h2>
    <div class="muted" style="margin-bottom:12px">${esc(plan.title)}${plan.type === 'cardio' ? ` · ${plan.minutes} dk` : ''}</div>
    ${isFuture ? '<div class="note">Gelecek bir gün — işaretleme o gün gelince yapılabilir.</div>' : `
    <div class="grid3" style="margin-bottom:12px">
      <button class="btn ${l.status === 'done' ? 'primary' : ''}" data-act="markday" data-k="${k}" data-v="done">✓ Gittim</button>
      <button class="btn ${l.status === 'missed' ? 'danger' : ''}" data-act="markday" data-k="${k}" data-v="missed">✕ Gitmedim</button>
      <button class="btn ghost" data-act="markday" data-k="${k}" data-v="">Temizle</button></div>
    <div class="grid3">
      <div class="stat"><div class="v">${fmt(burnedFor(k))}</div><div class="l">Yakılan kcal</div></div>
      <div class="stat"><div class="v">${fmt(intakeFor(k))}</div><div class="l">Alınan kcal</div></div>
      <div class="stat"><div class="v">${sets}</div><div class="l">Set · ${fmt(vol)} kg</div></div>
    </div>
    <button class="btn block" style="margin-top:12px" data-act="editfood" data-k="${k}">Bu günün beslenmesini düzenle</button>`}
    <button class="btn block ghost" style="margin-top:8px" data-act="close">Kapat</button>`);
}
const setsFor = k => Object.values(S.log[k]?.sets || {}).reduce((a, arr) => a + arr.filter(s => s && s.done).length, 0);
const volumeFor = k => Object.values(S.log[k]?.sets || {}).reduce((a, arr) => a + arr.filter(s => s && s.done).reduce((b, s) => b + num(s.w) * num(s.r), 0), 0);

// ---------- KALORİ ----------
function renderFood(v) {
  const k = foodDay, d = fromKey(k), l = S.log[k] || { food: [] };
  const intake = intakeFor(k), burned = burnedFor(k), target = targetKcal(), prot = proteinFor(k), pt = proteinTarget();
  const pct = Math.min(100, intake / (target + burned) * 100);
  const over = intake > target + burned;
  const isToday = k === todayKey();
  v.innerHTML = `<section class="card">
    <div class="row between" style="margin-bottom:10px">
      <button class="btn sm" data-act="foodnav" data-n="-1" aria-label="Önceki gün">‹</button>
      <div style="text-align:center"><div style="font-weight:700">${isToday ? 'Bugün' : DAY_NAMES[d.getDay()]}</div><div class="muted tiny">${fmtDate(d)}</div></div>
      <button class="btn sm" data-act="foodnav" data-n="1" ${isToday ? 'disabled' : ''} aria-label="Sonraki gün">›</button></div>
    <div class="row between"><div><div class="muted small">Alınan / Hedef</div><div style="font-size:26px;font-weight:800">${fmt(intake)} <span class="muted" style="font-size:16px">/ ${fmt(target + burned)} kcal</span></div></div>
    <div style="text-align:right"><div class="muted small">Kalan</div><div style="font-size:20px;font-weight:800;color:${over ? 'var(--bad)' : 'var(--accent)'}">${fmt(target + burned - intake)}</div></div></div>
    <div class="bar ${over ? 'bad' : ''}" style="margin:10px 0"><i style="width:${pct}%"></i></div>
    <div class="row between small muted"><span>Günlük hedef ${fmt(target)} + antrenman ${fmt(burned)}</span><span>Protein ${fmt(prot)} / ${fmt(pt)} g</span></div>
  </section>
  <section class="card"><h2>Yemek ekle</h2>
    <input id="foodSearch" placeholder="Ara: yumurta, tavuk, pilav…" autocomplete="off">
    <div class="chips" id="foodChips" style="margin:10px 0"></div>
    <details><summary class="muted small">Listede yoksa elle ekle</summary>
    <div class="grid3" style="margin-top:10px"><input id="fName" placeholder="Yemek"><input id="fKcal" inputmode="numeric" placeholder="kcal"><input id="fP" inputmode="decimal" placeholder="protein g"></div>
    <button class="btn block" style="margin-top:8px" data-act="addcustom">Ekle</button></details>
  </section>
  <section class="card"><h2>Günün öğünleri</h2>
    ${(l.food || []).length ? l.food.map((f, i) => `<div class="li"><div class="grow"><div>${esc(f.n)}</div><div class="muted tiny">${fmt(f.p || 0)} g protein</div></div><b>${fmt(f.kcal)}</b><button class="x" data-act="delfood" data-i="${i}" aria-label="Sil">×</button></div>`).join('') : '<div class="muted small">Henüz bir şey eklenmedi.</div>'}
  </section>
  <section class="card"><div class="row between"><div><h3 style="margin:0">Hesap bilgileri</h3><div class="small muted">BMR ${fmt(bmr())} · TDEE ${fmt(tdee())} kcal</div></div><button class="btn sm" data-act="gotab" data-tab="settings">Profili düzenle</button></div></section>`;
  drawFoodChips('');
  $('#foodSearch').addEventListener('input', e => drawFoodChips(e.target.value));
}
function drawFoodChips(q) {
  q = q.toLocaleLowerCase('tr');
  const list = FOODS.filter(f => !q || f[0].toLocaleLowerCase('tr').includes(q)).slice(0, q ? 20 : 12);
  $('#foodChips').innerHTML = list.map(f => `<button class="chip" data-act="addfood" data-n="${esc(f[0])}" data-k="${f[1]}" data-p="${f[2]}">${esc(f[0])} · ${f[1]}</button>`).join('') || '<span class="muted small">Bulunamadı — elle ekleyebilirsin.</span>';
}
function addFood(k, n, kcal, p) {
  const l = dayLog(k, true); l.food.push({ n, kcal: num(kcal), p: num(p) }); save();
}

// ---------- RAPOR ----------
function rangeFor(mode, anchor) {
  if (mode === 'week') { const s = startOfWeek(anchor); return { start: s, end: addDays(s, 6), label: `${fmtDate(s)} – ${fmtDate(addDays(s, 6))}` }; }
  const s = new Date(anchor.getFullYear(), anchor.getMonth(), 1), e = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  return { start: s, end: e, label: `${MONTHS[s.getMonth()]} ${s.getFullYear()}` };
}
function stats(start, end) {
  const tk = todayKey(); const r = { planned: 0, done: 0, missed: 0, unmarked: 0, strength: 0, cardio: 0, sets: 0, volume: 0, burned: 0, intake: 0, foodDays: 0, cardioMin: 0, days: [] };
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const k = keyOf(d), l = S.log[k], plan = planFor(d);
    const day = { k, d: new Date(d), plan, status: l?.status || null, burned: burnedFor(k), intake: intakeFor(k) };
    r.days.push(day);
    if (k > tk) continue;
    if (plan.type !== 'rest') { r.planned++; if (!l?.status) r.unmarked++; }
    if (l?.status === 'done') { r.done++; plan.type === 'cardio' ? r.cardio++ : r.strength++; r.cardioMin += plan.type === 'cardio' ? num(l.cardioMin || plan.minutes) : 0; }
    if (l?.status === 'missed') r.missed++;
    r.sets += setsFor(k); r.volume += volumeFor(k); r.burned += day.burned;
    if (day.intake > 0) { r.intake += day.intake; r.foodDays++; }
  }
  r.rate = r.planned ? Math.round(r.done / r.planned * 100) : 0;
  return r;
}
function streak() {
  let n = 0; let d = new Date();
  if (!S.log[keyOf(d)]?.status) d = addDays(d, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    const plan = planFor(d), st = S.log[keyOf(d)]?.status;
    if (plan.type === 'rest' && st !== 'done') continue;
    if (st === 'done') n++; else break;
  }
  return n;
}
function renderReport(v) {
  const { start, end, label } = rangeFor(repMode, repAnchor);
  const r = stats(start, end);
  const prevAnchor = repMode === 'week' ? addDays(repAnchor, -7) : new Date(repAnchor.getFullYear(), repAnchor.getMonth() - 1, 15);
  const p = stats(rangeFor(repMode, prevAnchor).start, rangeFor(repMode, prevAnchor).end);
  const delta = (a, b) => b ? `<span class="tiny" style="color:${a >= b ? 'var(--accent)' : 'var(--bad)'}">${a >= b ? '▲' : '▼'} ${Math.abs(a - b) > 999 ? fmt(Math.abs(a - b)) : Math.round(Math.abs(a - b))}</span>` : '';
  const avgIntake = r.foodDays ? r.intake / r.foodDays : 0;
  v.innerHTML = `<div class="seg" style="margin-bottom:12px"><button class="${repMode === 'week' ? 'on' : ''}" data-act="repmode" data-v="week">Haftalık</button><button class="${repMode === 'month' ? 'on' : ''}" data-act="repmode" data-v="month">Aylık</button></div>
  <section class="card"><div class="row between"><button class="btn sm" data-act="repnav" data-n="-1" aria-label="Önceki">‹</button><h2 style="margin:0">${label}</h2><button class="btn sm" data-act="repnav" data-n="1" aria-label="Sonraki">›</button></div></section>
  <section class="grid2" style="margin-bottom:12px">
    <div class="stat"><div class="v">${r.rate}<small>%</small> ${delta(r.rate, p.rate)}</div><div class="l">Devam oranı (${r.done}/${r.planned})</div></div>
    <div class="stat"><div class="v">${streak()} <small>gün</small></div><div class="l">Güncel seri 🔥</div></div>
    <div class="stat"><div class="v">${r.strength} <small>+ ${r.cardio}</small></div><div class="l">Ağırlık + kardiyo</div></div>
    <div class="stat"><div class="v" style="color:var(--bad)">${r.missed}</div><div class="l">Gidilmeyen${r.unmarked ? ` · ${r.unmarked} işaretsiz` : ''}</div></div>
    <div class="stat"><div class="v">${fmt(r.burned)} ${delta(r.burned, p.burned)}</div><div class="l">Yakılan kcal (antrenman)</div></div>
    <div class="stat"><div class="v">${fmt(r.volume)} <small>kg</small></div><div class="l">Toplam hacim · ${r.sets} set</div></div>
    <div class="stat"><div class="v">${fmt(avgIntake)}</div><div class="l">Ort. alınan kcal / gün</div></div>
    <div class="stat"><div class="v">${fmt(r.cardioMin)} <small>dk</small></div><div class="l">Kardiyo süresi</div></div>
  </section>
  <section class="card"><h3>${repMode === 'week' ? 'Günlük' : 'Gün gün'} kalori</h3>${chartKcal(r.days)}
    <div class="legend"><span><i style="background:var(--blue)"></i>Alınan</span><span><i style="background:var(--warn)"></i>Yakılan (antr.)</span><span><i style="background:var(--muted);height:2px"></i>Hedef</span></div></section>
  <section class="card"><h3>Devam</h3>${attendanceStrip(r.days)}</section>
  ${prList(start, end)}
  <button class="btn block" data-act="share">Raporu paylaş / kopyala</button>`;
  v._summary = { label, r, avgIntake };
}
function chartKcal(days) {
  const W = 320, H = 150, pb = 18, pt = 8, n = days.length;
  const target = targetKcal();
  const max = Math.max(target * 1.15, ...days.map(d => Math.max(d.intake, d.burned))) || 1;
  const bw = (W / n);
  const y = v => H - pb - (v / max) * (H - pb - pt);
  let bars = '';
  days.forEach((d, i) => {
    const x = i * bw, w = Math.max(1.5, bw * 0.36);
    if (d.intake) bars += `<rect x="${x + bw * 0.12}" y="${y(d.intake)}" width="${w}" height="${H - pb - y(d.intake)}" rx="2" fill="var(--blue)"><title>${fmtDate(d.d)}: ${fmt(d.intake)} kcal alındı</title></rect>`;
    if (d.burned) bars += `<rect x="${x + bw * 0.12 + w + 1}" y="${y(d.burned)}" width="${w}" height="${H - pb - y(d.burned)}" rx="2" fill="var(--warn)"><title>${fmtDate(d.d)}: ${fmt(d.burned)} kcal yakıldı</title></rect>`;
    if (n <= 7 || (i % 5 === 0)) bars += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${n <= 7 ? DAY_SHORT[d.d.getDay()] : d.d.getDate()}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kalori grafiği">
    <line x1="0" x2="${W}" y1="${y(target)}" y2="${y(target)}" stroke="var(--muted)" stroke-dasharray="3 3"/>
    <text x="${W - 2}" y="${y(target) - 3}" text-anchor="end">${fmt(target)}</text>${bars}</svg>`;
}
function attendanceStrip(days) {
  const tk = todayKey();
  return `<div class="cal" style="grid-template-columns:repeat(7,1fr)">${days.map(d => {
    const cls = ['d']; if (d.k === tk) cls.push('today'); if (d.k > tk) cls.push('future');
    if (d.plan.type !== 'rest') cls.push('planned'); if (d.status) cls.push(d.status);
    return `<button class="${cls.join(' ')}" data-act="day" data-k="${d.k}" style="font-size:12px"><span>${d.d.getDate()}</span><span class="tiny" style="opacity:.7">${DAY_SHORT[d.d.getDay()]}</span></button>`;
  }).join('')}</div>`;
}
function prList(start, end) {
  // dönemdeki her hareket için en yüksek ağırlık
  const best = {};
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    const sets = S.log[keyOf(d)]?.sets || {};
    for (const [name, arr] of Object.entries(sets)) for (const s of arr) if (s?.done && num(s.w) > (best[name]?.w || 0)) best[name] = { w: num(s.w), r: num(s.r) };
  }
  const items = Object.entries(best).sort((a, b) => b[1].w - a[1].w);
  if (!items.length) return '';
  return `<section class="card"><h3>Dönemin en iyi setleri</h3>${items.map(([n, b]) => `<div class="li"><span class="grow">${esc(n)}</span><b>${b.w} kg × ${b.r}</b></div>`).join('')}</section>`;
}
async function shareReport() {
  const s = $('#view')._summary; if (!s) return;
  const r = s.r;
  const txt = `FitPlan raporu — ${s.label}\nDevam: %${r.rate} (${r.done}/${r.planned} gün)\nAğırlık: ${r.strength} · Kardiyo: ${r.cardio} (${fmt(r.cardioMin)} dk)\nGidilmeyen: ${r.missed}\nYakılan: ${fmt(r.burned)} kcal\nToplam hacim: ${fmt(r.volume)} kg (${r.sets} set)\nOrt. alınan: ${fmt(s.avgIntake)} kcal/gün\nSeri: ${streak()} gün`;
  try { if (navigator.share) { await navigator.share({ title: 'FitPlan raporu', text: txt }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(txt); toast('Rapor panoya kopyalandı'); } catch (e) { openSheet(`<h2>Rapor</h2><textarea rows="9">${esc(txt)}</textarea><button class="btn block" data-act="close" style="margin-top:10px">Kapat</button>`); }
}

// ---------- PROGRAM ----------
function renderProgram(v) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const today = new Date().getDay();
  v.innerHTML = `<p class="muted small" style="margin-top:0">Haftalık programın. Bir güne dokunarak hareketleri, set/tekrar sayılarını ve gün türünü değiştirebilirsin.</p>` +
    order.map(i => {
      const p = S.program[i];
      return `<section class="card prog-day" style="--c:${p.color || 'var(--accent)'}" data-act="editday" data-i="${i}">
        <div class="row between"><div><div class="muted tiny" style="font-weight:700;text-transform:uppercase;letter-spacing:.05em">${DAY_NAMES[i]}${i === today ? ' · bugün' : ''}</div>
        <div style="font-weight:700;font-size:17px">${esc(p.title)}</div></div>
        <span class="pill ${p.type === 'rest' ? 'rest' : ''}">${p.type === 'strength' ? `${p.exercises.length} hareket` : p.type === 'cardio' ? `${p.minutes} dk` : 'dinlenme'}</span></div>
        ${p.type === 'strength' ? `<ol class="small muted" style="margin:8px 0 0;padding-left:20px">${p.exercises.map(e => `<li>${esc(e.name)} <span style="opacity:.7">${e.sets}×${e.reps}${e.lastFailure ? ' 🔥' : ''}</span></li>`).join('')}</ol>` : ''}
      </section>`;
    }).join('') + `<div class="note">🔥 = son set tükenişe (failure) kadar. Genel kural: tüm hareketler 8 tekrar × 3 set.</div>`;
}
function editDay(i) {
  const p = JSON.parse(JSON.stringify(S.program[i]));
  const draw = () => openSheet(`<div class="grab"></div><h2>${DAY_NAMES[i]}</h2>
    <label class="f">Başlık<input id="pdTitle" value="${esc(p.title)}"></label>
    <div class="grid2"><label class="f">Gün türü<select id="pdType">
      <option value="strength" ${p.type === 'strength' ? 'selected' : ''}>Ağırlık</option>
      <option value="cardio" ${p.type === 'cardio' ? 'selected' : ''}>Kardiyo</option>
      <option value="rest" ${p.type === 'rest' ? 'selected' : ''}>Dinlenme</option></select></label>
    <label class="f">Süre (dk)<input id="pdMin" inputmode="numeric" value="${p.minutes || ''}"></label></div>
    <div id="pdEx">${p.type === 'strength' ? p.exercises.map((e, j) => `<div class="card" style="background:var(--panel2);padding:10px;margin-bottom:8px">
      <div class="row"><input value="${esc(e.name)}" data-pe="name" data-j="${j}"><button class="btn sm" data-act="exup" data-j="${j}" aria-label="Yukarı">↑</button><button class="btn sm danger" data-act="exdel" data-j="${j}" aria-label="Sil">×</button></div>
      <div class="row" style="margin-top:8px"><input inputmode="numeric" value="${e.sets}" data-pe="sets" data-j="${j}" style="width:70px"><span class="muted small">set ×</span><input inputmode="numeric" value="${e.reps}" data-pe="reps" data-j="${j}" style="width:70px"><span class="muted small">tekrar</span>
      <label class="small muted row" style="gap:4px;margin-left:auto"><input type="checkbox" ${e.lastFailure ? 'checked' : ''} data-pe="lastFailure" data-j="${j}" style="width:auto"> son set 🔥</label></div></div>`).join('') +
      `<button class="btn block" data-act="exadd">+ Hareket ekle</button>` : ''}</div>
    <div class="grid2" style="margin-top:14px"><button class="btn ghost" data-act="close">Vazgeç</button><button class="btn primary" data-act="pdsave">Kaydet</button></div>`);
  const sync = () => {
    p.title = $('#pdTitle').value.trim() || p.title; p.minutes = num($('#pdMin').value);
    $$('[data-pe]').forEach(el => { const e = p.exercises[+el.dataset.j]; if (!e) return; const f = el.dataset.pe; e[f] = f === 'lastFailure' ? el.checked : f === 'name' ? el.value : Math.max(1, num(el.value)); });
  };
  editDay.ctx = {
    exadd: () => { sync(); p.exercises.push(ex('Yeni hareket')); draw(); },
    exdel: j => { sync(); p.exercises.splice(j, 1); draw(); },
    exup: j => { sync(); if (j > 0) [p.exercises[j - 1], p.exercises[j]] = [p.exercises[j], p.exercises[j - 1]]; draw(); },
    type: () => { sync(); p.type = $('#pdType').value; if (p.type === 'strength' && !p.exercises.length) p.exercises.push(ex('Yeni hareket')); if (p.type === 'cardio' && !p.minutes) p.minutes = 45; draw(); },
    save: () => { sync(); p.exercises = p.exercises.filter(e => e.name.trim()); S.program[i] = p; save(); closeSheet(); render(); toast('Program kaydedildi'); },
  };
  draw();
}

// ---------- AYARLAR ----------
function renderSettings(v) {
  const p = S.profile, st = S.settings;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  v.innerHTML = `<section class="card"><h2>Profil</h2>
    <div class="grid2">
      <label class="f">Cinsiyet<select data-prof="sex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Erkek</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Kadın</option></select></label>
      <label class="f">Yaş<input inputmode="numeric" data-prof="age" value="${p.age}"></label>
      <label class="f">Boy (cm)<input inputmode="numeric" data-prof="height" value="${p.height}"></label>
      <label class="f">Kilo (kg)<input inputmode="decimal" data-prof="weight" value="${p.weight}"></label>
    </div>
    <label class="f">Aktivite düzeyi<select data-prof="activity">
      ${[[1.2, 'Hareketsiz (masa başı)'], [1.375, 'Hafif aktif (1-3 gün)'], [1.55, 'Orta aktif (3-5 gün)'], [1.725, 'Çok aktif (6-7 gün)'], [1.9, 'Aşırı aktif (fiziksel iş + spor)']].map(([a, t]) => `<option value="${a}" ${num(p.activity) === a ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Hedef<select data-prof="goal"><option value="cut" ${p.goal === 'cut' ? 'selected' : ''}>Yağ yakmak (−500 kcal)</option><option value="maintain" ${p.goal === 'maintain' ? 'selected' : ''}>Kilomu korumak</option><option value="bulk" ${p.goal === 'bulk' ? 'selected' : ''}>Kas kazanmak (+300 kcal)</option></select></label>
    <div class="grid3"><div class="stat"><div class="v" style="font-size:18px">${fmt(bmr())}</div><div class="l">BMR</div></div><div class="stat"><div class="v" style="font-size:18px">${fmt(tdee())}</div><div class="l">Günlük harcama</div></div><div class="stat"><div class="v" style="font-size:18px;color:var(--accent)">${fmt(targetKcal())}</div><div class="l">Hedef kcal</div></div></div>
    <p class="muted tiny" style="margin-bottom:0">Mifflin-St Jeor formülü. Antrenman günlerinde yakılan kalori hedefe eklenir. Bu bir tahmindir, tıbbi öneri değildir.</p>
  </section>
  <section class="card"><h2>Hatırlatmalar</h2>
    <label class="f">Antrenman hatırlatma saati<input type="time" id="remindTime" value="${esc(st.remindTime)}"></label>
    <button class="btn block ${perm === 'default' ? 'primary' : ''}" data-act="perm" ${perm === 'unsupported' ? 'disabled' : ''}>${perm === 'granted' ? '✓ Bildirim izni verildi — test et' : perm === 'denied' ? 'Bildirimler engellenmiş (tarayıcı ayarından aç)' : perm === 'unsupported' ? 'Bu tarayıcı bildirim desteklemiyor' : 'Bildirimlere izin ver'}</button>
    <hr>
    <div style="font-weight:650;margin-bottom:4px">📅 Telefon takvimine ekle (önerilen)</div>
    <p class="muted small" style="margin-top:0">Programını tekrarlayan takvim etkinlikleri olarak indirir. Telefonun takvimi, uygulama kapalıyken bile her antrenman gününde hatırlatma bildirimi gösterir.</p>
    <label class="f">Kaç dakika önce hatırlatsın?<select id="icsAlarm"><option value="0">Tam saatinde</option><option value="15">15 dk önce</option><option value="30" selected>30 dk önce</option><option value="60">1 saat önce</option></select></label>
    <button class="btn block" data-act="ics">Takvim dosyasını indir (.ics)</button>
  </section>
  <section class="card"><h2>Akıllı saat</h2>
    <p class="muted small" style="margin-top:0">Tarayıcı uygulamaları Samsung Health, Google Health Connect veya Apple Sağlık verilerini doğrudan okuyamaz. Bu yüzden iki yol var:</p>
    <ol class="small muted" style="padding-left:18px;margin:0"><li><b>Canlı nabız:</b> “Bugün” sayfasında Bluetooth ile nabız yayını yapan cihazına bağlan (Android Chrome). Yakılan kalori nabzından hesaplanır.</li>
    <li><b>Elle giriş:</b> Antrenman sonunda saatinin gösterdiği kaloriyi “Saatten (kcal)” alanına yaz; raporlarda bu değer kullanılır.</li></ol>
  </section>
  <section class="card"><h2>Veriler</h2>
    <p class="muted small" style="margin-top:0">Tüm veriler sadece bu cihazda saklanır. Telefon değiştirirken yedeği indirip yeni cihazda geri yükle.</p>
    <div class="grid2"><button class="btn" data-act="export">Yedek indir</button><label class="btn" style="text-align:center">Yedek yükle<input type="file" accept="application/json" id="importFile" hidden></label></div>
    <button class="btn block danger" style="margin-top:10px" data-act="reset">Programı varsayılana döndür</button>
  </section>
  <button class="btn block ghost" data-act="gotab" data-tab="today">‹ Geri</button>`;
  $$('[data-prof]', v).forEach(el => el.addEventListener('change', () => {
    const f = el.dataset.prof; S.profile[f] = (f === 'sex' || f === 'goal') ? el.value : num(el.value); save(); render();
  }));
  $('#remindTime').addEventListener('change', e => { S.settings.remindTime = e.target.value; save(); scheduleReminder(); toast('Hatırlatma saati kaydedildi'); });
  $('#importFile').addEventListener('change', importData);
}

function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  download(blob, `fitplan-yedek-${todayKey()}.json`);
}
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try { const d = JSON.parse(rd.result); if (!d.program || !d.log) throw new Error('format'); S = { ...defaultState(), ...d }; save(); render(); toast('Yedek yüklendi'); }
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
  let out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FitPlan//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:FitPlan Antrenman'];
  for (let i = 0; i < 7; i++) {
    const p = S.program[i]; if (!p || p.type === 'rest') continue;
    let d = new Date(); while (d.getDay() !== i) d = addDays(d, 1);
    const ds = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    const dur = Math.max(30, p.minutes || 60);
    const desc = p.type === 'strength' ? p.exercises.map((e, j) => `${j + 1}. ${e.name} ${e.sets}x${e.reps}${e.lastFailure ? ' (son set tükeniş)' : ''}`).join('\n') : `${p.minutes} dakika kardiyo`;
    out.push('BEGIN:VEVENT', `UID:fitplan-${i}-${stamp}@fitplan.local`, `DTSTAMP:${stamp}`, `DTSTART:${ds}`, `DURATION:PT${dur}M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAYS[i]}`, `SUMMARY:${fold('🏋 ' + p.title)}`, `DESCRIPTION:${fold(desc)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${fold(p.title + ' zamanı!')}`, `TRIGGER:-PT${alarmMin}M`, 'END:VALARM', 'END:VEVENT');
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
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
  const fire = () => {
    if (S.log[todayKey()]?.status) return;
    S.settings.lastNotified = todayKey(); save();
    notify(`Bugün: ${plan.title} 💪`, plan.type === 'strength' ? plan.exercises.slice(0, 3).map(e => e.name).join(', ') + '…' : `${plan.minutes} dakika kardiyo seni bekliyor.`);
  };
  const ms = at - now;
  if (ms <= 0) fire(); else if (ms < 2 ** 31) remindTO = setTimeout(fire, ms);
}

// ---------- sayfa (sheet) ----------
function openSheet(html) { const s = $('#sheet'); s.innerHTML = html; s.classList.add('open'); $('#sheetBg').classList.add('open'); }
function closeSheet() { $('#sheet').classList.remove('open'); $('#sheetBg').classList.remove('open'); }
$('#sheetBg').addEventListener('click', closeSheet);

// ---------- olaylar ----------
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act], [data-tab]'); if (!t) return;
  if (t.closest('#tabs')) { go(t.dataset.tab); return; }
  const a = t.dataset.act, k = todayKey();
  switch (a) {
    case 'gotab': closeSheet(); go(t.dataset.tab); break;
    case 'close': closeSheet(); break;
    case 'mark': { const l = dayLog(k, true); l.status = l.status === t.dataset.v ? null : t.dataset.v; save(); render(); if (l.status === 'done') { vibrate(60); toast('Harika, kaydedildi! 💪'); } break; }
    case 'markday': { const l = dayLog(t.dataset.k, true); l.status = t.dataset.v || null; save(); closeSheet(); render(); break; }
    case 'setdone': {
      const l = dayLog(k, true), name = t.dataset.ex, si = +t.dataset.si;
      const arr = l.sets[name] = l.sets[name] || [];
      const s = arr[si] = arr[si] || {};
      const row = t.parentElement;
      const wIn = $(`input[data-ex="${CSS.escape(name)}"][data-si="${si}"][data-f="w"]`, row), rIn = $(`input[data-ex="${CSS.escape(name)}"][data-si="${si}"][data-f="r"]`, row);
      if (!s.done) { // boş bırakıldıysa geçen seferki / hedef değerleri kullan
        if (!s.w && wIn && wIn.placeholder !== 'kg') s.w = num(wIn.placeholder);
        if (!s.r && rIn) s.r = num(rIn.placeholder) || planFor(new Date()).exercises.find(x => x.name === name)?.reps || 0;
      }
      s.done = !s.done;
      if (s.done && !l.status) l.status = 'done';
      save(); render();
      if (s.done) { vibrate(40); const plan = planFor(new Date()); const exd = plan.exercises.find(x => x.name === name); if (exd && si < exd.sets - 1) startRest(90); }
      break;
    }
    case 'rest': startRest(+t.dataset.s); break;
    case 'cardio': toggleCardio(); break;
    case 'cardiosave': { const l = dayLog(k, true); l.cardioMin = Math.round(cardioElapsed() / 60); if (l.cardioMin > 0) l.status = 'done'; save(); render(); toast(`${l.cardioMin} dk kaydedildi`); break; }
    case 'hr': connectHR(); break;
    case 'hrsave': { const l = dayLog(k, true); l.burned = Math.round(HR.kcal); l.burnedSrc = 'hr'; save(); render(); toast('Nabız kalorisi kaydedildi'); break; }
    case 'day': openDay(t.dataset.k); break;
    case 'calnav': calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +t.dataset.n, 1); render(); break;
    case 'editfood': foodDay = t.dataset.k; closeSheet(); go('food'); break;
    case 'foodnav': { const d = addDays(fromKey(foodDay), +t.dataset.n); if (keyOf(d) <= todayKey()) { foodDay = keyOf(d); render(); } break; }
    case 'addfood': addFood(foodDay, t.dataset.n, t.dataset.k, t.dataset.p); render(); toast('Eklendi'); break;
    case 'addcustom': { const n = $('#fName').value.trim(), kc = num($('#fKcal').value); if (!n || !kc) { toast('Yemek adı ve kalori gerekli'); break; } addFood(foodDay, n, kc, $('#fP').value); render(); break; }
    case 'delfood': { S.log[foodDay].food.splice(+t.dataset.i, 1); save(); render(); break; }
    case 'repmode': repMode = t.dataset.v; render(); break;
    case 'repnav': repAnchor = repMode === 'week' ? addDays(repAnchor, 7 * t.dataset.n) : new Date(repAnchor.getFullYear(), repAnchor.getMonth() + +t.dataset.n, 15); render(); break;
    case 'share': shareReport(); break;
    case 'editday': editDay(+t.dataset.i); break;
    case 'exadd': editDay.ctx.exadd(); break;
    case 'exdel': editDay.ctx.exdel(+t.dataset.j); break;
    case 'exup': editDay.ctx.exup(+t.dataset.j); break;
    case 'pdsave': editDay.ctx.save(); break;
    case 'perm': {
      if (!('Notification' in window)) break;
      const r = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (r === 'granted') { S.settings.notify = true; save(); notify('FitPlan bildirimleri açık ✓', 'Antrenman günlerinde hatırlatma alacaksın.'); scheduleReminder(); }
      render(); break;
    }
    case 'ics': { const blob = new Blob([buildICS(+$('#icsAlarm').value)], { type: 'text/calendar' }); download(blob, 'fitplan-antrenman.ics'); toast('Dosyayı açıp takvimine ekle'); break; }
    case 'export': exportData(); break;
    case 'reset': if (confirm('Program varsayılana dönsün mü? (Geçmiş kayıtlar silinmez)')) { S.program = JSON.parse(JSON.stringify(DEFAULT_PROGRAM)); save(); toast('Program sıfırlandı'); } break;
  }
});
document.addEventListener('change', e => {
  const t = e.target; const a = t.dataset.act; const k = todayKey();
  if (t.id === 'pdType') { editDay.ctx.type(); return; }
  if (a === 'set') {
    const l = dayLog(k, true), name = t.dataset.ex, si = +t.dataset.si;
    const arr = l.sets[name] = l.sets[name] || []; const s = arr[si] = arr[si] || {};
    s[t.dataset.f] = t.value === '' ? '' : num(t.value); save();
  } else if (a === 'burned') { const l = dayLog(k, true); l.burned = t.value === '' ? null : num(t.value); l.burnedSrc = t.value === '' ? null : 'watch'; save(); render(); }
  else if (a === 'minutes') { const l = dayLog(k, true); l.minutes = t.value === '' ? null : num(t.value); save(); render(); }
  else if (a === 'cardiomin') { const l = dayLog(k, true); l.cardioMin = num(t.value); if (l.cardioMin > 0) l.status = 'done'; save(); render(); }
});
$('#btnSettings').addEventListener('click', () => go('settings'));

// gün değişince / uygulamaya dönünce yenile
document.addEventListener('visibilitychange', () => { if (!document.hidden) { scheduleReminder(); render(); } });

// ---------- servis çalışanı ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(r => { SWREG = r; }).catch(() => {});
  navigator.serviceWorker.ready.then(r => { SWREG = r; });
}

render();
scheduleReminder();
