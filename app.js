const STORE_KEY = 'zenfit_os_v2';

const DEFAULT_STATE = {
  theme: 'dark',
  profile: {
    sex: 'male',
    age: 21,
    weight: 70,
    height: 175,
    activity: 1.55,
    goal: 'maintain',
    waist: 81,
    neck: 38,
  },
  waterGoal: 2750,
  waterLog: [
    { id: 1, ml: 500, time: '08:15 AM' },
    { id: 2, ml: 250, time: '11:30 AM' },
  ],
  weightHistory: [
    { date: '2026-12-17', weight: 71.2 },
    { date: '2026-12-18', weight: 71.0 },
    { date: '2026-12-19', weight: 70.8 },
    { date: '2026-12-20', weight: 70.7 },
    { date: '2026-12-21', weight: 70.4 },
    { date: '2026-12-22', weight: 70.2 },
    { date: '2026-12-23', weight: 70.0 },
  ],
  activeSplit: 'push',
  workouts: {
    push: [
      { id: 'p1', name: 'Barbell Bench Press', sets: '4 × 8', done: true },
      { id: 'p2', name: 'Incline Dumbbell Press', sets: '3 × 10', done: false },
      { id: 'p3', name: 'Overhead Shoulder Press', sets: '3 × 10', done: false },
      { id: 'p4', name: 'Cable Lateral Raises', sets: '4 × 15', done: false },
      { id: 'p5', name: 'Tricep Rope Pushdowns', sets: '3 × 12', done: false },
    ],
    pull: [
      { id: 'pl1', name: 'Weighted Pull-Ups', sets: '4 × 8', done: false },
      { id: 'pl2', name: 'Seated Cable Row', sets: '3 × 12', done: false },
      { id: 'pl3', name: 'Face Pulls', sets: '3 × 15', done: false },
      { id: 'pl4', name: 'Incline Dumbbell Curls', sets: '3 × 12', done: false },
    ],
    legs: [
      { id: 'l1', name: 'Back Squat', sets: '4 × 6', done: false },
      { id: 'l2', name: 'Romanian Deadlift', sets: '3 × 10', done: false },
      { id: 'l3', name: 'Walking Lunges', sets: '3 × 12', done: false },
      { id: 'l4', name: 'Standing Calf Raises', sets: '4 × 15', done: false },
    ],
    cardio: [
      { id: 'c1', name: 'Zone 2 Treadmill Walk', sets: '30 min', done: false },
      { id: 'c2', name: 'Rowing Intervals', sets: '8 × 45s', done: false },
      { id: 'c3', name: 'Mobility & Stretch', sets: '10 min', done: false },
    ],
  },
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : structuredClone(DEFAULT_STATE);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();

function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}

// Calculations
function computeMetrics() {
  const { sex, age, weight, height, activity, goal, waist, neck } = state.profile;
  const hM = height / 100;
  const bmi = weight / (hM * hM);

  let bmiCat = 'Normal';
  let bmiClass = 'badge-emerald';
  if (bmi < 18.5) { bmiCat = 'Underweight'; bmiClass = 'badge-blue'; }
  else if (bmi >= 25 && bmi < 30) { bmiCat = 'Overweight'; bmiClass = 'badge-amber'; }
  else if (bmi >= 30) { bmiCat = 'Obese'; bmiClass = 'badge-cyan'; }

  const minHealthy = (18.5 * hM * hM).toFixed(1);
  const maxHealthy = (24.9 * hM * hM).toFixed(1);

  const bmr = sex === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;
  const tdee = Math.round(bmr * activity);

  const delta = goal === 'cut' ? -450 : goal === 'bulk' ? 300 : 0;
  const targetCalories = Math.max(1200, tdee + delta);

  const proteinG = Math.round(weight * (goal === 'cut' ? 2.1 : 1.8));
  const fatG = Math.round((targetCalories * 0.25) / 9);
  const carbG = Math.max(0, Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4));

  const heightIn = height / 2.54;
  const ideal = sex === 'male'
    ? 50 + 2.3 * Math.max(0, heightIn - 60)
    : 45.5 + 2.3 * Math.max(0, heightIn - 60);

  let bodyFat = null;
  if (waist && neck && waist > neck) {
    const val = sex === 'male'
      ? 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450
      : 495 / (1.29579 - 0.35004 * Math.log10(waist + 95 - neck) + 0.221 * Math.log10(height)) - 450;
    if (Number.isFinite(val) && val > 3 && val < 60) bodyFat = val.toFixed(1);
  }

  const recWater = Math.round((weight * 38) / 50) * 50;

  return { bmi, bmiCat, bmiClass, minHealthy, maxHealthy, bmr: Math.round(bmr), tdee, targetCalories, proteinG, fatG, carbG, ideal: ideal.toFixed(1), bodyFat, recWater };
}

function renderMacroDonut(proteinG, carbG, fatG) {
  const total = proteinG * 4 + carbG * 4 + fatG * 9 || 1;
  const pPct = (proteinG * 4) / total;
  const cPct = (carbG * 4) / total;
  const fPct = (fatG * 9) / total;
  const r = 58;
  const circ = 2 * Math.PI * r;

  const segs = [
    { label: 'Protein', grams: `${proteinG}g`, pct: pPct, color: '#22d3ee' },
    { label: 'Carbs', grams: `${carbG}g`, pct: cPct, color: '#10b981' },
    { label: 'Fats', grams: `${fatG}g`, pct: fPct, color: '#f59e0b' },
  ];

  let offset = 0;
  const circles = segs.map((s) => {
    const dash = s.pct * circ;
    const html = `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)" />`;
    offset += dash;
    return html;
  }).join('');

  document.getElementById('macro-donut').innerHTML = `${circles}<text x="80" y="76" text-anchor="middle" fill="currentColor" font-size="18" font-weight="800">${total}</text><text x="80" y="94" text-anchor="middle" fill="#94a3b8" font-size="10">KCAL</text>`;

  document.getElementById('macro-legend').innerHTML = segs.map((s) => `
    <div class="legend-row">
      <div class="legend-left"><span class="legend-dot" style="background:${s.color}"></span><span>${s.label}</span></div>
      <strong>${s.grams} <small class="muted">(${Math.round(s.pct * 100)}%)</small></strong>
    </div>
  `).join('');

  document.getElementById('calc-macro-bars').innerHTML = segs.map((s) => `
    <div>
      <div class="mbar-top"><span>${s.label}</span><strong>${s.grams} (${Math.round(s.pct * 100)}%)</strong></div>
      <div class="mbar-track"><div class="mbar-fill" style="width:${Math.round(s.pct * 100)}%;background:${s.color}"></div></div>
    </div>
  `).join('');
}

function renderWeightChart(targetId) {
  const el = document.getElementById(targetId);
  const data = state.weightHistory.slice(-7);
  if (!data.length) {
    el.innerHTML = '<p class="muted">No weight entries logged yet.</p>';
    return;
  }
  const vals = data.map((d) => d.weight);
  const min = Math.min(...vals) - 0.8;
  const max = Math.max(...vals) + 0.8;
  const W = 680;
  const H = 180;
  const padX = 42;
  const padY = 26;

  const pts = data.map((d, i) => {
    const x = padX + (i * (W - padX * 2)) / Math.max(1, data.length - 1);
    const y = H - padY - ((d.weight - min) / (max - min || 1)) * (H - padY * 2);
    return { x, y, ...d };
  });

  const line = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const area = `${pts[0].x},${H - padY} ${line} ${pts[pts.length - 1].x},${H - padY}`;

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;">
      <defs>
        <linearGradient id="area-${targetId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.32" />
          <stop offset="100%" stop-color="#22d3ee" stop-opacity="0" />
        </linearGradient>
      </defs>
      <polygon points="${area}" fill="url(#area-${targetId})" />
      <polyline points="${line}" fill="none" stroke="#22d3ee" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      ${pts.map((p) => `
        <circle cx="${p.x}" cy="${p.y}" r="5" fill="#0e1420" stroke="#22d3ee" stroke-width="2.5" />
        <text x="${p.x}" y="${p.y - 11}" text-anchor="middle" fill="currentColor" font-size="11" font-weight="600">${p.weight}</text>
        <text x="${p.x}" y="${H - 6}" text-anchor="middle" fill="#94a3b8" font-size="10">${p.date.slice(5)}</text>
      `).join('')}
    </svg>
  `;
}

function renderWater() {
  const total = state.waterLog.reduce((a, b) => a + b.ml, 0);
  const pct = Math.min(100, Math.round((total / state.waterGoal) * 100));
  const rem = Math.max(0, state.waterGoal - total);

  document.getElementById('kpi-water').textContent = total.toLocaleString();
  document.getElementById('kpi-water-goal').textContent = state.waterGoal.toLocaleString();
  document.getElementById('kpi-water-pct').textContent = `${pct}%`;
  document.getElementById('kpi-water-left').textContent = rem > 0 ? `${rem.toLocaleString()} ml remaining` : 'Daily goal achieved!';

  document.getElementById('overview-ring-pct').textContent = `${pct}%`;
  document.getElementById('overview-ring-ml').textContent = `${total} ml`;
  const circ = 465;
  document.getElementById('overview-water-ring').style.strokeDashoffset = String(circ - (pct / 100) * circ);

  document.getElementById('hyd-current').textContent = total.toLocaleString();
  document.getElementById('hyd-goal').textContent = state.waterGoal.toLocaleString();
  document.getElementById('hyd-pct').textContent = `${pct}%`;
  document.getElementById('hyd-bar').style.width = `${pct}%`;
  document.getElementById('water-goal-input').value = state.waterGoal;

  const list = document.getElementById('water-log-list');
  if (!state.waterLog.length) {
    list.innerHTML = '<p class="muted">No drinks logged yet today. Tap a preset to start.</p>';
    return;
  }
  list.innerHTML = [...state.waterLog].reverse().map((item) => `
    <div class="log-row">
      <div><strong>+${item.ml} ml</strong> <span class="muted">&bull; ${item.time}</span></div>
      <button class="del-btn" data-del-water="${item.id}">Remove</button>
    </div>
  `).join('');
}

function addWater(ml) {
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  state.waterLog.push({ id: Date.now(), ml, time: now });
  save();
  renderWater();
  toast(`Logged +${ml} ml water`);
}

function renderWorkouts() {
  const split = state.activeSplit;
  const items = state.workouts[split] || [];
  const doneCount = items.filter((x) => x.done).length;

  document.getElementById('kpi-workout-badge').textContent = `${split[0].toUpperCase()}${split.slice(1)} Day`;
  document.getElementById('kpi-workout-done').textContent = doneCount;
  document.getElementById('kpi-workout-total').textContent = items.length;

  document.querySelectorAll('#split-tabs .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.split === split);
  });

  document.getElementById('exercise-list').innerHTML = items.map((ex) => `
    <div class="ex-item ${ex.done ? 'done' : ''}">
      <div class="ex-left" data-toggle-ex="${ex.id}">
        <div class="ex-check">${ex.done ? '&#10003;' : ''}</div>
        <div>
          <div class="ex-name">${ex.name}</div>
          <div class="ex-sets">${ex.sets}</div>
        </div>
      </div>
      <button class="del-btn" data-del-ex="${ex.id}">Remove</button>
    </div>
  `).join('');
}

function renderWeightLogList() {
  const el = document.getElementById('weight-log-list');
  el.innerHTML = [...state.weightHistory].reverse().map((entry, idx, arr) => {
    const prev = arr[idx + 1];
    const diff = prev ? (entry.weight - prev.weight).toFixed(1) : null;
    const diffStr = diff ? ` (${diff > 0 ? '+' : ''}${diff} kg)` : '';
    return `
      <div class="log-row">
        <div><strong>${entry.weight} kg</strong><span class="muted">${diffStr} &bull; ${entry.date}</span></div>
        <button class="del-btn" data-del-weight="${entry.date}">Delete</button>
      </div>
    `;
  }).join('');
}

function renderAll() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const m = computeMetrics();

  document.getElementById('kpi-bmi').textContent = m.bmi.toFixed(1);
  const badge = document.getElementById('kpi-bmi-badge');
  badge.textContent = m.bmiCat;
  badge.className = `badge ${m.bmiClass}`;
  document.getElementById('kpi-bmi-range').textContent = `Healthy: ${m.minHealthy} – ${m.maxHealthy} kg`;

  const goalNames = { cut: 'Fat Loss', maintain: 'Maintain', bulk: 'Lean Bulk' };
  document.getElementById('kpi-goal-badge').textContent = goalNames[state.profile.goal];
  document.getElementById('sidebar-goal-label').textContent = `${goalNames[state.profile.goal]} Plan`;
  document.getElementById('kpi-calories').textContent = m.targetCalories.toLocaleString();
  document.getElementById('kpi-bmr').textContent = `BMR: ${m.bmr.toLocaleString()} kcal/day`;
  document.getElementById('overview-macro-sub').textContent = `${goalNames[state.profile.goal]} macro distribution`;

  document.getElementById('m-bmr').textContent = `${m.bmr.toLocaleString()} kcal/day`;
  document.getElementById('m-tdee').textContent = `${m.tdee.toLocaleString()} kcal/day`;
  document.getElementById('m-ideal').textContent = `${m.ideal} kg`;
  document.getElementById('m-bf').textContent = m.bodyFat ? `${m.bodyFat}%` : '—';
  document.getElementById('m-rec-water').textContent = `${m.recWater.toLocaleString()} ml/day`;

  const needlePct = Math.max(0, Math.min(100, ((m.bmi - 15) / 25) * 100));
  document.getElementById('bmi-needle').style.left = `${needlePct}%`;
  document.getElementById('bmi-detail-text').textContent = `BMI ${m.bmi.toFixed(1)} (${m.bmiCat}) — Healthy range ${m.minHealthy}–${m.maxHealthy} kg`;

  // Dashboard Live BMI Metrics
  const unit = state.unit || 'metric';
  const hM = state.profile.height / 100;
  const bmiPrime = (m.bmi / 25).toFixed(2);
  const ponderal = (state.profile.weight / (hM * hM * hM)).toFixed(1);
  const whtr = state.profile.waist ? (state.profile.waist / state.profile.height).toFixed(2) : '—';
  const minHNum = Number(m.minHealthy);
  const maxHNum = Number(m.maxHealthy);

  const fmtW = (kg) => unit === 'imperial' ? `${(kg * 2.20462).toFixed(1)} lbs` : `${Number(kg).toFixed(1)} kg`;
  const fmtH = (cm) => {
    if (unit === 'imperial') {
      const totalIn = Math.round(cm / 2.54);
      return `${Math.floor(totalIn / 12)}ft ${totalIn % 12}in`;
    }
    return `${Math.round(cm)} cm`;
  };

  document.getElementById('kpi-bmi-range').textContent = `Healthy: ${fmtW(minHNum)} – ${fmtW(maxHNum)}`;
  document.getElementById('bmi-detail-text').textContent = `BMI ${m.bmi.toFixed(1)} (${m.bmiCat}) — Healthy range ${fmtW(minHNum)}–${fmtW(maxHNum)}`;
  document.getElementById('m-ideal').textContent = fmtW(m.ideal);
  const etaText = state.profile.goal === 'cut'
    ? '~0.4 kg/wk fat loss (~450 kcal deficit)'
    : state.profile.goal === 'bulk'
      ? '~0.27 kg/wk lean gain (+300 kcal surplus)'
      : 'Weight maintenance (±0 kcal)';
  document.getElementById('m-eta').textContent = etaText;

  // Render Meal Calorie Log
  state.mealLog = state.mealLog || [
    { id: 'm1', name: 'Oats & Whey Breakfast', kcal: 460 },
    { id: 'm2', name: 'Grilled Chicken Rice Bowl', kcal: 620 },
  ];
  const mealTotal = state.mealLog.reduce((a, b) => a + b.kcal, 0);
  const mealPct = Math.min(100, Math.round((mealTotal / m.targetCalories) * 100));
  document.getElementById('meal-total-kcal').textContent = mealTotal.toLocaleString();
  document.getElementById('meal-target-kcal').textContent = m.targetCalories.toLocaleString();
  document.getElementById('meal-cal-bar').style.width = `${mealPct}%`;
  const mealList = document.getElementById('meal-log-list');
  mealList.innerHTML = state.mealLog.length
    ? [...state.mealLog].reverse().map((ml) => `<div class="log-row"><div><strong>${ml.name}</strong> <span class="muted">&bull; ${ml.kcal} kcal</span></div><button class="del-btn" data-del-meal="${ml.id}">Remove</button></div>`).join('')
    : '<p class="muted">No meals logged today.</p>';

  document.getElementById('dw-label').textContent = fmtW(state.profile.weight);
  document.getElementById('dh-label').textContent = fmtH(state.profile.height);
  document.getElementById('dw-range').value = state.profile.weight;
  document.getElementById('dh-range').value = state.profile.height;
  document.getElementById('imp-lbs').value = (state.profile.weight * 2.20462).toFixed(1);
  const totalIn = Math.round(state.profile.height / 2.54);
  document.getElementById('imp-ft').value = Math.floor(totalIn / 12);
  document.getElementById('imp-in').value = totalIn % 12;

  document.getElementById('metric-weight-wrap').style.display = unit === 'metric' ? 'flex' : 'none';
  document.getElementById('metric-height-wrap').style.display = unit === 'metric' ? 'flex' : 'none';
  document.getElementById('imperial-wrap').style.display = unit === 'imperial' ? 'grid' : 'none';
  document.querySelectorAll('#unit-toggle button').forEach((b) => b.classList.toggle('active', b.dataset.unit === unit));

  document.getElementById('dash-bmi-num').textContent = m.bmi.toFixed(1);
  const db = document.getElementById('dash-bmi-badge');
  db.textContent = m.bmiCat;
  db.className = `badge ${m.bmiClass}`;
  document.getElementById('dash-bmi-needle').style.left = `${needlePct}%`;
  document.getElementById('dash-bmi-prime').textContent = bmiPrime;
  document.getElementById('dash-ponderal').textContent = `${ponderal}`;
  document.getElementById('dash-ideal').textContent = fmtW(m.ideal);
  document.getElementById('dash-whtr').textContent = whtr;

  const deltaMsg = m.bmi < 18.5
    ? `Gain ~${fmtW(minHNum - state.profile.weight)} to enter the healthy range (${fmtW(minHNum)}–${fmtW(maxHNum)}).`
    : m.bmi > 24.9
      ? `Lose ~${fmtW(state.profile.weight - maxHNum)} to reach the healthy range (${fmtW(minHNum)}–${fmtW(maxHNum)}).`
      : `You are inside the healthy range (${fmtW(minHNum)}–${fmtW(maxHNum)}).`;
  document.getElementById('dash-bmi-advice').textContent = deltaMsg;

  const tiers = [
    { label: 'Underweight', range: '< 18.5', active: m.bmi < 18.5 },
    { label: 'Normal Weight', range: '18.5 – 24.9', active: m.bmi >= 18.5 && m.bmi < 25 },
    { label: 'Overweight', range: '25.0 – 29.9', active: m.bmi >= 25 && m.bmi < 30 },
    { label: 'Obese (Class I+)', range: '≥ 30.0', active: m.bmi >= 30 },
  ];
  document.getElementById('dash-bmi-table').innerHTML = tiers.map((t) =>
    `<div class="bmi-tier-row ${t.active ? 'active' : ''}"><span>${t.label}</span><span>${t.range}</span></div>`
  ).join('');

  // Sync form inputs
  document.getElementById('p-sex').value = state.profile.sex;
  document.getElementById('p-age').value = state.profile.age;
  document.getElementById('p-weight').value = state.profile.weight;
  document.getElementById('p-height').value = state.profile.height;
  document.getElementById('p-activity').value = state.profile.activity;
  document.getElementById('p-waist').value = state.profile.waist || '';
  document.getElementById('p-neck').value = state.profile.neck || '';
  document.querySelectorAll('#goal-selector button').forEach((b) => b.classList.toggle('active', b.dataset.goal === state.profile.goal));

  renderMacroDonut(m.proteinG, m.carbG, m.fatG);
  renderWater();
  renderWorkouts();
  renderWeightChart('overview-weight-chart');
  renderWeightChart('progress-weight-chart');
  renderWeightLogList();
}

// Navigation
const TITLES = {
  overview: 'Dashboard',
  calculators: 'Body & Macros',
  hydration: 'Hydration Tracker',
  workouts: 'Workouts & Rest Timer',
  progress: 'Progress Log',
};

function switchTab(tab) {
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
  document.getElementById('page-title').textContent = TITLES[tab];
  document.getElementById('sidebar').classList.remove('open');
}

document.querySelectorAll('.nav-item').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
document.querySelectorAll('[data-jump]').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.jump)));
document.getElementById('menu-btn').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));

// Theme
document.getElementById('theme-toggle').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  save();
  renderAll();
});

// Dashboard Live BMI Sliders & Unit Toggle
document.getElementById('unit-toggle').addEventListener('click', (e) => {
  if (!e.target.dataset.unit) return;
  state.unit = e.target.dataset.unit;
  save();
  renderAll();
});
document.getElementById('dw-range').addEventListener('input', (e) => {
  state.profile.weight = +e.target.value;
  save();
  renderAll();
});
document.getElementById('dh-range').addEventListener('input', (e) => {
  state.profile.height = +e.target.value;
  save();
  renderAll();
});
const syncImperial = () => {
  const lbs = +document.getElementById('imp-lbs').value || 154;
  const ft = +document.getElementById('imp-ft').value || 5;
  const inches = +document.getElementById('imp-in').value || 0;
  state.profile.weight = Number((lbs / 2.20462).toFixed(1));
  state.profile.height = Math.round((ft * 12 + inches) * 2.54);
  save();
  renderAll();
};
document.getElementById('imp-lbs').addEventListener('change', syncImperial);
document.getElementById('imp-ft').addEventListener('change', syncImperial);
document.getElementById('imp-in').addEventListener('change', syncImperial);

// Profile Form
document.getElementById('goal-selector').addEventListener('click', (e) => {
  if (!e.target.dataset.goal) return;
  state.profile.goal = e.target.dataset.goal;
  save();
  renderAll();
});

document.getElementById('profile-form').addEventListener('submit', (e) => {
  e.preventDefault();
  state.profile = {
    ...state.profile,
    sex: document.getElementById('p-sex').value,
    age: +document.getElementById('p-age').value,
    weight: +document.getElementById('p-weight').value,
    height: +document.getElementById('p-height').value,
    activity: +document.getElementById('p-activity').value,
    waist: +document.getElementById('p-waist').value || 0,
    neck: +document.getElementById('p-neck').value || 0,
  };
  save();
  renderAll();
  toast('Profile & macro targets updated');
});

// Water Events
document.getElementById('quick-water-btn').addEventListener('click', () => addWater(250));
document.querySelectorAll('[data-water-add]').forEach((b) => b.addEventListener('click', () => addWater(+b.dataset.waterAdd)));
document.getElementById('custom-water-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const ml = +document.getElementById('custom-water-ml').value;
  if (ml > 0) addWater(ml);
  e.target.reset();
});
document.getElementById('save-water-goal').addEventListener('click', () => {
  const g = +document.getElementById('water-goal-input').value;
  if (g >= 1000 && g <= 6000) {
    state.waterGoal = g;
    save();
    renderWater();
    toast(`Daily goal set to ${g} ml`);
  }
});
document.getElementById('water-reset-btn').addEventListener('click', () => {
  state.waterLog = [];
  save();
  renderWater();
  toast('Hydration log cleared');
});
document.getElementById('water-log-list').addEventListener('click', (e) => {
  const id = e.target.dataset.delWater;
  if (!id) return;
  state.waterLog = state.waterLog.filter((w) => String(w.id) !== id);
  save();
  renderWater();
});

// Workouts
document.getElementById('split-tabs').addEventListener('click', (e) => {
  if (!e.target.dataset.split) return;
  state.activeSplit = e.target.dataset.split;
  save();
  renderWorkouts();
});
document.getElementById('exercise-list').addEventListener('click', (e) => {
  const tog = e.target.closest('[data-toggle-ex]');
  if (tog) {
    const id = tog.dataset.toggleEx;
    const item = state.workouts[state.activeSplit].find((x) => x.id === id);
    if (item) item.done = !item.done;
    save();
    renderWorkouts();
    return;
  }
  const del = e.target.dataset.delEx;
  if (del) {
    state.workouts[state.activeSplit] = state.workouts[state.activeSplit].filter((x) => x.id !== del);
    save();
    renderWorkouts();
  }
});
document.getElementById('add-exercise-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('new-ex-name').value.trim();
  const sets = document.getElementById('new-ex-sets').value.trim();
  state.workouts[state.activeSplit].push({ id: `ex-${Date.now()}`, name, sets, done: false });
  save();
  renderWorkouts();
  e.target.reset();
  toast(`Added ${name}`);
});

// Rest Timer
let timerSec = 60;
let timerDefault = 60;
let timerInterval = null;
function fmtTime(s) {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
document.querySelectorAll('[data-timer]').forEach((b) => {
  b.addEventListener('click', () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerDefault = +b.dataset.timer;
    timerSec = timerDefault;
    document.getElementById('timer-display').textContent = fmtTime(timerSec);
    document.getElementById('timer-start').textContent = 'Start Timer';
    document.querySelectorAll('[data-timer]').forEach((x) => x.classList.toggle('active', x === b));
  });
});
document.getElementById('timer-start').addEventListener('click', () => {
  const btn = document.getElementById('timer-start');
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.textContent = 'Resume';
    return;
  }
  btn.textContent = 'Pause';
  timerInterval = setInterval(() => {
    timerSec -= 1;
    document.getElementById('timer-display').textContent = fmtTime(Math.max(0, timerSec));
    if (timerSec <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      btn.textContent = 'Start Timer';
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 660;
        osc.connect(ctx.destination);
        osc.start();
        setTimeout(() => { osc.stop(); ctx.close(); }, 260);
      } catch { /* audio unavailable */ }
      toast('Rest complete — next set!');
    }
  }, 1000);
});
document.getElementById('timer-reset').addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval = null;
  timerSec = timerDefault;
  document.getElementById('timer-display').textContent = fmtTime(timerSec);
  document.getElementById('timer-start').textContent = 'Start Timer';
});

// Weight Log
document.getElementById('w-date').value = new Date().toISOString().slice(0, 10);
document.getElementById('w-val').value = state.profile.weight;
document.getElementById('weight-log-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = document.getElementById('w-date').value;
  const weight = +document.getElementById('w-val').value;
  state.weightHistory = state.weightHistory.filter((w) => w.date !== date);
  state.weightHistory.push({ date, weight });
  state.weightHistory.sort((a, b) => a.date.localeCompare(b.date));
  state.profile.weight = weight;
  save();
  renderAll();
  toast(`Saved ${weight} kg for ${date}`);
});
document.getElementById('weight-log-list').addEventListener('click', (e) => {
  const d = e.target.dataset.delWeight;
  if (!d) return;
  state.weightHistory = state.weightHistory.filter((w) => w.date !== d);
  save();
  renderAll();
});
document.getElementById('export-csv-btn').addEventListener('click', () => {
  const csv = 'date,weight_kg\n' + state.weightHistory.map((w) => `${w.date},${w.weight}`).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'zenfit-weight-history.csv';
  a.click();
  toast('Exported CSV');
});

// Meal Calorie Quick-Logger
document.getElementById('meal-log-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('meal-name').value.trim();
  const kcal = +document.getElementById('meal-kcal').value;
  state.mealLog = [...(state.mealLog || []), { id: `ml-${Date.now()}`, name, kcal }];
  save();
  renderAll();
  e.target.reset();
  toast(`Logged ${name} (${kcal} kcal)`);
});
document.getElementById('meal-reset-btn').addEventListener('click', () => {
  state.mealLog = [];
  save();
  renderAll();
  toast('Meal log cleared');
});
document.getElementById('meal-log-list').addEventListener('click', (e) => {
  const id = e.target.dataset.delMeal;
  if (!id) return;
  state.mealLog = (state.mealLog || []).filter((x) => String(x.id) !== id);
  save();
  renderAll();
});

document.getElementById('today-date').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
renderAll();
