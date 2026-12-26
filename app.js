'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'talisman-maker.language';
const stateStorageKey = 'talisman-maker.state.v1';

const language = el('language');
const helpDialog = el('helpDialog');
const exportDialog = el('exportDialog');
const toast = el('toast');
const canvas = el('talismanCanvas');
const ctx = canvas.getContext('2d');

let toastTimer = 0;
function showToast(message, durationMs = 2000) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

window.addEventListener('error', () => {
  const t = currentMessages();
  showToast(t.errorFallback || 'Something went wrong. Reload if needed.', 3500);
});
window.addEventListener('unhandledrejection', () => {
  const t = currentMessages();
  showToast(t.errorFallback || 'Something went wrong. Reload if needed.', 3500);
});

/* ---------- Palettes & Presets ---------- */
const PALETTES = {
  'yellow-red': {
    paperBase: '#e8c252',
    paperLight: '#f3d474',
    paperDark: '#d5a838',
    fiberDark: 'rgba(138, 96, 20, 0.14)',
    fiberLight: 'rgba(255, 245, 205, 0.22)',
    ink: '#ad2318',
    inkDeep: '#84170e',
    seal: '#b52216',
    backdrop: '#231e19',
    goldFleck: false
  },
  'yellow-ink': {
    paperBase: '#e7c050',
    paperLight: '#f2d270',
    paperDark: '#d3a636',
    fiberDark: 'rgba(130, 90, 18, 0.14)',
    fiberLight: 'rgba(255, 244, 200, 0.2)',
    ink: '#1e1b18',
    inkDeep: '#100e0c',
    seal: '#b52216',
    backdrop: '#25211c',
    goldFleck: false
  },
  'red-gold': {
    paperBase: '#b0241a',
    paperLight: '#c43227',
    paperDark: '#8c1911',
    fiberDark: 'rgba(68, 8, 5, 0.18)',
    fiberLight: 'rgba(255, 196, 150, 0.12)',
    ink: '#f1cf77',
    inkDeep: '#d4ab4a',
    seal: '#f2d27e',
    backdrop: '#1f1614',
    goldFleck: true
  },
  'rice-red': {
    paperBase: '#efe6d2',
    paperLight: '#f7f1e3',
    paperDark: '#ddd0b6',
    fiberDark: 'rgba(122, 102, 74, 0.13)',
    fiberLight: 'rgba(255, 255, 255, 0.35)',
    ink: '#a62217',
    inkDeep: '#7d150d',
    seal: '#b52216',
    backdrop: '#262320',
    goldFleck: false
  }
};

const SEAL_TEXT = {
  banish: '退散',
  peace: '平安',
  luck: '大吉',
  active: '生效',
  none: ''
};

const PRESET_DEFS = {
  banish: [
    { id: 'petty', key: 'pPetty', text: '小人退散', header: 'sanqing', seal: 'banish', palette: 'yellow-red' },
    { id: 'mercury', key: 'pMercury', text: '水逆退散', header: 'chiling', seal: 'banish', palette: 'yellow-red' },
    { id: 'bugs', key: 'pBugs', text: 'Bug 退散', header: 'chiling', seal: 'active', palette: 'yellow-ink' },
    { id: 'overtime', key: 'pOvertime', text: '加班退散', header: 'sanqing', seal: 'banish', palette: 'yellow-red' }
  ],
  bless: [
    { id: 'surgery', key: 'pSurgery', text: '開刀平安', header: 'cloud', seal: 'peace', palette: 'rice-red' },
    { id: 'travel', key: 'pTravel', text: '出入平安', header: 'sanqing', seal: 'peace', palette: 'yellow-red' },
    { id: 'health', key: 'pHealth', text: '身體健康', header: 'cloud', seal: 'peace', palette: 'rice-red' },
    { id: 'auspicious', key: 'pAuspicious', text: '諸事大吉', header: 'chiling', seal: 'luck', palette: 'red-gold' }
  ],
  luck: [
    { id: 'exam', key: 'pExam', text: '考試順利', header: 'chiling', seal: 'luck', palette: 'yellow-red' },
    { id: 'wealth', key: 'pWealth', text: '財源廣進', header: 'sanqing', seal: 'luck', palette: 'red-gold' },
    { id: 'offwork', key: 'pOffwork', text: '準時下班', header: 'chiling', seal: 'active', palette: 'yellow-ink' },
    { id: 'ally', key: 'pAlly', text: '貴人相助', header: 'cloud', seal: 'luck', palette: 'yellow-red' }
  ]
};

const DEFAULT_STATE = {
  schemaVersion: 1,
  category: 'banish',
  presetId: 'petty',
  text: '小人退散',
  dedication: '',
  palette: 'yellow-red',
  header: 'sanqing',
  seal: 'banish',
  seed: 202612
};

function loadState() {
  const state = { ...DEFAULT_STATE };
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (['banish', 'bless', 'luck'].includes(parsed.category)) state.category = parsed.category;
        if (typeof parsed.presetId === 'string') state.presetId = parsed.presetId;
        if (typeof parsed.text === 'string' && parsed.text.trim()) state.text = parsed.text.slice(0, 12);
        if (typeof parsed.dedication === 'string') state.dedication = parsed.dedication.slice(0, 14);
        if (PALETTES[parsed.palette]) state.palette = parsed.palette;
        if (['sanqing', 'chiling', 'cloud', 'none'].includes(parsed.header)) state.header = parsed.header;
        if (Object.prototype.hasOwnProperty.call(SEAL_TEXT, parsed.seal)) state.seal = parsed.seal;
        if (Number.isInteger(parsed.seed) && parsed.seed > 0) state.seed = parsed.seed;
      }
    }
  } catch {}
  // Optional non-private URL fragment recipe override
  if (location.hash && location.hash.length > 1) {
    try {
      const hashParams = new URLSearchParams(location.hash.slice(1));
      const p = hashParams.get('p');
      const h = hashParams.get('h');
      const s = hashParams.get('s');
      const c = hashParams.get('cat');
      if (PALETTES[p]) state.palette = p;
      if (['sanqing', 'chiling', 'cloud', 'none'].includes(h)) state.header = h;
      if (Object.prototype.hasOwnProperty.call(SEAL_TEXT, s)) state.seal = s;
      if (['banish', 'bless', 'luck'].includes(c)) state.category = c;
    } catch {}
  }
  return state;
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

let state = loadState();
let isBurning = false;
let isBurned = false;
let burnRaf = 0;

/* ---------- Seeded PRNG ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Procedural Brush & Paper Renderer ---------- */
function drawPaper(c, w, h, pal, rng) {
  const grad = c.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, pal.paperLight);
  grad.addColorStop(0.5, pal.paperBase);
  grad.addColorStop(1, pal.paperDark);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);

  // Subtle organic mottling
  for (let i = 0; i < 42; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 40 + rng() * 140;
    const g = c.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? pal.fiberLight : pal.fiberDark);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Mulberry / bamboo paper fibers
  c.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 8 + rng() * 28;
    const ang = rng() * Math.PI * 2;
    const cx = x + Math.cos(ang + 0.4) * len * 0.5;
    const cy = y + Math.sin(ang + 0.4) * len * 0.5;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;
    c.strokeStyle = rng() > 0.4 ? pal.fiberDark : pal.fiberLight;
    c.lineWidth = 0.6 + rng() * 1.4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(cx, cy, ex, ey);
    c.stroke();
  }

  // Fine pulp speckles
  for (let i = 0; i < 240; i++) {
    c.fillStyle = pal.fiberDark;
    const s = 1 + rng() * 2.2;
    c.fillRect(rng() * w, rng() * h, s, s);
  }

  // Festive gold flecks on crimson paper
  if (pal.goldFleck) {
    for (let i = 0; i < 75; i++) {
      c.save();
      c.translate(rng() * w, rng() * h);
      c.rotate(rng() * Math.PI);
      c.fillStyle = `rgba(246, 212, 118, ${0.22 + rng() * 0.35})`;
      const fw = 3 + rng() * 9;
      const fh = 2 + rng() * 7;
      c.fillRect(-fw / 2, -fh / 2, fw, fh);
      c.restore();
    }
  }

  // Subtle vertical fold crease & aged edge vignette
  const edge = c.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, h * 0.66);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(54, 34, 12, 0.16)');
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);
}

function drawBrushPath(c, pts, baseWidth, color, rng, dryInk = true) {
  if (pts.length < 2) return;
  const total = pts.length;
  c.fillStyle = color;
  for (let i = 0; i < total - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const steps = Math.max(8, Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 2.2));
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const t = (i + u) / (total - 1);
      const x = p0[0] + (p1[0] - p0[0]) * u + (rng() - 0.5) * 0.9;
      const y = p0[1] + (p1[1] - p0[1]) * u + (rng() - 0.5) * 0.9;
      // Tapered brush pressure: bold start, fluid mid, sharp tail
      const pressure = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.75 + (1 - t) * 0.45 + 0.16;
      const r = Math.max(1.5, baseWidth * pressure * 0.5);
      c.globalAlpha = dryInk ? (0.78 + rng() * 0.22) : 0.95;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
      if (dryInk && t > 0.68 && rng() > 0.55) {
        c.globalAlpha = 0.28;
        c.beginPath();
        c.arc(x + (rng() - 0.5) * r * 1.4, y + (rng() - 0.5) * r * 1.4, r * 0.45, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  c.globalAlpha = 1;
}

function drawFrame(c, w, h, pal, rng) {
  const m = 44;
  const m2 = 60;
  c.strokeStyle = pal.ink;
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Outer hand-brushed border
  c.lineWidth = 7;
  c.globalAlpha = 0.92;
  drawWobblyRect(c, m, m, w - m * 2, h - m * 2, rng, 2.2);

  // Inner fine border
  c.lineWidth = 2.6;
  c.globalAlpha = 0.75;
  drawWobblyRect(c, m2, m2, w - m2 * 2, h - m2 * 2, rng, 1.4);

  // Corner ceremonial accents
  const cs = 22;
  c.lineWidth = 4.5;
  c.globalAlpha = 0.85;
  const corners = [
    [m2, m2, 1, 1],
    [w - m2, m2, -1, 1],
    [m2, h - m2, 1, -1],
    [w - m2, h - m2, -1, -1]
  ];
  for (const [cx, cy, dx, dy] of corners) {
    c.beginPath();
    c.moveTo(cx + dx * cs, cy);
    c.lineTo(cx + dx * cs, cy + dy * cs);
    c.lineTo(cx, cy + dy * cs);
    c.stroke();
  }
  c.globalAlpha = 1;
}

function drawWobblyRect(c, x, y, w, h, rng, amp) {
  const segs = 14;
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 1; i <= segs; i++) c.lineTo(x + (w * i) / segs, y + (rng() - 0.5) * amp);
  for (let i = 1; i <= segs; i++) c.lineTo(x + w + (rng() - 0.5) * amp, y + (h * i) / segs);
  for (let i = 1; i <= segs; i++) c.lineTo(x + w - (w * i) / segs, y + h + (rng() - 0.5) * amp);
  for (let i = 1; i <= segs; i++) c.lineTo(x + (rng() - 0.5) * amp, y + h - (h * i) / segs);
  c.closePath();
  c.stroke();
}

function drawHeader(c, w, header, pal, rng) {
  const cx = w / 2;
  if (header === 'sanqing') {
    // Classic Three Pure Ones (三清三勾)
    const offsets = [-115, 0, 115];
    for (let idx = 0; idx < 3; idx++) {
      const ox = cx + offsets[idx];
      const oy = 165 + (idx === 1 ? -14 : 4);
      drawBrushPath(c, [
        [ox - 28, oy - 22],
        [ox - 10, oy + 46],
        [ox + 6, oy + 52],
        [ox + 42, oy - 36]
      ], 22, pal.ink, rng);
    }
    // Sweeping horizontal decree bar underneath
    drawBrushPath(c, [
      [cx - 175, 252],
      [cx - 40, 244],
      [cx + 110, 240],
      [cx + 185, 248]
    ], 18, pal.ink, rng);
    // Small roof arc above
    drawBrushPath(c, [
      [cx - 125, 118],
      [cx, 96],
      [cx + 125, 118]
    ], 12, pal.ink, rng);
  } else if (header === 'chiling') {
    // Calligraphic 「敕令」 with bold ceremonial crown
    drawBrushPath(c, [
      [cx - 150, 124],
      [cx, 102],
      [cx + 150, 124]
    ], 15, pal.ink, rng);
    drawCalligraphyText(c, '敕令', cx, 198, 92, pal, rng, true);
    drawBrushPath(c, [
      [cx - 145, 256],
      [cx, 248],
      [cx + 145, 256]
    ], 14, pal.ink, rng);
  } else if (header === 'cloud') {
    // Auspicious symmetrical cloud-scroll header
    drawBrushPath(c, [
      [cx - 160, 196],
      [cx - 110, 134],
      [cx - 35, 152],
      [cx, 112],
      [cx + 35, 152],
      [cx + 110, 134],
      [cx + 160, 196]
    ], 18, pal.ink, rng);
    drawBrushPath(c, [
      [cx - 120, 224],
      [cx - 50, 200],
      [cx, 218],
      [cx + 50, 200],
      [cx + 120, 224]
    ], 12, pal.ink, rng);
  } else {
    // Minimal ceremonial triad dots
    for (const dx of [-54, 0, 54]) {
      drawBrushPath(c, [
        [cx + dx - 4, 154],
        [cx + dx + 4, 166]
      ], 16, pal.ink, rng);
    }
  }
}

function drawCalligraphyText(c, str, x, y, fontSize, pal, rng, horizontal = false) {
  const fontStack = '"BiauKai", "DFKai-SB", "Kaiti TC", "STKaiti", "Songti TC", "Noto Serif TC", "Yu Mincho", Georgia, serif';
  c.save();
  c.font = `700 ${fontSize}px ${fontStack}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  // Soft ink soak halo
  c.fillStyle = pal.inkDeep;
  c.globalAlpha = 0.22;
  c.fillText(str, x + 2.2, y + 2.2);
  c.fillText(str, x - 1.5, y + 1.2);

  // Main rich ink stroke
  c.fillStyle = pal.ink;
  c.globalAlpha = 0.94;
  c.fillText(str, x, y);

  // Second slight offset pass for hand-brushed organic weight
  c.globalAlpha = 0.35;
  c.fillText(str, x + (rng() - 0.5) * 3, y + (rng() - 0.5) * 3);

  // Subtle dry-brush flying white streaks over large glyphs
  if (!horizontal) {
    c.globalCompositeOperation = 'source-atop';
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const sy = y - fontSize * 0.4 + rng() * fontSize * 0.8;
      c.beginPath();
      c.moveTo(x - fontSize * 0.45, sy);
      c.lineTo(x + fontSize * 0.45, sy + (rng() - 0.5) * 14);
      c.stroke();
    }
  }
  c.restore();
}

function isCJKLike(ch) {
  return /[\u3000-\u9fff\uac00-\ud7af\uf900-\ufaff]/.test(ch);
}

function drawMainBody(c, w, text, pal, rng) {
  const clean = (text || '小人退散').trim();
  const topY = 320;
  const bottomY = 980;
  const availH = bottomY - topY;
  const cx = w / 2;

  // Tokenize: keep consecutive Latin/digits together (e.g. "Bug") as one horizontal unit in vertical column
  const units = [];
  let buf = '';
  for (const ch of clean) {
    if (isCJKLike(ch)) {
      if (buf.trim()) { units.push(buf.trim()); buf = ''; }
      units.push(ch);
    } else if (ch === ' ') {
      if (buf.trim()) { units.push(buf.trim()); buf = ''; }
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) units.push(buf.trim());
  if (!units.length) units.push('大', '吉');

  const drawColumn = (colUnits, colX, maxFont) => {
    const n = colUnits.length;
    const step = Math.min(availH / Math.max(n, 1), maxFont * 1.18);
    const totalH = step * n;
    const startY = topY + (availH - totalH) / 2 + step / 2;
    for (let i = 0; i < n; i++) {
      const unit = colUnits[i];
      const isWord = unit.length > 1 && !isCJKLike(unit[0]);
      const size = isWord
        ? Math.min(maxFont * 0.72, (w * 0.54) / Math.max(unit.length * 0.56, 1))
        : Math.min(maxFont, step * 0.92);
      const jitterX = (rng() - 0.5) * 8;
      const jitterRot = (rng() - 0.5) * 0.045;
      c.save();
      c.translate(colX + jitterX, startY + i * step);
      c.rotate(jitterRot);
      drawCalligraphyText(c, unit, 0, 0, Math.round(size), pal, rng, false);
      c.restore();
    }
  };

  if (units.length <= 6) {
    const maxFont = units.length <= 3 ? 168 : units.length === 4 ? 148 : 122;
    drawColumn(units, cx, maxFont);
  } else {
    // Traditional right-to-left two vertical columns
    const half = Math.ceil(units.length / 2);
    const rightCol = units.slice(0, half);
    const leftCol = units.slice(half);
    drawColumn(rightCol, cx + 116, 114);
    drawColumn(leftCol, cx - 116, 114);
  }
}

function drawCoreAndTail(c, w, h, pal, rng) {
  const cx = w / 2;
  const baseY = 1045;

  // Swirling cloud-seal coil (符膽雲篆)
  const coilPts = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    const angle = t * Math.PI * 4.2 + (rng() - 0.5) * 0.12;
    const rad = 22 + t * 92;
    coilPts.push([
      cx + Math.cos(angle) * rad * 1.18,
      baseY + 75 + Math.sin(angle) * rad * 0.68
    ]);
  }
  drawBrushPath(c, coilPts, 14, pal.ink, rng);

  // Central grounding lightning/spine stroke (符腳)
  drawBrushPath(c, [
    [cx + (rng() - 0.5) * 14, baseY - 22],
    [cx - 32, baseY + 55],
    [cx + 38, baseY + 125],
    [cx - 18, baseY + 210],
    [cx + 8, baseY + 286]
  ], 17, pal.ink, rng);

  // Left & right sweeping stabilizing strokes
  drawBrushPath(c, [
    [cx - 34, baseY + 150],
    [cx - 110, baseY + 215],
    [cx - 165, baseY + 265]
  ], 13, pal.ink, rng);

  drawBrushPath(c, [
    [cx + 34, baseY + 150],
    [cx + 115, baseY + 215],
    [cx + 172, baseY + 265]
  ], 13, pal.ink, rng);

  // Seven-star constellation dots (七星罡)
  const stars = [
    [-128, 36], [-86, 62], [-38, 48], [6, 74], [52, 62], [96, 86], [134, 58]
  ];
  c.strokeStyle = pal.ink;
  c.lineWidth = 3.2;
  c.globalAlpha = 0.7;
  c.beginPath();
  stars.forEach(([sx, sy], idx) => {
    const px = cx + sx;
    const py = baseY + sy;
    if (idx === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  });
  c.stroke();
  c.fillStyle = pal.ink;
  c.globalAlpha = 0.92;
  for (const [sx, sy] of stars) {
    c.beginPath();
    c.arc(cx + sx, baseY + sy, 7.5, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

function drawDedication(c, dedication, pal, rng) {
  const clean = (dedication || '').trim();
  if (!clean) return;
  const x = 114;
  const chars = [...clean].slice(0, 14);
  const step = Math.min(38, 420 / Math.max(chars.length, 1));
  const startY = 820;
  const fontStack = '"BiauKai", "DFKai-SB", "Kaiti TC", "Songti TC", Georgia, serif';
  c.save();
  c.font = `600 ${Math.round(step * 0.82)}px ${fontStack}`;
  c.fillStyle = pal.ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.globalAlpha = 0.86;
  for (let i = 0; i < chars.length; i++) {
    c.fillText(chars[i], x + (rng() - 0.5) * 2, startY + i * step);
  }
  c.restore();
}

function drawSeal(c, sealId, pal, rng) {
  const txt = SEAL_TEXT[sealId];
  if (!txt) return;
  const size = 112;
  const x = 152;
  const y = 1236;
  c.save();
  c.translate(x, y);
  c.rotate((rng() - 0.5) * 0.08 - 0.03);

  // Carved vermilion frame
  c.strokeStyle = pal.seal;
  c.lineWidth = 7;
  c.globalAlpha = 0.88;
  c.strokeRect(-size / 2, -size / 2, size, size);

  c.lineWidth = 2;
  c.strokeRect(-size / 2 + 9, -size / 2 + 9, size - 18, size - 18);

  // Two vertical seal characters
  const fontStack = '"BiauKai", "DFKai-SB", "Songti TC", Georgia, serif';
  c.fillStyle = pal.seal;
  c.font = `700 40px ${fontStack}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(txt[0], 0, -21);
  if (txt[1]) c.fillText(txt[1], 0, 23);

  // Subtle weathered stone erosion dots
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 36; i++) {
    c.beginPath();
    c.arc((rng() - 0.5) * size, (rng() - 0.5) * size, 0.8 + rng() * 2.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function renderTalisman(targetCtx, w, h, st, options = {}) {
  const transparent = Boolean(options.transparent);
  const pal = PALETTES[st.palette] || PALETTES['yellow-red'];
  const rng = mulberry32(st.seed);

  targetCtx.clearRect(0, 0, w, h);
  if (!transparent) {
    drawPaper(targetCtx, w, h, pal, rng);
  }

  // Draw ink artwork on an offscreen layer so seal erosion doesn't punch through paper
  const art = document.createElement('canvas');
  art.width = w;
  art.height = h;
  const actx = art.getContext('2d');

  drawFrame(actx, w, h, pal, rng);
  drawHeader(actx, w, st.header, pal, rng);
  drawMainBody(actx, w, st.text, pal, rng);
  drawCoreAndTail(actx, w, h, pal, rng);
  drawDedication(actx, st.dedication, pal, rng);
  drawSeal(actx, st.seal, pal, rng);

  targetCtx.drawImage(art, 0, 0);
}

function renderCurrent() {
  if (isBurning) return;
  renderTalisman(ctx, canvas.width, canvas.height, state, { transparent: false });
}

/* ---------- Silent Burning Ritual ---------- */
function startBurnRitual() {
  if (isBurning) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const overlay = el('burnOverlay');
  overlay.hidden = true;
  isBurned = false;

  // Render crisp snapshot of current talisman
  const snap = document.createElement('canvas');
  snap.width = canvas.width;
  snap.height = canvas.height;
  renderTalisman(snap.getContext('2d'), snap.width, snap.height, state, { transparent: false });

  if (reducedMotion) {
    finishBurn();
    return;
  }

  isBurning = true;
  window.__talismanBusy = true;
  const w = canvas.width;
  const h = canvas.height;
  const duration = 2300;
  const start = performance.now();
  const particles = [];

  function spawnParticles(frontY) {
    for (let i = 0; i < 6; i++) {
      const px = Math.random() * w;
      const wave = Math.sin(px * 0.018 + frontY * 0.02) * 24 + Math.cos(px * 0.043) * 12;
      particles.push({
        x: px,
        y: frontY + wave,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -2.2 - Math.random() * 4.5,
        size: 2.5 + Math.random() * 5.5,
        life: 1,
        decay: 0.016 + Math.random() * 0.022,
        kind: Math.random() > 0.32 ? 'ember' : 'ash'
      });
    }
  }

  function step(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = progress < 0.2 ? progress * 0.75 : 0.15 + Math.pow((progress - 0.2) / 0.8, 1.05) * 0.85;
    const frontY = h + 40 - eased * (h + 120);

    ctx.clearRect(0, 0, w, h);
    // Warm dark ash backdrop
    ctx.fillStyle = '#211b16';
    ctx.fillRect(0, 0, w, h);

    // Clip intact talisman above jagged burn front
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    for (let x = w; x >= 0; x -= 16) {
      const wave = Math.sin(x * 0.018 + now * 0.008) * 26 + Math.cos(x * 0.045 - now * 0.005) * 14;
      ctx.lineTo(x, frontY + wave);
    }
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(snap, 0, 0);

    // Scorched paper halo right above the fire front
    const scorch = ctx.createLinearGradient(0, frontY - 90, 0, frontY + 24);
    scorch.addColorStop(0, 'rgba(40, 18, 6, 0)');
    scorch.addColorStop(0.65, 'rgba(62, 26, 8, 0.55)');
    scorch.addColorStop(1, 'rgba(18, 12, 10, 0.95)');
    ctx.fillStyle = scorch;
    ctx.fillRect(0, frontY - 95, w, 130);
    ctx.restore();

    // Glowing molten ember line along the burn edge
    ctx.save();
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 14) {
        const wave = Math.sin(x * 0.018 + now * 0.008) * 26 + Math.cos(x * 0.045 - now * 0.005) * 14;
        if (x === 0) ctx.moveTo(x, frontY + wave);
        else ctx.lineTo(x, frontY + wave);
      }
      ctx.strokeStyle = pass === 0 ? 'rgba(255, 94, 20, 0.85)' : 'rgba(255, 220, 120, 0.92)';
      ctx.lineWidth = pass === 0 ? 18 : 6;
      ctx.stroke();
    }
    ctx.restore();

    if (frontY > -20) spawnParticles(frontY);

    // Draw rising embers and ash
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx + Math.sin(now * 0.006 + i) * 0.6;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.kind === 'ember') {
        ctx.fillStyle = p.life > 0.5 ? '#ffd166' : '#ff6a1a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#8b8178';
        ctx.fillRect(p.x, p.y, p.size * 1.4, p.size * 0.8);
      }
      ctx.restore();
    }

    if (progress < 1) {
      burnRaf = requestAnimationFrame(step);
    } else {
      isBurning = false;
      window.__talismanBusy = false;
      finishBurn();
    }
  }

  burnRaf = requestAnimationFrame(step);
}

function finishBurn() {
  isBurned = true;
  ctx.fillStyle = '#231d18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const t = currentMessages();
  el('burnSummary').textContent = (t.burnDoneSummary || '"{text}" activated').replace('{text}', state.text || '—');
  el('burnOverlay').hidden = false;
}

function restoreFromBurn() {
  cancelAnimationFrame(burnRaf);
  isBurning = false;
  isBurned = false;
  window.__talismanBusy = false;
  el('burnOverlay').hidden = true;
  renderCurrent();
}

/* ---------- Exports & Share ---------- */
function canvasToBlob(c) {
  return new Promise(resolve => c.toBlob(blob => resolve(blob), 'image/png'));
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', filename);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function buildExportCanvas(mode) {
  const out = document.createElement('canvas');
  const octx = out.getContext('2d');
  const pal = PALETTES[state.palette] || PALETTES['yellow-red'];

  if (mode === 'standard' || mode === 'transparent') {
    out.width = 720;
    out.height = 1440;
    renderTalisman(octx, 720, 1440, state, { transparent: mode === 'transparent' });
    return out;
  }

  if (mode === 'wallpaper') {
    // 9:16 phone wallpaper with warm backdrop & breathing room at top for lock-screen clock
    out.width = 1080;
    out.height = 1920;
    const bg = octx.createRadialGradient(540, 1020, 120, 540, 960, 1180);
    bg.addColorStop(0, '#322a23');
    bg.addColorStop(1, pal.backdrop || '#1c1814');
    octx.fillStyle = bg;
    octx.fillRect(0, 0, 1080, 1920);

    const strip = document.createElement('canvas');
    strip.width = 720;
    strip.height = 1440;
    renderTalisman(strip.getContext('2d'), 720, 1440, state, { transparent: false });

    const drawW = 620;
    const drawH = 1240;
    const dx = (1080 - drawW) / 2;
    const dy = 480;
    octx.save();
    octx.shadowColor = 'rgba(0,0,0,0.45)';
    octx.shadowBlur = 42;
    octx.shadowOffsetY = 18;
    octx.drawImage(strip, dx, dy, drawW, drawH);
    octx.restore();
    return out;
  }

  // A4 Printable Sheet (200dpi: 1654 x 2339, 3 talismans + trim guides)
  out.width = 1654;
  out.height = 2339;
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, out.width, out.height);

  const strip = document.createElement('canvas');
  strip.width = 720;
  strip.height = 1440;
  renderTalisman(strip.getContext('2d'), 720, 1440, state, { transparent: false });

  const tw = 470;
  const th = 940;
  const gap = 46;
  const totalW = tw * 3 + gap * 2;
  const startX = Math.round((out.width - totalW) / 2);
  const rowsY = [180, 1210];

  octx.strokeStyle = '#b9b2a4';
  octx.lineWidth = 2;
  octx.setLineDash([10, 8]);
  for (const ry of rowsY) {
    for (let col = 0; col < 3; col++) {
      const tx = startX + col * (tw + gap);
      octx.drawImage(strip, tx, ry, tw, th);
      octx.strokeRect(tx - 1, ry - 1, tw + 2, th + 2);
    }
  }
  octx.setLineDash([]);
  return out;
}

async function runExport(mode) {
  const t = currentMessages();
  const c = buildExportCanvas(mode);
  const blob = await canvasToBlob(c);
  if (!blob) return;
  const suffix = mode === 'standard' ? 'talisman' : `talisman-${mode}`;
  triggerDownload(blob, `${suffix}.png`);
  if (exportDialog.open) exportDialog.close();
  showToast(t.savedToast || 'Image saved');
}

async function runShare() {
  const t = currentMessages();
  const c = buildExportCanvas('standard');
  const blob = await canvasToBlob(c);
  if (!blob) return;
  const file = new File([blob], 'talisman.png', { type: 'image/png' });
  const shareText = (t.shareSummary || '"{text}" — Talisman Maker').replace('{text}', state.text || '');

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: t.title || 'Talisman Maker',
        text: shareText,
        files: [file]
      });
      showToast(t.sharedToast || 'Shared');
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  // Graceful fallback on desktop or browsers without file sharing
  triggerDownload(blob, 'talisman.png');
  showToast(t.shareFallbackToast || 'PNG saved — ready to send to friends');
}

/* ---------- UI Binding & i18n ---------- */
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}
function currentMessages() {
  return messages[currentLang()] || messages.en;
}

el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function setBoldParagraph(node, template, boldPart) {
  if (!node) return;
  node.textContent = '';
  const idx = template.indexOf('{b}');
  if (idx === -1) {
    node.textContent = template;
    return;
  }
  node.append(document.createTextNode(template.slice(0, idx)));
  const strong = document.createElement('strong');
  strong.textContent = boldPart;
  node.append(strong);
  node.append(document.createTextNode(template.slice(idx + 3)));
}

function renderPresets() {
  const row = el('presetRow');
  const t = currentMessages();
  const list = PRESET_DEFS[state.category] || PRESET_DEFS.banish;
  row.textContent = '';
  for (const item of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip' + (state.presetId === item.id && state.text === item.text ? ' active' : '');
    btn.textContent = t[item.key] || item.text;
    btn.onclick = () => {
      if (isBurned || isBurning) restoreFromBurn();
      state.presetId = item.id;
      state.text = item.text;
      state.header = item.header;
      state.seal = item.seal;
      state.palette = item.palette;
      syncControlsFromState();
      saveState();
      renderCurrent();
    };
    row.append(btn);
  }
}

function syncControlsFromState() {
  el('mainText').value = state.text;
  el('dedicationInput').value = state.dedication;
  el('headerSelect').value = state.header;
  el('sealSelect').value = state.seal;

  for (const btn of document.querySelectorAll('.cat-tab')) {
    const active = btn.dataset.cat === state.category;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  for (const btn of document.querySelectorAll('.swatch-btn')) {
    const active = btn.dataset.palette === state.palette;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-checked', String(active));
  }
  renderPresets();
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.title;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close', 'closeExport']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id] || t.close);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
  el('dedicationInput').placeholder = t.dedicationPlaceholder || '';
  el('talismanCanvas').setAttribute('aria-label', t.canvasAria || t.title);

  setBoldParagraph(el('guideCraft'), t.guideCraft, t.guideCraftBold);
  setBoldParagraph(el('guideBurn'), t.guideBurn, t.guideBurnBold);
  setBoldParagraph(el('guideShare'), t.guideShare, t.guideShareBold);

  if (isBurned) {
    el('burnSummary').textContent = (t.burnDoneSummary || '"{text}" activated').replace('{text}', state.text || '—');
  }

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'talisman-maker', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderPresets();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

/* ---------- Event Listeners ---------- */
el('help').onclick = () => helpDialog.showModal();
el('exportBtn').onclick = () => exportDialog.showModal();
el('shareBtn').onclick = () => runShare();
el('burnBtn').onclick = () => startBurnRitual();
el('restoreBtn').onclick = () => restoreFromBurn();
el('reburnBtn').onclick = () => startBurnRitual();

el('rebrush').onclick = () => {
  if (isBurned || isBurning) restoreFromBurn();
  state.seed = ((state.seed * 1664525 + 1013904223) >>> 0) || 1;
  saveState();
  renderCurrent();
};

el('expStandard').onclick = () => runExport('standard');
el('expTransparent').onclick = () => runExport('transparent');
el('expWallpaper').onclick = () => runExport('wallpaper');
el('expA4').onclick = () => runExport('a4');

for (const id of ['catBanish', 'catBless', 'catLuck']) {
  el(id).onclick = event => {
    state.category = event.currentTarget.dataset.cat;
    syncControlsFromState();
    saveState();
  };
}

for (const id of ['palYellowRed', 'palYellowInk', 'palRedGold', 'palRiceRed']) {
  el(id).onclick = event => {
    if (isBurned || isBurning) restoreFromBurn();
    state.palette = event.currentTarget.dataset.palette;
    syncControlsFromState();
    saveState();
    renderCurrent();
  };
}

el('mainText').oninput = event => {
  if (isBurned || isBurning) restoreFromBurn();
  state.text = event.target.value;
  state.presetId = '';
  renderPresets();
  saveState();
  renderCurrent();
};

el('dedicationInput').oninput = event => {
  if (isBurned || isBurning) restoreFromBurn();
  state.dedication = event.target.value;
  saveState();
  renderCurrent();
};

el('headerSelect').onchange = event => {
  if (isBurned || isBurning) restoreFromBurn();
  state.header = event.target.value;
  saveState();
  renderCurrent();
};

el('sealSelect').onchange = event => {
  if (isBurned || isBurning) restoreFromBurn();
  state.seal = event.target.value;
  saveState();
  renderCurrent();
};

const stylePanel = el('stylePanel');
const styleToggle = el('styleToggle');
styleToggle.onclick = () => {
  const open = stylePanel.classList.toggle('open');
  styleToggle.setAttribute('aria-expanded', String(open));
};
el('styleDone').onclick = () => {
  stylePanel.classList.remove('open');
  styleToggle.setAttribute('aria-expanded', 'false');
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !helpDialog.open) {
      event.preventDefault();
      helpDialog.showModal();
    }
  }
});

// Close dialogs on backdrop click
for (const dlg of [helpDialog, exportDialog]) {
  dlg.addEventListener('click', event => {
    if (event.target === dlg) dlg.close();
  });
}

syncControlsFromState();
translate();
renderCurrent();
