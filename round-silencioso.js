  (() => {
'use strict';
/* ===== 00-core.js ===== */
/* ---------- Base ---------- */
const W = 960, H = 600;
const $ = id => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const DPR = Math.min(2, window.devicePixelRatio || 1);
canvas.width = W * DPR;
canvas.height = H * DPR;
ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

const rootStyle = getComputedStyle(document.documentElement);
const tok = n => rootStyle.getPropertyValue(n).trim();
const C = {
  floor: tok('--floor'), floorB: tok('--floor-b'), grid: tok('--grid'),
  wall: tok('--wall'), wallHi: tok('--wall-hi'), crate: tok('--crate'),
  fg: tok('--fg'), muted: tok('--muted'), accent: tok('--accent'),
  alert: tok('--alert'), warn: tok('--warn'), ok: tok('--ok'),
  player: tok('--player'), guard: tok('--guard'), elite: tok('--elite'),
  body: tok('--body'), bg: tok('--bg'), panel: tok('--panel')
};
const FD = tok('--font-display'), FM = tok('--font-mono');

function rgba(hex, a) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function angDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
const normalizeAngle = a => angDiff(0, a);
function turnTo(a, b, step) {
  const d = angDiff(a, b);
  if (Math.abs(d) <= step) return b;
  return a + Math.sign(d) * step;
}
const money = n => '$ ' + Math.round(n).toLocaleString('pt-BR');
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* ===== 10-world.js ===== */
/* ---------- Mapas ---------- */
const MAPS = [
  {
    name: 'Mansão',
    walls: [
      [0, 0, 960, 16], [0, 584, 960, 16], [0, 0, 16, 600], [944, 0, 16, 600],
      [312, 16, 16, 104], [312, 190, 16, 210], [312, 470, 16, 114],
      [632, 16, 16, 84], [632, 170, 16, 230], [632, 470, 16, 114],
      [16, 292, 114, 16], [200, 292, 112, 16],
      [648, 292, 112, 16], [830, 292, 114, 16]
    ],
    crates: [[400, 120, 50, 50], [500, 420, 50, 50], [450, 260, 70, 16], [540, 200, 16, 60]],
    rooms: [
      { n: 'BIBLIOTECA', x: 16, y: 16, w: 296, h: 276, alt: false },
      { n: 'ENTRADA', x: 16, y: 308, w: 296, h: 276, alt: true },
      { n: 'SALÃO', x: 328, y: 16, w: 304, h: 568, alt: true },
      { n: 'ESCRITÓRIO', x: 648, y: 16, w: 296, h: 276, alt: false },
      { n: 'COZINHA', x: 648, y: 308, w: 296, h: 276, alt: true }
    ],
    lockers: [{ x: 28, y: 36, w: 26, h: 26 }, { x: 336, y: 548, w: 26, h: 26 }, { x: 906, y: 546, w: 26, h: 26 }],
    exit: { x: 60, y: 540, r: 34 },
    routes: {
      hall: [[370, 80], [600, 80], [600, 520], [370, 520]],
      hall2: [[345, 300], [615, 300]],
      tl: [[60, 120], [270, 120], [270, 250], [60, 250]],
      bl: [[100, 350], [280, 350], [280, 450], [100, 450]],
      br: [[700, 360], [900, 360], [900, 540], [700, 540]],
      tr: [[700, 60], [900, 60], [900, 250], [700, 250]],
      door: [[165, 250], [165, 350]]
    },
    pool: ['hall', 'hall2', 'tl', 'br', 'tr', 'door', 'bl'],
    late: ['bl'],
    targets: [
      { room: 'ESCRITÓRIO', zone: [648, 16, 296, 276], target: [[800, 120], [880, 150], [820, 220]], elite: [[[760, 170], [880, 100]]], skip: ['tr'] },
      { room: 'COZINHA', zone: [648, 308, 296, 276], target: [[800, 420], [880, 480], [780, 520]], elite: [[[740, 440], [890, 520]]], skip: ['br'] },
      { room: 'BIBLIOTECA', zone: [16, 16, 296, 276], target: [[100, 100], [200, 180], [250, 80]], elite: [[[150, 60], [260, 200]], [[60, 210], [200, 230]]], skip: ['tl', 'door'] }
    ]
  },
  {
    name: 'Galpão',
    walls: [
      [0, 0, 960, 16], [0, 584, 960, 16], [0, 0, 16, 600], [944, 0, 16, 600],
      [16, 232, 104, 16], [190, 232, 260, 16], [520, 232, 260, 16], [850, 232, 94, 16],
      [16, 352, 104, 16], [190, 352, 260, 16], [520, 352, 260, 16], [850, 352, 94, 16],
      [330, 16, 16, 69], [330, 155, 16, 77], [640, 16, 16, 69], [640, 155, 16, 77],
      [330, 368, 16, 57], [330, 495, 16, 89], [640, 368, 16, 57], [640, 495, 16, 89]
    ],
    crates: [[150, 120, 50, 40], [470, 100, 60, 40], [240, 520, 50, 40], [470, 460, 60, 40], [780, 460, 60, 40]],
    rooms: [
      { n: 'ESTOQUE', x: 16, y: 16, w: 314, h: 216, alt: false },
      { n: 'ESCRITÓRIO', x: 346, y: 16, w: 294, h: 216, alt: true },
      { n: 'CÂMARA FRIA', x: 656, y: 16, w: 288, h: 216, alt: false },
      { n: 'CORREDOR', x: 16, y: 248, w: 928, h: 104, alt: true },
      { n: 'DOCAS', x: 16, y: 368, w: 314, h: 216, alt: false },
      { n: 'OFICINA', x: 346, y: 368, w: 294, h: 216, alt: true },
      { n: 'CARGA', x: 656, y: 368, w: 288, h: 216, alt: false }
    ],
    lockers: [{ x: 28, y: 36, w: 26, h: 26 }, { x: 906, y: 262, w: 26, h: 26 }, { x: 600, y: 546, w: 26, h: 26 }],
    exit: { x: 60, y: 540, r: 34 },
    routes: {
      cor: [[60, 300], [860, 300]],
      tl: [[60, 80], [280, 80], [280, 190], [60, 190]],
      tm: [[400, 60], [600, 60], [600, 190], [400, 190]],
      tr: [[700, 60], [900, 60], [900, 190], [700, 190]],
      bl: [[110, 400], [290, 400], [290, 470], [110, 470]],
      bm: [[390, 410], [600, 410], [600, 540], [390, 540]],
      br: [[700, 410], [900, 410], [900, 540], [700, 540]],
      d1: [[155, 200], [155, 300]],
      d0: [[155, 330], [155, 400]],
      d2: [[485, 200], [485, 300]],
      d4: [[485, 330], [485, 400]],
      d3: [[815, 200], [815, 300]],
      d5: [[815, 330], [815, 400]]
    },
    pool: ['cor', 'tl', 'tm', 'tr', 'bm', 'br', 'd1', 'd2', 'd3', 'd4', 'd5', 'd0'],
    late: ['d0'],
    targets: [
      { room: 'CÂMARA FRIA', zone: [656, 16, 288, 216], target: [[760, 100], [860, 130], [800, 180]], elite: [[[720, 80], [880, 60]]], skip: ['tr', 'd3'] },
      { room: 'ESCRITÓRIO', zone: [346, 16, 294, 216], target: [[400, 190], [600, 190], [600, 80], [420, 60]], elite: [[[380, 60], [620, 60]]], skip: ['tm', 'd2'] }
    ]
  }
];
let WALLS = [], ROOMS = [], LOCKERS = [], EXIT = { x: 60, y: 540, r: 34 }, ROUTES = {}, MAP = null;
function loadMap(i) {
  const m = MAPS[i];
  MAP = m;
  WALLS = m.walls.map(([x, y, w, h]) => ({ x, y, w, h, crate: false }))
    .concat(m.crates.map(([x, y, w, h]) => ({ x, y, w, h, crate: true })));
  ROOMS = m.rooms; LOCKERS = m.lockers; EXIT = m.exit; ROUTES = m.routes;
  buildGrid();
}

function collide(x, y, r) {
  for (let i = 0; i < WALLS.length; i++) {
    const w = WALLS[i];
    const cx = clamp(x, w.x, w.x + w.w), cy = clamp(y, w.y, w.y + w.h);
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}
function moveBy(e, dx, dy) {
  if (!collide(e.x + dx, e.y, e.r)) e.x += dx;
  if (!collide(e.x, e.y + dy, e.r)) e.y += dy;
}
function rayRect(ox, oy, dx, dy, w) {
  let tmin = 0, tmax = Infinity;
  if (Math.abs(dx) < 1e-9) { if (ox < w.x || ox > w.x + w.w) return Infinity; }
  else {
    let t1 = (w.x - ox) / dx, t2 = (w.x + w.w - ox) / dx;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
  }
  if (Math.abs(dy) < 1e-9) { if (oy < w.y || oy > w.y + w.h) return Infinity; }
  else {
    let t1 = (w.y - oy) / dy, t2 = (w.y + w.h - oy) / dy;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
  }
  if (tmax < tmin) return Infinity;
  return tmin;
}
function rayWalls(ox, oy, dx, dy, max) {
  let best = max;
  for (let i = 0; i < WALLS.length; i++) {
    const t = rayRect(ox, oy, dx, dy, WALLS[i]);
    if (t < best) best = t;
  }
  return best;
}
function rayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = cx - ox, fy = cy - oy;
  const t = fx * dx + fy * dy;
  if (t < 0) return Infinity;
  const px = ox + dx * t - cx, py = oy + dy * t - cy;
  const d2 = px * px + py * py;
  if (d2 > r * r) return Infinity;
  return t - Math.sqrt(r * r - d2);
}
function los(x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
  if (d < 1) return true;
  return rayWalls(x1, y1, dx / d, dy / d, d) >= d - 0.5;
}
function segClear(x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.ceil(d / 8);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (collide(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 12)) return false;
  }
  return true;
}

/* grade de navegação (BFS) */
const CS = 16, GX = 60, GY = 38;
const blocked = new Uint8Array(GX * GY);
function buildGrid() {
  for (let cy = 0; cy < GY; cy++) for (let cx = 0; cx < GX; cx++) {
    blocked[cy * GX + cx] = collide(cx * CS + CS / 2, cy * CS + CS / 2, 13) ? 1 : 0;
  }
}
loadMap(0);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function cellOf(x, y) { return [clamp(Math.floor(x / CS), 0, GX - 1), clamp(Math.floor(y / CS), 0, GY - 1)]; }
function nearestFree(cx, cy) {
  if (!blocked[cy * GX + cx]) return [cx, cy];
  for (let r = 1; r <= 8; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= GX || ny >= GY) continue;
      if (!blocked[ny * GX + nx]) return [nx, ny];
    }
  }
  return null;
}
function findPath(sx, sy, gx, gy) {
  const s = nearestFree.apply(null, cellOf(sx, sy));
  const g = nearestFree.apply(null, cellOf(gx, gy));
  if (!s || !g) return [];
  const si = s[1] * GX + s[0], gi = g[1] * GX + g[0];
  if (si === gi) return [];
  const prev = new Int32Array(GX * GY).fill(-1);
  prev[si] = si;
  const q = new Int32Array(GX * GY);
  let h = 0, t = 0;
  q[t++] = si;
  while (h < t) {
    const c = q[h++];
    if (c === gi) break;
    const cx = c % GX, cy = (c / GX) | 0;
    for (let k = 0; k < 8; k++) {
      const dx = DIRS[k][0], dy = DIRS[k][1];
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= GX || ny >= GY) continue;
      const ni = ny * GX + nx;
      if (prev[ni] !== -1 || blocked[ni]) continue;
      if (dx && dy && (blocked[cy * GX + nx] || blocked[ny * GX + cx])) continue;
      prev[ni] = c;
      q[t++] = ni;
    }
  }
  if (prev[gi] === -1) return [];
  const out = [];
  let c = gi;
  while (c !== si) { out.push({ x: (c % GX) * CS + CS / 2, y: ((c / GX) | 0) * CS + CS / 2 }); c = prev[c]; }
  out.reverse();
  return out;
}

/* ===== 20-config.js ===== */
/* ---------- Armas e loja ---------- */
const GUNS = {
  usp:   { id: 'usp', name: 'P-9 Compacta', slot: 2, dmg: 26, rate: 0.30, mag: 12, res: 36, spread: 0.022, kick: 0.035, noise: 380, silent: false, range: 760, auto: false, reload: 1.3, movePen: 0.045, price: 0 },
  sil:   { id: 'sil', name: 'S-9 Silenciada', slot: 2, dmg: 22, rate: 0.34, mag: 10, res: 30, spread: 0.018, kick: 0.03, noise: 40, silent: true, range: 700, auto: false, reload: 1.4, movePen: 0.04, price: 500 },
  smg:   { id: 'smg', name: 'Rajada SM-30', slot: 1, dmg: 17, rate: 0.085, mag: 30, res: 90, spread: 0.04, kick: 0.022, noise: 440, silent: false, range: 640, auto: true, reload: 1.9, movePen: 0.03, price: 1250 },
  rifle: { id: 'rifle', name: 'Fuzil T-4', slot: 1, dmg: 36, rate: 0.115, mag: 30, res: 90, spread: 0.028, kick: 0.034, noise: 520, silent: false, range: 900, auto: true, reload: 2.2, movePen: 0.06, price: 2700 },
  sniper:{ id: 'sniper', name: 'Longa L-7', slot: 1, dmg: 110, rate: 1.3, mag: 5, res: 15, spread: 0.004, kick: 0.09, noise: 640, silent: false, range: 1400, auto: false, reload: 3.0, movePen: 0.16, price: 3300 }
};
const SHOP = [
  { id: 'sil', kind: 'gun' }, { id: 'smg', kind: 'gun' }, { id: 'rifle', kind: 'gun' }, { id: 'sniper', kind: 'gun' },
  { id: 'armor', kind: 'gear', name: 'Colete', price: 650, desc: 'Absorve metade do dano recebido. 100 pontos.' },
  { id: 'flash', kind: 'gear', name: 'Granada de luz', price: 200, max: 2, desc: 'Cega guardas num raio de 200. Máx. 2.' },
  { id: 'frag', kind: 'gear', name: 'Granada de fragmentação', price: 300, max: 2, desc: 'Dano alto em raio curto. Muito barulho. Máx. 2.' },
  { id: 'ammo', kind: 'gear', name: 'Munição extra', price: 150, desc: 'Enche as reservas das armas que você leva.' },
  { id: 'medkit', kind: 'gear', name: 'Kit médico', price: 350, max: 2, desc: 'Restaura 50 pontos de vida fora do combate.' },
  { id: 'coin', kind: 'gear', name: 'Moeda de distração', price: 180, max: 3, desc: 'Atrai guardas quando lançada.' }
];

/* ---------- Rounds ---------- */
const CAMPAIGN = [
  { map: 0, t: 0, name: 'Ernesto Valadares', time: 150, guards: ['hall', 'tl', 'br', 'door'] },
  { map: 1, t: 0, name: 'Otávio Lacerda', time: 165, guards: ['cor', 'tl', 'tm', 'bm', 'd2'] },
  { map: 1, t: 1, name: 'Helena Prado', time: 170, guards: ['cor', 'tl', 'tr', 'bm', 'br', 'd3'] },
  { map: 0, t: 2, name: 'Cel. Matias Bragança', time: 180, guards: ['hall', 'hall2', 'tr', 'br', 'bl'] }
];
const NAMES = ['Dr. Otávio Lacerda', 'Vera Montenegro', 'Maj. Renato Castelo', 'Beatriz Aranha', 'Sr. Augusto Falcão', 'Ismênia Cruz', 'Ten. Caio Valverde', 'Rangel Duarte', 'Dra. Clarice Sampaio', 'Hugo Bittencourt'];
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function buildRound(d) {
  const t = MAPS[d.map].targets[d.t];
  return { map: d.map, name: d.name, room: t.room, zone: t.zone, time: d.time, target: t.target, guards: d.guards, elite: t.elite };
}
function genRound(i, name) {
  const mi = Math.floor(Math.random() * MAPS.length), m = MAPS[mi];
  const t = m.targets[Math.floor(Math.random() * m.targets.length)];
  const pool = shuffle(m.pool.filter(k => t.skip.indexOf(k) < 0 && (i >= 2 || m.late.indexOf(k) < 0)));
  const n = Math.min(pool.length, 3 + i);
  const ne = Math.min(t.elite.length, i >= 2 ? 2 : 1);
  return { map: mi, name, room: t.room, zone: t.zone, time: 150 + Math.min(i, 3) * 10, target: t.target, guards: pool.slice(0, n), elite: t.elite.slice(0, ne) };
}

/* ===== 30-state.js ===== */
/* ---------- Estado ---------- */
const game = {
  state: 'menu', mode: 'campaign', rounds: [], round: 0, money: 1000, failStreak: 0,
  results: [], medals: {}, paused: false, time: 0, sfx: true, endTimer: 0,
  difficulty: 'normal',
  settings: {
    volume: 0.7, sensitivity: 1, quality: 'auto', minimap: true, aimAssist: true,
    autoReload: false, autoSneak: false, vibration: true, largeText: false, leftHand: false
  }
};
let R = null;
const player = {
  x: 60, y: 540, r: 10, ang: -Math.PI / 2, hp: 100, armor: 0, disguise: false,
  recoil: 0, exposed: 0, primary: null, pistol: 'usp', cur: 'usp', ammo: {},
  flash: 0, frag: 0, fireCd: 0, reload: 0, reloadMax: 1, garrote: 0, hurt: 0, blind: 0,
  moving: false, sneak: false, nadeCd: 0, noiseTimer: 0, medkit: 0, coin: 0
};
function resetLoadout() {
  const p = player;
  p.primary = null; p.pistol = 'usp'; p.cur = 'usp';
  p.ammo = { usp: { mag: GUNS.usp.mag, res: GUNS.usp.res } };
  p.flash = 0; p.frag = 0; p.armor = 0; p.medkit = 0; p.coin = 0;
}
resetLoadout();

function setState(s) {
  game.state = s;
  canvas.style.cursor = s === 'play' ? 'none' : 'default';
}

/* ---------- Mensagens ---------- */
const toasts = [];
function announce(text) {
  const status = $('gameStatus');
  if (!status) return;
  status.textContent = '';
  window.setTimeout(() => { status.textContent = text; }, 20);
}
function toast(text, color) {
  toasts.push({ text, color: color || C.fg, t: 2.8 });
  if (toasts.length > 3) toasts.shift();
  announce(text);
}

/* ===== 40-audio.js ===== */
/* ---------- Áudio ---------- */
let AC = null;
function audio() {
  if (!window.AudioContext && !window.webkitAudioContext) return null;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') {
    try {
      const resume = AC.resume();
      if (resume && resume.catch) resume.catch(() => {});
    } catch (e) {}
  }
  return AC;
}
function noiseBurst(dur, vol, freq) {
  if (!AC) return;
  const n = Math.floor(AC.sampleRate * dur);
  const b = AC.createBuffer(1, n, AC.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(); s.buffer = b;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = AC.createGain(); g.gain.value = vol * game.settings.volume;
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
}
function tone(f, dur, type, vol, f2) {
  if (!AC) return;
  const t0 = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(vol * game.settings.volume, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur);
}
function sfx(k) {
  if (!game.sfx) return;
  const ac = audio();
  if (!ac) return;
  try {
    switch (k) {
      case 'shot': noiseBurst(0.14, 0.22, 3200); tone(140, 0.1, 'square', 0.05, 50); break;
      case 'sil': noiseBurst(0.04, 0.008, 500); break;
      case 'gshot': noiseBurst(0.1, 0.13, 2400); break;
      case 'alert': tone(880, 0.12, 'square', 0.05); setTimeout(() => { try { tone(660, 0.18, 'square', 0.05); } catch (e) {} }, 120); break;
      case 'found': tone(330, 0.25, 'triangle', 0.08, 200); break;
      case 'kill': tone(220, 0.18, 'sawtooth', 0.05, 70); break;
      case 'hide': noiseBurst(0.12, 0.05, 900); break;
      case 'disguise': tone(520, 0.1, 'triangle', 0.07, 780); break;
      case 'reload': tone(300, 0.05, 'square', 0.04); setTimeout(() => { try { tone(420, 0.05, 'square', 0.04); } catch (e) {} }, 220); break;
      case 'flash': noiseBurst(0.5, 0.25, 9000); tone(3000, 0.4, 'sine', 0.03, 600); break;
      case 'boom': noiseBurst(0.7, 0.4, 800); tone(90, 0.5, 'sawtooth', 0.1, 30); break;
      case 'empty': tone(150, 0.05, 'square', 0.04); break;
      case 'win': tone(523, 0.15, 'triangle', 0.08); setTimeout(() => { try { tone(659, 0.15, 'triangle', 0.08); } catch (e) {} }, 140); setTimeout(() => { try { tone(784, 0.3, 'triangle', 0.08); } catch (e) {} }, 280); break;
      case 'lose': tone(300, 0.5, 'sawtooth', 0.06, 80); break;
      case 'buy': tone(700, 0.06, 'square', 0.04, 900); break;
    }
  } catch (e) {}
}
let ambientOsc = null, ambientGain = null;
function startAmbient() {
  const ac = audio();
  if (!ac || !game.sfx || ambientOsc) return;
  try {
    ambientOsc = ac.createOscillator();
    ambientGain = ac.createGain();
    ambientOsc.type = 'sine';
    ambientOsc.frequency.value = 55;
    ambientGain.gain.value = 0.012;
    ambientOsc.connect(ambientGain);
    ambientGain.connect(ac.destination);
    ambientOsc.start();
  } catch (err) { ambientOsc = null; ambientGain = null; }
}
function stopAmbient() {
  if (!ambientOsc) return;
  try { ambientGain.gain.setTargetAtTime(0.0001, AC.currentTime, 0.08); ambientOsc.stop(AC.currentTime + 0.25); } catch (err) {}
  ambientOsc = null; ambientGain = null;
}

/* ===== 50-input.js ===== */
/* ---------- Entrada ---------- */
const keys = {};
const touch = { mx: 0, my: 0, ax: 0, ay: 0, aimOn: false, fire: false, sneak: false, on: false, ang: -Math.PI / 2, tap: 0, mode: 'mouse' };
let gamepadAPressed = false;
const mouse = { x: W / 2, y: H / 2, sx: W / 2, sy: H / 2, down: false, pressed: false }; // x,y = mundo; sx,sy = tela
function setMouse(e) {
  const r = canvas.getBoundingClientRect();
  const rawX = (e.clientX - r.left) / r.width * W;
  const rawY = (e.clientY - r.top) / r.height * H;
  mouse.sx = clamp(W / 2 + (rawX - W / 2) * game.settings.sensitivity, 0, W);
  mouse.sy = clamp(H / 2 + (rawY - H / 2) * game.settings.sensitivity, 0, H);
}
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') setMouse(e); });
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') return;
  setMouse(e);
  audio();
  if (e.button === 0) { mouse.down = true; mouse.pressed = true; }
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});
window.addEventListener('pointerup', () => { mouse.down = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  mouse.down = false;
  if (game.state === 'play') game.paused = true;
});
window.addEventListener('keydown', e => {
  if (game.state === 'play' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
  const wasDown = keys[e.code];
  keys[e.code] = true;
  if (!wasDown) onKey(e.code);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function onKey(code) {
  if (code === 'KeyM') { game.sfx = !game.sfx; toast(game.sfx ? 'Som ligado' : 'Som desligado', C.muted); return; }
  if (game.state !== 'play') return;
  if (code === 'KeyP' || code === 'Escape') { game.paused ? closePause() : openPause(); return; }
  if (game.paused) return;
  if (code === 'KeyR') startReload();
  else if (code === 'KeyE') interact();
  else if (code === 'Digit1' && player.primary) switchTo(player.primary);
  else if (code === 'Digit2') switchTo(player.pistol);
  else if (code === 'KeyF') throwNade('flash');
  else if (code === 'KeyG') throwNade('frag');
  else if (code === 'KeyH') useMedkit();
  else if (code === 'KeyC') throwCoin();
}
function switchTo(id) {
  if (player.cur === id) return;
  player.cur = id; player.reload = 0; player.fireCd = 0.2;
}

/* ===== 60-combat.js ===== */
/* ---------- Round ---------- */
function mkGuard(type, route) {
  const p0 = route[0], p1 = route[1] || route[0];
  const diff = game.difficulty === 'easy' ? 0.85 : game.difficulty === 'hard' ? 1.18 : 1;
  return {
    type, isTarget: type === 'target', x: p0[0], y: p0[1], r: 11,
    ang: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]),
    hp: type === 'elite' ? 90 : 60, alive: true, hidden: false, found: false,
    state: 'patrol', route, wp: 1 % route.length, wait: 0, meter: 0,
    range: (type === 'elite' ? 250 : 215) * diff, half: 0.6, flash: 0, shootCd: rand(0.3, 0.8),
    path: [], pathGoal: null, pathT: 0, inv: null, arrived: false, lose: 0, lastSeen: null,
    speed: (type === 'elite' ? 62 : 52) * diff
  };
}
function startRound() {
  const cfg = game.rounds[game.round];
  loadMap(cfg.map);
  const timeScale = game.difficulty === 'easy' ? 1.15 : game.difficulty === 'hard' ? 0.85 : 1;
  R = {
    cfg, time: cfg.time * timeScale, guards: [], alerted: false, bodyFound: false, loudShots: 0,
    kills: 0, killMoney: 0, targetDead: false, alarm: 0, done: false, end: null,
    tracers: [], rings: [], nades: [], parts: [], muzzle: 0, lockers: LOCKERS
  };
  R.guards.push(mkGuard('target', cfg.target));
  cfg.guards.forEach(k => R.guards.push(mkGuard('guard', ROUTES[k])));
  cfg.elite.forEach(rt => R.guards.push(mkGuard('elite', rt)));
  const p = player;
  p.x = 60; p.y = 540; p.ang = -Math.PI / 2; p.hp = 100; p.disguise = false;
  touch.ang = p.ang;
  p.recoil = 0; p.exposed = 0; p.reload = 0; p.fireCd = 0.3; p.garrote = 0; p.hurt = 0; p.blind = 0; p.nadeCd = 0;
  if (!p.ammo[p.cur]) p.cur = p.pistol;
  mouse.pressed = false;
  toasts.length = 0;
  toast('Alvo: ' + cfg.name + ' (' + cfg.room.toLowerCase() + ')', C.accent);
  if (game.round === 0 && game.results.length === 0) {
    window.setTimeout(() => toast('Tutorial: aproxime-se por tras e pressione E para estrangular.', C.accent), 900);
  }
  buildScene();
  setState('play');
  game.paused = false;
  startAmbient();
  window.setTimeout(() => canvas.focus(), 20);
}
const inZone = e => { const z = R.cfg.zone; return e.x > z[0] && e.x < z[0] + z[2] && e.y > z[1] && e.y < z[1] + z[3]; };

function endRound(win, msg) {
  if (R.done) return;
  R.done = true;
  stopAmbient();
  const lines = [];
  let total = 0, rating = 'FALHA';
  if (win) {
    total += 2500; lines.push(['Alvo eliminado', 2500]);
    const silent = !R.alerted && !R.bodyFound && R.loudShots === 0;
    if (silent) { rating = 'SILENCIOSO'; total += 2000; lines.push(['Bônus silencioso', 2000]); }
    else if (!R.alerted) { rating = 'DISCRETO'; total += 800; lines.push(['Bônus discreto', 800]); }
    else rating = 'BARULHENTO';
    if (R.killMoney > 0) { total += R.killMoney; lines.push(['Baixas (' + R.kills + ')', R.killMoney]); }
    const tb = Math.round(R.time) * 6;
    if (tb > 0) { total += tb; lines.push(['Tempo restante', tb]); }
    game.failStreak = 0;
  } else {
    const lb = Math.min(2400, 1000 + 400 * game.failStreak);
    total += lb; lines.push(['Compensação por falha', lb]);
    if (R.killMoney > 0) { total += R.killMoney; lines.push(['Baixas (' + R.kills + ')', R.killMoney]); }
    game.failStreak++;
    resetLoadout();
  }
  game.money += total;
  game.results.push({ name: R.cfg.name, win, rating, total });
  R.end = { win, msg, lines, total, rating };
  const medalKey = R.cfg.name;
  const medalRank = rating === 'SILENCIOSO' ? 3 : rating === 'DISCRETO' ? 2 : win ? 1 : 0;
  if (medalRank > (game.medals[medalKey] || 0)) game.medals[medalKey] = medalRank;
  try { localStorage.setItem('round-silencioso-medals', JSON.stringify(game.medals)); } catch (err) {}
  setState('ending');
  game.endTimer = win ? 0.9 : 1.4;
  sfx(win ? 'win' : 'lose');
}

/* ---------- Ruído, alerta, dano ---------- */
function makeNoise(x, y, r) {
  let heard = 0;
  if (r >= 250) R.rings.push({ x, y, max: r, life: 0.55, t: 0.55, c: C.fg });
  for (const e of R.guards) {
    if (!e.alive || e.state === 'alert' || e.flash > 0) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    const eff = los(e.x, e.y, x, y) ? r : r * 0.55;
    if (d < eff) { heard++; e.state = 'investigate'; e.inv = { x, y }; e.arrived = false; e.wait = 0; }
  }
  return heard;
}
function goAlert(g) {
  if (g.state === 'alert') return;
  g.state = 'alert'; g.meter = 1; g.lose = 0; g.lastSeen = { x: player.x, y: player.y };
  if (!R.alerted) { R.alerted = true; sfx('alert'); toast('Alerta! Você foi visto.', C.alert); }
  for (const o of R.guards) {
    if (o === g || !o.alive || o.state === 'alert') continue;
    if (dist(o, g) < 300) { o.state = 'investigate'; o.inv = { x: player.x, y: player.y }; o.arrived = false; o.wait = 0; }
  }
}
function sparks(x, y, c, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(30, 130);
    R.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.25, 0.6), t: 0.6, c, r: rand(1, 2.4) });
  }
}
function killGuard(e, melee) {
  e.alive = false; e.state = 'dead'; e.hp = 0;
  if (e.isTarget) {
    R.targetDead = true;
    toast('Alvo eliminado. Vá até a saída.', C.ok);
  } else {
    R.kills++;
    R.killMoney += melee ? 200 : 150;
  }
  sparks(e.x, e.y, C.alert, 12);
  sfx(melee || quietShot ? 'hide' : 'kill');
}
let quietShot = false;
function damageGuard(e, dmg, silent) {
  e.hp -= dmg;
  if (e.hp <= 0) killGuard(e, false);
  else if (silent && e.state !== 'alert') {
    /* tiro silenciado que não mata: o guarda estranha e vai investigar, mas não dispara o alerta geral */
    e.state = 'investigate'; e.inv = { x: player.x, y: player.y }; e.arrived = false; e.wait = 0;
    e.meter = Math.max(e.meter, 0.5);
  } else goAlert(e);
}
function damagePlayer(n) {
  const p = player;
  const ab = Math.min(p.armor, n * 0.5);
  p.armor -= ab; n -= ab;
  p.hp -= n; p.hurt = 0.3;
  if (p.hp <= 0 && !R.done) { p.hp = 0; endRound(false, 'Você foi eliminado.'); }
}

/* ---------- Armas do jogador ---------- */
function currentSpread() {
  const p = player, g = GUNS[p.cur];
  let s = g.spread + p.recoil;
  if (p.moving && !p.sneak) s += g.movePen;
  if (p.sneak) s *= 0.6;
  return s;
}
function startReload() {
  const p = player, g = GUNS[p.cur], am = p.ammo[p.cur];
  if (!am || am.mag >= g.mag || am.res <= 0 || p.reload > 0) return;
  p.reload = g.reload; p.reloadMax = g.reload; sfx('reload');
}
function finishReload() {
  const p = player, g = GUNS[p.cur], am = p.ammo[p.cur];
  const take = Math.min(g.mag - am.mag, am.res);
  am.mag += take; am.res -= take;
}
function fire() {
  const p = player, g = GUNS[p.cur], am = p.ammo[p.cur];
  if (am.mag <= 0) {
    if (am.res > 0) startReload(); else sfx('empty');
    p.fireCd = 0.25;
    return;
  }
  am.mag--; p.fireCd = g.rate;
  const a = p.ang + rand(-1, 1) * currentSpread();
  const dx = Math.cos(a), dy = Math.sin(a);
  let best = rayWalls(p.x, p.y, dx, dy, g.range), hit = null;
  for (const e of R.guards) {
    if (!e.alive) continue;
    const t = rayCircle(p.x, p.y, dx, dy, e.x, e.y, e.r + 1);
    if (t < best) { best = t; hit = e; }
  }
  R.tracers.push({ x1: p.x + dx * 14, y1: p.y + dy * 14, x2: p.x + dx * best, y2: p.y + dy * best, life: 0.09, t: 0.09, c: g.silent ? C.muted : C.accent });
  if (hit) { quietShot = g.silent; damageGuard(hit, g.dmg, g.silent); quietShot = false; } else sparks(p.x + dx * best, p.y + dy * best, C.wallHi, 3);
  p.recoil = Math.min(0.17, p.recoil + g.kick);
  const heard = makeNoise(p.x, p.y, g.noise);
  if (!g.silent) { p.exposed = 2.5; if (heard > 0) R.loudShots++; R.muzzle = 0.05; }
  sfx(g.silent ? 'sil' : 'shot');
}

function findInteract() {
  const p = player;
  let best = null, bd = 1e9;
  for (const e of R.guards) {
    if (!e.alive) continue;
    if (e.state === 'alert' && e.flash <= 0) continue;
    const d = dist(p, e);
    if (d < 40 && d < bd) { bd = d; best = { type: 'kill', obj: e, label: e.isTarget ? 'Estrangular o alvo' : 'Estrangular' }; }
  }
  if (best) return best;
  for (const e of R.guards) {
    if (e.alive || e.hidden) continue;
    if (dist(p, e) < 40) return { type: 'hide', obj: e, label: 'Esconder corpo' };
  }
  for (const l of R.lockers) {
    if (p.x > l.x - 22 && p.x < l.x + l.w + 22 && p.y > l.y - 22 && p.y < l.y + l.h + 22) {
      return { type: 'locker', obj: l, label: p.disguise ? 'Armário vazio' : 'Pegar disfarce' };
    }
  }
  return null;
}
function interact() {
  const p = player;
  if (p.garrote > 0 || p.hp <= 0 || R.done) return;
  const it = findInteract();
  if (!it) return;
  if (it.type === 'kill') { p.garrote = 0.45; killGuard(it.obj, true); }
  else if (it.type === 'hide') { it.obj.hidden = true; toast('Corpo escondido', C.muted); sfx('hide'); }
  else if (it.type === 'locker') {
    if (!p.disguise) { p.disguise = true; toast('Disfarce equipado', C.accent); sfx('disguise'); }
    else toast('Você já está disfarçado', C.muted);
  }
}

function throwNade(kind) {
  const p = player;
  if (p.nadeCd > 0 || R.done) return;
  if (kind === 'flash' && p.flash <= 0) { toast('Sem granada de luz', C.muted); return; }
  if (kind === 'frag' && p.frag <= 0) { toast('Sem granada de fragmentação', C.muted); return; }
  p.nadeCd = 0.6;
  if (kind === 'flash') p.flash--; else p.frag--;
  const a = Math.atan2(mouse.y - p.y, mouse.x - p.x);
  let d = Math.min(Math.hypot(mouse.x - p.x, mouse.y - p.y), 270);
  const wd = rayWalls(p.x, p.y, Math.cos(a), Math.sin(a), d + 8);
  if (wd < d + 8) d = Math.max(14, wd - 8);
  R.nades.push({ kind, sx: p.x, sy: p.y, x: p.x, y: p.y, tx: p.x + Math.cos(a) * d, ty: p.y + Math.sin(a) * d, t: 0, fly: 0.5, fuse: kind === 'flash' ? 1.0 : 1.35 });
}
function useMedkit() {
  if (!R || R.done || player.hp >= 100) { toast(player.hp >= 100 ? 'Vida completa' : 'Kit indisponivel', C.muted); return; }
  if (player.medkit <= 0) { toast('Sem kit medico', C.muted); return; }
  player.medkit--;
  player.hp = Math.min(100, player.hp + 50);
  toast('Vida restaurada', C.ok);
  sfx('disguise');
}
function throwCoin() {
  if (!R || R.done) return;
  if (player.coin <= 0) { toast('Sem moeda de distracao', C.muted); return; }
  player.coin--;
  makeNoise(mouse.x, mouse.y, 260);
  R.rings.push({ x: mouse.x, y: mouse.y, max: 260, life: 0.7, t: 0.7, c: C.accent });
  toast('Distracao criada', C.accent);
  sfx('reload');
}
function explode(n) {
  if (n.kind === 'flash') {
    R.rings.push({ x: n.x, y: n.y, max: 200, life: 0.5, t: 0.5, c: '#ffffff' });
    for (const e of R.guards) {
      if (e.alive && Math.hypot(e.x - n.x, e.y - n.y) < 200 && los(n.x, n.y, e.x, e.y)) e.flash = 4.2;
    }
    if (Math.hypot(player.x - n.x, player.y - n.y) < 170 && los(n.x, n.y, player.x, player.y)) player.blind = 2.8;
    makeNoise(n.x, n.y, 260);
    sfx('flash');
  } else {
    R.rings.push({ x: n.x, y: n.y, max: 130, life: 0.45, t: 0.45, c: C.warn });
    sparks(n.x, n.y, C.warn, 28);
    for (const e of R.guards) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - n.x, e.y - n.y);
      if (d < 130 && los(n.x, n.y, e.x, e.y)) damageGuard(e, 140 * (1 - d / 150));
    }
    const pd = Math.hypot(player.x - n.x, player.y - n.y);
    if (pd < 130 && los(n.x, n.y, player.x, player.y)) damagePlayer(90 * (1 - pd / 150));
    makeNoise(n.x, n.y, 650);
    sfx('boom');
  }
}

/* ===== 70-ai.js ===== */
/* ---------- IA dos guardas ---------- */
function steer(g, tx, ty, speed, dt, arrive) {
  arrive = arrive || 10;
  if (Math.hypot(tx - g.x, ty - g.y) < arrive) return true;
  let px = tx, py = ty;
  if (segClear(g.x, g.y, tx, ty)) { g.path.length = 0; g.pathGoal = null; }
  else {
    if (!g.pathGoal || Math.hypot(g.pathGoal.x - tx, g.pathGoal.y - ty) > 28 || g.pathT <= 0 || !g.path.length) {
      g.path = findPath(g.x, g.y, tx, ty); g.pathGoal = { x: tx, y: ty }; g.pathT = 0.7;
    }
    while (g.path.length && Math.hypot(g.path[0].x - g.x, g.path[0].y - g.y) < 10) g.path.shift();
    for (let i = Math.min(g.path.length - 1, 7); i >= 1; i--) {
      if (segClear(g.x, g.y, g.path[i].x, g.path[i].y)) { g.path.splice(0, i); break; }
    }
    if (g.path.length) { px = g.path[0].x; py = g.path[0].y; }
  }
  const a = Math.atan2(py - g.y, px - g.x);
  g.ang = turnTo(g.ang, a, 7 * dt);
  moveBy(g, Math.cos(a) * speed * dt, Math.sin(a) * speed * dt);
  return false;
}
function nearestWp(g) {
  let bi = 0, bd = 1e9;
  g.route.forEach((p, i) => { const d = Math.hypot(p[0] - g.x, p[1] - g.y); if (d < bd) { bd = d; bi = i; } });
  return bi;
}
function fleePoint(g) {
  let best = g.route[0], bd = -1;
  for (const p of g.route) { const d = Math.hypot(p[0] - player.x, p[1] - player.y); if (d > bd) { bd = d; best = p; } }
  return { x: best[0], y: best[1] };
}
function guardShoot(g, aim, d) {
  const a = aim + rand(-1, 1) * (0.07 + d * 0.00022);
  const dx = Math.cos(a), dy = Math.sin(a);
  const wallT = rayWalls(g.x, g.y, dx, dy, 420);
  const t = rayCircle(g.x, g.y, dx, dy, player.x, player.y, player.r);
  const hitP = t < wallT;
  const end = hitP ? t : wallT;
  R.tracers.push({ x1: g.x + dx * 12, y1: g.y + dy * 12, x2: g.x + dx * end, y2: g.y + dy * end, life: 0.12, t: 0.12, c: C.warn });
  if (hitP) damagePlayer(g.type === 'elite' ? 13 : 9);
  sfx('gshot');
}
function updateGuard(g, dt) {
  if (!g.alive) return;
  g.flash = Math.max(0, g.flash - dt);
  g.pathT -= dt; g.shootCd -= dt;
  const stunned = g.flash > 0;
  const p = player;
  const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
  const alerted = g.state === 'alert';
  const sight = !stunned && p.hp > 0 && d < (alerted ? 380 : g.range) && los(g.x, g.y, p.x, p.y);
  let seen = false;
  if (sight) {
    g.found = true;
    if (alerted) seen = true;
    else {
      const inCone = Math.abs(angDiff(g.ang, Math.atan2(dy, dx))) < g.half || d < 34;
      if (inCone) {
        const fooled = p.disguise && g.type !== 'elite' && !inZone(p) && p.exposed <= 0 && d > 78;
        if (!fooled) seen = true;
      }
    }
  }
  if (!alerted) {
    if (seen) {
      const rate = (0.55 + 1.5 * (1 - d / g.range)) * (p.sneak ? 0.75 : 1) * (p.exposed > 0 ? 3 : 1) * (R.alarm > 0 ? 1.6 : 1);
      g.meter += rate * dt;
      if (g.meter >= 1) goAlert(g);
    } else g.meter = Math.max(0, g.meter - 0.4 * dt);
  }
  if (!alerted && g.state !== 'alert' && !stunned && !g.isTarget) {
    for (const b of R.guards) {
      if (b.alive || b.hidden) continue;
      const bd = Math.hypot(b.x - g.x, b.y - g.y);
      if (bd < g.range * 0.9 && Math.abs(angDiff(g.ang, Math.atan2(b.y - g.y, b.x - g.x))) < g.half && los(g.x, g.y, b.x, b.y)) {
        if (!b.found) { b.found = true; R.bodyFound = true; sfx('found'); toast('Corpo descoberto!', C.warn); }
        g.state = 'investigate'; g.inv = { x: b.x, y: b.y }; g.arrived = false; g.wait = 0;
        break;
      }
    }
  }
  if (stunned) return;

  if (g.state === 'patrol') {
    if (g.wait > 0) { g.wait -= dt; g.ang += Math.sin(game.time * 1.6 + g.x) * dt * 0.9; }
    else {
      const wp = g.route[g.wp];
      if (steer(g, wp[0], wp[1], g.speed, dt, 8)) { g.wait = rand(0.6, 1.4); g.wp = (g.wp + 1) % g.route.length; }
    }
  } else if (g.state === 'investigate') {
    if (!g.arrived) {
      if (steer(g, g.inv.x, g.inv.y, g.speed * 1.5, dt, 14)) {
        g.arrived = true; g.wait = 2.4;
        if (R.bodyFound && R.guards.some(b => !b.alive && !b.hidden && Math.hypot(b.x - g.inv.x, b.y - g.inv.y) < 30)) R.alarm = 25;
      }
    } else {
      g.wait -= dt; g.ang += Math.sin(game.time * 2.2 + g.y) * dt * 1.4;
      if (g.wait <= 0) { g.state = 'patrol'; g.meter = Math.max(0, g.meter - 0.3); g.wp = nearestWp(g); g.path.length = 0; }
    }
  } else if (g.state === 'alert') {
    if (seen) { g.lastSeen = { x: p.x, y: p.y }; g.lose = 0; } else g.lose += dt;
    if (g.isTarget) {
      const f = fleePoint(g);
      steer(g, f.x, f.y, g.speed * 1.7, dt, 6);
      if (g.lose > 6) { g.state = 'patrol'; g.meter = 0; g.wp = nearestWp(g); }
    } else {
      const aim = Math.atan2(dy, dx);
      if (seen) {
        g.ang = turnTo(g.ang, aim, 9 * dt);
        const stopD = g.type === 'elite' ? 170 : 230;
        if (d > stopD) steer(g, p.x, p.y, g.speed * 1.55, dt, 40);
        if (g.shootCd <= 0 && d < 360 && Math.abs(angDiff(g.ang, aim)) < 0.25) {
          guardShoot(g, aim, d);
          g.shootCd = (g.type === 'elite' ? 0.42 : 0.62) + rand(0, 0.25);
        }
      } else {
        if (g.lastSeen) { if (steer(g, g.lastSeen.x, g.lastSeen.y, g.speed * 1.5, dt, 14)) g.lastSeen = null; }
        else g.ang += dt * 2.2;
        if (g.lose > 7) { g.state = 'investigate'; g.inv = { x: g.x, y: g.y }; g.arrived = true; g.wait = 2; g.meter = 0.4; }
      }
    }
  }
}

/* ===== 80-update.js ===== */
/* ---------- Atualização ---------- */
function updateFx(dt) {
  for (const t of R.tracers) t.life -= dt;
  R.tracers = R.tracers.filter(t => t.life > 0);
  for (const r of R.rings) r.life -= dt;
  R.rings = R.rings.filter(r => r.life > 0);
  for (const q of R.parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; }
  R.parts = R.parts.filter(q => q.life > 0);
  R.muzzle = Math.max(0, R.muzzle - dt);
  for (const t of toasts) t.t -= dt;
  while (toasts.length && toasts[0].t <= 0) toasts.shift();
  player.hurt = Math.max(0, player.hurt - dt);
  player.blind = Math.max(0, player.blind - dt);
}
function updatePlayer(dt) {
  const p = player;
  p.exposed = Math.max(0, p.exposed - dt);
  p.nadeCd = Math.max(0, p.nadeCd - dt);
  p.garrote = Math.max(0, p.garrote - dt);
  p.fireCd -= dt;
  p.recoil = Math.max(0, p.recoil - dt * 0.35);
  p.noiseTimer = Math.max(0, p.noiseTimer - dt);
  if (touch.on && touch.mode === 'touch') {
    if (touch.aimOn) touch.ang = Math.atan2(touch.ay, touch.ax);
    else if (touch.mx || touch.my) touch.ang = turnTo(touch.ang, Math.atan2(touch.my, touch.mx), 12 * dt);
    mouse.x = p.x + Math.cos(touch.ang) * 180; mouse.y = p.y + Math.sin(touch.ang) * 180;
    mouse.down = touch.fire || touch.tap > 0;
    if (mouse.down) mouse.pressed = true;
    if (touch.tap > 0) touch.tap--;
  } else {
    const w = screenToWorld(mouse.sx, mouse.sy);
    mouse.x = w.x; mouse.y = w.y;
  }
  let ix = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.mx, -1, 1);
  let iy = clamp((keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + touch.my, -1, 1);
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (pad) {
      ix = clamp(Math.abs(pad.axes[0] || 0) > 0.15 ? pad.axes[0] : ix, -1, 1);
      iy = clamp(Math.abs(pad.axes[1] || 0) > 0.15 ? pad.axes[1] : iy, -1, 1);
      if (Math.abs(pad.axes[2] || 0) > 0.15 || Math.abs(pad.axes[3] || 0) > 0.15) {
        touch.ang = Math.atan2(pad.axes[3] || 0, pad.axes[2] || 0);
        mouse.x = p.x + Math.cos(touch.ang) * 180;
        mouse.y = p.y + Math.sin(touch.ang) * 180;
      }
      mouse.down = mouse.down || (pad.buttons[7] && pad.buttons[7].pressed);
      const aPressed = !!(pad.buttons[0] && pad.buttons[0].pressed);
      if (aPressed && !gamepadAPressed) interact();
      gamepadAPressed = aPressed;
    }
  } catch (err) {}
  const manualSneak = !!(keys.ShiftLeft || keys.ShiftRight || touch.sneak);
  const stickSpeed = Math.hypot(touch.mx, touch.my);
  p.sneak = manualSneak || (game.settings.autoSneak && touch.mode === 'touch' && stickSpeed > 0 && stickSpeed < 0.5);
  const sp = p.sneak ? 85 : 150;
  if ((ix || iy) && p.garrote <= 0) {
    const l = Math.max(1, Math.hypot(ix, iy));
    moveBy(p, ix / l * sp * dt, iy / l * sp * dt);
    p.moving = true;
    if (!p.sneak && p.noiseTimer <= 0) {
      makeNoise(p.x, p.y, 70);
      p.noiseTimer = 0.9;
    }
  } else p.moving = false;
  if (game.settings.autoReload) {
    const am = p.ammo[p.cur];
    if (am && am.mag === 0 && am.res > 0 && p.reload <= 0) startReload();
  }
  if (game.settings.aimAssist && touch.mode === 'touch') {
    let best = null, bestAngle = 0.18;
    for (const g of R.guards) {
      if (!g.alive) continue;
      const angle = Math.abs(normalizeAngle(Math.atan2(g.y - p.y, g.x - p.x) - touch.ang));
      if (angle < bestAngle) { best = g; bestAngle = angle; }
    }
    if (best) touch.ang = normalizeAngle(Math.atan2(best.y - p.y, best.x - p.x));
  }
  p.ang = Math.atan2(mouse.y - p.y, mouse.x - p.x);
  if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) { p.reload = 0; finishReload(); } }
  const g = GUNS[p.cur];
  if (mouse.down && p.fireCd <= 0 && p.reload <= 0 && p.garrote <= 0) {
    if (g.auto || mouse.pressed) { fire(); mouse.pressed = false; }
  }
}
function updateNades(dt) {
  for (const n of R.nades) {
    n.t += dt;
    if (n.t < n.fly) {
      const k = 1 - Math.pow(1 - n.t / n.fly, 2);
      n.x = n.sx + (n.tx - n.sx) * k; n.y = n.sy + (n.ty - n.sy) * k;
    } else { n.x = n.tx; n.y = n.ty; }
    if (n.t >= n.fuse && !n.done) { n.done = true; explode(n); }
  }
  R.nades = R.nades.filter(n => !n.done);
}
function update(dt) {
  if (R.done) return;
  updatePlayer(dt);
  for (const g of R.guards) updateGuard(g, dt);
  updateNades(dt);
  updateFx(dt);
  if (R.alarm > 0) R.alarm -= dt;
  R.time -= dt;
  if (R.time <= 0) { R.time = 0; endRound(false, 'Tempo esgotado.'); return; }
  if (R.targetDead && Math.hypot(player.x - EXIT.x, player.y - EXIT.y) < EXIT.r) endRound(true, 'Você saiu sem ser apanhado.');
}

/* ===== 90-render3d.js ===== */
/* ---------- Cena 3D (Three.js) ----------
   Unidade do mundo = 1 pixel do jogo. Posição (x, y) da lógica vira (x, 0, y) na cena.
   A lógica continua 2D; este módulo só lê o estado (R, player, guards) e desenha. */
const HAS_THREE = typeof THREE !== 'undefined';
const WALL_H = 46, CRATE_H = 24;
const SKIN = '#d8b08c', HAIR = '#1b1f27', DARK = '#242a33';

let renderer = null, scene = null, camera = null, sun = null, muzzleLight = null;
let mapGroup = null, actorGroup = null, fxGroup = null;
let actors = [], playerRig = null, cones = [], exitRig = null, lockerRigs = [];
const cam = { x: 480, z: 300, dist: 560, orbit: 0 };
const fxPool = { tracers: [], rings: [], nades: [], points: null, flashMark: null };
const matCache = {};
const texCache = {};
const aimRay = HAS_THREE ? { v: new THREE.Vector3(), ray: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) } : null;

function mat(color, extra) {
  const c = color.isColor ? color : new THREE.Color(color);
  const key = c.getHexString() + (extra ? JSON.stringify(extra) : '');
  if (!matCache[key]) {
    matCache[key] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.82, metalness: 0.04 }, extra || {}));
    matCache[key].userData.cached = true;
  }
  return matCache[key];
}
function shade(hex, k) { return new THREE.Color(hex).multiplyScalar(k); }
function lighter(hex, d) { const c = new THREE.Color(hex); c.offsetHSL(0, 0, d); return c; }
function basic(color, opacity, extra) {
  return new THREE.MeshBasicMaterial(Object.assign({ color, transparent: opacity < 1, opacity, depthWrite: false }, extra || {}));
}
function disposeTree(o) {
  const shared = Object.keys(texCache).map(k => texCache[k]);
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    if (!n.material) return;
    (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
      if (m.userData.cached) return;
      if (m.map && shared.indexOf(m.map) < 0) m.map.dispose();
      m.dispose();
    });
  });
}
function clearGroup(g) {
  while (g.children.length) { const c = g.children[0]; g.remove(c); disposeTree(c); }
}

/* ---------- Texturas de texto (ícones e rótulos) ---------- */
function glyphTexture(ch, color) {
  const key = 'g' + ch + color;
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.font = '900 54px ' + FD; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 7; g.strokeStyle = 'rgba(8,11,16,0.9)'; g.strokeText(ch, 32, 34);
  g.fillStyle = color; g.fillText(ch, 32, 34);
  return (texCache[key] = new THREE.CanvasTexture(cv));
}
function labelTexture(text, color) {
  const key = 'l' + text + color;
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d');
  g.font = '600 30px ' + FM; g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '4px';
  g.fillStyle = color; g.fillText(text, 128, 34);
  return (texCache[key] = new THREE.CanvasTexture(cv));
}
function iconSprite(ch, color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(ch, color), depthTest: false, transparent: true }));
  s.scale.set(15, 15, 1); s.renderOrder = 20; s.visible = false; s.userData.shared = true;
  return s;
}

/* ---------- Piso: textura desenhada uma vez por mapa/round ---------- */
function bakeFloor(zone) {
  const S = 2, cv = document.createElement('canvas');
  cv.width = W * S; cv.height = H * S;
  const g = cv.getContext('2d'); g.scale(S, S);
  g.fillStyle = C.floor; g.fillRect(0, 0, W, H);
  for (const r of ROOMS) { g.fillStyle = r.alt ? C.floorB : C.floor; g.fillRect(r.x, r.y, r.w, r.h); }
  g.strokeStyle = C.grid; g.lineWidth = 1; g.beginPath();
  for (let x = 40; x < W; x += 40) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
  for (let y = 40; y < H; y += 40) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
  g.stroke();
  if (zone) {
    g.save(); g.beginPath(); g.rect(zone[0], zone[1], zone[2], zone[3]); g.clip();
    g.fillStyle = rgba(C.alert, 0.07); g.fillRect(zone[0], zone[1], zone[2], zone[3]);
    g.strokeStyle = rgba(C.alert, 0.2); g.lineWidth = 1.2; g.beginPath();
    for (let i = -zone[3]; i < zone[2]; i += 16) { g.moveTo(zone[0] + i, zone[1] + zone[3]); g.lineTo(zone[0] + i + zone[3], zone[1]); }
    g.stroke(); g.restore();
    g.strokeStyle = rgba(C.alert, 0.55); g.lineWidth = 2; g.setLineDash([10, 6]);
    g.strokeRect(zone[0] + 3, zone[1] + 3, zone[2] - 6, zone[3] - 6); g.setLineDash([]);
    g.font = '600 11px ' + FM; g.fillStyle = rgba(C.alert, 0.85); g.textAlign = 'left';
    if ('letterSpacing' in g) g.letterSpacing = '2px';
    g.fillText('ÁREA RESTRITA', zone[0] + 22, zone[1] + 34);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
  }
  g.font = '500 11px ' + FM; g.textAlign = 'right'; g.fillStyle = rgba(C.muted, 0.6);
  if ('letterSpacing' in g) g.letterSpacing = '2px';
  for (const r of ROOMS) g.fillText(r.n, r.x + r.w - 12, r.y + r.h - 12);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
  return tex;
}

/* ---------- Mapa ---------- */
function addBlock(w, parentGroup) {
  const h = w.crate ? CRATE_H : WALL_H;
  const side = mat(w.crate ? C.crate : C.wall);
  const top = mat(w.crate ? lighter(C.crate, 0.07) : lighter(C.wallHi, 0.04));
  const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, h, w.h), [side, side, top, side, side, side]);
  m.position.set(w.x + w.w / 2, h / 2, w.y + w.h / 2);
  m.castShadow = true; m.receiveShadow = true;
  parentGroup.add(m);
  if (w.crate && w.w > 20 && w.h > 20) {      // cintas da caixa
    const strap = mat(shade(C.crate, 0.55));
    const a = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.6, h + 0.4, 3), strap);
    a.position.set(w.x + w.w / 2, h / 2, w.y + w.h / 2); parentGroup.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(3, h + 0.4, w.h + 0.6), strap);
    b.position.set(w.x + w.w / 2, h / 2, w.y + w.h / 2); parentGroup.add(b);
  }
}
function buildMapMeshes(zone) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: bakeFloor(zone), roughness: 1, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true;
  floor.userData.shared = false;
  mapGroup.add(floor);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshBasicMaterial({ color: shade(C.bg, 1) }));
  apron.rotation.x = -Math.PI / 2; apron.position.set(W / 2, -1, H / 2); mapGroup.add(apron);
  for (const w of WALLS) addBlock(w, mapGroup);

  lockerRigs = LOCKERS.map(l => {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(l.w, 40, l.h), mat(C.wall));
    body.position.set(l.x + l.w / 2, 20, l.y + l.h / 2); body.castShadow = true; body.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(l.w + 1, 4, l.h + 1), mat(C.accent, { emissive: new THREE.Color(C.accent), emissiveIntensity: 0.12 }));
    cap.position.set(l.x + l.w / 2, 42, l.y + l.h / 2);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(2, 9, 1.5), mat(C.bg));
    handle.position.set(l.x + l.w / 2, 22, l.y + l.h + 0.8);
    const ring = new THREE.Mesh(new THREE.RingGeometry(21, 23, 40), basic(new THREE.Color(C.accent), 0.5, { side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(l.x + l.w / 2, 0.8, l.y + l.h / 2);
    grp.add(body, cap, handle, ring); mapGroup.add(grp);
    return { ring };
  });

  const ex = new THREE.Group();
  const col = new THREE.Color(C.ok);
  const ring = new THREE.Mesh(new THREE.RingGeometry(EXIT.r - 3, EXIT.r, 56), basic(col, 0.9, { side: THREE.DoubleSide }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(EXIT.r - 3, 40), basic(col, 0.1, { side: THREE.DoubleSide }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(EXIT.r * 0.85, EXIT.r * 0.85, 130, 28, 1, true), basic(col, 0.16, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  const label = new THREE.Mesh(new THREE.PlaneGeometry(64, 16), new THREE.MeshBasicMaterial({ map: labelTexture('SAÍDA', C.ok), transparent: true, depthWrite: false }));
  ring.rotation.x = disc.rotation.x = label.rotation.x = -Math.PI / 2;
  ring.position.y = disc.position.y = 0.7; label.position.y = 0.9; beam.position.y = 65;
  ex.add(ring, disc, beam, label);
  ex.position.set(EXIT.x, 0, EXIT.y);
  mapGroup.add(ex);
  exitRig = { grp: ex, ring, disc, beam };
}

/* ---------- Modelos 3D (low-poly, montados com primitivas) ---------- */
function limb(w, h, d, color, y) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.y = y; m.castShadow = true; return m;
}
function makeRig(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const palette = {
    player: { suit: C.player, pants: shade(C.player, 0.38), armed: true },
    guard: { suit: C.guard, pants: shade(C.guard, 0.5), armed: true },
    elite: { suit: C.elite, pants: shade(C.elite, 0.45), armed: true },
    target: { suit: C.fg, pants: shade(C.fg, 0.62), armed: false }
  }[kind];
  const suitMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(palette.suit), roughness: 0.8, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.85, metalness: 0.04 });
  const rig = { root, body, kind, suitMat, pantsMat, phase: 0, fall: 0, lx: null, ly: null, extras: {} };

  const mk = (geo, material, x, y, z, parent) => {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; (parent || body).add(m); return m;
  };
  // pernas (pivô no quadril)
  rig.legL = new THREE.Group(); rig.legR = new THREE.Group();
  rig.legL.position.set(-3.2, 12, 0); rig.legR.position.set(3.2, 12, 0);
  [rig.legL, rig.legR].forEach(l => { l.add(limb(4.8, 12, 5.4, palette.pants, -6)); body.add(l); });
  mk(new THREE.BoxGeometry(4.9, 2.2, 7), mat(DARK), -3.2, 1.1, 0.9);   // botas
  mk(new THREE.BoxGeometry(4.9, 2.2, 7), mat(DARK), 3.2, 1.1, 0.9);
  rig.boots = body.children.slice(-2);
  // tronco
  mk(new THREE.BoxGeometry(13.5, 13, 8), suitMat, 0, 18.5, 0);
  // cabeça
  rig.head = mk(new THREE.SphereGeometry(4.6, 14, 10), mat(SKIN), 0, 29.2, 0);
  // braços (pivô no ombro)
  rig.armL = new THREE.Group(); rig.armR = new THREE.Group();
  rig.armL.position.set(-8.6, 24, 0); rig.armR.position.set(8.6, 24, 0);
  [rig.armL, rig.armR].forEach(a => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.8, 11, 3.8), suitMat); m.position.y = -5.5; m.castShadow = true; a.add(m);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3, 3.2), mat(SKIN)); hand.position.y = -12; hand.castShadow = true; a.add(hand);
    body.add(a);
  });

  if (kind === 'player') {
    mk(new THREE.SphereGeometry(4.9, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(HAIR), 0, 29.8, -0.4);   // cabelo
    const cap = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 2.4, 14), mat(DARK)); dome.position.y = 32.6; dome.castShadow = true;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.9, 4), mat(DARK)); brim.position.set(0, 31.6, 4.2);
    cap.add(dome, brim); cap.visible = false; body.add(cap); rig.extras.cap = cap;
    mk(new THREE.BoxGeometry(14, 2.2, 8.4), mat(C.accent, { emissive: new THREE.Color(C.accent), emissiveIntensity: 0.25 }), 0, 12.6, 0);   // cinto
  } else if (kind === 'guard') {
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 2.4, 14), mat(DARK)); dome.position.y = 32.6; dome.castShadow = true;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.9, 4), mat(DARK)); brim.position.set(0, 31.6, 4.2);
    body.add(dome, brim);
    mk(new THREE.BoxGeometry(14, 2.2, 8.4), mat(DARK), 0, 12.6, 0);
  } else if (kind === 'elite') {
    mk(new THREE.SphereGeometry(5.3, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(DARK, { roughness: 0.5 }), 0, 29.8, 0);   // capacete
    mk(new THREE.BoxGeometry(7.6, 1.8, 1), mat(C.alert, { emissive: new THREE.Color(C.alert), emissiveIntensity: 1.1 }), 0, 29.6, 4.6);  // visor
    mk(new THREE.BoxGeometry(14.2, 9.5, 8.8), mat(DARK, { roughness: 0.6 }), 0, 19.6, 0);   // colete
    mk(new THREE.BoxGeometry(4, 3, 1.2), mat(C.alert), 3.2, 21.5, 4.5);
    mk(new THREE.BoxGeometry(5.4, 2.4, 5.4), mat(DARK), -8.6, 26.2, 0);   // ombreiras
    mk(new THREE.BoxGeometry(5.4, 2.4, 5.4), mat(DARK), 8.6, 26.2, 0);
  } else {   // alvo
    mk(new THREE.BoxGeometry(7.2, 1.5, 1), mat('#0b0d11'), 0, 29.8, 4.4);   // óculos
    mk(new THREE.BoxGeometry(2.2, 8, 0.8), mat(C.alert), 0, 19.5, 4.2);     // gravata
    mk(new THREE.BoxGeometry(14, 3, 8.4), mat('#c9a227', { metalness: 0.5, roughness: 0.4 }), 0, 12.6, 0);   // cinto dourado
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(5, 0), new THREE.MeshBasicMaterial({ color: C.alert }));
    diamond.position.y = 48; body.add(diamond); rig.extras.diamond = diamond;
    const mark = new THREE.Mesh(new THREE.RingGeometry(15, 17, 36), basic(new THREE.Color(C.alert), 0.8, { side: THREE.DoubleSide }));
    mark.rotation.x = -Math.PI / 2; mark.position.y = 0.9; root.add(mark); rig.extras.mark = mark;
  }

  if (palette.armed) {
    rig.armR.rotation.x = -1.3; rig.armL.rotation.x = -1.15; rig.armL.rotation.z = 0.32;
    const gun = new THREE.Mesh(new THREE.BoxGeometry(2.4, 12, 3.4), mat('#161a20', { roughness: 0.45, metalness: 0.5 }));
    gun.position.set(0, -14.5, 0); gun.castShadow = true; rig.armR.add(gun);
    const flash = new THREE.Mesh(new THREE.SphereGeometry(3.4, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffd070' }));
    flash.position.set(0, -22, 0); flash.visible = false; rig.armR.add(flash); rig.extras.flash = flash;
  }
  // marcadores acima da cabeça
  rig.sprAlert = iconSprite('!', C.alert); rig.sprQ = iconSprite('?', C.warn);
  rig.sprAlert.position.y = rig.sprQ.position.y = kind === 'target' ? 60 : 44;
  root.add(rig.sprAlert, rig.sprQ);
  // estrelas de atordoamento (granada de luz)
  const stars = new THREE.Group();
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.5, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })); stars.add(s); }
  stars.position.y = 37; stars.visible = false; root.add(stars); rig.stars = stars;
  // barra de suspeita (sempre voltada para a câmera)
  const bar = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.6, depthTest: false }));
  bg.scale.set(26, 3.4, 1); bg.renderOrder = 18;
  const fillGeo = new THREE.PlaneGeometry(1, 1); fillGeo.translate(0.5, 0, 0);
  const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: C.warn, depthTest: false }));
  fill.position.set(-13, 0, 0.01); fill.renderOrder = 19;
  bar.add(bg, fill); bar.visible = false; rig.bar = bar; rig.barFill = fill;
  return rig;
}
function setDisguise(on) {
  if (!playerRig) return;
  playerRig.suitMat.color.set(on ? C.guard : C.player);
  playerRig.pantsMat.color.copy(on ? shade(C.guard, 0.5) : shade(C.player, 0.38));
  playerRig.extras.cap.visible = on;
}

/* ---------- Efeitos (pools reutilizáveis) ---------- */
function initFx() {
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(boxGeo, basic(new THREE.Color('#ffffff'), 1, { blending: THREE.AdditiveBlending }));
    m.visible = false; fxGroup.add(m); fxPool.tracers.push(m);
  }
  const ringGeo = new THREE.RingGeometry(0.94, 1, 56);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(ringGeo, basic(new THREE.Color('#ffffff'), 1, { side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.visible = false; fxGroup.add(m); fxPool.rings.push(m);
  }
  const ball = new THREE.SphereGeometry(4.2, 12, 8);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.3 }));
    m.castShadow = true; m.visible = false; fxGroup.add(m); fxPool.nades.push(m);
  }
  const N = 320;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setDrawRange(0, 0);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; fxGroup.add(pts); fxPool.points = pts;
}
const _tc = HAS_THREE ? new THREE.Color() : null;
function updateFxMeshes() {
  const P = fxPool;
  if (!R) { P.tracers.forEach(m => { m.visible = false; }); P.rings.forEach(m => { m.visible = false; }); P.nades.forEach(m => { m.visible = false; }); P.points.geometry.setDrawRange(0, 0); return; }
  P.tracers.forEach((m, i) => {
    const t = R.tracers[i];
    if (!t) { m.visible = false; return; }
    const dx = t.x2 - t.x1, dz = t.y2 - t.y1, L = Math.hypot(dx, dz) || 1;
    m.visible = true; m.position.set(t.x1 + dx / 2, 16, t.y1 + dz / 2);
    m.rotation.y = Math.atan2(dx, dz); m.scale.set(1.5, 1.5, L);
    m.material.color.set(t.c); m.material.opacity = clamp(t.life / t.t, 0, 1);
  });
  P.rings.forEach((m, i) => {
    const r = R.rings[i];
    if (!r) { m.visible = false; return; }
    const k = 1 - r.life / r.t;
    m.visible = true; m.position.set(r.x, 1.4, r.y); m.scale.setScalar(Math.max(1, r.max * k));
    m.material.color.set(r.c); m.material.opacity = 0.55 * (1 - k);
  });
  P.nades.forEach((m, i) => {
    const n = R.nades[i];
    if (!n) { m.visible = false; return; }
    const lift = n.t < n.fly ? Math.sin(n.t / n.fly * Math.PI) * 26 : 0;
    m.visible = true; m.position.set(n.x, 4.5 + lift, n.y);
    const flash = n.kind === 'flash';
    m.material.color.set(flash ? C.fg : C.warn); m.material.emissive.set(n.t > n.fly && Math.floor(n.t * 10) % 2 ? (flash ? '#ffffff' : C.alert) : '#000000');
  });
  const pos = P.points.geometry.attributes.position, col = P.points.geometry.attributes.color;
  const n = Math.min(R.parts.length, pos.count);
  for (let i = 0; i < n; i++) {
    const q = R.parts[i], f = clamp(q.life / q.t, 0, 1);
    pos.setXYZ(i, q.x, 6 + (1 - f) * 10, q.y);
    _tc.set(q.c); col.setXYZ(i, _tc.r * f, _tc.g * f, _tc.b * f);
  }
  pos.needsUpdate = true; col.needsUpdate = true; P.points.geometry.setDrawRange(0, n);
}

/* ---------- Montagem da cena de um round (ou do menu, sem atores) ---------- */
function buildScene() {
  if (!renderer) return;
  clearGroup(mapGroup); clearGroup(actorGroup);
  actors = []; cones = []; playerRig = null;
  buildMapMeshes(R ? R.cfg.zone : null);
  if (!R) return;
  R.guards.forEach(g => {
    const rig = makeRig(g.isTarget ? 'target' : g.type);
    rig.ent = g; actors.push(rig); actorGroup.add(rig.root, rig.bar);
    const geo = new THREE.BufferGeometry();
    const N = 28;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 2) * 3), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 2) * 3), 3));
    const idx = []; for (let i = 1; i <= N; i++) idx.push(0, i + 1, i);
    geo.setIndex(idx);
    const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.frustumCulled = false; cone.renderOrder = 2;
    mapGroup.add(cone); cones.push(cone);
  });
  playerRig = makeRig('player'); playerRig.ent = player; actorGroup.add(playerRig.root);
  setDisguise(false); playerRig.disguised = false;
  cam.x = clamp(player.x, 250, 710); cam.z = clamp(player.y, 170, 430);
}

/* ---------- Atualização por quadro ---------- */
const CONE_N = 28;
function updateCone(cone, g) {
  const show = g.alive && g.flash <= 0;
  cone.visible = show;
  if (!show) return;
  const state = g.state;
  const c = new THREE.Color(state === 'alert' ? C.alert : state === 'investigate' ? C.warn : C.fg);
  const rng = state === 'alert' ? g.range * 1.25 : g.range;
  const pos = cone.geometry.attributes.position, col = cone.geometry.attributes.color;
  const a0 = g.ang - g.half, a1 = g.ang + g.half;
  pos.setXYZ(0, g.x, 0.6, g.y);
  const k0 = state === 'patrol' ? 0.3 : 0.42;
  col.setXYZ(0, c.r * k0, c.g * k0, c.b * k0);
  for (let i = 0; i <= CONE_N; i++) {
    const a = a0 + (a1 - a0) * i / CONE_N, dx = Math.cos(a), dy = Math.sin(a);
    const t = rayWalls(g.x, g.y, dx, dy, rng);
    pos.setXYZ(i + 1, g.x + dx * t, 0.6, g.y + dy * t);
    col.setXYZ(i + 1, c.r * 0.03, c.g * 0.03, c.b * 0.03);
  }
  pos.needsUpdate = true; col.needsUpdate = true;
}
function animateRig(rig, e, dt, moving) {
  const root = rig.root;
  root.position.set(e.x, 0, e.y);
  root.rotation.y = Math.PI / 2 - e.ang;
  const spd = rig.lx === null ? 0 : Math.hypot(e.x - rig.lx, e.y - rig.ly) / Math.max(dt, 1e-4);
  rig.lx = e.x; rig.ly = e.y;
  const walking = moving !== undefined ? moving : spd > 8;
  const swing = walking ? Math.min(1, spd / 70 + 0.25) : 0;
  rig.phase += (walking ? Math.max(spd, 40) : 0) * dt * 0.13;
  const s = Math.sin(rig.phase) * 0.75 * swing;
  rig.legL.rotation.x = s; rig.legR.rotation.x = -s;
  if (rig.kind === 'target') { rig.armL.rotation.x = -s * 0.9; rig.armR.rotation.x = s * 0.9; }
  const dead = e === player ? e.hp <= 0 : !e.alive;
  const targetFall = dead ? 1 : 0;
  rig.fall += (targetFall - rig.fall) * Math.min(1, dt * 9);
  rig.body.rotation.x = -rig.fall * (Math.PI / 2 - 0.05);
  rig.body.position.y = rig.fall * 4.2;
  if (!rig.fall || rig.fall < 0.3) rig.body.rotation.x += (e.sneak ? 0.3 : 0);
  rig.body.scale.y = e.sneak ? 0.9 : 1;
}
function updateActors(dt) {
  const t = game.time;
  const camQ = camera.quaternion;
  actors.forEach((rig, i) => {
    const g = rig.ent;
    rig.root.visible = !g.hidden;
    animateRig(rig, g, dt);
    updateCone(cones[i], g);
    const alive = g.alive;
    rig.sprAlert.visible = alive && g.state === 'alert';
    rig.sprQ.visible = alive && g.state === 'investigate';
    const bob = Math.sin(t * 8) * 1.2;
    rig.sprAlert.position.y = (rig.kind === 'target' ? 60 : 44) + bob;
    rig.sprQ.position.y = (rig.kind === 'target' ? 60 : 44) + bob;
    rig.stars.visible = alive && g.flash > 0;
    if (rig.stars.visible) rig.stars.children.forEach((s, k) => { const a = t * 7 + k * 2.09; s.position.set(Math.cos(a) * 6.5, Math.sin(a * 1.3) * 1, Math.sin(a) * 6.5); });
    const showBar = alive && g.state !== 'alert' && g.meter > 0.02;
    rig.bar.visible = showBar;
    if (showBar) {
      rig.bar.position.set(g.x, 52, g.y); rig.bar.quaternion.copy(camQ);
      rig.barFill.scale.set(26 * clamp(g.meter, 0, 1), 3.4, 1);
      rig.barFill.material.color.set(g.meter > 0.66 ? C.alert : C.warn);
    }
    if (rig.extras.diamond) { rig.extras.diamond.visible = alive; rig.extras.diamond.rotation.y = t * 2.4; rig.extras.diamond.position.y = 47 + Math.sin(t * 3) * 1.6; }
    if (rig.extras.mark) { rig.extras.mark.visible = alive; rig.extras.mark.scale.setScalar(1 + Math.sin(t * 4) * 0.08); }
  });
  if (playerRig) {
    const p = player;
    animateRig(playerRig, p, dt, p.moving);
    playerRig.root.visible = true;
    if (playerRig.disguised !== p.disguise) { playerRig.disguised = p.disguise; setDisguise(p.disguise); }
    if (playerRig.extras.flash) playerRig.extras.flash.visible = R.muzzle > 0;
    muzzleLight.intensity = R.muzzle > 0 ? 2.4 : 0;
    muzzleLight.position.set(p.x + Math.cos(p.ang) * 26, 20, p.y + Math.sin(p.ang) * 26);
  }
  lockerRigs.forEach(l => { l.ring.visible = !player.disguise; l.ring.material.opacity = 0.3 + Math.sin(t * 3) * 0.2; });
  if (exitRig) {
    const on = R.targetDead, pulse = on ? 1 + Math.sin(t * 5) * 0.06 : 1;
    exitRig.ring.scale.setScalar(pulse); exitRig.disc.scale.setScalar(pulse);
    exitRig.ring.material.opacity = on ? 1 : 0.35; exitRig.disc.material.opacity = on ? 0.2 : 0.05;
    exitRig.beam.visible = on; exitRig.beam.material.opacity = 0.12 + Math.sin(t * 4) * 0.04;
  }
}

/* ---------- Câmera ---------- */
function updateCamera(dt) {
  const playing = R && (game.state === 'play' || game.state === 'ending');
  if (playing) {
    const tx = clamp(player.x, 250, 710), tz = clamp(player.y, 170, 430);
    const k = Math.min(1, dt * 5);
    cam.x += (tx - cam.x) * k; cam.z += (tz - cam.z) * k;
    camera.position.set(cam.x, cam.dist * 0.85, cam.z + cam.dist * 0.53);
    camera.lookAt(cam.x, 0, cam.z);
  } else {
    cam.orbit += dt * 0.1;
    camera.position.set(W / 2 + Math.sin(cam.orbit) * 380, 520, H / 2 + 120 + Math.cos(cam.orbit) * 300);
    camera.lookAt(W / 2, 0, H / 2 - 20);
    cam.x = W / 2; cam.z = H / 2;
  }
  sun.position.set(cam.x + 170, 420, cam.z + 110);
  sun.target.position.set(cam.x, 0, cam.z);
  sun.target.updateMatrixWorld();
  camera.updateMatrixWorld();
}
function screenToWorld(sx, sy) {
  if (!renderer) return { x: player.x, y: player.y };
  aimRay.ray.setFromCamera({ x: sx / W * 2 - 1, y: -(sy / H * 2 - 1) }, camera);
  const hit = aimRay.ray.ray.intersectPlane(aimRay.plane, aimRay.v);
  return hit ? { x: aimRay.v.x, y: aimRay.v.z } : { x: player.x, y: player.y };
}
function worldToScreen(x, y, h) {
  if (!renderer) return { x: W / 2, y: H / 2 };
  aimRay.v.set(x, h || 0, y).project(camera);
  return { x: (aimRay.v.x + 1) / 2 * W, y: (1 - aimRay.v.y) / 2 * H };
}
function zoomBy(delta) { cam.dist = clamp(cam.dist + delta, 420, 760); }

/* ---------- Inicialização e quadro ---------- */
function initRenderer() {
  if (!HAS_THREE) {
    const fallback = $('renderFallback');
    if (fallback) fallback.hidden = false;
    announce('Visual 3D indisponível. O motor Three.js não foi carregado.');
    return;
  }
  try { renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true }); } catch (err) {
    renderer = null;
    const fallback = $('renderFallback');
    if (fallback) fallback.hidden = false;
    announce('Visual 3D indisponível. O navegador não pôde inicializar WebGL.');
    return;
  }
  renderer.setPixelRatio(DPR);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(C.bg);
  camera = new THREE.PerspectiveCamera(42, W / H, 10, 3200);
  scene.add(new THREE.HemisphereLight(0xc4d2ff, 0x1b2029, 0.62));
  sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -460; sc.right = 460; sc.top = 380; sc.bottom = -380; sc.near = 60; sc.far = 1400;
  sun.shadow.bias = -0.0006;
  scene.add(sun); scene.add(sun.target);
  muzzleLight = new THREE.PointLight(0xffc860, 0, 170, 2);
  scene.add(muzzleLight);
  mapGroup = new THREE.Group(); actorGroup = new THREE.Group(); fxGroup = new THREE.Group();
  scene.add(mapGroup); scene.add(actorGroup); scene.add(fxGroup);
  initFx();
}
function render3d(dt) {
  if (!renderer) return;
  updateCamera(dt);
  if (R) updateActors(dt);
  updateFxMeshes();
  renderer.render(scene, camera);
}
initRenderer();

/* ===== 92-hud.js ===== */
/* ---------- HUD 2D sobre a cena 3D ---------- */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(s, x, y, o) {
  o = o || {};
  ctx.font = o.font || ('500 12px ' + FM);
  ctx.fillStyle = o.color || C.fg;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = o.ls || '0px';
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  ctx.fillText(s, x, y);
  ctx.globalAlpha = 1;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}
function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
function bar(x, y, w, h, v, col) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(v, 0, 1), h);
}
function chip(label, x, y, col) {
  ctx.font = '600 10px ' + FM;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = rgba(C.bg, 0.85); rr(x, y, w, 18, 3); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
  txt(label, x + w / 2, y + 13, { font: '600 10px ' + FM, color: col, align: 'center', ls: '1px' });
  return w + 6;
}
function drawHUD() {
  const p = player;
  // topo esquerdo
  ctx.fillStyle = rgba(C.bg, 0.8); ctx.fillRect(14, 14, 128, 48);
  txt('ROUND ' + (game.round + 1) + '/' + game.rounds.length, 24, 31, { font: '500 10px ' + FM, color: C.muted, ls: '1.5px' });
  txt(mmss(R.time), 24, 55, { font: '900 26px ' + FD, color: R.time < 20 ? C.alert : C.fg });
  // topo centro
  const obj = R.targetDead ? 'ALVO ELIMINADO · VÁ PARA A SAÍDA' : 'ALVO · ' + R.cfg.name.toUpperCase();
  ctx.font = '600 11px ' + FM;
  const ow = ctx.measureText(obj).width + 28;
  ctx.fillStyle = rgba(C.bg, 0.8); ctx.fillRect(W / 2 - ow / 2, 14, ow, 26);
  txt(obj, W / 2, 31, { font: '600 11px ' + FM, color: R.targetDead ? C.ok : C.accent, align: 'center', ls: '1px' });
  // topo direito
  ctx.fillStyle = rgba(C.bg, 0.8); ctx.fillRect(W - 154, 14, 140, 48);
  txt('DINHEIRO', W - 24, 31, { font: '500 10px ' + FM, color: C.muted, align: 'right', ls: '1.5px' });
  txt(money(game.money), W - 24, 55, { font: '900 24px ' + FD, color: C.accent, align: 'right' });
  // inferior esquerdo
  ctx.fillStyle = rgba(C.bg, 0.8); ctx.fillRect(14, H - 74, 190, 60);
  txt('VIDA', 24, H - 56, { font: '500 10px ' + FM, color: C.muted, ls: '1.5px' });
  bar(80, H - 64, 112, 8, p.hp / 100, p.hp < 35 ? C.alert : C.ok);
  txt('COLETE', 24, H - 34, { font: '500 10px ' + FM, color: C.muted, ls: '1.5px' });
  bar(80, H - 42, 112, 8, p.armor / 100, C.player);
  let cx = 14;
  const cy = H - 100;
  if (p.disguise) cx += chip('DISFARÇADO', cx, cy, C.accent);
  if (p.sneak) cx += chip('ESGUEIRANDO', cx, cy, C.muted);
  if (R.alerted) cx += chip('ALERTA', cx, cy, C.alert);
  else if (R.alarm > 0) cx += chip('ALARME', cx, cy, C.warn);
  // inferior direito
  const g = GUNS[p.cur], am = p.ammo[p.cur];
  ctx.fillStyle = rgba(C.bg, 0.8); ctx.fillRect(W - 224, H - 82, 210, 68);
  txt(g.name.toUpperCase(), W - 24, H - 62, { font: '600 11px ' + FM, color: C.fg, align: 'right', ls: '1px' });
  txt(String(am.mag), W - 84, H - 30, { font: '900 32px ' + FD, color: am.mag === 0 ? C.alert : C.fg, align: 'right' });
  txt('/ ' + am.res, W - 78, H - 30, { font: '500 14px ' + FM, color: C.muted });
  txt('F×' + p.flash + '  G×' + p.frag, W - 214, H - 62, { font: '500 11px ' + FM, color: C.muted });
  if (p.reload > 0) bar(W - 214, H - 22, 190, 4, 1 - p.reload / p.reloadMax, C.accent);
  // avisos
  let ty = H - 118;
  for (let i = toasts.length - 1; i >= 0; i--) {
    const t = toasts[i];
    txt(t.text, W / 2, ty, { font: '600 13px ' + FM, color: t.color, align: 'center', alpha: clamp(t.t, 0, 1) });
    ty -= 20;
  }
}
/* Escala da HUD: a tela lógica é 960x600, mas no celular ela é exibida bem menor. view.s aumenta
   os painéis para que o texto continue legível (1 = tamanho normal, máximo 1,5). */
const view = { px: 1, s: 1 };
function measureView() {
  const w = canvas.clientWidth || W;
  view.px = w / W;
  view.s = clamp(0.95 / view.px, 1, 1.5);
}
measureView();
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measureView).observe(canvas);
else window.addEventListener('resize', measureView);

function hudPanel(x, y, w, h) {
  ctx.fillStyle = rgba(C.bg, 0.82); rr(x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = rgba(C.fg, 0.1); ctx.lineWidth = 1; ctx.stroke();
}
/* HUD compacta (celular ou janela estreita): tempo e dinheiro no canto superior esquerdo, objetivo no centro,
   vida, colete e arma numa faixa central embaixo. Os cantos de baixo ficam livres para os controles de toque. */
function drawHUDCompact(tm) {
  const p = player, s = view.s, lab = '500 11px ' + FM;
  ctx.save(); ctx.translate(14, 14); ctx.scale(s, s);
  hudPanel(0, 0, 172, 50);
  txt('ROUND ' + (game.round + 1) + '/' + game.rounds.length, 10, 17, { font: lab, color: C.muted, ls: '1.5px' });
  txt(mmss(R.time), 10, 43, { font: '900 28px ' + FD, color: R.time < 20 ? C.alert : C.fg });
  txt('DINHEIRO', 162, 17, { font: lab, color: C.muted, align: 'right', ls: '1.5px' });
  txt(money(game.money), 162, 41, { font: '900 22px ' + FD, color: C.accent, align: 'right' });
  let cx = 0;
  const cy = 58;
  if (p.disguise) cx += chip('DISFARÇADO', cx, cy, C.accent);
  if (p.sneak) cx += chip('ESGUEIRANDO', cx, cy, C.muted);
  if (R.alerted) cx += chip('ALERTA', cx, cy, C.alert);
  else if (R.alarm > 0) cx += chip('ALARME', cx, cy, C.warn);
  ctx.restore();

  const obj = R.targetDead ? 'ALVO ELIMINADO · VÁ PARA A SAÍDA' : 'ALVO · ' + R.cfg.name.toUpperCase();
  ctx.save(); ctx.translate(W / 2, 14); ctx.scale(s, s);
  ctx.font = '600 11px ' + FM;
  const ow = ctx.measureText(obj).width + 28;
  hudPanel(-ow / 2, 0, ow, 28);
  txt(obj, 0, 18, { font: '600 11px ' + FM, color: R.targetDead ? C.ok : C.accent, align: 'center', ls: '1px' });
  ctx.restore();

  const g = GUNS[p.cur], am = p.ammo[p.cur];
  ctx.save(); ctx.translate(W / 2, H - 10); ctx.scale(s, s);
  hudPanel(-180, -60, 360, 60);
  txt('VIDA', -170, -40, { font: lab, color: C.muted, ls: '1.5px' });
  bar(-112, -48, 96, 9, p.hp / 100, p.hp < 35 ? C.alert : C.ok);
  txt('COLETE', -170, -17, { font: lab, color: C.muted, ls: '1.5px' });
  bar(-112, -25, 96, 9, p.armor / 100, C.player);
  txt(g.name.toUpperCase(), 170, -40, { font: '600 11px ' + FM, color: C.fg, align: 'right', ls: '1px' });
  txt(String(am.mag), 128, -10, { font: '900 32px ' + FD, color: am.mag === 0 ? C.alert : C.fg, align: 'right' });
  txt('/ ' + am.res, 134, -10, { font: '500 14px ' + FM, color: C.muted });
  if (!tm) txt('F×' + p.flash + '  G×' + p.frag, 10, -12, { font: lab, color: C.muted });
  if (p.reload > 0) bar(-180, -4, 360, 4, 1 - p.reload / p.reloadMax, C.accent);
  ctx.restore();

  ctx.save(); ctx.translate(W / 2, H - 20 - 60 * s); ctx.scale(s, s);
  let ty = 0;
  for (let i = toasts.length - 1; i >= 0; i--) {
    const t = toasts[i];
    txt(t.text, 0, ty, { font: '600 13px ' + FM, color: t.color, align: 'center', alpha: clamp(t.t, 0, 1) });
    ty -= 20;
  }
  ctx.restore();
}
function drawCrosshair() {
  const a = worldToScreen(mouse.x, mouse.y, 0);
  const sp = currentSpread(), kk = Math.max(1, view.s), gap = (5 + sp * 220) * kk, len = 7 * kk;
  ctx.strokeStyle = C.fg; ctx.lineWidth = 1.5 * kk;
  ctx.beginPath();
  ctx.moveTo(a.x - gap - len, a.y); ctx.lineTo(a.x - gap, a.y);
  ctx.moveTo(a.x + gap, a.y); ctx.lineTo(a.x + gap + len, a.y);
  ctx.moveTo(a.x, a.y - gap - len); ctx.lineTo(a.x, a.y - gap);
  ctx.moveTo(a.x, a.y + gap); ctx.lineTo(a.x, a.y + gap + len);
  ctx.stroke();
  ctx.fillStyle = C.accent; circle(a.x, a.y, 1.3); ctx.fill();
  if (player.reload > 0) {
    ctx.strokeStyle = C.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(a.x, a.y, gap + len + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - player.reload / player.reloadMax)); ctx.stroke();
  }
}
function drawPrompt() {
  const it = R.done ? null : findInteract();
  if (!it) return;
  const s = worldToScreen(player.x, player.y, 52), k = Math.max(1, view.s);
  const label = (touch.on && touch.mode === 'touch' ? '' : 'E  ') + it.label;
  ctx.font = '600 11px ' + FM;
  const w = (ctx.measureText(label).width + 16) * k, h = 20 * k;
  const x = clamp(s.x - w / 2, 4, W - w - 4), y = clamp(s.y - 26 * k, 8, H - h - 10);
  ctx.fillStyle = rgba(C.bg, 0.9); rr(x, y, w, h, 3); ctx.fill();
  ctx.strokeStyle = C.accent; ctx.lineWidth = 1; ctx.stroke();
  txt(label, x + w / 2, y + 14 * k, { font: '600 ' + Math.round(11 * k) + 'px ' + FM, color: C.accent, align: 'center' });
}
function drawTargetTag() {
  const t = R.guards[0];
  if (!t || !t.alive) return;
  const s = worldToScreen(t.x, t.y, 76);
  if (s.x < 0 || s.x > W || s.y < 0 || s.y > H) return;
  txt('ALVO', s.x, s.y, { font: '600 ' + Math.round(10 * view.s) + 'px ' + FM, color: C.alert, align: 'center', ls: '2px' });
}
function drawMinimap() {
  const map = $('minimap');
  if (!map) return;
  map.hidden = !(game.settings.minimap && R && game.state === 'play' && !game.paused);
  if (map.hidden) return;
  const mctx = map.getContext('2d');
  const sx = map.width / W, sy = map.height / H;
  mctx.clearRect(0, 0, map.width, map.height);
  mctx.fillStyle = '#10151d';
  mctx.fillRect(0, 0, map.width, map.height);
  mctx.fillStyle = '#3a4959';
  for (const w of WALLS) mctx.fillRect(w.x * sx, w.y * sy, Math.max(1, w.w * sx), Math.max(1, w.h * sy));
  mctx.fillStyle = '#3ddc97';
  mctx.beginPath(); mctx.arc(EXIT.x * sx, EXIT.y * sy, 4, 0, Math.PI * 2); mctx.fill();
  mctx.fillStyle = '#f4c430';
  for (const locker of LOCKERS) mctx.fillRect(locker.x * sx - 2, locker.y * sy - 2, 4, 4);
  for (const g of R.guards) {
    if (!g.alive || (g.found === false && g.state === 'patrol')) continue;
    mctx.fillStyle = g.isTarget ? '#ff4d4d' : g.state === 'alert' ? '#ff9f43' : '#8d9bb5';
    mctx.beginPath(); mctx.arc(g.x * sx, g.y * sy, g.isTarget ? 4 : 3, 0, Math.PI * 2); mctx.fill();
  }
  mctx.fillStyle = '#6cd4ff';
  mctx.beginPath(); mctx.arc(player.x * sx, player.y * sy, 4, 0, Math.PI * 2); mctx.fill();
}
function drawOverlay() {
  ctx.clearRect(0, 0, W, H);
  if (!renderer) {
    ctx.fillStyle = rgba(C.bg, 1); ctx.fillRect(0, 0, W, H);
    txt(HAS_THREE ? 'WebGL indisponível neste navegador.' : 'Não foi possível carregar o Three.js.', W / 2, H / 2, { font: '600 16px ' + FM, color: C.alert, align: 'center' });
    txt('Verifique a conexão e se a aceleração por hardware está ligada.', W / 2, H / 2 + 24, { font: '500 12px ' + FM, color: C.muted, align: 'center' });
    return;
  }
  if (!R || game.state === 'menu') return;
  if (player.hurt > 0) {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 560);
    gr.addColorStop(0, rgba(C.alert, 0)); gr.addColorStop(1, rgba(C.alert, clamp(player.hurt * 1.6, 0, 0.6)));
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  if (game.state === 'play' || game.state === 'ending') {
    drawTargetTag();
    drawMinimap();
    const tm = touch.on && touch.mode === 'touch';
    if (tm || view.s > 1.25) drawHUDCompact(tm); else drawHUD();
  }
  if (game.state === 'play' && !game.paused) { drawPrompt(); drawCrosshair(); }
  if (player.blind > 0) { ctx.fillStyle = 'rgba(255,255,255,' + clamp(player.blind / 1.2, 0, 0.96) + ')'; ctx.fillRect(0, 0, W, H); }
  if (game.state === 'ending') {
    ctx.fillStyle = rgba(C.bg, 0.45); ctx.fillRect(0, 0, W, H);
    txt(R.end.win ? 'CONTRATO CUMPRIDO' : R.end.msg.toUpperCase(), W / 2, H / 2, { font: '900 44px ' + FD, color: R.end.win ? C.ok : C.alert, align: 'center', ls: '2px' });
  }
  if (game.paused && game.state === 'play') {
    ctx.fillStyle = rgba(C.bg, 0.7); ctx.fillRect(0, 0, W, H);
    txt('PAUSADO', W / 2, H / 2, { font: '900 48px ' + FD, color: C.fg, align: 'center', ls: '3px' });
    txt(touch.on && touch.mode === 'touch' ? 'Toque em ▶ para continuar' : 'Pressione P para continuar', W / 2, H / 2 + 28, { font: '500 12px ' + FM, color: C.muted, align: 'center' });
  }
}

/* ===== 95-ui.js ===== */
/* ---------- Telas (DOM) ---------- */
const show = (el, on) => { el.hidden = !on; };
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function startCampaign(mode) {
  game.mode = mode || game.mode || 'campaign';
  if (game.mode === 'random') { const nm = shuffle(NAMES.slice()); game.rounds = Array.from({ length: 5 }, (_, i) => genRound(i, nm[i])); }
  else game.rounds = CAMPAIGN.map(buildRound);
  game.round = 0; game.money = 1000; game.failStreak = 0; game.results = [];
  resetLoadout();
  openBuy();
}
function openBuy() {
  setState('buy');
  show($('menu'), false); show($('result'), false); show($('buy'), true);
  const cfg = game.rounds[game.round];
  $('buyRound').textContent = 'Contrato ' + (game.round + 1) + ' de ' + game.rounds.length + ' · ' + MAPS[cfg.map].name;
  $('buyTarget').textContent = cfg.name;
  $('buyIntel').textContent = 'Local: ' + cfg.room.toLowerCase() + '. ' + cfg.guards.length + ' guardas, ' + cfg.elite.length + (cfg.elite.length > 1 ? ' seguranças de elite' : ' segurança de elite') + '. Tempo: ' + mmss(cfg.time) + '.';
  renderShop();
  try {
    localStorage.setItem('round-silencioso-progress', JSON.stringify({
      mode: game.mode, round: game.round, money: game.money, difficulty: game.difficulty
    }));
  } catch (err) {}
  announce($('buyRound').textContent + '. Alvo: ' + cfg.name + '.');
  window.setTimeout(() => $('buyTarget').focus(), 20);
}
function itemState(it) {
  const p = player;
  if (it.kind === 'gun') {
    const g = GUNS[it.id];
    const owned = (g.slot === 1 && p.primary === it.id) || (g.slot === 2 && p.pistol === it.id);
    return { name: g.name, price: g.price, owned, label: owned ? 'Equipada' : null,
      stat: 'DANO ' + g.dmg + ' · ' + (g.auto ? 'AUTO ' + (1 / g.rate).toFixed(1) + '/s' : 'SEMI') + ' · ' + (g.silent ? 'SILENCIOSA' : 'RUÍDO ' + g.noise),
      desc: 'Carregador ' + g.mag + ', reserva ' + g.res + '.' };
  }
  if (it.id === 'armor') return { name: it.name, price: it.price, owned: p.armor >= 100, label: p.armor >= 100 ? 'Completo' : null, stat: 'ATUAL ' + Math.round(p.armor), desc: it.desc };
  if (it.id === 'flash') return { name: it.name, price: it.price, owned: p.flash >= it.max, label: p.flash >= it.max ? 'Cheio' : null, stat: 'TENHO ' + p.flash + '/' + it.max, desc: it.desc };
  if (it.id === 'frag') return { name: it.name, price: it.price, owned: p.frag >= it.max, label: p.frag >= it.max ? 'Cheio' : null, stat: 'TENHO ' + p.frag + '/' + it.max, desc: it.desc };
  if (it.id === 'medkit') return { name: it.name, price: it.price, owned: p.medkit >= it.max, label: p.medkit >= it.max ? 'Cheio' : null, stat: 'TENHO ' + p.medkit + '/' + it.max, desc: it.desc };
  if (it.id === 'coin') return { name: it.name, price: it.price, owned: p.coin >= it.max, label: p.coin >= it.max ? 'Cheio' : null, stat: 'TENHO ' + p.coin + '/' + it.max, desc: it.desc };
  return { name: it.name, price: it.price, owned: false, label: null, stat: '', desc: it.desc };
}
function renderShop() {
  $('buyMoney').textContent = money(game.money);
  const box = $('shop');
  box.textContent = '';
  SHOP.forEach(it => {
    const s = itemState(it);
    const b = el('button', 'item');
    b.type = 'button';
    b.disabled = s.owned || game.money < s.price;
    const nm = el('span', 'nm');
    nm.appendChild(el('span', null, s.name));
    nm.appendChild(el('span', 'pr', s.label || money(s.price)));
    b.appendChild(nm);
    if (s.stat) b.appendChild(el('span', 'st', s.stat));
    b.appendChild(el('span', 'ds', s.desc));
    b.addEventListener('click', () => buy(it));
    box.appendChild(b);
  });
}
function buy(it) {
  const p = player, s = itemState(it);
  if (s.owned || game.money < s.price) return;
  game.money -= s.price;
  if (it.kind === 'gun') {
    const g = GUNS[it.id];
    p.ammo[it.id] = { mag: g.mag, res: g.res };
    if (g.slot === 1) p.primary = it.id; else p.pistol = it.id;
    p.cur = it.id;
  } else if (it.id === 'armor') p.armor = 100;
  else if (it.id === 'flash') p.flash++;
  else if (it.id === 'frag') p.frag++;
  else if (it.id === 'medkit') p.medkit++;
  else if (it.id === 'coin') p.coin++;
  else if (it.id === 'ammo') {
    [p.pistol, p.primary].forEach(id => { if (id) p.ammo[id].res = GUNS[id].res; });
  }
  sfx('buy');
  renderShop();
}
function lineItem(label, value, signed) {
  const li = el('li');
  li.appendChild(el('span', null, label));
  li.appendChild(el('span', null, signed ? '+' + money(value) : money(value)));
  return li;
}
const MEDAL_NAMES = ['Sem medalha', 'Bronze', 'Prata', 'Ouro'];
function medalName(rank) { return MEDAL_NAMES[rank] || MEDAL_NAMES[0]; }
function showResult() {
  setState('result');
  show($('buy'), false); show($('result'), true);
  const e = R.end;
  $('resEyebrow').textContent = 'Round ' + (game.round + 1) + ' de ' + game.rounds.length + ' · ' + e.rating;
  $('resTitle').textContent = e.win ? 'Contrato cumprido' : 'Contrato falhou';
  const rank = e.rating === 'SILENCIOSO' ? 3 : e.rating === 'DISCRETO' ? 2 : e.win ? 1 : 0;
  $('resMsg').textContent = e.msg + (rank ? ' Medalha: ' + medalName(rank) + '.' : '');
  const ul = $('resLines');
  ul.textContent = '';
  e.lines.forEach(l => ul.appendChild(lineItem(l[0], l[1], true)));
  $('resTotal').textContent = '+' + money(e.total);
  $('nextBtn').textContent = e.win
    ? (game.round < game.rounds.length - 1 ? 'Ir às compras' : 'Ver resultado final')
    : 'Tentar novamente';
  show($('menuBtn'), false);
  announce((e.win ? 'Contrato cumprido. ' : 'Contrato falhou. ') + e.msg);
  window.setTimeout(() => $('resTitle').focus(), 20);
}
function showFinal() {
  setState('final');
  const wins = game.results.filter(r => r.win).length;
  let best = 0;
  try {
    const stored = localStorage.getItem('round-silencioso-best-' + game.mode);
    const parsed = Number.parseInt(stored || '0', 10);
    best = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch (err) { best = 0; }
  const isBest = game.money > best;
  if (isBest) {
    try { localStorage.setItem('round-silencioso-best-' + game.mode, String(Math.round(game.money))); }
    catch (err) { /* Storage pode estar bloqueado; o recorde continua valido nesta sessao. */ }
    best = game.money;
  }
  $('resEyebrow').textContent = 'Campanha encerrada';
  $('resTitle').textContent = wins + ' de ' + game.rounds.length + ' contratos';
  $('resMsg').textContent = isBest ? 'Novo recorde de dinheiro.' : 'Recorde: ' + money(best);
  const ul = $('resLines');
  ul.textContent = '';
  game.results.forEach(r => {
    const li = el('li');
    li.appendChild(el('span', null, r.name + ' · ' + r.rating));
    li.appendChild(el('span', null, '+' + money(r.total)));
    ul.appendChild(li);
  });
  const savedMedals = Object.entries(game.medals);
  if (savedMedals.length) {
    const medalLi = el('li', 'medal-summary');
    const names = savedMedals.map(([name, rank]) => name + ': ' + medalName(rank));
    medalLi.appendChild(el('span', null, 'Medalhas'));
    medalLi.appendChild(el('span', null, names.join(' · ')));
    ul.appendChild(medalLi);
  }
  $('resTotal').textContent = money(game.money);
  $('nextBtn').textContent = game.mode === 'random' ? 'Novos contratos' : 'Jogar de novo';
  show($('menuBtn'), true);
  announce('Campanha encerrada. ' + wins + ' de ' + game.rounds.length + ' contratos.');
  window.setTimeout(() => $('resTitle').focus(), 20);
}
function showMenu() {
  setState('menu'); R = null;
  loadMap(Math.floor(Math.random() * MAPS.length)); buildScene();
  show($('buy'), false); show($('result'), false); show($('pause'), false); show($('options'), false); show($('menu'), true);
  announce('Menu principal. Escolha campanha ou contrato aleatorio.');
  window.setTimeout(() => $('startBtn').focus(), 20);
}
$('startBtn').addEventListener('click', () => { audio(); startCampaign('campaign'); });
$('randBtn').addEventListener('click', () => { audio(); startCampaign('random'); });
$('menuBtn').addEventListener('click', () => { audio(); showMenu(); });
$('goBtn').addEventListener('click', () => { audio(); show($('buy'), false); startRound(); });
function openPause() {
  if (game.state !== 'play') return;
  game.paused = true;
  show($('pause'), true);
  announce('Jogos pausado.');
  window.setTimeout(() => $('resumeBtn').focus(), 20);
}
function closePause() {
  show($('pause'), false);
  game.paused = false;
  announce('Round retomado.');
  window.setTimeout(() => canvas.focus(), 20);
}
$('resumeBtn').addEventListener('click', closePause);
$('restartBtn').addEventListener('click', () => {
  show($('pause'), false);
  startRound();
});
$('pauseMenuBtn').addEventListener('click', showMenu);
function openOptions() {
  show($('menu'), false); show($('options'), true);
  window.setTimeout(() => $('optionsTitle').focus(), 20);
}
function closeOptions() {
  show($('options'), false); show($('menu'), true);
  window.setTimeout(() => $('optionsBtn').focus(), 20);
}
$('optionsBtn').addEventListener('click', openOptions);
$('closeOptionsBtn').addEventListener('click', closeOptions);
$('saveOptionsBtn').addEventListener('click', () => {
  game.settings.volume = Number($('volumeRange').value) / 100;
  game.settings.sensitivity = Number($('sensitivityRange').value) / 100;
  game.settings.quality = $('qualitySelect').value;
  game.settings.minimap = $('minimapToggle').checked;
  game.settings.aimAssist = $('aimAssistToggle').checked;
  game.settings.autoReload = $('autoReloadToggle').checked;
  game.settings.autoSneak = $('autoSneakToggle').checked;
  game.settings.vibration = $('vibrationToggle').checked;
  game.settings.largeText = $('largeTextToggle').checked;
  game.settings.leftHand = $('leftHandToggle').checked;
  document.documentElement.classList.toggle('left-hand', game.settings.leftHand);
  document.documentElement.classList.toggle('large-text', game.settings.largeText);
  try { localStorage.setItem('round-silencioso-options', JSON.stringify(game.settings)); } catch (err) {}
  applyQualitySettings();
  closeOptions();
  toast('Opcoes salvas', C.ok);
});
$('difficultySelect').addEventListener('change', e => {
  game.difficulty = e.target.value;
  try { localStorage.setItem('round-silencioso-difficulty', game.difficulty); } catch (err) {}
});
function syncOptionsForm() {
  $('volumeRange').value = String(Math.round(game.settings.volume * 100));
  $('sensitivityRange').value = String(Math.round(game.settings.sensitivity * 100));
  $('qualitySelect').value = game.settings.quality;
  $('minimapToggle').checked = game.settings.minimap;
  $('aimAssistToggle').checked = game.settings.aimAssist;
  $('autoReloadToggle').checked = game.settings.autoReload;
  $('autoSneakToggle').checked = game.settings.autoSneak;
  $('vibrationToggle').checked = game.settings.vibration;
  $('largeTextToggle').checked = game.settings.largeText;
  $('leftHandToggle').checked = game.settings.leftHand;
  $('difficultySelect').value = game.difficulty;
  document.documentElement.classList.toggle('left-hand', !!game.settings.leftHand);
  document.documentElement.classList.toggle('large-text', !!game.settings.largeText);
}
function applyQualitySettings() {
  if (!renderer) return;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const low = game.settings.quality === 'low' || (game.settings.quality === 'auto' && coarse);
  renderer.setPixelRatio(low ? 1 : DPR);
  renderer.shadowMap.enabled = !low;
}
try {
  const saved = JSON.parse(localStorage.getItem('round-silencioso-options') || 'null');
  if (saved && typeof saved === 'object') Object.assign(game.settings, saved);
  game.difficulty = localStorage.getItem('round-silencioso-difficulty') || 'normal';
  const medals = JSON.parse(localStorage.getItem('round-silencioso-medals') || '{}');
  if (medals && typeof medals === 'object') game.medals = medals;
} catch (err) {}
syncOptionsForm();
$('nextBtn').addEventListener('click', () => {
  audio();
  if (game.state === 'final') startCampaign();
  else if (R && R.end && !R.end.win) openBuy();
  else if (game.round < game.rounds.length - 1) { game.round++; openBuy(); }
  else showFinal();
});

/* ---------- Toque (multi-touch) ----------
   Cada dedo é rastreado pelo seu pointerId, então mover, mirar, atirar e apertar botões acontecem ao mesmo tempo.
   Metade esquerda da tela: stick de movimento flutuante (nasce onde o dedo toca e acompanha se ele escapar).
   Metade direita: stick de mira. Empurre até o anel tracejado para atirar; toque rápido atira uma vez;
   dois dedos ali fazem zoom de pinça. Os botões ficam por cima das duas zonas. */
const TL = $('touch');
const docEl = document.documentElement;
const tdev = { shown: false, tplay: false, rad: 56 };
const vib = ms => { if (!game.settings.vibration) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (err) {} };
function enableTouch() { touch.on = true; touch.mode = 'touch'; }
try { if (window.matchMedia && matchMedia('(pointer: coarse)').matches) enableTouch(); } catch (err) {}
window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') enableTouch(); }, true);
window.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' && touch.mode === 'touch' && (e.movementX || e.movementY)) touch.mode = 'mouse';
}, true);
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'play') game.paused = true; });
window.addEventListener('orientationchange', () => {
  if (touch.on && matchMedia('(orientation: portrait)').matches && game.state === 'play') openPause();
});
TL.addEventListener('contextmenu', e => e.preventDefault());

const stickRadius = () => Math.round(clamp(Math.min(window.innerWidth, window.innerHeight) * 0.15, 46, 72));
function sizeTouch() { tdev.rad = stickRadius(); TL.style.setProperty('--R', tdev.rad + 'px'); }

/* Stick flutuante. o.move(x, y) recebe o desvio de -1 a 1; o.end(duração, distância, cancelado) roda ao soltar.
   Com o.pinch, um segundo dedo na mesma zona vira gesto de pinça (o.pinch recebe a variação da distância). */
function makeStick(zone, js, ghost, o) {
  const knob = js.querySelector('.jk');
  let pid = null, pid2 = null, a = null, b = null, ox = 0, oy = 0, t0 = 0, far = 0, dead = false, pd = 0;
  const place = () => { js.style.transform = 'translate(' + (ox - tdev.rad) + 'px,' + (oy - tdev.rad) + 'px)'; };
  function drag(x, y) {
    const rad = tdev.rad;
    let dx = x - ox, dy = y - oy, m = Math.hypot(dx, dy);
    far = Math.max(far, m);
    if (o.follow && m > rad) {
      const f = (m - rad) / m;
      ox += dx * f; oy += dy * f; place();
      dx = x - ox; dy = y - oy; m = Math.hypot(dx, dy);
    }
    const k = m > rad ? rad / m : 1;
    dx *= k; dy *= k;
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    o.move(dx / rad, dy / rad);
  }
  function pinchStep() {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    o.pinch(d - pd);
    pd = d;
  }
  function stop() {
    if (pid === null && pid2 === null) return;
    const ids = [pid, pid2];
    pid = pid2 = null;
    ids.forEach(id => { if (id !== null) { try { zone.releasePointerCapture(id); } catch (err) {} } });
    js.classList.remove('on', 'fire'); ghost.style.opacity = ''; knob.style.transform = '';
    const was = dead;
    dead = false;
    o.end(performance.now() - t0, far, was);
  }
  zone.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (pid !== null) {
      if (o.pinch && pid2 === null && e.pointerId !== pid) {
        pid2 = e.pointerId; b = { x: e.clientX, y: e.clientY };
        try { zone.setPointerCapture(pid2); } catch (err) {}
        pd = Math.hypot(b.x - a.x, b.y - a.y);
        dead = true; o.cancel();
        js.classList.remove('on', 'fire'); knob.style.transform = '';
      }
      return;
    }
    pid = e.pointerId; dead = false; far = 0; t0 = performance.now();
    audio();
    try { zone.setPointerCapture(pid); } catch (err) {}
    a = { x: e.clientX, y: e.clientY };
    ox = e.clientX; oy = e.clientY;
    place(); js.classList.add('on'); ghost.style.opacity = '0'; knob.style.transform = '';
    drag(ox, oy);
  });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId === pid) {
      a.x = e.clientX; a.y = e.clientY;
      if (pid2 !== null) pinchStep(); else if (!dead) drag(a.x, a.y);
    } else if (e.pointerId === pid2) {
      b.x = e.clientX; b.y = e.clientY;
      pinchStep();
    }
  });
  const end = e => {
    if (e.pointerId === pid2) { pid2 = null; return; }   // fim da pinça: o 1º dedo fica inerte até levantar
    if (e.pointerId === pid) stop();
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
  return { stop };
}

const jsR = $('jsR');
let firing = false;
const stickL = makeStick($('zoneL'), $('jsL'), $('ghostL'), {
  follow: true,
  move: (x, y) => {
    const m = Math.hypot(x, y);
    if (m < 0.15) { touch.mx = 0; touch.my = 0; return; }
    const k = Math.min(1, (m - 0.15) / 0.6) / m;      // velocidade total a partir de 75% do curso
    touch.mx = x * k; touch.my = y * k;
  },
  end: () => { touch.mx = 0; touch.my = 0; }
});
const stickR = makeStick($('zoneR'), jsR, $('ghostR'), {
  move: (x, y) => {
    const m = Math.hypot(x, y);
    if (m < 0.22) { touch.aimOn = false; firing = false; }
    else {
      touch.ax = x / m; touch.ay = y / m; touch.aimOn = true;
      if (m >= 0.72) firing = true; else if (m < 0.58) firing = false;
    }
    touch.fire = firing;
    jsR.classList.toggle('fire', firing);
  },
  cancel: () => { touch.aimOn = false; touch.fire = false; firing = false; },
  pinch: d => zoomBy(-d * 1.2),
  end: (dur, far, dead) => {
    if (!dead && dur < 220 && far < 14) touch.tap = 2;   // toque rápido: um tiro na direção atual
    touch.aimOn = false; touch.fire = false; firing = false;
  }
});

function resetTouch() {
  stickL.stop(); stickR.stop();
  touch.mx = 0; touch.my = 0; touch.aimOn = false; touch.fire = false; touch.tap = 0;
  TL.querySelectorAll('.tb.down').forEach(n => n.classList.remove('down'));
}
window.addEventListener('resize', () => { if (tdev.shown) sizeTouch(); });

function toggleFullscreen() {
  try {
    const on = document.fullscreenElement || document.webkitFullscreenElement;
    const p = on ? (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      : (docEl.requestFullscreen || docEl.webkitRequestFullscreen).call(docEl);
    if (p && p.then) p.then(() => { if (!on && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }, () => {});
  } catch (err) {}
}
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('bFs').hidden = true;

const KEYS = { E: 'KeyE', R: 'KeyR', F: 'KeyF', G: 'KeyG' };
TL.querySelectorAll('.tb').forEach(btn => {
  const act = btn.dataset.a;
  const up = () => btn.classList.remove('down');
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
  if (act === 'FS') { btn.addEventListener('click', toggleFullscreen); return; }
  btn.addEventListener('pointerdown', e => {
    e.preventDefault(); audio();
    btn.classList.add('down'); vib(8);
    if (act === 'SN') { touch.sneak = !touch.sneak; btn.setAttribute('aria-pressed', touch.sneak ? 'true' : 'false'); }
    else if (act === 'P') { if (game.state === 'play') game.paused ? closePause() : openPause(); }
    else if (game.state === 'play' && !game.paused) {
      if (act === 'SW') {
        if (player.primary && player.cur !== player.primary) switchTo(player.primary);
        else switchTo(player.pistol);
      } else onKey(KEYS[act]);
    }
  });
});

/* Estado dos botões (ação contextual, recarga, granadas) e das camadas, uma vez por quadro. */
const ACT = { kill: 'Estrangular', hide: 'Esconder', locker: 'Disfarce' };
const ui = {
  act: $('bAct'), actB: $('bAct').firstElementChild, rl: $('bRl'), sw: $('bSw'),
  fl: $('bFl'), gr: $('bGr'), flN: $('bFl').querySelector('.n'), grN: $('bGr').querySelector('.n'),
  pause: $('bPause').firstElementChild
};
const setText = (n, s) => { if (n.textContent !== s) n.textContent = s; };
let hurtPrev = false, firePrev = false;
function updateTouchUI() {
  const tm = touch.on && touch.mode === 'touch';
  const tplay = tm && (game.state === 'play' || game.state === 'ending');
  if (tplay !== tdev.tplay) { tdev.tplay = tplay; docEl.classList.toggle('tplay', tplay); }
  const shown = tm && game.state === 'play';
  if (shown !== tdev.shown) { tdev.shown = shown; TL.hidden = !shown; if (shown) sizeTouch(); else resetTouch(); }
  if (!shown || !R) return;
  const p = player, g = GUNS[p.cur], am = p.ammo[p.cur];
  const it = (!game.paused && !R.done) ? findInteract() : null;
  setText(ui.actB, it ? ACT[it.type] : 'Ação');
  ui.act.classList.toggle('ready', !!it);
  ui.act.classList.toggle('kill', !!it && it.type === 'kill');
  ui.act.classList.toggle('off', !it);
  ui.rl.classList.toggle('off', !(am && am.res > 0 && am.mag < g.mag && p.reload <= 0));
  ui.rl.classList.toggle('pulse', !!am && am.mag === 0 && am.res > 0);
  ui.sw.classList.toggle('off', !p.primary);
  ui.fl.classList.toggle('off', p.flash <= 0); setText(ui.flN, p.flash ? '×' + p.flash : '');
  ui.gr.classList.toggle('off', p.frag <= 0); setText(ui.grN, p.frag ? '×' + p.frag : '');
  setText(ui.pause, game.paused ? '▶' : 'II');
  const hurt = p.hurt > 0.27;
  if (hurt && !hurtPrev) vib(35);
  hurtPrev = hurt;
  if (touch.fire && !firePrev) vib(10);
  firePrev = touch.fire;
}




/* ===== 99-main.js ===== */
/* ---------- Loop principal ---------- */
canvas.addEventListener('wheel', e => { e.preventDefault(); zoomBy(e.deltaY * 0.4); }, { passive: false });
loadMap(Math.floor(Math.random() * MAPS.length));
buildScene();

let last = performance.now();
let fpsSamples = 0, fpsWindow = 0, adaptiveLow = false;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  fpsSamples++;
  fpsWindow += dt;
  if (fpsWindow >= 2) {
    const fps = fpsSamples / fpsWindow;
    if (game.settings.quality === 'auto' && fps < 45 && !adaptiveLow) {
      adaptiveLow = true;
      if (renderer) {
        renderer.setPixelRatio(1);
        renderer.shadowMap.enabled = false;
        toast('Qualidade reduzida para melhorar o desempenho', C.warn);
      }
    }
    fpsSamples = 0;
    fpsWindow = 0;
  }
  game.time += dt;
  if (R) {
    if (game.state === 'play' && !game.paused) update(dt);
    else if (game.state === 'ending') {
      updateFx(dt);
      game.endTimer -= dt;
      if (game.endTimer <= 0) showResult();
    }
  }
  render3d(dt);
  drawOverlay();
  updateTouchUI();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* Atalho de desenvolvimento: abra a página com ?debug para inspecionar o estado no console (window.__rs). */
if (/[?&]debug/.test(location.search)) {
  window.__rs = {
    game, player, mouse, touch,
    get R() { return R; },
    openBuy, startRound, startCampaign, killGuard, endRound,
    buildScene, loadMap, MAPS, SHOP, GUNS, buy, itemState
  };
}

})();