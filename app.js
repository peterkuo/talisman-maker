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
  density: 'rich',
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
        if (['rich', 'medium', 'minimal'].includes(parsed.density)) state.density = parsed.density;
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
      const d = hashParams.get('d');
      if (PALETTES[p]) state.palette = p;
      if (['sanqing', 'chiling', 'cloud', 'none'].includes(h)) state.header = h;
      if (Object.prototype.hasOwnProperty.call(SEAL_TEXT, s)) state.seal = s;
      if (['banish', 'bless', 'luck'].includes(c)) state.category = c;
      if (['rich', 'medium', 'minimal'].includes(d)) state.density = d;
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

function sampleCatmullRom(pts, samplesPerSeg = 14) {
  if (pts.length < 2) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < samplesPerSeg; s++) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function drawBrushPath(c, pts, baseWidth, color, rng, opts = {}) {
  if (pts.length < 2) return;
  const smooth = opts.smooth !== false ? sampleCatmullRom(pts, opts.samples || 12) : pts;
  const alpha = opts.alpha ?? 0.92;
  const dryInk = opts.dryInk !== false;
  const total = smooth.length;

  c.save();
  c.fillStyle = color;
  for (let i = 0; i < total - 1; i++) {
    const p0 = smooth[i];
    const p1 = smooth[i + 1];
    const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const steps = Math.max(2, Math.ceil(dist / 1.9));
    // Faster segments naturally thin out slightly like real calligraphy
    const speedThin = Math.max(0.58, Math.min(1.12, 10 / (dist + 5)));
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const t = (i + u) / (total - 1);
      const x = p0[0] + (p1[0] - p0[0]) * u + (rng() - 0.5) * 1.1;
      const y = p0[1] + (p1[1] - p0[1]) * u + (rng() - 0.5) * 1.1;
      const startBlob = t < 0.06 ? 1.18 : 1;
      const endFlick = t > 0.88 ? (1 - t) / 0.12 : 1;
      const wave = 0.72 + Math.sin(t * Math.PI * 1.15) * 0.36;
      const r = Math.max(1.2, baseWidth * 0.5 * wave * speedThin * startBlob * (0.28 + 0.72 * endFlick));

      c.globalAlpha = alpha * (dryInk ? (0.72 + rng() * 0.28) : 1);
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();

      // Multi-bristle flying-white side strands
      if (dryInk && r > 3.2 && rng() > 0.42) {
        c.globalAlpha = alpha * (0.24 + rng() * 0.28);
        const ox = (rng() - 0.5) * r * 1.5;
        const oy = (rng() - 0.5) * r * 1.5;
        c.beginPath();
        c.arc(x + ox, y + oy, r * 0.36, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  c.restore();
}

function drawFrame(c, w, h, pal, rng, density) {
  const m = 42;
  const cx = w / 2;

  // Hand-brushed outer ritual pillars instead of a stiff sterile rectangle
  drawBrushPath(c, [
    [m + 6, 72],
    [m + 2, h * 0.34],
    [m - 2, h * 0.68],
    [m + 8, h - 68]
  ], 10, pal.ink, rng, { alpha: 0.78 });
  drawBrushPath(c, [
    [w - m - 6, 72],
    [w - m - 2, h * 0.34],
    [w - m + 2, h * 0.68],
    [w - m - 8, h - 68]
  ], 10, pal.ink, rng, { alpha: 0.78 });

  // Top and bottom organic brush strokes
  drawBrushPath(c, [
    [m - 4, 64],
    [cx - 120, 56],
    [cx + 120, 54],
    [w - m + 4, 66]
  ], 9, pal.ink, rng, { alpha: 0.76 });
  drawBrushPath(c, [
    [m - 4, h - 62],
    [cx - 110, h - 55],
    [cx + 110, h - 57],
    [w - m + 4, h - 64]
  ], 9, pal.ink, rng, { alpha: 0.76 });

  if (density === 'minimal') return;

  // Integrated calligraphic inner flanking scrolls attached to the ritual pillars
  const earYs = density === 'rich' ? [320, 620, 910] : [450, 840];
  for (const ey of earYs) {
    const j = (rng() - 0.5) * 14;
    // Left attached calligraphic scroll bracket
    drawBrushPath(c, [
      [m + 4, ey - 74 + j],
      [m + 48, ey - 58 + j],
      [m + 24, ey - 16 + j],
      [m + 58, ey + 14 + j],
      [m + 22, ey + 52 + j],
      [m + 4, ey + 78 + j]
    ], 8.5, pal.ink, rng, { alpha: 0.58 });
    // Right attached calligraphic scroll bracket
    drawBrushPath(c, [
      [w - m - 4, ey - 74 - j],
      [w - m - 48, ey - 58 - j],
      [w - m - 24, ey - 16 - j],
      [w - m - 58, ey + 14 - j],
      [w - m - 22, ey + 52 - j],
      [w - m - 4, ey + 78 - j]
    ], 8.5, pal.ink, rng, { alpha: 0.58 });
  }
}

function drawHeader(c, w, header, pal, rng, density) {
  const cx = w / 2;
  if (header === 'sanqing') {
    // 1. Overarching ceremonial canopy (大寶蓋) + twin cloud-scroll ears
    drawBrushPath(c, [
      [cx - 210, 168],
      [cx - 175, 114],
      [cx, 88],
      [cx + 175, 114],
      [cx + 210, 168]
    ], 15, pal.ink, rng);

    // 2. Classic Three Pure Ones bold hooks (三清三勾)
    const offsets = [-120, 0, 120];
    for (let idx = 0; idx < 3; idx++) {
      const ox = cx + offsets[idx];
      const oy = 178 + (idx === 1 ? -16 : 6);
      drawBrushPath(c, [
        [ox - 34, oy - 30],
        [ox - 12, oy + 48],
        [ox + 10, oy + 54],
        [ox + 48, oy - 42]
      ], 23, pal.ink, rng);
    }

    // 3. Sun & Moon twin dots (日月雙點) + bold decree cross-bar
    for (const dx of [-184, 184]) {
      drawBrushPath(c, [
        [cx + dx - 12, 206],
        [cx + dx + 8, 224],
        [cx + dx - 6, 236]
      ], 16, pal.ink, rng);
    }

    // 4. Sweeping continuous cursive "敕令" coil bar underneath
    drawBrushPath(c, [
      [cx - 218, 266],
      [cx - 88, 250],
      [cx + 42, 264],
      [cx + 150, 246],
      [cx + 224, 260]
    ], 18, pal.ink, rng);

    if (density !== 'minimal') {
      // Interlocking figure-8 cursive flourish under the bar
      drawBrushPath(c, [
        [cx - 150, 286],
        [cx - 70, 262],
        [cx - 10, 304],
        [cx + 68, 264],
        [cx + 152, 294]
      ], 11, pal.ink, rng, { alpha: 0.78 });
    }
  } else if (header === 'chiling') {
    // Sweeping canopy + twin dragon curls
    drawBrushPath(c, [
      [cx - 215, 160],
      [cx - 140, 96],
      [cx, 82],
      [cx + 140, 96],
      [cx + 215, 160]
    ], 16, pal.ink, rng);
    // Flanking cloud hooks
    for (const dir of [-1, 1]) {
      drawBrushPath(c, [
        [cx + dir * 165, 174],
        [cx + dir * 212, 198],
        [cx + dir * 184, 232],
        [cx + dir * 144, 212]
      ], 12, pal.ink, rng, { alpha: 0.82 });
    }
    drawCalligraphyText(c, '敕令', cx, 198, 102, pal, rng, true);
    // Lightning zig-zag decree underline
    drawBrushPath(c, [
      [cx - 200, 266],
      [cx - 95, 252],
      [cx - 25, 282],
      [cx + 55, 250],
      [cx + 130, 276],
      [cx + 205, 258]
    ], 14, pal.ink, rng);
  } else if (header === 'cloud') {
    // Double interlocking auspicious cloud-scrolls + triple star triad
    drawBrushPath(c, [
      [cx - 200, 206],
      [cx - 150, 128],
      [cx - 65, 152],
      [cx, 96],
      [cx + 65, 152],
      [cx + 150, 128],
      [cx + 200, 206]
    ], 19, pal.ink, rng);
    drawBrushPath(c, [
      [cx - 175, 248],
      [cx - 95, 208],
      [cx - 24, 246],
      [cx + 24, 210],
      [cx + 95, 248],
      [cx + 175, 216]
    ], 13, pal.ink, rng, { alpha: 0.85 });
    for (const [dx, dy] of [[-70, 110], [0, 74], [70, 110]]) {
      c.fillStyle = pal.ink;
      c.beginPath();
      c.arc(cx + dx, dy, 9, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // Minimal ceremonial triad + light arc
    drawBrushPath(c, [
      [cx - 130, 148],
      [cx, 128],
      [cx + 130, 148]
    ], 11, pal.ink, rng, { alpha: 0.78 });
    for (const dx of [-62, 0, 62]) {
      drawBrushPath(c, [
        [cx + dx - 5, 174],
        [cx + dx + 6, 188]
      ], 16, pal.ink, rng);
    }
  }
}

/* Category-specific authentic Taoist talisman stroke vocabulary */
function drawRainCanopy(c, cx, y, pal, rng, alpha) {
  // Traditional 雷部「雨」字頭: elongated top bar, wide cover arch, central spine, 4 rain drops
  drawBrushPath(c, [
    [cx - 178, y],
    [cx, y - 10],
    [cx + 178, y + 4]
  ], 13, pal.ink, rng, { alpha });
  drawBrushPath(c, [
    [cx - 210, y + 62],
    [cx - 196, y + 20],
    [cx, y + 10],
    [cx + 196, y + 20],
    [cx + 212, y + 64]
  ], 11, pal.ink, rng, { alpha });
  drawBrushPath(c, [
    [cx, y - 4],
    [cx - 4, y + 78]
  ], 11, pal.ink, rng, { alpha });
  // Four diagonal thunder-rain drops inside the canopy
  for (const [dx, dy] of [[-128, 34], [-68, 44], [68, 44], [128, 34]]) {
    drawBrushPath(c, [
      [cx + dx - 12, y + dy - 6],
      [cx + dx + 14, y + dy + 12]
    ], 10, pal.ink, rng, { alpha });
  }
}

function drawSunMoon(c, cx, y, pal, rng, alpha) {
  // Traditional 日月並照: left archaic seal「日」(circle + center Yang dot), right archaic「月」(crescent)
  const lx = cx - 172;
  const rx = cx + 172;
  // Left Sun (日)
  const sunPts = [];
  for (let i = 0; i <= 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    sunPts.push([lx + Math.cos(ang) * 34, y + Math.sin(ang) * 36]);
  }
  drawBrushPath(c, sunPts, 9, pal.ink, rng, { alpha, samples: 6 });
  drawBrushPath(c, [[lx - 14, y], [lx + 14, y + 2]], 10, pal.ink, rng, { alpha });
  // Right Moon (月)
  drawBrushPath(c, [
    [rx + 22, y - 34],
    [rx - 22, y - 18],
    [rx - 28, y + 14],
    [rx + 18, y + 36]
  ], 11, pal.ink, rng, { alpha });
  drawBrushPath(c, [
    [rx + 20, y - 32],
    [rx - 2, y - 4],
    [rx + 16, y + 34]
  ], 8, pal.ink, rng, { alpha });
  drawBrushPath(c, [[rx - 14, y + 2], [rx + 6, y + 4]], 7, pal.ink, rng, { alpha });
}

function drawBigDipper(c, cx, topY, pal, rng, alpha) {
  // Authentic Big Dipper (北斗七星・魁星踢斗) sweeping top-right to bottom-left
  const dipper = [
    [cx + 186, topY + 28],  // 天樞
    [cx + 214, topY + 122], // 天璇
    [cx + 124, topY + 186], // 天機
    [cx + 96,  topY + 98],  // 天權 (closes bowl)
    [cx + 124, topY + 186], // back to handle start
    [cx + 46,  topY + 332], // 玉衡
    [cx - 88,  topY + 468], // 開陽
    [cx - 188, topY + 612]  // 搖光
  ];
  c.save();
  c.strokeStyle = pal.ink;
  c.fillStyle = pal.ink;
  c.lineWidth = 4.2;
  c.globalAlpha = alpha * 0.88;
  c.beginPath();
  dipper.forEach(([sx, sy], idx) => (idx === 0 ? c.moveTo(sx, sy) : c.lineTo(sx, sy)));
  c.stroke();
  c.globalAlpha = Math.min(0.92, alpha * 1.35);
  for (const [sx, sy] of dipper) {
    c.beginPath();
    c.arc(sx, sy, 8.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawFlowingGlyphs(c, w, h, pal, rng, density, category) {
  if (density === 'minimal') return;
  const cx = w / 2;
  const isRich = density === 'rich';
  const alpha = isRich ? 0.54 : 0.36;

  if (category === 'banish') {
    // 1. 雷部「雨」字頭 beneath header
    drawRainCanopy(c, cx, 304, pal, rng, alpha * 1.25);

    // 2. Sharp cursive thunder-bolt & 雷/鬼 continuous ribbon
    const spine = [];
    const segs = isRich ? 5 : 3;
    for (let i = 0; i < segs; i++) {
      const y0 = 384 + i * (580 / segs);
      const dy = 580 / segs;
      const dir = i % 2 === 0 ? 1 : -1;
      const span = 136 + rng() * 48;
      spine.push(
        [cx - dir * span * 0.85, y0 + dy * 0.08],
        [cx + dir * span * 0.92, y0 + dy * 0.22],
        [cx + dir * span * 0.28, y0 + dy * 0.56],
        [cx - dir * span * 0.94, y0 + dy * 0.48],
        [cx - dir * span * 0.36, y0 + dy * 0.88]
      );
    }
    spine.push([cx, 1004]);
    drawBrushPath(c, spine, isRich ? 12 : 9.5, pal.ink, rng, { alpha, samples: 12 });

    // 3. Flanking thunder-glyph hooks (左右雷篆斬煞勢)
    const count = isRich ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const gy = 435 + i * (490 / Math.max(count - 1, 1));
      const dir = i % 2 === 0 ? -1 : 1;
      const gx = cx + dir * 164;
      drawBrushPath(c, [
        [gx - dir * 48, gy - 32],
        [gx + dir * 42, gy - 38],
        [gx + dir * 6, gy + 14],
        [gx + dir * 46, gy + 32],
        [gx - dir * 32, gy + 48]
      ], 9.5, pal.ink, rng, { alpha: alpha * 0.95, samples: 8 });
    }
  } else if (category === 'bless') {
    // 1. 日月並照 (Sun on left, Moon on right)
    drawSunMoon(c, cx, 344, pal, rng, alpha * 1.3);

    // 2. Smooth protective auspicious cloud-scroll ribbon (祥雲護身連筆)
    const cloudRibbon = [];
    const waves = isRich ? 6 : 4;
    for (let i = 0; i <= waves; i++) {
      const t = i / waves;
      const y = 398 + t * 578;
      const dir = i % 2 === 0 ? -1 : 1;
      cloudRibbon.push(
        [cx + dir * (144 + rng() * 28), y - 22],
        [cx + dir * (178 + rng() * 18), y + 18],
        [cx + dir * 72, y + 32]
      );
    }
    drawBrushPath(c, cloudRibbon, isRich ? 11.5 : 9, pal.ink, rng, { alpha: alpha * 0.92, samples: 14 });

    // 3. Symmetrical protective cloud petals flanking the wish text (祥雲壽紋)
    const pairs = isRich ? [480, 675, 865] : [540, 810];
    for (const py of pairs) {
      for (const dir of [-1, 1]) {
        const px = cx + dir * 168;
        drawBrushPath(c, [
          [px - dir * 24, py - 38],
          [px + dir * 36, py - 24],
          [px + dir * 44, py + 12],
          [px - dir * 12, py + 32],
          [px - dir * 34, py + 6],
          [px + dir * 14, py - 6]
        ], 9, pal.ink, rng, { alpha: alpha * 0.9, samples: 10 });
      }
    }
  } else {
    // 'luck': 1. Authentic Big Dipper (北斗七星・魁星踢斗)
    drawBigDipper(c, cx, 326, pal, rng, alpha * 1.15);

    // 2. Flowing auspicious ruyi & prosperity knot ribbon (如意招財連筆)
    const luckSpine = [];
    const loops = isRich ? 5 : 3;
    for (let i = 0; i < loops; i++) {
      const y0 = 336 + i * (630 / loops);
      const dy = 630 / loops;
      const dir = i % 2 === 0 ? -1 : 1;
      luckSpine.push(
        [cx + dir * 142, y0 + dy * 0.14],
        [cx - dir * 136, y0 + dy * 0.44],
        [cx - dir * 72, y0 + dy * 0.78],
        [cx + dir * 108, y0 + dy * 0.88]
      );
    }
    drawBrushPath(c, luckSpine, isRich ? 11.5 : 9, pal.ink, rng, { alpha: alpha * 0.88, samples: 14 });

    // 3. Flanking ruyi (如意) upward-curling prosperity scrolls
    const ys = isRich ? [410, 625, 835] : [490, 770];
    for (const ry of ys) {
      for (const dir of [-1, 1]) {
        const rx = cx + dir * 176;
        drawBrushPath(c, [
          [rx - dir * 18, ry + 34],
          [rx + dir * 34, ry + 12],
          [rx + dir * 42, ry - 24],
          [rx, ry - 38],
          [rx - dir * 22, ry - 12]
        ], 9, pal.ink, rng, { alpha: alpha * 0.92, samples: 10 });
      }
    }
  }
}

function drawCalligraphyText(c, str, x, y, fontSize, pal, rng, horizontal = false, haloPaper = false) {
  const fontStack = '"BiauKai", "DFKai-SB", "Kaiti TC", "STKaiti", "Songti TC", "Noto Serif TC", "Yu Mincho", Georgia, serif';
  c.save();
  c.font = `700 ${fontSize}px ${fontStack}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  // Subtle paper-tone breathing halo so wish characters pop cleanly over dense talisman strokes
  if (haloPaper) {
    c.save();
    c.strokeStyle = pal.paperBase;
    c.lineWidth = Math.max(10, fontSize * 0.14);
    c.lineJoin = 'round';
    c.globalAlpha = 0.74;
    c.strokeText(str, x, y);
    c.restore();
  }

  // Soft ink soak halo
  c.fillStyle = pal.inkDeep;
  c.globalAlpha = 0.34;
  c.fillText(str, x + 2.6, y + 2.6);
  c.fillText(str, x - 1.8, y + 1.4);

  // Main rich ink stroke
  c.fillStyle = pal.ink;
  c.globalAlpha = 0.98;
  c.fillText(str, x, y);

  // Second organic heavy brush pass
  c.globalAlpha = 0.48;
  c.fillText(str, x + (rng() - 0.5) * 3.4, y + (rng() - 0.5) * 3.4);

  // Subtle dry-brush flying white streaks over large glyphs
  if (!horizontal) {
    c.globalCompositeOperation = 'source-atop';
    c.strokeStyle = 'rgba(255,255,255,0.14)';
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

function drawMainBody(c, w, text, pal, rng, haloPaper) {
  const clean = (text || '小人退散').trim();
  const topY = 316;
  const bottomY = 968;
  const availH = bottomY - topY;
  const cx = w / 2;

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
    const step = Math.min(availH / Math.max(n, 1), maxFont * 1.16);
    const totalH = step * n;
    const startY = topY + (availH - totalH) / 2 + step / 2;
    for (let i = 0; i < n; i++) {
      const unit = colUnits[i];
      const isWord = unit.length > 1 && !isCJKLike(unit[0]);
      const size = isWord
        ? Math.min(maxFont * 0.72, (w * 0.54) / Math.max(unit.length * 0.56, 1))
        : Math.min(maxFont, step * 0.92);
      const jitterX = (rng() - 0.5) * 10;
      const jitterRot = (rng() - 0.5) * 0.055;
      c.save();
      c.translate(colX + jitterX, startY + i * step);
      c.rotate(jitterRot);
      drawCalligraphyText(c, unit, 0, 0, Math.round(size), pal, rng, false, haloPaper);
      c.restore();
    }
  };

  if (units.length <= 6) {
    const maxFont = units.length <= 3 ? 172 : units.length === 4 ? 152 : 124;
    drawColumn(units, cx, maxFont);
  } else {
    const half = Math.ceil(units.length / 2);
    drawColumn(units.slice(0, half), cx + 118, 114);
    drawColumn(units.slice(half), cx - 118, 114);
  }
}

function drawCoreAndTail(c, w, h, pal, rng, density, category) {
  const cx = w / 2;
  const baseY = 1004;
  const isRich = density === 'rich';

  if (category === 'banish') {
    // Classic 罡 (Gang) talisman core: hand-brushed 四/井 gate box + 「正」 core + rapid spiral vortex
    const bx = 92;
    const by = 64;
    const cy = baseY + 96;
    drawBrushPath(c, [[cx - bx, cy - by], [cx + bx, cy - by - 4], [cx + bx - 6, cy + by], [cx - bx + 4, cy + by + 4], [cx - bx, cy - by]], 13, pal.ink, rng, { alpha: 0.9, smooth: false });
    // Inner 「正」 character strokes inside the 罡 box
    drawBrushPath(c, [[cx - 56, cy - 30], [cx + 56, cy - 32]], 11, pal.ink, rng, { alpha: 0.92 });
    drawBrushPath(c, [[cx, cy - 30], [cx, cy + 40]], 12, pal.ink, rng, { alpha: 0.92 });
    drawBrushPath(c, [[cx + 2, cy + 2], [cx + 46, cy]], 10, pal.ink, rng, { alpha: 0.88 });
    drawBrushPath(c, [[cx - 38, cy - 4], [cx - 38, cy + 38]], 10, pal.ink, rng, { alpha: 0.88 });
    drawBrushPath(c, [[cx - 64, cy + 40], [cx + 64, cy + 38]], 12, pal.ink, rng, { alpha: 0.92 });

    // Furious outer vortex coils locking the 罡 core
    const vortexPts = [];
    const rings = isRich ? 4.4 : density === 'medium' ? 3.0 : 2.0;
    const totalPts = Math.round(rings * 16);
    for (let i = 0; i <= totalPts; i++) {
      const t = i / totalPts;
      const angle = t * Math.PI * 2 * rings;
      const rad = 76 + t * (isRich ? 96 : 62) + Math.sin(angle * 2) * 10;
      vortexPts.push([cx + Math.cos(angle) * rad * 1.12, cy + Math.sin(angle) * rad * 0.64]);
    }
    drawBrushPath(c, vortexPts, 12, pal.ink, rng, { alpha: 0.78, samples: 6 });

    // 「鬼」字收煞大勾 + 閃電雙撇符腳
    drawBrushPath(c, [
      [cx, baseY + 150],
      [cx - 48, baseY + 218],
      [cx + 58, baseY + 278],
      [cx + 156, baseY + 324],
      [cx + 188, baseY + 266]
    ], 18, pal.ink, rng, { alpha: 0.94 });
    drawBrushPath(c, [
      [cx - 24, baseY + 178],
      [cx - 122, baseY + 252],
      [cx - 196, baseY + 322]
    ], 15, pal.ink, rng, { alpha: 0.9 });
  } else if (category === 'bless') {
    // Protective 「安／正」 double-aura heart core + calm cradling cloud base
    const cy = baseY + 96;
    const rings = isRich ? 3.5 : 2.2;
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const ang = t * Math.PI * 2 * rings;
      const rad = 46 + t * (isRich ? 102 : 70);
      pts.push([cx + Math.cos(ang) * rad * 1.15, cy + Math.sin(ang) * rad * 0.68]);
    }
    drawBrushPath(c, pts, 12.5, pal.ink, rng, { alpha: 0.84, samples: 6 });
    drawCalligraphyText(c, '安', cx, cy, 82, pal, rng, true, false);

    // Cradling symmetrical cloud-lotus base (雙雲托座)
    drawBrushPath(c, [
      [cx - 198, baseY + 268],
      [cx - 124, baseY + 318],
      [cx - 32, baseY + 278],
      [cx, baseY + 336],
      [cx + 32, baseY + 278],
      [cx + 124, baseY + 318],
      [cx + 198, baseY + 268]
    ], 15, pal.ink, rng, { alpha: 0.92 });
    drawBrushPath(c, [[cx, baseY + 162], [cx, baseY + 332]], 15, pal.ink, rng, { alpha: 0.9 });
  } else {
    // 'luck': Inward-gathering prosperity vortex + rising 踢斗 upward-flicking tail
    const cy = baseY + 96;
    const rings = isRich ? 5.2 : density === 'medium' ? 3.6 : 2.4;
    const totalPts = Math.round(rings * 16);
    const vortexPts = [];
    for (let i = 0; i <= totalPts; i++) {
      const t = i / totalPts;
      const angle = -t * Math.PI * 2 * rings;
      const rad = (isRich ? 156 : 118) * (1 - t * 0.84);
      vortexPts.push([cx + Math.cos(angle) * rad * 1.14, cy + Math.sin(angle) * rad * 0.64]);
    }
    drawBrushPath(c, vortexPts, 13.5, pal.ink, rng, { alpha: 0.88, samples: 6 });
    drawBrushPath(c, [[cx - 178, cy], [cx + 178, cy - 8]], 13, pal.ink, rng, { alpha: 0.82 });

    // Energetic upward-sweeping 踢斗 tail (高升挑鋒)
    drawBrushPath(c, [
      [cx, baseY + 150],
      [cx - 36, baseY + 242],
      [cx + 26, baseY + 326],
      [cx + 164, baseY + 286],
      [cx + 214, baseY + 212]
    ], 17, pal.ink, rng, { alpha: 0.94 });
    drawBrushPath(c, [
      [cx - 34, baseY + 206],
      [cx - 134, baseY + 286],
      [cx - 198, baseY + 242]
    ], 14, pal.ink, rng, { alpha: 0.88 });
  }

  // Seven-star constellation accent across the upper core (七星罡步)
  const stars = [
    [-144, 18], [-94, 42], [-42, 28], [6, 54], [56, 42], [104, 68], [148, 38]
  ];
  c.save();
  c.strokeStyle = pal.ink;
  c.lineWidth = 3.2;
  c.globalAlpha = 0.72;
  c.beginPath();
  stars.forEach(([sx, sy], idx) => (idx === 0 ? c.moveTo(cx + sx, baseY + sy) : c.lineTo(cx + sx, baseY + sy)));
  c.stroke();
  c.fillStyle = pal.ink;
  c.globalAlpha = 0.92;
  for (const [sx, sy] of stars) {
    c.beginPath();
    c.arc(cx + sx, baseY + sy, 7.6, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawDedication(c, dedication, pal, rng) {
  const clean = (dedication || '').trim();
  if (!clean) return;
  const x = 104;
  const chars = [...clean].slice(0, 14);
  const step = Math.min(36, 400 / Math.max(chars.length, 1));
  const startY = 815;
  const fontStack = '"BiauKai", "DFKai-SB", "Kaiti TC", "Songti TC", Georgia, serif';
  c.save();
  c.font = `600 ${Math.round(step * 0.82)}px ${fontStack}`;
  c.fillStyle = pal.ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.globalAlpha = 0.9;
  for (let i = 0; i < chars.length; i++) {
    c.fillText(chars[i], x + (rng() - 0.5) * 2, startY + i * step);
  }
  c.restore();
}

function drawTopHeavenSeal(c, w, pal, rng, density) {
  if (density === 'minimal') return;
  const cx = w / 2;
  const cy = 286;
  const r = 42;
  c.save();
  c.translate(cx + (rng() - 0.5) * 14, cy);
  c.rotate((rng() - 0.5) * 0.14);
  c.strokeStyle = pal.seal;
  c.lineWidth = 5;
  c.globalAlpha = 0.42;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, r - 8, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = pal.seal;
  c.font = '700 28px "BiauKai", "DFKai-SB", Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('敕', 0, -14);
  c.fillText('印', 0, 16);
  c.restore();
}

function drawSeal(c, sealId, pal, rng) {
  const txt = SEAL_TEXT[sealId];
  if (!txt) return;
  const size = 114;
  const x = 148;
  const y = 1244;
  c.save();
  c.translate(x, y);
  c.rotate((rng() - 0.5) * 0.08 - 0.03);

  c.strokeStyle = pal.seal;
  c.lineWidth = 7;
  c.globalAlpha = 0.9;
  c.strokeRect(-size / 2, -size / 2, size, size);

  c.lineWidth = 2.2;
  c.strokeRect(-size / 2 + 9, -size / 2 + 9, size - 18, size - 18);

  const fontStack = '"BiauKai", "DFKai-SB", "Songti TC", Georgia, serif';
  c.fillStyle = pal.seal;
  c.font = `700 40px ${fontStack}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(txt[0], 0, -21);
  if (txt[1]) c.fillText(txt[1], 0, 23);

  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 38; i++) {
    c.beginPath();
    c.arc((rng() - 0.5) * size, (rng() - 0.5) * size, 0.8 + rng() * 2.2, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function renderTalisman(targetCtx, w, h, st, options = {}) {
  const transparent = Boolean(options.transparent);
  const pal = PALETTES[st.palette] || PALETTES['yellow-red'];
  const density = st.density || 'rich';
  const rng = mulberry32(st.seed);

  targetCtx.clearRect(0, 0, w, h);
  if (!transparent) {
    drawPaper(targetCtx, w, h, pal, rng);
  }

  const art = document.createElement('canvas');
  art.width = w;
  art.height = h;
  const actx = art.getContext('2d');

  const category = st.category || 'banish';
  drawFrame(actx, w, h, pal, rng, density);
  drawFlowingGlyphs(actx, w, h, pal, rng, density, category);
  drawHeader(actx, w, st.header, pal, rng, density);
  if (st.seal !== 'none') drawTopHeavenSeal(actx, w, pal, rng, density);
  drawCoreAndTail(actx, w, h, pal, rng, density, category);
  drawMainBody(actx, w, st.text, pal, rng, !transparent && density !== 'minimal');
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
  el('densitySelect').value = state.density;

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
  setBoldParagraph(el('loreHead'), t.loreHead, t.loreHeadBold);
  setBoldParagraph(el('loreBody'), t.loreBody, t.loreBodyBold);
  setBoldParagraph(el('loreCore'), t.loreCore, t.loreCoreBold);
  setBoldParagraph(el('loreTail'), t.loreTail, t.loreTailBold);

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
    renderCurrent();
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

el('densitySelect').onchange = event => {
  if (isBurned || isBurning) restoreFromBurn();
  state.density = event.target.value;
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
