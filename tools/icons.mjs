// Original talisman icon artwork: warm joss paper strip with cinnabar seal border and 三清 brush strokes.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      let col = 0xf2ede2; // warm desk backdrop
      // Talisman yellow paper strip in center
      const inPaper = u >= 0.24 && u <= 0.76 && v >= 0.1 && v <= 0.9;
      if (inPaper) {
        col = 0xe8c252;
        const border = u < 0.28 || u > 0.72 || v < 0.14 || v > 0.86;
        const inner = (u >= 0.295 && u <= 0.705 && v >= 0.155 && v <= 0.845) &&
          (u < 0.312 || u > 0.688 || v < 0.172 || v > 0.828);
        if (border) col = 0xe4ba45;
        if (inner) col = 0xb02518;
        // Three Sanqing-like stylized brush strokes + central vertical stroke + square seal
        const d1 = distSeg(u, v, 0.37, 0.26, 0.42, 0.31);
        const d2 = distSeg(u, v, 0.42, 0.31, 0.45, 0.23);
        const d3 = distSeg(u, v, 0.47, 0.26, 0.50, 0.31);
        const d4 = distSeg(u, v, 0.50, 0.31, 0.54, 0.23);
        const d5 = distSeg(u, v, 0.56, 0.26, 0.60, 0.31);
        const d6 = distSeg(u, v, 0.60, 0.31, 0.64, 0.23);
        const dSpine = distSeg(u, v, 0.50, 0.37, 0.50, 0.68);
        const dCross1 = distSeg(u, v, 0.39, 0.45, 0.61, 0.44);
        const dCross2 = distSeg(u, v, 0.41, 0.56, 0.59, 0.55);
        const dCoil = Math.abs(Math.hypot(u - 0.50, v - 0.74) - 0.06);
        const stroke = Math.min(d1, d2, d3, d4, d5, d6, dSpine, dCross1, dCross2, dCoil) < 0.022;
        if (stroke) col = 0xb02518;
        // Small vermilion seal bottom-left
        const inSeal = u >= 0.35 && u <= 0.44 && v >= 0.72 && v <= 0.81;
        if (inSeal) {
          const sealEdge = u < 0.365 || u > 0.425 || v < 0.735 || v > 0.795;
          if (sealEdge) col = 0xb02518;
        }
      }
      data.writeUIntBE(col, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
