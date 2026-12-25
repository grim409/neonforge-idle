// ============================================================================
// NEONFORGE — Places. What makes each of the eight districts somewhere else:
// its colours, its skyline, what hangs in its sky, its weather and its street.
// ============================================================================
import * as THREE from '../vendor/three.module.min.js';
import { P } from './pixelkit.js';

// pal: top, mid, horizon, silhouettes, moon, sky light, street glow
// rain: 0..1. air: what floats (see makeAir). ground: 0 asphalt 1 deck plate
// 2 polished stone 3 cave mud. fog: smog banks. beams: searchlights.
export const PLACES = [
  { pal: ['#0c0a24', '#33205e', '#c4406e', '#1a1236', '#f6cfa4', '#7c7cb4', '#c23a74'], rain: 1, air: 0, ground: 0, fog: 1, beams: 1 },
  { pal: ['#12091c', '#5a2038', '#ee7a2e', '#241226', '#ffb86a', '#9a7894', '#f07a2c'], rain: 0.12, air: 1, ground: 0, fog: 0.8, beams: 0 },
  { pal: ['#061426', '#174a70', '#4fc4cc', '#0c2238', '#e4faff', '#86aeca', '#2fb0c0'], rain: 0, air: 2, ground: 2, fog: 0.5, beams: 0.5 },
  { pal: ['#050a20', '#1f3278', '#6f8cf4', '#0f1a3e', '#f2c79a', '#7e90d0', '#5a78ee'], rain: 0, air: 0, ground: 1, fog: 0.25, beams: 1 },
  { pal: ['#1a0a38', '#74208e', '#ff6aa6', '#2a1044', '#ffd36a', '#a478cc', '#ff4a9c'], rain: 0.1, air: 3, ground: 0, fog: 0.4, beams: 0.6 },
  { pal: ['#0c080c', '#4a1a20', '#d8452e', '#1c0e14', '#ffd08a', '#9a7c84', '#d83a2c'], rain: 0, air: 4, ground: 2, fog: 1, beams: 2.4 },
  { pal: ['#04100c', '#0f3f34', '#4fae66', '#08201a', '#c8ffb0', '#58a88c', '#4cbc66'], rain: 0.1, air: 5, ground: 3, fog: 1.2, beams: 0 },
  { pal: ['#04040c', '#12163a', '#3c4a9a', '#0b0e22', '#ffcf7a', '#94a0d0', '#7a84ea'], rain: 0, air: 6, ground: 1, fog: 0, beams: 0 }
];

// ---- Skylines ----------------------------------------------------------------
// Textures store data, not colours: R=shade G=light B=hue A=solid. Hue bins, as
// read by neon() in the sky shader: orange, yellow, teal, green, pink, white.
const HUE = { o: 20, y: 66, t: 120, g: 166, p: 214, w: 250 };
const TW = 512, TH = 256;

class Painter {
  constructor(seed) { this.s = seed; this.data = new Uint8Array(TW * TH * 4); }
  rnd() { return ((this.s = (this.s * 16807) % 2147483647) - 1) / 2147483646; }
  int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  pick(str) { return HUE[str[Math.floor(this.rnd() * str.length)]]; }
  put(x, y, r, g = 0, b = 0) {
    x = Math.round(x); y = Math.round(y); if (y < 0 || y >= TH) return;
    const i = (y * TW + ((x % TW) + TW) % TW) * 4, d = this.data;
    d[i] = Math.max(0, Math.min(255, r)); d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
  }
  rect(x, y, w, h, r, g = 0, b = 0) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, r, g, b); }
  body(x, y, w, h, sh) { this.rect(x, y, w, h, sh); this.rect(x, y, 1, h, sh + 55); this.rect(x + w - 2, y, 2, h, sh - 45); this.rect(x, y + h - 1, w, 1, sh + 70); }
  windows(x, y, w, h, sh, lit, hues, { gx = 3, gy = 4, ww = 1, wh = 2, rows = false } = {}) {
    for (let wy = y + 3; wy < y + h - 3; wy += gy) {
      const on = this.rnd(), full = rows && on < lit * 2.4;
      for (let wx = x + 2; wx < x + w - 2 - ww; wx += gx) if (full || (!rows && this.rnd() < lit * (on > 0.75 ? 2.2 : 0.7))) this.rect(wx, wy, ww, wh, sh, 90 + this.int(0, 100), this.pick(hues));
    }
  }
  sign(x, y, w, h, hue) { this.rect(x, y, w, h, 20, 80, hue); for (let gy = y + 2; gy < y + h - 4; gy += 6) for (let a = 1; a < w - 1; a++) for (let b = 0; b < 4; b++) if (this.rnd() < 0.6) this.put(x + a, gy + b, 20, 255, hue); }
  texture() {
    const t = new THREE.DataTexture(this.data, TW, TH, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
  }
}

// Each builder draws one block of its district. L = layer, 0 far, 1 middle, 2 near.
const BLOCKS = [
  // Lower Levels: stacked tenements, water tanks, masts, blade signs
  (p, x, w, h, L) => {
    const sh = 90 + p.int(0, 70), tiers = p.int(1, 3); let y = 0, tw = w, tx = x;
    for (let t = 0; t < tiers; t++) {
      const th = Math.floor(h / tiers * (t === tiers - 1 ? 1 : 0.8 + p.rnd() * 0.4)), st = p.int(0, 2);
      p.body(tx, y, tw, th, sh); p.windows(tx, y, tw, th, sh, 0.13 + L * 0.03, 'ooootp', { gy: st === 1 ? 5 : 4, gx: st === 2 ? 5 : 3, ww: st === 2 ? 3 : 1, wh: st === 1 ? 1 : 2 });
      y += th; tx += Math.floor(tw * 0.14); tw = Math.max(4, Math.floor(tw * 0.72));
    }
    const roof = p.rnd();
    if (roof < 0.4) { const mx = tx + (tw >> 1); p.rect(mx, y, 1, p.int(6, 22), sh); p.put(mx, y + 6, sh, 255, HUE.p); }
    else if (roof < 0.65) { p.rect(tx + 1, y, 1, 3, sh); p.rect(tx + 5, y, 1, 3, sh); p.rect(tx, y + 3, 7, 5, sh - 20); p.rect(tx + 2, y + 8, 3, 1, sh); }
    if (h > 40 && p.rnd() < [0.1, 0.5, 0.8][L]) { const hue = p.pick('pptoy'); if (p.rnd() < 0.6) p.sign(x + w - 1, Math.floor(h * (0.3 + p.rnd() * 0.3)), 7, p.int(18, 42), hue); else p.sign(x + 1, Math.floor(h * 0.45), Math.min(w - 2, p.int(16, 30)), p.int(8, 14), hue); }
  },
  // Night Market: pagodas with flared eaves, lantern strings between them
  (p, x, w, h, L) => {
    const sh = 80 + p.int(0, 50), tiers = Math.max(2, Math.round(h / 26)); let y = 0, tw = Math.floor(w * 0.8), tx = x + Math.floor(w * 0.1);
    for (let t = 0; t < tiers; t++) {
      const th = Math.floor(h / tiers);
      p.body(tx, y, tw, th, sh); p.windows(tx, y, tw, th - 4, sh, 0.34, 'ooooyp', { gx: 4, gy: 5, ww: 2, wh: 3 });
      const ey = y + th - 4;
      for (let j = 0; j < 4; j++) p.rect(tx - 4 + j, ey + j, tw + 8 - j * 2, 1, j ? sh - 40 : sh + 80);
      p.put(tx - 5, ey + 1, sh + 60); p.put(tx + tw + 4, ey + 1, sh + 60); p.put(tx - 6, ey + 2, sh + 60); p.put(tx + tw + 5, ey + 2, sh + 60);
      for (const ex of [tx - 4, tx + tw + 2]) p.rect(ex, ey - 4, 2, 3, 30, 255, t % 2 ? HUE.o : HUE.p);
      y += th; const nt = Math.max(6, Math.floor(tw * 0.8)); tx += (tw - nt) >> 1; tw = nt;
    }
    p.rect(tx + (tw >> 1), y, 1, 9, sh + 40); p.rect(tx + (tw >> 1) - 1, y + 3, 3, 1, sh + 40);
    if (L) { const y0 = Math.floor(h * 0.62), span = p.int(22, 44); for (let i = 0; i <= span; i++) { const u = i / span, sy = y0 - Math.sin(u * Math.PI) * 9; p.put(x + w + i - 4, sy, 60); if (i % 5 === 2) p.rect(x + w + i - 5, sy - 3, 3, 3, 30, 255, i % 10 === 2 ? HUE.o : HUE.y); } }
    if (L === 2 && p.rnd() < 0.7) p.sign(x + (w >> 1) - 3, 8, 7, p.int(18, 30), p.pick('poy'));
  },
  // Chrome Row: sail-shaped glass towers, light seams, sky bridges
  (p, x, w, h, L) => {
    const tw = Math.floor(w * 0.72), sh = 120 + p.int(0, 60), lean = p.rnd() < 0.5 ? 1 : 0, seam = Math.floor(tw * (0.3 + p.rnd() * 0.4)), hue = p.pick('ttw');
    h = Math.floor(h * 1.12);
    for (let y = 0; y < h; y++) {
      const u = Math.max(0, (y / h - 0.55) / 0.45), cut = Math.floor((1 - Math.sqrt(Math.max(0, 1 - u * u))) * tw), x0 = lean ? cut : 0, x1 = lean ? tw : tw - cut;
      for (let i = x0; i < x1; i++) { const c = (i - x0) / Math.max(1, x1 - x0); p.put(x + i, y, (y % 9 === 0 ? sh - 45 : sh) + 60 * Math.cos(c * 4.2)); }
      if (seam >= x0 && seam < x1 && y > 6) p.put(x + seam, y, sh, 190, hue);
      if (x1 > x0) p.put(x + (lean ? x0 : x1 - 1), y, 235);
    }
    p.windows(x + 2, 0, tw - 4, Math.floor(h * 0.55), sh, 0.05, 'wt', { gx: 2, gy: 9, ww: 5, wh: 1 });
    if (L && p.rnd() < 0.6) { const y = Math.floor(h * 0.42); p.rect(x + tw - 2, y, w, 4, sh + 30); for (let i = 0; i < w; i += 3) p.put(x + tw + i, y + 2, sh, 220, HUE.w); }
  },
  // Orbital Docks: cranes, rockets on the pad, tanks and sheds
  (p, x, w, h, L) => {
    const sh = 100 + p.int(0, 50), r = p.rnd();
    if (r < 0.36) { // crane
      const mx = x + (w >> 1), arm = Math.floor(w * 0.9), dir = p.rnd() < 0.5 ? 1 : -1;
      for (let y = 0; y < h; y++) { p.put(mx, y, sh); p.put(mx + 4, y, sh); if (y % 5 < 4) p.put(mx + (y % 5), y, sh - 20); }
      for (let i = -9; i < arm; i++) { p.put(mx + 2 + i * dir, h, sh + 30); p.put(mx + 2 + i * dir, h + 4 - Math.floor(Math.max(0, i) / arm * 3), sh); if (i % 4 === 0) p.rect(mx + 2 + i * dir, h, 1, 4, sh); }
      p.rect(mx + 2 - 9 * dir - 3, h - 5, 7, 6, sh - 20); p.rect(mx - 1, h - 6, 7, 5, sh + 40); p.put(mx + 2, h + 6, sh, 255, HUE.p); p.put(mx + 1, h - 4, sh, 255, HUE.y);
      const cx = mx + Math.floor(arm * (0.4 + p.rnd() * 0.45)) * dir, drop = p.int(12, Math.max(13, h >> 1)); p.rect(cx, h - drop, 1, drop, sh - 30); p.body(cx - 5, h - drop - 6, 11, 6, sh + 50); p.put(cx + arm * 0, h - drop - 3, sh, 220, HUE.o);
    } else if (r < 0.56) { // rocket and gantry
      const rw = Math.max(9, Math.floor(w * 0.34)), rh = Math.floor(h * 0.8) + 14, rx = x + 4;
      for (let y = 6; y < rh; y++) { const u = Math.max(0, (y - rh * 0.68) / (rh * 0.32)), hw = Math.max(0.6, rw / 2 * Math.sqrt(Math.max(0, 1 - u * u))); for (let i = -Math.floor(hw); i <= hw; i++) p.put(rx + rw / 2 + i, y, 210 - 90 * (i + hw) / (hw * 2 + 1)); }
      p.rect(rx, Math.floor(rh * 0.5), rw, 2, 60, 200, HUE.o); p.rect(rx + (rw >> 1) - 1, Math.floor(rh * 0.6), 3, 3, 40, 230, HUE.t);
      for (let j = 0; j < 14; j++) { p.rect(rx - 4 + (j >> 2), 4 + j, 4, 1, 150); p.rect(rx + rw - (j >> 2), 4 + j, 4, 1, 90); }
      const gx = rx + rw + 6; for (let y = 0; y < rh + 6; y++) { p.put(gx, y, sh); p.put(gx + 5, y, sh); if (y % 6 < 6) p.put(gx + (y % 6), y, sh - 25); if (y % 18 === 9) { p.rect(rx + rw, y, 7, 1, sh + 20); p.put(gx + 2, y, sh, 255, HUE.y); } } p.put(gx + 2, rh + 7, sh, 255, HUE.p);
      p.rect(rx - 4, 0, rw + 18, 4, sh - 40); for (let i = 0; i < rw + 16; i += 4) p.put(rx - 3 + i, 3, sh, 255, HUE.o);
    } else if (r < 0.72) { // tanks
      for (let q = 0; q < 2; q++) { const R = Math.max(7, Math.floor(w * 0.24)), cx = x + R + 2 + q * (R * 2 + 2), cy = R + 6 + q * 3; p.rect(cx - R + 2, 0, 1, cy, sh - 30); p.rect(cx + R - 3, 0, 1, cy, sh - 30); for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) if (xx * xx + yy * yy <= R * R) p.put(cx + xx, cy + yy, sh + 40 - (xx - yy) * 60 / R); p.rect(cx - R, cy, R * 2 + 1, 1, sh - 30); p.put(cx, cy + R + 1, sh, 255, HUE.p); }
    } else { // sheds
      const hh = Math.floor(h * 0.42) + 10; p.body(x, 0, w, hh, sh); for (let i = 0; i < w; i++) p.rect(x + i, hh, 1, Math.floor(5 * Math.abs(((i / 12) % 1) - 1)), sh - 10);
      for (let i = 4; i < w - 9; i += 12) { p.rect(x + i, 0, 7, Math.min(12, hh - 6), 40, 120, HUE.y); } p.windows(x, 13, w, hh - 13, sh, 0.16, 'owy', { gx: 4, gy: 6, ww: 2, wh: 1 }); if (L) p.sign(x + 3, hh - 9, Math.min(w - 6, 26), 7, p.pick('oyt'));
    }
  },
  // Neon Heights: needle towers edged in light, crowns, signs on everything
  (p, x, w, h, L) => {
    const tw = Math.floor(w * 0.66), sh = 90 + p.int(0, 50), hue = p.pick('pptwy'); h = Math.floor(h * (L ? 1.2 : 0.86));
    p.body(x, 0, tw, h, sh); p.windows(x, 0, tw, h, sh, 0.2, 'pptoy', { gx: 3, gy: 4 });
    p.rect(x, 4, 1, h - 4, sh, 210, hue); p.rect(x + tw - 1, 4, 1, h - 4, sh, 150, hue);
    const cx = x + (tw >> 1), c = p.rnd();
    if (c < 0.35) { const R = Math.max(5, tw >> 1); for (let a = 0; a < 90; a++) p.put(cx + Math.cos(a / 90 * 6.283) * R, h + R + 1 + Math.sin(a / 90 * 6.283) * R, sh, 255, hue); }
    else if (c < 0.7) { for (let i = 0; i < tw; i++) { p.rect(x + i, h, 1, i, sh - 10); p.put(x + i, h + i, sh, 230, hue); } }
    else { p.rect(cx, h, 1, 20, sh + 40); for (let q = 0; q < 3; q++) p.rect(cx - 3 + q, h + 5 + q * 5, 7 - q * 2, 1, sh, 255, hue); }
    if (p.rnd() < [0.35, 0.8, 1][L]) p.sign(x + tw - 2, Math.floor(h * (0.25 + p.rnd() * 0.35)), 8, p.int(22, 50), p.pick('ptyw'));
    if (L && p.rnd() < 0.6) p.sign(x + 2, Math.floor(h * 0.7), tw - 4, 8, p.pick('pty'));
  },
  // OmniCorp Spire: black ziggurats, every window in line
  (p, x, w, h) => {
    const sh = 74 + p.int(0, 30), tiers = p.int(3, 5); let y = 0, tw = w, tx = x;
    for (let t = 0; t < tiers; t++) {
      const th = Math.floor(h / tiers * (0.7 + t * 0.16)); p.body(tx, y, tw, th, sh); p.windows(tx, y, tw, th, sh, 0.13, 'oooy', { gx: 2, gy: 5, ww: 1, wh: 1, rows: true });
      for (let i = 2; i < tw - 2; i += 6) p.rect(tx + i, y, 1, th - 1, sh - 30);
      y += th; const nt = Math.max(4, Math.floor(tw * 0.68)); tx += (tw - nt) >> 1; tw = nt;
    }
    const cx = tx + (tw >> 1); p.rect(cx - 1, y - 12, 2, 12, 20, 255, HUE.p); p.rect(cx, y, 1, 12, sh + 40); p.put(cx, y + 12, sh, 255, HUE.p);
  },
  // The Undercity: shacks stacked on shacks, and mushrooms taller than both
  (p, x, w, h, L) => {
    if (p.rnd() < 0.34) {
      const sw = p.int(2, 4), cx = x + (w >> 1), R = Math.floor(w * 0.52), hh = Math.floor(h * 0.75) + 8, hue = p.pick('ggt');
      for (let y = 0; y < hh; y++) p.rect(cx - (sw >> 1) + Math.round(Math.sin(y * 0.06) * 2), y, sw, 1, 150);
      for (let yy = 0; yy <= R * 0.6; yy++) { const hw = Math.floor(R * Math.sqrt(1 - Math.pow(yy / (R * 0.62), 2) * 0.98)); for (let i = -hw; i <= hw; i++) p.put(cx + i, hh + yy, 170 - (i + yy) * 2, p.rnd() < 0.05 ? 230 : 0, hue); }
      for (let i = -R + 1; i < R; i++) if (i % 2) p.rect(cx + i, hh - 2, 1, 2, 60, 190, hue);
    } else {
      let y = 0; while (y < h * 0.7) { const bw = p.int(Math.floor(w * 0.5), w), bh = p.int(9, 17), bx = x + p.int(0, w - bw), sh = 90 + p.int(0, 60); p.body(bx, y, bw, bh, sh); p.windows(bx, y, bw, bh, sh, 0.3, 'oooyg', { gx: 5, gy: 6, ww: 2, wh: 3 }); if (p.rnd() < 0.5) p.rect(bx - 3, y + bh - 1, bw + 6, 1, sh - 30); y += bh; }
      p.rect(x + p.int(2, w - 3), y, 2, p.int(6, 16), 110); if (L === 2 && p.rnd() < 0.6) p.sign(x + 2, Math.floor(y * 0.4), p.int(12, 20), 8, p.pick('goy'));
    }
  },
  // Zero Station: trusses, pressure modules, solar wings, a dish
  (p, x, w, h, L) => {
    const sh = 150 + p.int(0, 50), r = p.rnd(), cx = x + (w >> 1); h = Math.floor(h * 0.8);
    for (let y = 0; y < h; y++) { p.put(cx - 2, y, sh - 60); p.put(cx + 2, y, sh - 60); if (y % 5 < 5) p.put(cx - 2 + (y % 5), y, sh - 80); }
    if (r < 0.4) { // solar wings
      const ph = Math.min(26, h >> 1), y = h - ph; for (const s of [-1, 1]) for (let i = 4; i < w * 0.62; i++) for (let j = 0; j < ph; j++) { const line = i % 5 === 4 || j % 6 === 0; p.put(cx + s * i, y + j, line ? 170 : 44, line ? 0 : p.rnd() < 0.03 ? 160 : 40, HUE.w); }
      p.rect(cx - 3, y - 2, 7, ph + 6, sh); p.put(cx, h + 5, sh, 255, HUE.p);
    } else if (r < 0.8) { // modules
      let y = 4; while (y < h) { const mh = p.int(9, 14), mw = p.int(Math.floor(w * 0.5), w); for (let j = 0; j < mh; j++) { const e = Math.floor(3.5 * Math.pow(Math.abs(j - mh / 2) / (mh / 2), 3)); p.rect(cx - (mw >> 1) + e, y + j, mw - e * 2, 1, sh + 60 - j * 0 - Math.abs(j - mh * 0.7) * 12); } p.rect(cx - (mw >> 1) + 4, y, 1, mh, sh - 60); for (let i = 7; i < mw - 6; i += 5) if (p.rnd() < 0.6) p.rect(cx - (mw >> 1) + i, y + (mh >> 1), 2, 2, 30, 240, p.pick('wwyt')); y += mh + p.int(1, 5); }
      p.rect(cx, h + 4, 1, 12, sh); p.put(cx, h + 16, sh, 255, HUE.p);
    } else { // dish
      const R = Math.floor(w * 0.42); for (let i = -R; i <= R; i++) { const d = Math.floor((1 - (i / R) * (i / R)) * R * 0.55); p.rect(cx + i, h + R * 0.55 - d, 1, d + 1, sh + 30 - i * 2); } p.rect(cx, h, 1, R + 4, sh); p.put(cx, h + R + 4, sh, 255, HUE.y);
    }
    if (L) { const y = Math.floor(h * 0.3); p.rect(x, y, w + 6, 1, sh - 40); p.rect(x, y + 4, w + 6, 1, sh - 40); for (let i = 0; i < w + 6; i += 4) p.rect(x + i, y, 1, 4, sh - 60); }
  }
];
const LAYERS = [{ seed: 11, h: [60, 190], w: [16, 34] }, { seed: 29, h: [44, 150], w: [22, 46] }, { seed: 73, h: [26, 96], w: [28, 60] }];

export function paintPlace(d) {
  return LAYERS.map((o, L) => {
    const p = new Painter(o.seed + d * 101); let x = 0;
    while (x < TW - o.w[0]) {
      const w = Math.min(TW - x, p.int(o.w[0], o.w[1])), h = Math.floor(o.h[0] + Math.pow(p.rnd(), 1.5) * (o.h[1] - o.h[0]));
      BLOCKS[d](p, x, w, h, L); x += w + (p.rnd() < 0.25 ? p.int(2, 6) : 0) + (d === 7 || d === 3 ? p.int(2, 12) : 0);
    }
    if (d === 3 && L === 0) for (const ex of [86, 372]) for (let y = 0; y < TH; y++) { p.rect(ex, y, 3, 1, 170); if (y % 12 < 2) p.rect(ex, y, 3, 1, 120, 230, HUE.w); }   // space elevators
    if (d === 5 && L === 0) for (const cx of [96, 352]) for (let y = 0; y < 250; y++) { // the Spire itself
      const step = Math.floor(y / 26), hw = Math.max(2, Math.floor(50 * Math.pow(1 - step * 26 / 250, 1.35)) + 2); p.rect(cx - hw, y, hw * 2, 1, y % 26 === 25 ? 150 : 84); p.rect(cx - hw, y, 1, 1, 170); p.rect(cx + hw - 2, y, 2, 1, 40);
      if (y % 5 === 2 && y % 26 < 22) for (let i = -hw + 3; i < hw - 3; i += 2) if ((step * 7 + y) % 3) p.put(cx + i, y, 80, 120, HUE.o); if (y > 30) p.rect(cx - 1, y, 2, 1, 20, y % 26 < 23 ? 230 : 60, HUE.p); }
    if (d === 6 && L < 2) for (const cx of L ? [40, 250, 430] : [120, 300]) for (let y = 0; y < TH; y++) { const hw = Math.floor(9 + 7 * Math.pow(Math.abs(y / TH - 0.4) * 1.6, 2) + Math.sin(y * 0.21) * 1.5); for (let i = -hw; i <= hw; i++) p.put(cx + i, y, 150 - (i + hw) * 5 + ((y * 7 + i * 3) % 5 === 0 ? 14 : 0), (y * 13 + i * 31) % 211 === 0 ? 200 : 0, HUE.g); }
    return p.texture();
  });
}

// ---- Things in the air: lanterns, snow, petals, ash, spores, station dust -------
// One draw call of points, moved entirely by the graphics chip.
export function makeAir(count, spanX, spanY) {
  const pos = [], seed = [];
  for (let i = 0; i < count; i++) { pos.push((Math.random() - 0.5) * spanX, Math.random() * spanY, Math.random() < 0.65 ? 2.6 + Math.random() * 5 : -3 - Math.random() * 3); seed.push(Math.random(), Math.random()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(seed, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: { value: 0 }, uY: { value: 0 }, uSpan: { value: spanY }, uKind: { value: 0 } },
    vertexShader: /* glsl */`attribute vec2 aS; uniform float uT,uY,uSpan,uKind; varying vec4 vC; varying float vK;
      void main(){ vec3 p=position; float k=uKind, s=aS.x, q=aS.y, size=1., vy=0., vx=0., keep=1.; vec3 c=vec3(1.); float solid=0.;
      if(k<1.5){ vy=.55+s*.5; vx=.12; p.x+=sin(uT*.5+q*40.)*.35; size=s>.6?7.:5.; keep=.26; c=mix(vec3(1.,.42,.1),vec3(1.,.66,.2),q); solid=1.; }
      else if(k<2.5){ vy=-.9-s*1.1; vx=-.25; p.x+=sin(uT*(.6+q)+s*50.)*.5; size=q>.72?2.:1.; c=vec3(.78,.93,1.)*(.45+.5*s); solid=.6; }
      else if(k<3.5){ vy=-.8-s*.7; vx=-.9-q*.5; p.x+=sin(uT*(1.+q)+s*50.)*.6; size=q>.4?3.:2.; keep=.6; c=mix(vec3(1.,.42,.66),vec3(1.,.74,.84),s)*(.6+.4*sin(uT*3.+q*30.)); solid=.8; }
      else if(k<4.5){ vy=-.5-s*.9; vx=.45; p.x+=sin(uT*.8+q*40.)*.4; size=q>.8?2.:1.; bool hot=s>.7; c=hot?vec3(1.,.36,.1)*(.7+.5*sin(uT*5.+q*60.)):vec3(.34,.29,.31); solid=hot?0.:.7; }
      else if(k<5.5){ vy=.22+s*.35; p.x+=sin(uT*(.3+q*.4)+s*50.)*1.; size=q>.75?3.:q>.4?2.:1.; keep=.75; c=mix(vec3(.3,1.,.5),vec3(.4,1.,.85),q)*(.25+.75*max(0.,sin(uT*(.6+s)+q*40.))); }
      else { vx=-.5-s*1.6; vy=.05; size=q>.85?2.:1.; keep=.7; c=mix(vec3(.6,.7,1.),vec3(1.,.85,.55),step(.7,q))*(.3+.6*s); }
      p.y=mod(p.y+uT*vy-uY,uSpan)+uY; p.x=mod(p.x+uT*vx+17.,34.)-17.;
      vC=vec4(c,solid); vK=size; gl_PointSize=size; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(fract(s*7.3+q*3.1)>keep) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: /* glsl */`precision highp float; varying vec4 vC; varying float vK; uniform float uKind;
      void main(){ vec3 c=vC.rgb; float a=vC.a; vec2 q=floor(gl_PointCoord*vK);
      if(uKind<1.5){ float w=floor(vK*.5); if(abs(q.x-w)>w-1.+step(1.,q.y)*step(q.y,vK-2.)) discard; float core=1.-abs(q.x-w)/(w+1.); c*=.55+1.5*core*(.4+.6*q.y/vK); if(q.y<.5) c=vec3(.25,.05,.03); }
      else if(uKind>2.5&&uKind<3.5&&vK>2.5&&(q.x+q.y<.5||q.x+q.y>3.5)) discard;
      gl_FragColor=vec4(c,a); }`
  });
  const m = new THREE.Points(g, mat); m.frustumCulled = false; return m;
}

// ---- Street level -----------------------------------------------------------
const S = { ink: '#14122a', dark: '#292a44', steel: '#4a4c70', light: '#8f95b8', pale: '#ccd0e4', red: '#ff3b5c', mint: '#5de0b8', gold: '#e8a93a', cream: '#ffe6b0' };
// Where the neighbours stand: x, height, width. Phones see only the inner edge.
const LOTS = [[-9.6, 8.6, 4.6], [-14.8, 12.2, 4.8], [-20, 7.5, 5], [9.8, 6.6, 4.6], [15, 10.4, 5], [20.6, 13.5, 5]];
const lamps = (k, post, glow, tall = 2.9) => { for (const x of [-5.6, 6.6, -14, 15]) k.box(x, 0, 2.5, 0.12, tall, 0.12, post).box(x + 0.35, tall - 0.06, 2.5, 0.8, 0.09, 0.14, post).box(x + 0.6, tall - 0.14, 2.5, 0.36, 0.09, 0.2, glow, { e: 2.6 }).box(x, 0, 2.5, 0.26, 0.26, 0.26, S.dark); };
const bollards = (k, c, top) => { for (const x of [-4.9, 5.2, 9, -10]) k.cyl(x, 0.2, 2.62, 0.11, 0.4, 'y', c, { seg: 8 }).box(x, 0.36, 2.62, 0.24, 0.07, 0.24, top, { e: 0.8 }); };
const vending = (k, a, b, ga, gb) => k.box(5.95, 0, 2.05, 0.62, 1.3, 0.5, a).box(5.88, 0.5, 2.31, 0.4, 0.66, 0.03, ga, { e: 1.2, p: P.SCREEN }).box(6.6, 0, 1.95, 0.6, 1.24, 0.5, b).box(6.55, 0.5, 2.21, 0.38, 0.6, 0.03, gb, { e: 1.1, p: P.SCREEN });
function stall(k, x, body, roof, name, col) {
  k.box(x, 0.2, 1.3, 1.8, 0.75, 0.9, body, { p: P.PANEL }).box(x, 0.95, 1.4, 2.0, 0.08, 1.1, '#d8a24a').box(x, 1.95, 1.4, 2.3, 0.14, 1.4, roof, { p: P.SHUTTER });
  for (const s of [-1, 1]) k.box(x + s * 0.9, 0.95, 1.9, 0.07, 1.05, 0.07, '#6a4a3a').cyl(x + s * 0.75, 1.7, 2.1, 0.15, 0.26, 'y', '#ff7a4a', { e: 1.5, seg: 8 });
  k.text(name, x - 1.1, 2.66, 1.9, 1 / 9, col, { e: 1.6, depth: 0.06 }).box(x - 0.3, 1.03, 1.5, 0.36, 0.24, 0.3, S.light).box(x + 0.35, 1.03, 1.5, 0.3, 0.16, 0.3, S.cream);
}
const STREETS = [
  k => { // tenements
    lamps(k, S.steel, '#ffd08a'); bollards(k, S.gold, S.red); vending(k, '#2f6a8a', '#a83a5a', '#8ff0ff', '#ffc0d8'); stall(k, -7.4, '#a8443a', '#c8384e', 'RAMEN', '#ffd24a');
    LOTS.forEach(([x, h, w], i) => {
      k.box(x, 0, -3.4, w, h, 2.6, ['#4a4070', '#3c3a66', '#54406a'][i % 3], { p: P.WINDOWS }).box(x, h, -3.4, w + 0.3, 0.25, 2.9, '#2e2a50').box(x - w * 0.2, h + 0.25, -3.6, 1.1, 0.8, 1, '#3a3560', { p: P.PANEL }).box(x + w * 0.3, h + 0.25, -3, 0.07, 1.6, 0.07, S.steel).box(x + w * 0.3, h + 1.85, -3, 0.14, 0.14, 0.14, S.red, { e: 2, p: P.FLICKER });
      k.box(x, 1.5, -1.95, w * 0.8, 0.14, 0.5, x < 0 ? S.red : S.mint, { e: 0.8 });
    });
    k.text('HOTEL', -8.6, 7.6, -1.9, 0.14, '#ffb84a', { e: 1.5, vertical: true }).text('BAR', 8.4, 5.6, -1.95, 0.17, '#ff4f8a', { e: 1.6 }).text('24H', 13.8, 8.4, -1.95, 0.2, '#35e8d0', { e: 1.4 });
  },
  k => { // market: pagoda fronts, lantern strings, stalls shoulder to shoulder
    lamps(k, '#6a3030', '#ff9a4a', 2.6); stall(k, -7.4, '#3f6a5a', '#e07a2e', 'DUMPLING', '#ffd24a'); stall(k, -11, '#7a3a5a', '#c8384e', 'TEA', '#8dff9a'); stall(k, 8.2, '#a8443a', '#d8a24a', 'SQUID', '#ff8ac0'); stall(k, 12, '#3f4a7a', '#c8384e', 'LUCK', '#ffd24a');
    LOTS.forEach(([x, h, w], i) => {
      const n = 2 + i % 2, th = h * 0.62 / n;
      for (let t = 0; t < n; t++) { const tw = w * (1 - t * 0.16), y = t * th; k.box(x, y, -3.4, tw, th, 2.6 - t * 0.3, ['#5a2c3c', '#4a2a44', '#6a3a34'][i % 3], { p: P.WINDOWS }).box(x, y + th - 0.3, -3.2, tw + 1.1, 0.16, 3.2, '#8a3a34').box(x, y + th - 0.14, -3.2, tw + 0.7, 0.16, 2.9, '#a8443a').box(x, y + th + 0.02, -3.2, tw + 0.2, 0.14, 2.6, '#c25a3a'); for (const s of [-1, 1]) k.box(x + s * (tw / 2 + 0.55), y + th - 0.2, -1.7, 0.2, 0.26, 0.2, '#e8a93a').cyl(x + s * (tw / 2 + 0.35), y + th - 0.5, -1.7, 0.16, 0.3, 'y', t % 2 ? '#ffb84a' : '#ff5a3a', { e: 1.8, seg: 8 }); }
    });
    for (const [a, b, y] of [[-14, -5.3, 4.4], [-13, -5.3, 6.2], [6.6, 15, 4.2], [6.6, 14, 6]]) for (let i = 0; i <= 14; i++) { const u = i / 14, x = a + (b - a) * u, yy = y - Math.sin(u * Math.PI) * 0.8; k.box(x, yy, 0.4, Math.abs(b - a) / 14, 0.04, 0.04, S.ink); if (i % 2) k.box(x, yy - 0.34, 0.4, 0.26, 0.32, 0.26, i % 4 === 1 ? '#ff6a3a' : '#ffc04a', { e: 1.7 }); }
    k.box(5.95, 0, 2.05, 0.7, 0.8, 0.6, '#6a4a3a', { p: P.PANEL }); for (let i = 0; i < 5; i++) k.box(5.75 + (i % 3) * 0.2, 0.8 + (i > 2 ? 0.16 : 0), 2.05 + (i % 2) * 0.14, 0.18, 0.16, 0.18, i % 2 ? '#ff8a3a' : '#ffc04a', { e: 0.35 });
  },
  k => { // chrome: glass slabs, light columns, trimmed trees
    lamps(k, S.pale, '#d8fbff', 3.4);
    LOTS.forEach(([x, h, w], i) => {
      const hh = h * 1.15, c = ['#5f8aa8', '#4a7694', '#7aa4bc'][i % 3]; k.box(x, 0, -3.4, w * 0.86, hh, 2.4, c, { p: P.SHUTTER }).box(x - w * 0.43, 0, -2.2, 0.12, hh + 0.4, 0.12, '#bfe6f4', { e: 0.9 }).box(x + w * 0.2, 0.6, -2.18, 0.1, hh - 1, 0.05, '#5de0e8', { e: 1.5 }).box(x, 0, -2.1, w * 0.86, 1.5, 0.2, '#12304a').box(x, 0.3, -1.98, w * 0.7, 0.9, 0.04, '#bdf4ff', { e: 0.7 }).box(x, hh, -3.4, w * 0.6, 0.5, 1.6, '#cfe8f4');
    });
    for (const x of [-6.1, -7.9, 6.3, 8.4, 11.5, -12]) k.box(x, 0, 1.9, 0.9, 0.35, 0.9, '#cfe0ea', { p: P.TILE }).box(x, 0.35, 1.9, 0.12, 0.7, 0.12, '#6a7a8a').cyl(x, 1.35, 1.9, 0.44, 0.7, 'y', '#5fd0b0', { seg: 8, r2: 0.3 }).cyl(x, 1.8, 1.9, 0.3, 0.3, 'y', '#8ff0d0', { seg: 8, r2: 0.12 });
    k.text('LUX', -8.8, 6.6, -2.0, 0.17, '#e4faff', { e: 1.5, vertical: true }).text('AURA', 8.0, 5.4, -2.0, 0.13, '#5de0e8', { e: 1.7 }).text('NOIR', 13.4, 9.2, -2.0, 0.2, '#e4faff', { e: 1.4 });
  },
  k => { // docks: containers, gantry legs, a rocket on the pad
    lamps(k, S.gold, '#e8f0ff', 3.6); bollards(k, S.gold, '#ffd24a');
    const box = ['#c8583a', '#3f6aa8', '#d8a24a', '#3f8a7a', '#8a94b8']; let q = 0;
    const stack = (x, z, n) => { for (let i = 0; i < n; i++) { k.box(x + (i % 2) * 0.12, i * 0.92, z, 2.3, 0.9, 1, box[q++ % 5], { p: P.SHUTTER }).box(x + (i % 2) * 0.12 + 0.7, i * 0.92 + 0.3, z + 0.51, 0.5, 0.24, 0.03, S.cream); } };
    stack(-6.7, 0.9, 2); stack(-6.6, -1.4, 5); stack(-9.2, -1.2, 4); stack(-11.8, 0.6, 3); stack(-14.4, -1, 6); stack(7.7, 0.4, 2); stack(8, -1.8, 4); stack(20, -1, 5);
    for (const s of [-1, 1]) k.box(-18 + s * 2.2, 0, -2.6, 0.4, 11, 0.4, '#e8a93a', { p: P.HAZARD }); k.box(-16, 11, -2.6, 13, 0.5, 0.6, '#d8a24a', { p: P.PANEL }).box(-11.5, 6.5, -2.6, 0.06, 4.5, 0.06, S.steel).box(-11.5, 5.6, -2.6, 2, 0.9, 1, '#c8583a', { p: P.SHUTTER });
    k.box(14, 0, -2.6, 4.4, 0.6, 3, S.dark, { p: P.HAZARD }).cyl(14, 5, -2.8, 1.1, 7.6, 'y', '#e4e8f8', { seg: 14 }).cyl(14, 9.8, -2.8, 1.1, 2.2, 'y', '#c8583a', { seg: 14, r2: 0.12 }).cyl(14, 5.6, -2.8, 1.13, 0.4, 'y', '#c8583a', { seg: 14 }).box(14, 7.2, -1.68, 0.5, 0.5, 0.05, '#8fe0ff', { e: 1.6 }).box(12.7, 1, -2.6, 0.7, 2, 0.2, '#c8583a').box(15.3, 1, -2.6, 0.7, 2, 0.2, '#c8583a').cyl(14, 0.95, -2.8, 0.7, 0.6, 'y', '#ffb45a', { e: 1.6, seg: 12 });
    k.box(17, 0, -2.8, 0.9, 10.6, 0.9, '#c84a3a', { p: P.GRATE }); for (const y of [3, 6, 9]) k.box(16, y, -2.8, 1.6, 0.14, 0.5, S.light).box(17, y + 0.4, -2.3, 0.2, 0.2, 0.1, '#ffd24a', { e: 2 });
    k.text('BAY', -8.6, 4.9, -0.6, 0.13, '#ffd24a', { e: 1.4 }).text('7', -6.7, 4.4, -0.8, 0.3, '#ffe6b0', { e: 1.1 });
  },
  k => { // heights: panels of light top to bottom, palms, a staircase of signs
    lamps(k, '#3a2458', '#ff8ac8', 3.1); vending(k, '#6a2f8a', '#2f6a8a', '#ff9ae0', '#8ff0ff');
    LOTS.forEach(([x, h, w], i) => {
      const hh = h * 1.35, c = ['#ff4a9c', '#5de0ff', '#ffd24a', '#b06aff'][i % 4]; k.box(x, 0, -3.4, w * 0.8, hh, 2.4, ['#4a2468', '#3a2060', '#5a2a6a'][i % 3], { p: P.WINDOWS }).box(x - w * 0.4, 0, -2.18, 0.1, hh, 0.06, c, { e: 1.7 }).box(x + w * 0.4, 0, -2.18, 0.1, hh, 0.06, c, { e: 1.7 }).box(x, hh, -3.4, w * 0.84, 0.14, 2.5, c, { e: 1.5 });
      k.box(x + 0.3, hh * 0.45, -2.1, w * 0.5, 2.6, 0.12, c, { e: 0.9, p: P.SCREEN }).box(x, 1.7, -1.9, w * 0.8, 0.16, 0.7, c, { e: 1.3 }).box(x, 0.1, -2.12, w * 0.6, 1.3, 0.05, '#ffd8f0', { e: 0.8, p: P.SCREEN });
    });
    for (const x of [-6.2, -8.1, 7.8, 11.8, -12.6]) { for (let i = 0; i < 7; i++) k.box(x + Math.sin(i * 0.4) * 0.12, i * 0.42, 1.9, 0.16 - i * 0.008, 0.44, 0.16, i % 2 ? '#8a5a6a' : '#74485c'); for (let a = 0; a < 6; a++) for (let q = 1; q < 5; q++) { const an = a / 6 * 6.283 + 0.4; k.box(x + 0.1 + Math.cos(an) * q * 0.24, 3.05 - q * q * 0.05, 1.9 + Math.sin(an) * q * 0.2, 0.26, 0.09, 0.14, q > 2 ? '#ff7ac0' : '#3fae8a', q > 2 ? { e: 0.5 } : {}); } }
    k.text('CLUB', -8.7, 9.6, -1.9, 0.17, '#ff4a9c', { e: 1.8, vertical: true }).text('KARAOKE', 7.8, 7.4, -1.95, 1 / 9, '#ffd24a', { e: 1.7 }).text('LIVE', 13.6, 12, -1.95, 0.22, '#5de0ff', { e: 1.7 });
  },
  k => { // spire: black monoliths, barriers, a colossus
    lamps(k, '#1c1418', '#ff5a3a', 3.8);
    LOTS.forEach(([x, h, w], i) => {
      const hh = h * 1.25; for (let t = 0; t < 3; t++) k.box(x, t * hh / 3, -3.4 - t * 0.2, w * (1 - t * 0.2), hh / 3, 2.8 - t * 0.4, ['#3a2a32', '#32242c', '#44303a'][i % 3], { p: P.PANEL }).box(x, (t + 1) * hh / 3 - 0.1, -3.4 - t * 0.2, w * (1 - t * 0.2) + 0.1, 0.12, 2.9 - t * 0.4, '#7a5a4a');
      k.box(x, 0.4, -1.92, 0.24, hh / 3 - 0.8, 0.08, '#ff3b2c', { e: 1.9 }).box(x, hh / 3, -2.1, 0.18, hh / 3 - 0.4, 0.1, '#ff3b2c', { e: 1.7 }).box(x, hh * 0.67, -2.3, 0.14, hh / 3 - 0.3, 0.1, '#ff3b2c', { e: 1.5 });
    });
    for (const x of [-6.0, -8.2, 6.1, 8.6, 11, -11]) k.box(x, 0, 2.0, 1.5, 0.75, 0.35, '#5a4a50', { p: P.PANEL }).box(x, 0.75, 2.0, 1.5, 0.08, 0.4, '#ff5a3a', { e: 1 }).box(x, 0.24, 2.19, 0.9, 0.2, 0.03, S.gold, { p: P.HAZARD });
    const g = '#c89a4a'; k.box(-12.2, 0, 0.2, 1.6, 0.9, 1.2, '#2c2028', { p: P.PANEL }).box(-12.5, 0.9, 0.2, 0.4, 1.4, 0.4, g).box(-11.9, 0.9, 0.2, 0.4, 1.4, 0.4, g).box(-12.2, 2.3, 0.2, 1.1, 1.5, 0.6, g).box(-12.2, 3.8, 0.2, 0.5, 0.6, 0.5, g).box(-11.4, 3.4, 0.3, 0.3, 1.7, 0.3, g).box(-11.4, 5.1, 0.3, 0.5, 0.5, 0.5, '#ff5a3a', { e: 2 });
    k.text('OMNI', -8.7, 6.8, -1.7, 0.17, '#ffd08a', { e: 1.5, vertical: true }).text('COMPLY', 7.9, 3.8, -1.85, 0.1, '#ff5a3a', { e: 1.7 }).text('OBEY', 13.6, 8.6, -1.9, 0.2, '#ff5a3a', { e: 1.5 });
  },
  k => { // undercity: rock, pipes, shacks and lit mushrooms
    lamps(k, '#4a5a4a', '#b8ff8a', 2.2);
    LOTS.forEach(([x, h, w], i) => {
      if (i % 3 === 1) { for (let t = 0; t < 9; t++) k.box(x + Math.sin(t * 2.1) * 0.3, t * 1.9, -3.6, w * (0.62 + 0.12 * Math.abs(t - 4)), 1.95, 2.6, t % 2 ? '#2f4a40' : '#3a5648', { p: P.PANEL }); return; }
      let y = 0; for (let t = 0; t < 4 + i % 2; t++) { const bw = w * (0.66 + ((t * 3 + i) % 4) * 0.1), dx = (((t * 5 + i) % 3) - 1) * 0.35; k.box(x + dx, y, -3.3, bw, 1.5, 2.3, ['#6a5a3c', '#3f6a5a', '#7a4a3a', '#4a5a6a'][(t + i) % 4], { p: t % 2 ? P.SHUTTER : P.PANEL }).box(x + dx - bw * 0.22, y + 0.5, -2.13, 0.55, 0.55, 0.05, '#ffc86a', { e: 1.3 }).box(x + dx, y + 1.45, -3.1, bw + 0.5, 0.1, 2.8, '#2c3a34'); y += 1.55; }
    });
    const shroom = (x, z, h, r, c) => { k.cyl(x, h / 2, z, r * 0.22, h, 'y', '#c8d8b0', { seg: 8, r2: r * 0.15 }).cyl(x, h + r * 0.2, z, r, r * 0.45, 'y', c, { e: 0.8, seg: 12, r2: r * 0.45 }).cyl(x, h - 0.03, z, r * 0.8, 0.06, 'y', '#eaffb8', { e: 1.8, seg: 12 }); };
    shroom(-6.2, 1.6, 1.7, 0.75, '#3fd08a'); shroom(-7.4, 0.6, 3.1, 1.2, '#4fb8c8'); shroom(-5.5, 2.2, 0.8, 0.4, '#8dff9a'); shroom(6.3, 1.9, 1.3, 0.55, '#4fb8c8'); shroom(8.2, 0.4, 3.6, 1.4, '#3fd08a'); shroom(-12, 0.8, 4.6, 1.7, '#3fd08a'); shroom(12.4, 0.8, 2.4, 1, '#8a7cff');
    k.cyl(-11, 5.4, -1.2, 0.5, 12, 'x', '#6a4a3a', { seg: 10, p: P.PANEL }).cyl(13, 4.2, -1.4, 0.5, 14, 'x', '#6a4a3a', { seg: 10, p: P.PANEL }); for (const x of [-15, -11, -7, 9, 13, 17]) k.cyl(x, x < 0 ? 5.4 : 4.2, x < 0 ? -1.2 : -1.4, 0.62, 0.3, 'x', '#8a6a4a', { seg: 10 });
    k.text('DEPTH', -8.8, 6.4, -1.9, 0.13, '#8dff9a', { e: 1.5, vertical: true }).text('NO EXIT', 8.2, 3.3, -1.9, 1 / 9, '#ffb84a', { e: 1.4 });
  },
  k => { // station: modules, solar wings, a dish
    lamps(k, S.pale, '#dfe8ff', 2.8); bollards(k, S.pale, '#5de0ff');
    LOTS.forEach(([x, h, w], i) => {
      const n = Math.floor(h / 2.1); for (let t = 0; t < n; t++) k.cyl(x, 1 + t * 2.1, -3.4, 0.95, w * (t % 2 ? 0.72 : 0.92), 'x', t % 2 ? '#646c92' : '#868eb2', { seg: 12, p: P.PANEL }).box(x - w * 0.2, 0.85 + t * 2.1, -2.43, 0.6, 0.3, 0.04, '#ffe0a0', { e: 1.5 }).box(x + w * 0.2, 0.85 + t * 2.1, -2.43, 0.6, 0.3, 0.04, '#8fd8ff', { e: 1.4 }).cyl(x, 1 + t * 2.1, -3.4, 1.02, 0.14, 'x', S.gold, { seg: 12 });
      k.box(x, 0, -3.6, 0.5, h + 2.4, 0.5, S.steel, { p: P.GRATE }); if (i % 2) for (const s of [-1, 1]) k.box(x + s * 1.7, h + 0.6, -3.3, 2.6, 1.7, 0.08, '#2a3a8a', { p: P.GRATE }).box(x + s * 1.7, h + 0.5, -3.26, 2.7, 0.08, 0.1, S.pale); else k.cyl(x, h + 2.2, -3.2, 0.3, 0.6, 'z', S.pale, { seg: 14, r2: 1.3 }).box(x, h + 2.1, -2.6, 0.1, 0.1, 0.7, S.red, { e: 1.6 });
    });
    for (const x of [-6.2, 6.4, 9, -9]) k.box(x, 0, 1.8, 1.1, 0.9, 0.8, '#7a82a6', { p: P.PANEL }).box(x, 0.5, 2.21, 0.7, 0.2, 0.03, '#5de0ff', { e: 1.3 }).box(x + 0.3, 0.9, 1.8, 0.1, 0.7, 0.1, S.steel).box(x + 0.3, 1.6, 1.8, 0.16, 0.12, 0.16, S.red, { e: 2, p: P.FLICKER });
    k.text('DOCK', -8.7, 7.4, -2.2, 0.15, '#ffcf7a', { e: 1.5, vertical: true }).text('ZERO', 8.0, 7.4, -2.2, 0.13, '#ffcf7a', { e: 1.6 });
  }
];
export function buildStreet(k, d = 0) { STREETS[d % STREETS.length](k); }
