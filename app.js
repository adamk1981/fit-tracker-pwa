
// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js');
  });
}

// Install prompt handling
let deferredPrompt;
const installBtn = document.getElementById('installBtn');
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.hidden = false;
});
installBtn?.addEventListener('click', async () => {
  installBtn.hidden = true;
  if (deferredPrompt) {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
  }
});

// iOS helper
const addToHomeIOS = document.getElementById('addToHomeIOS');
const iosDialog = document.getElementById('iosDialog');
const closeIOS = document.getElementById('closeIOS');
function isIOS() { return /iphone|ipad|ipod/i.test(window.navigator.userAgent); }
if (isIOS()) addToHomeIOS.hidden = false;
addToHomeIOS?.addEventListener('click', ()=> iosDialog.showModal());
closeIOS?.addEventListener('click', ()=> iosDialog.close());

// Tabs
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Settings storage
const settings = JSON.parse(localStorage.getItem('settings') || '{}');
const bw = document.getElementById('bw');
const gw = document.getElementById('gw');
const ftp = document.getElementById('ftp');
[bw, gw, ftp].forEach(inp => inp && (inp.value = settings[inp.id] ?? inp.value));
document.getElementById('saveSettings').addEventListener('click', () => {
  const s = { bw: +bw.value, gw: +gw.value, ftp: +ftp.value };
  localStorage.setItem('settings', JSON.stringify(s));
  alert('Saved!');
  renderPlan();
});

// Exercise library (shoulder-safe flagged)
const EXERCISES = [
  { id:'goblet_squat', name:'Goblet Squat', type:'lower', safe:true, details:'3×10' },
  { id:'kb_deadlift', name:'Kettlebell Deadlift', type:'lower', safe:true, details:'4×8' },
  { id:'split_squat', name:'DB Split Squat', type:'lower', safe:true, details:'3×10/leg' },
  { id:'hip_bridge', name:'Hip Bridge', type:'lower', safe:true, details:'3×12' },
  { id:'bike_intervals', name:'Bike Intervals', type:'cardio', safe:true, details:'20–30 min' },

  { id:'db_row', name:'DB Row (elbow near side)', type:'pull', safe:true, details:'4×10' },
  { id:'band_pulldown', name:'Band Lat Pulldown', type:'pull', safe:true, details:'3×12' },
  { id:'face_pull', name:'Band Face Pull', type:'pull', safe:true, details:'3×15' },
  { id:'rear_delt_fly', name:'Rear Delt Fly (light)', type:'pull', safe:true, details:'3×15' },

  { id:'incline_pushup', name:'Incline Push-up (bench)', type:'push', safe:true, details:'3×8–12' },
  { id:'landmine_press', name:'Tall-Kneeling KB Press (light, no pain)', type:'push', safe:true, details:'3×8' },
  { id:'band_external_rot', name:'Band External Rotation', type:'prehab', safe:true, details:'2×15' },
  { id:'scaption', name:'Scaption Raise (thumbs up)', type:'prehab', safe:true, details:'2×12' },

  { id:'plank', name:'Plank', type:'core', safe:true, details:'3×30–45s' },
  { id:'dead_bug', name:'Dead Bug', type:'core', safe:true, details:'3×8/side' },
  { id:'pallof_press', name:'Pallof Press (band)', type:'core', safe:true, details:'3×10/side' },

  // Avoid by default
  { id:'overhead_press', name:'Overhead DB Press', type:'push', safe:false, details:'3×8' },
  { id:'upright_row', name:'Upright Row', type:'pull', safe:false, details:'3×12' },
];

function safeExercises(filterTypes) {
  return EXERCISES.filter(x => x.safe && (!filterTypes || filterTypes.includes(x.type)));
}

// Simple weekly plan generator
function generatePlan() {
  const s = JSON.parse(localStorage.getItem('settings') || '{}');
  const ftp = s.ftp || 200;
  const plan = [
    { day:'Day 1 — Pull + Prehab', moves: [
      'db_row','band_pulldown','face_pull','rear_delt_fly','band_external_rot','dead_bug'
    ]},
    { day:'Day 2 — Lower', moves: [
      'goblet_squat','kb_deadlift','split_squat','hip_bridge','plank'
    ]},
    { day:'Day 3 — Bike Intervals', moves: [
      'bike_intervals'
    ], note:`10 min easy → 6×(1 min hard @ ~${Math.round(ftp*1.2)}W / 2 min easy) → 5 min easy`},
    { day:'Day 4 — Push + Core (pain-free range)', moves: [
      'incline_pushup','landmine_press','scaption','pallof_press','plank'
    ]},
  ];
  localStorage.setItem('plan', JSON.stringify(plan));
  return plan;
}

function renderPlan() {
  const plan = JSON.parse(localStorage.getItem('plan') || 'null') || generatePlan();
  const map = Object.fromEntries(EXERCISES.map(e=>[e.id,e]));
  const el = document.getElementById('planContainer');
  el.innerHTML = '';
  plan.forEach((d, idx) => {
    const dayDiv = document.createElement('div');
    dayDiv.className = 'day';
    dayDiv.innerHTML = `<h3>${d.day}</h3>${d.note?`<p class="muted">${d.note}</p>`:''}`;
    d.moves.forEach(m => {
      const ex = map[m];
      const row = document.createElement('div');
      row.className = 'exercise';
      row.innerHTML = `<div><strong>${ex.name}</strong><div class="meta">${ex.details} · ${ex.type}</div></div>
        <button class="ghost" data-day="${idx}" data-move="${m}">Remove</button>`;
      dayDiv.appendChild(row);
    });
    // Add button to add more
    const add = document.createElement('button');
    add.className = 'ghost';
    add.textContent = 'Add exercise';
    add.addEventListener('click', () => openAddDialog(idx));
    dayDiv.appendChild(add);
    el.appendChild(dayDiv);
  });

  // remove handlers
  el.querySelectorAll('button[data-day]').forEach(btn => {
    btn.addEventListener('click', () => {
      const plan = JSON.parse(localStorage.getItem('plan'));
      const di = +btn.dataset.day;
      const mv = btn.dataset.move;
      plan[di].moves = plan[di].moves.filter(x => x !== mv);
      localStorage.setItem('plan', JSON.stringify(plan));
      renderPlan();
    });
  });

  // populate exercise dropdown for logger
  const sel = document.getElementById('logExercise');
  sel.innerHTML = safeExercises().map(e => `<option value="${e.id}">${e.name}</option>`).join('');
}

function openAddDialog(dayIndex) {
  const exs = safeExercises();
  const names = exs.map(e => `${e.id}:${e.name}`).join('\\n');
  const pick = prompt("Type exercise id to add:\\n" + names);
  if (!pick) return;
  const id = pick.split(':')[0].trim();
  if (!EXERCISES.find(e => e.id === id)) return alert('Not found.');
  const plan = JSON.parse(localStorage.getItem('plan'));
  plan[dayIndex].moves.push(id);
  localStorage.setItem('plan', JSON.stringify(plan));
  renderPlan();
}

// Logging
function getLogs(){ return JSON.parse(localStorage.getItem('logs')||'[]'); }
function setLogs(x){ localStorage.setItem('logs', JSON.stringify(x)); }

document.getElementById('logForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const entry = {
    date: document.getElementById('logDate').value || new Date().toISOString().slice(0,10),
    exercise: document.getElementById('logExercise').value,
    sets: +document.getElementById('logSets').value,
    reps: +document.getElementById('logReps').value,
    weight: +document.getElementById('logWeight').value || 0,
    rpe: +document.getElementById('logRPE').value || null,
    pain: document.getElementById('logPain').checked,
    notes: document.getElementById('logNotes').value.trim()
  };
  const logs = getLogs();
  logs.push(entry);
  setLogs(logs);
  alert('Saved!');
  (e.target).reset();
  renderHistory();
});

function renderHistory() {
  const list = document.getElementById('historyList');
  const logs = getLogs();
  if (!logs.length) { list.innerHTML = '<p class="muted">No logs yet.</p>'; return; }
  const map = Object.fromEntries(EXERCISES.map(e=>[e.id,e.name]));
  list.innerHTML = logs.slice().reverse().map(l => `
    <div class="exercise">
      <div>
        <strong>${l.date}</strong> — ${map[l.exercise]||l.exercise}
        <div class="meta">${l.sets}×${l.reps} @ ${l.weight} lb · RPE ${l.rpe ?? '-'} ${l.pain ? '· ⚠ shoulder' : ''}</div>
        ${l.notes ? `<div class="meta">“${l.notes.replace(/</g,'&lt;')}”</div>` : ''}
      </div>
      <button class="ghost" data-del="${l.date}|${l.exercise}|${l.sets}|${l.reps}|${l.weight}">Delete</button>
    </div>
  `).join('');

  list.querySelectorAll('button[data-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.del;
      const logs = getLogs();
      const idx = logs.findIndex(l => `${l.date}|${l.exercise}|${l.sets}|${l.reps}|${l.weight}` === key);
      if (idx >= 0) { logs.splice(idx,1); setLogs(logs); renderHistory(); }
    });
  });
}

document.getElementById('clearLogs').addEventListener('click', () => {
  if (confirm('Delete ALL logs?')) { localStorage.removeItem('logs'); renderHistory(); }
});

// Exporters
document.getElementById('exportPlan').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(JSON.parse(localStorage.getItem('plan')||'[]'), null, 2)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'plan.json'; a.click();
});

document.getElementById('exportLogs').addEventListener('click', () => {
  const header = ['date','exercise','sets','reps','weight','rpe','pain','notes'];
  const map = Object.fromEntries(EXERCISES.map(e=>[e.id,e.name]));
  const rows = getLogs().map(l => [l.date, `"${map[l.exercise]||l.exercise}"`, l.sets, l.reps, l.weight, l.rpe??'', l.pain?1:0, `"${(l.notes||'').replace(/"/g,'""')}"`]);
  const csv = [header.join(','), ...rows.map(r=>r.join(','))].join('\\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'logs.csv'; a.click();
});

// Buttons
document.getElementById('regenPlan').addEventListener('click', () => { generatePlan(); renderPlan(); });

// Defaults
document.getElementById('logDate').value = new Date().toISOString().slice(0,10);
renderPlan();
renderHistory();
