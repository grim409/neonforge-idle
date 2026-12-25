// ============================================================================
// NEONFORGE — Models. Every object in the game is built here from boxes and
// cylinders; no image or mesh files are loaded.
// ============================================================================
import { Kit, P, TOWER } from './pixelkit.js';

const { W, D, H, GH } = TOWER;
export const SLAB = 0.42;                     // floor thickness, tall enough for a label
export const SLOTS = [0, 1.75, -1.75, 3.4, -3.4]; // machine positions, in unlock order
export const UNIT_LEVELS = [1, 10, 25, 50, 100];

const C = {
  ink: '#14122a', dark: '#292a44', steel: '#4a4c70', light: '#8f95b8', pale: '#ccd0e4',
  warm: '#ffb45a', red: '#ff3b5c', mint: '#5de0b8', rust: '#8a4a3a', cream: '#ffe6b0', hazard: '#e8a93a'
};

// ---- Machines ---------------------------------------------------------------
// stat = fixed body, move = animated part, pose(t, i) = where the part is now.
export const MACHINE_MODELS = {
  scrap_bot: {
    stat(k, a) {
      k.box(0, 0, 0, 1.45, 0.3, 1.2, C.dark, { p: P.HAZARD }).box(0, 0.3, 0, 1.3, 0.12, 1.05, C.steel);
      k.box(-0.38, 0.42, -0.25, 0.56, 0.7, 0.5, C.rust, { p: P.PANEL }).box(-0.38, 1.12, -0.25, 0.72, 0.12, 0.62, C.steel);
      k.box(-0.52, 1.2, -0.3, 0.2, 0.16, 0.2, C.light).box(-0.3, 1.2, -0.2, 0.24, 0.24, 0.2, a).box(-0.36, 1.36, -0.32, 0.18, 0.14, 0.2, C.rust);
      k.box(0.36, 0.42, -0.1, 0.4, 0.16, 0.4, C.light).box(-0.38, 0.62, 0.02, 0.3, 0.2, 0.04, a, { e: 1.1, p: P.SCREEN });
    },
    move(k, a) {
      k.box(0, 0, 0, 0.2, 0.62, 0.2, C.hazard).box(0, 0.55, 0, 0.26, 0.26, 0.26, C.steel).box(0.24, 0.62, 0, 0.5, 0.16, 0.16, C.hazard);
      k.box(0.5, 0.42, 0, 0.14, 0.24, 0.24, C.pale).box(0.42, 0.28, 0, 0.06, 0.16, 0.2, C.light).box(0.58, 0.28, 0, 0.06, 0.16, 0.2, C.light).box(0, 0.62, 0.14, 0.1, 0.1, 0.04, a, { e: 1.6 });
    },
    pose: (t, i) => ({ x: 0.36, y: 0.56, z: -0.1, ry: Math.sin(t * 1.7 + i) * 1.25 - 0.6, rz: Math.max(0, Math.sin(t * 3.4 + i * 2)) * -0.22 })
  },
  wafer_etcher: {
    stat(k, a) {
      k.box(0, 0, 0, 1.4, 0.55, 1.1, C.pale, { p: P.PANEL }).box(0, 0.55, 0, 1.3, 0.06, 1, C.ink);
      k.cyl(0, 0.66, 0.05, 0.44, 0.08, 'y', '#9fd8c8', { seg: 12 }).cyl(0, 0.71, 0.05, 0.34, 0.03, 'y', a, { e: 0.9, seg: 12 });
      for (const x of [-0.62, 0.62]) k.box(x, 0.6, -0.42, 0.12, 1, 0.12, C.steel).box(x, 0.6, 0.42, 0.08, 1, 0.08, C.steel);
      k.box(0, 1.56, 0, 1.4, 0.2, 1.1, C.pale, { p: P.PANEL }).box(0, 1.76, -0.1, 0.5, 0.14, 0.5, C.steel);
      k.box(0, 0.62, -0.5, 1.2, 0.92, 0.04, a, { e: 0.28 }).box(-0.42, 0.2, 0.57, 0.3, 0.16, 0.03, a, { e: 1.3, p: P.SCREEN }).box(0.4, 0.22, 0.57, 0.08, 0.08, 0.03, C.red, { e: 1.4 });
    },
    move(k) { k.box(0, 0.62, 0, 0.26, 0.2, 0.3, C.dark).box(0, 0.5, 0, 0.12, 0.14, 0.12, C.light).box(0, -0.12, 0, 0.045, 0.64, 0.045, '#8dffcf', { e: 2.4 }); },
    pose: (t, i) => ({ x: Math.sin(t * 2.1 + i) * 0.36, y: 0.82, z: 0.05 + Math.cos(t * 3.3 + i) * 0.16 })
  },
  optic_spinner: {
    stat(k, a) {
      k.box(0, 0, 0, 1.4, 0.36, 1.1, C.dark, { p: P.PANEL }).box(0, 0.36, -0.28, 0.24, 0.92, 0.2, C.steel).box(0, 0.36, 0.3, 0.3, 0.16, 0.3, C.light);
      k.box(-0.56, 0.36, -0.1, 0.24, 0.5, 0.4, C.steel).cyl(-0.56, 1.0, -0.1, 0.16, 0.3, 'y', a, { e: 0.7 }).box(0.56, 0.36, -0.1, 0.24, 0.5, 0.4, C.steel).cyl(0.56, 1.0, -0.1, 0.16, 0.3, 'y', '#6fd0ff', { e: 0.7 });
      k.box(0, 0.1, 0.56, 0.9, 0.08, 0.03, a, { e: 1.2 });
    },
    move(k, a) {
      k.ring(0, 0, 0, 0.62, 0.13, 'z', C.pale, { seg: 16 }).ring(0, 0, 0.04, 0.44, 0.07, 'z', a, { e: 1.5, seg: 14 });
      k.box(0, -0.58, 0, 0.09, 1.16, 0.09, C.light).box(0, -0.045, 0, 1.16, 0.09, 0.09, C.light).cyl(0, 0, 0.08, 0.13, 0.12, 'z', C.hazard);
    },
    pose: (t, i) => ({ y: 1.2, z: 0, rz: -t * 3.2 - i })
  },
  deck_stamper: {
    stat(k, a) {
      k.box(0, 0, 0, 1.45, 0.4, 1.15, C.hazard, { p: P.HAZARD }).box(0, 0.4, 0, 1.1, 0.14, 0.9, C.steel);
      for (const x of [-0.58, 0.58]) k.box(x, 0.4, -0.1, 0.2, 1.4, 0.46, '#a86a30', { p: P.PANEL });
      k.box(0, 1.66, -0.1, 1.45, 0.34, 0.62, '#c2813a', { p: P.PANEL }).box(0, 1.76, 0.22, 0.7, 0.12, 0.03, a, { e: 1.3 });
      k.box(0, 0.54, 0.05, 0.5, 0.05, 0.4, '#ffdca0', { e: 0.8 }).cyl(-0.3, 2.06, -0.1, 0.1, 0.16, 'y', C.steel).cyl(0.3, 2.06, -0.1, 0.1, 0.16, 'y', C.steel);
    },
    move(k) { k.box(0, 0.24, 0, 0.26, 0.62, 0.26, C.pale).box(0, 0, 0, 0.82, 0.26, 0.66, C.steel, { p: P.PANEL }).box(0, -0.05, 0, 0.6, 0.06, 0.5, C.warm, { e: 1.1 }); },
    pose: (t, i) => { const c = (t * 0.85 + i * 0.31) % 1; return { y: c < 0.12 ? 1.18 - c / 0.12 * 0.52 : c < 0.3 ? 0.66 : 0.66 + (c - 0.3) / 0.7 * 0.52, z: 0 }; }
  },
  synapse_loom: {
    stat(k, a) {
      k.box(0, 0, 0, 1.45, 0.3, 1.1, '#3a2f5e', { p: P.PANEL });
      for (const x of [-0.62, 0.62]) k.box(x, 0.3, 0, 0.14, 1.6, 0.3, C.steel);
      k.box(0, 1.84, 0, 1.45, 0.14, 0.4, C.steel).box(0, 0.32, 0, 1.2, 0.1, 0.3, C.steel);
      for (let i = 0; i < 7; i++) k.box(-0.48 + i * 0.16, 0.42, 0, 0.035, 1.42, 0.035, i % 2 ? a : '#ff7fc8', { e: 1.0 });
      k.cyl(0, 2.02, 0, 0.2, 0.22, 'y', '#d59cff', { e: 0.75 }).box(-0.42, 0.08, 0.56, 0.3, 0.12, 0.03, '#ff7fc8', { e: 1.3 }).box(0.3, 0.08, 0.56, 0.42, 0.12, 0.03, a, { e: 1, p: P.SCREEN });
    },
    move(k) { k.box(0, 0, 0.1, 1.12, 0.09, 0.14, C.pale).box(0, -0.03, 0.18, 0.24, 0.15, 0.1, '#ffd0f0', { e: 1.8 }); },
    pose: (t, i) => ({ y: 1.12 + Math.sin(t * 2.6 + i) * 0.5, z: 0 })
  },
  drone_foundry: {
    stat(k, a) {
      k.box(0, 0, 0, 1.45, 0.24, 1.2, C.dark, { p: P.HAZARD }).cyl(0, 0.3, 0.05, 0.52, 0.12, 'y', C.steel, { seg: 12 }).cyl(0, 0.38, 0.05, 0.36, 0.04, 'y', a, { e: 1, seg: 12 });
      k.box(-0.58, 0.24, -0.4, 0.16, 1.5, 0.16, C.steel).box(0.58, 0.24, -0.4, 0.16, 1.5, 0.16, C.steel).box(0, 1.7, -0.4, 1.32, 0.14, 0.2, C.light);
      k.box(0, 0.6, -0.46, 0.9, 0.8, 0.05, '#1a3558').box(0, 0.66, -0.42, 0.78, 0.66, 0.03, a, { e: 0.8, p: P.SCREEN });
    },
    move(k, a) {
      k.box(0, 0, 0, 0.46, 0.2, 0.34, C.pale).box(0, 0.06, 0.17, 0.22, 0.09, 0.04, '#7fe0ff', { e: 2 }).box(0, 0.2, 0, 0.2, 0.08, 0.2, a);
      for (const [x, z] of [[-0.42, 0.16], [0.42, 0.16], [-0.42, -0.16], [0.42, -0.16]]) k.box(x * 0.7, 0.08, z, 0.3, 0.06, 0.06, C.steel).box(x, 0.18, z, 0.34, 0.03, 0.08, C.light).cyl(x, 0.12, z, 0.05, 0.12, 'y', C.dark, { seg: 6 });
    },
    pose: (t, i) => ({ y: 0.82 + Math.sin(t * 1.9 + i * 1.7) * 0.2, z: 0.1, rz: Math.sin(t * 2.3 + i) * 0.1 })
  },
  quantum_forge: {
    stat(k, a) {
      k.box(0, 0, 0, 1.45, 0.4, 1.15, '#4a2436', { p: P.PANEL }).cyl(0, 0.52, 0, 0.56, 0.24, 'y', C.dark, { seg: 10 }).cyl(0, 0.68, 0, 0.4, 0.1, 'y', '#ff7a3a', { e: 1.5, seg: 10 });
      k.cyl(0, 1.2, 0, 0.2, 0.9, 'y', '#ff4f5e', { e: 1.7, seg: 8 }).cyl(0, 1.78, 0, 0.46, 0.22, 'y', C.dark, { seg: 10 }).box(0, 1.88, 0, 0.3, 0.3, 0.3, '#4a2436');
      for (const s of [-1, 1]) k.box(s * 0.6, 0.4, -0.2, 0.16, 1.5, 0.16, C.steel).box(s * 0.46, 1.72, -0.1, 0.4, 0.12, 0.16, C.steel).box(s * 0.5, 0.12, 0.58, 0.26, 0.14, 0.03, a, { e: 1.3 });
    },
    move(k) { k.ring(0, 0, 0, 0.46, 0.09, 'y', '#ffc08a', { e: 0.9, seg: 14 }).ring(0, 0.3, 0, 0.36, 0.06, 'y', C.pale, { seg: 12 }).ring(0, -0.26, 0, 0.36, 0.06, 'y', C.pale, { seg: 12 }); },
    pose: (t, i) => ({ y: 1.2 + Math.sin(t * 2.2 + i) * 0.14, ry: t * 1.8, rz: Math.sin(t * 1.3 + i) * 0.16 })
  },
  singularity_core: {
    stat(k, a) {
      k.box(0, 0, 0, 1.45, 0.26, 1.2, '#2e2944', { p: P.PANEL }).box(0, 0.26, 0, 0.9, 0.12, 0.8, '#7a6430').cyl(0, 0.42, 0, 0.3, 0.1, 'y', a, { e: 1.4 });
      for (const s of [-1, 1]) k.box(s * 0.58, 0.26, 0, 0.14, 0.7, 0.34, '#7a6430').box(s * 0.52, 0.9, 0, 0.12, 0.3, 0.24, a, { e: 0.6 });
      k.cyl(0, 1.24, 0, 0.27, 0.3, 'z', '#050409', { seg: 12 }).cyl(0, 1.24, 0, 0.27, 0.3, 'y', '#050409', { seg: 12 }).ring(0, 1.24, 0.02, 0.33, 0.06, 'z', '#fff1c0', { e: 2.2, seg: 16 });
    },
    move(k, a) { k.ring(0, 0, 0, 0.62, 0.08, 'y', a, { e: 1.3, seg: 20 }).ring(0, 0, 0, 0.5, 0.04, 'y', '#ff9a4a', { e: 1.5, seg: 18 }); },
    pose: (t, i) => ({ y: 1.24, rz: 0.38 + Math.sin(t * 0.9 + i) * 0.3, ry: t * 2.4 })
  }
};

// Goods on the belt, about 8 px across, readable as different products
export const ITEM_MODELS = {
  scrap_bot(k, a) { k.box(0, 0, 0, 0.36, 0.3, 0.3, a).box(-0.08, 0.13, 0.16, 0.08, 0.09, 0.03, '#fff3c0', { e: 1.6 }).box(0.08, 0.13, 0.16, 0.08, 0.09, 0.03, '#fff3c0', { e: 1.6 }).box(0, 0.3, 0, 0.05, 0.13, 0.05, C.pale); },
  wafer_etcher(k, a) { k.box(0, 0, 0, 0.42, 0.1, 0.34, C.pale).cyl(0, 0.16, 0, 0.17, 0.08, 'y', a, { e: 1.1 }); },
  optic_spinner(k, a) { k.cyl(0, 0.17, 0, 0.17, 0.24, 'z', a, { e: 0.9, seg: 8 }).cyl(0, 0.17, 0, 0.07, 0.28, 'z', C.ink, { seg: 6 }); },
  deck_stamper(k, a) { k.box(0, 0, 0, 0.42, 0.1, 0.32, a).box(0, 0.1, -0.12, 0.4, 0.26, 0.05, C.ink).box(0, 0.13, -0.09, 0.32, 0.2, 0.02, '#ffe0a0', { e: 1.2 }); },
  synapse_loom(k, a) { k.box(0, 0, 0, 0.3, 0.07, 0.3, C.steel).cyl(0, 0.2, 0, 0.14, 0.24, 'y', a, { e: 0.9 }).box(0, 0.32, 0, 0.26, 0.06, 0.26, C.pale); },
  drone_foundry(k, a) { k.box(0, 0.06, 0, 0.26, 0.16, 0.24, C.pale).box(0, 0.11, 0.12, 0.12, 0.06, 0.03, '#7fe0ff', { e: 2 }).box(0, 0.24, 0, 0.46, 0.03, 0.08, a); },
  quantum_forge(k, a) { k.box(0, 0.05, 0, 0.24, 0.24, 0.24, '#ff5a5a', { e: 1.7 }); for (const x of [-0.16, 0.16]) k.box(x, 0, 0.12, 0.05, 0.36, 0.05, C.pale).box(x, 0, -0.12, 0.05, 0.36, 0.05, C.pale); k.box(0, 0.32, 0, 0.38, 0.05, 0.32, a); },
  singularity_core(k, a) { k.box(0, 0, 0, 0.36, 0.08, 0.3, '#7a6430').cyl(0, 0.22, 0, 0.1, 0.16, 'z', '#050409', { seg: 8 }).ring(0, 0.22, 0.04, 0.14, 0.04, 'z', a, { e: 2, seg: 10 }); }
};

// Room mood per line: wall colour, floor colour, lamp colour
export const ROOM = {
  scrap_bot: ['#3c4c6a', '#5a4648', '#ffc890'], wafer_etcher: ['#33505e', '#465460', '#e8ffe0'],
  optic_spinner: ['#2c4a5c', '#45405c', '#ffd8d0'], deck_stamper: ['#54385a', '#5a4448', '#ffd498'],
  synapse_loom: ['#2c4566', '#3c3e62', '#ecd0ff'], drone_foundry: ['#6a4a48', '#4c4658', '#d8ecff'],
  quantum_forge: ['#38446a', '#4a3a50', '#ffb898'], singularity_core: ['#47326e', '#4a4058', '#ffeab8']
};

// ---- One tower floor ----------------------------------------------------------
export function buildFloor(k, id, accent, idx) {
  const [wall, floor] = ROOM[id];
  const top = H - SLAB;
  k.box(0, -SLAB, 0, W + 0.3, SLAB, D + 0.2, '#2b2f52', { top: floor });
  k.box(0, -SLAB - 0.05, D / 2 + 0.06, W + 0.1, 0.06, 0.08, accent, { e: 1.5 });
  k.box(0, 0.001, D / 2 - 0.05, W - 0.4, 0.02, 0.16, C.hazard, { p: P.HAZARD });
  k.box(0, 0, -D / 2 - 0.1, W, top, 0.2, wall, { p: P.PANEL });
  k.box(0, 0, -D / 2 + 0.02, W - 0.3, 0.24, 0.06, C.ink).box(0, 0.24, -D / 2 + 0.02, W - 0.3, 0.05, 0.07, accent, { e: 0.35 });
  for (const s of [-1, 1]) {
    k.box(s * (W / 2 + 0.02), 0, -0.1, 0.24, top, D - 0.1, '#3a3a5a', { p: P.PANEL });
    k.box(s * (W / 2 + 0.02), 0, D / 2 - 0.06, 0.36, top, 0.3, '#54547c', { p: P.PANEL });
    k.box(s * (W / 2 + 0.02), 0.5, D / 2 + 0.1, 0.12, 0.5, 0.03, s < 0 ? accent : C.warm, { e: 1.1, p: P.FLICKER });
  }
  // Ceiling: pipes, cable tray, hanging lamps
  k.cyl(0, top - 0.16, -1.35, 0.1, W - 0.3, 'x', '#7a5a5a', { seg: 8 }).cyl(0, top - 0.44, -1.55, 0.07, W - 0.3, 'x', C.steel, { seg: 6 });
  k.box(0, top - 0.1, -0.5, W - 0.4, 0.08, 0.36, C.ink, { p: P.GRATE });
  for (const x of [-2.9, 0, 2.9]) {
    k.box(x, top - 0.2, 0.55, 0.05, 0.2, 0.05, C.ink).box(x, top - 0.32, 0.55, 0.7, 0.12, 0.34, C.ink).box(x, top - 0.36, 0.55, 0.58, 0.05, 0.26, ROOM[id][2], { e: 2.6 });
  }
  // Wall dressing, varied per floor so no two rooms repeat
  const px = [[-3.9, 3.2], [-2.6, 4.0], [-3.6, 2.5], [-0.9, 3.8], [-4.0, 0.9], [-2.6, 2.7], [-3.7, 3.7], [-0.9, 0.9]][idx % 8];
  const bz = -D / 2 + 0.04;
  k.box(px[0], 1.1, bz, 0.8, 0.62, 0.08, C.ink).box(px[0], 1.16, bz + 0.05, 0.68, 0.5, 0.03, accent, { e: 0.9, p: P.SCREEN });
  k.box(px[1], 0.9, bz, 0.72, 0.9, 0.05, idx % 2 ? '#c84a5e' : '#d8a24a').box(px[1], 1.2, bz + 0.03, 0.44, 0.34, 0.03, C.cream).box(px[1], 1.02, bz + 0.03, 0.5, 0.06, 0.03, C.ink);
  k.cyl(idx % 2 ? 1.7 : -1.75, 1.62, bz + 0.02, 0.36, 0.1, 'z', C.ink, { seg: 12 }).ring(idx % 2 ? 1.7 : -1.75, 1.62, bz + 0.08, 0.34, 0.07, 'z', C.light, { seg: 14 });
  k.box(idx % 2 ? 1.7 : -1.75, 1.36, bz + 0.09, 0.06, 0.52, 0.03, C.steel).box(idx % 2 ? 1.7 : -1.75, 1.59, bz + 0.09, 0.52, 0.06, 0.03, C.steel);
  k.box(4.0, 0, -1.4, 0.5, 1.15, 0.45, idx % 3 ? '#3f6a6a' : '#6a4a3f', { p: P.PANEL }).box(4.0, 0.85, -1.16, 0.3, 0.08, 0.03, C.mint, { e: 1.2 });
  k.box(-4.05, 0, -1.3, 0.55, 0.45, 0.5, '#8a5f3a', { p: P.PANEL }).box(-4.0, 0.45, -1.35, 0.4, 0.36, 0.4, '#a8763f', { p: P.PANEL });
  // Conveyor across the front
  k.box(0, 0.3, 1.02, W - 0.35, 0.1, 0.62, '#4a4a66', { p: P.BELT });
  k.box(0, 0.22, 1.36, W - 0.35, 0.16, 0.06, C.light, { p: P.PANEL }).box(0, 0.22, 0.68, W - 0.35, 0.16, 0.06, C.steel);
  for (let x = -3.9; x <= 4; x += 1.3) k.box(x, 0, 1.3, 0.12, 0.24, 0.12, C.dark);
}

export function buildDock(k) {
  const top = GH - SLAB;
  k.box(0, 0, 0, W + 0.5, 0.14, D + 0.3, '#4c4a5e', { p: P.GRATE });
  k.box(0, 0.14, D / 2 + 0.1, W + 0.4, 0.03, 0.14, C.hazard, { p: P.HAZARD });
  k.box(0, 0, -D / 2 - 0.1, W, top, 0.2, '#5a4c66', { p: P.BRICK });
  for (const s of [-1, 1]) k.box(s * (W / 2 + 0.02), 0, -0.1, 0.24, top, D - 0.1, '#4a3a55', { p: P.BRICK }).box(s * (W / 2 + 0.02), 0, D / 2 - 0.04, 0.42, top, 0.36, '#5c4a66', { p: P.BRICK });
  [-3.0, 0, 3.0].forEach((x, i) => {
    k.box(x, 0.14, -D / 2 + 0.04, 2.0, 1.75, 0.08, '#6a7098', { p: P.SHUTTER }).box(x, 1.9, -D / 2 + 0.06, 2.2, 0.14, 0.14, C.hazard, { p: P.HAZARD });
    k.text(String(i + 1), x - 0.17, 1.55, -D / 2 + 0.14, 0.12, C.cream, { e: 0.9, depth: 0.03 });
  });
  for (const x of [-2.9, 0, 2.9]) k.box(x, top - 0.32, 0.55, 0.7, 0.12, 0.34, C.ink).box(x, top - 0.36, 0.55, 0.58, 0.05, 0.26, '#ffb060', { e: 2.4 });
  // Sorting belt runs from the lift to the bays
  k.box(0.1, 0.42, 0.85, W - 0.5, 0.1, 0.62, '#4a4a66', { p: P.BELT }).box(0.1, 0.34, 1.18, W - 0.5, 0.16, 0.06, C.hazard, { p: P.HAZARD });
  for (let x = -3.8; x <= 4; x += 1.5) k.box(x, 0.1, 1.1, 0.14, 0.26, 0.14, C.dark);
  // Stacked stock
  k.box(-3.9, 0.14, -0.9, 0.7, 0.55, 0.6, '#9a6a3a', { p: P.PANEL }).box(-3.8, 0.69, -0.9, 0.55, 0.5, 0.5, '#b5803f', { p: P.PANEL }).box(-3.1, 0.14, -1.0, 0.6, 0.5, 0.55, '#3f7a78', { p: P.PANEL });
  k.box(1.5, 0.14, -1.0, 0.6, 0.6, 0.55, '#7a4a6a', { p: P.PANEL }).box(1.6, 0.74, -1.0, 0.45, 0.4, 0.45, '#9a6a3a', { p: P.PANEL }).box(-1.5, 0.14, -1.1, 0.5, 0.95, 0.4, C.dark).box(-1.5, 0.7, -0.88, 0.36, 0.26, 0.03, C.mint, { e: 1.1, p: P.SCREEN });
}

// Glass goods lift bolted to the right-hand side, one segment per storey
export function buildShaft(k, h) {
  const x = W / 2 + 0.72;
  for (const [dx, dz] of [[-0.46, 0.5], [0.46, 0.5], [0.46, -0.5]]) k.box(x + dx, -SLAB, dz, 0.1, h, 0.1, '#5d5f86');
  k.box(x, -SLAB, -0.52, 0.9, h, 0.05, '#232748', { p: P.GRATE });
  k.box(x, -SLAB, 0.5, 1.0, 0.1, 0.12, C.light).box(x, -SLAB + h / 2, 0.5, 1.0, 0.07, 0.1, '#5d5f86');
  k.box(x + 0.5, -SLAB + 0.3, 0.5, 0.05, h - 0.6, 0.05, C.mint, { e: 0.9 });
}

export function buildRoof(k, name) {
  k.box(0, -SLAB, 0, W + 0.5, SLAB, D + 0.4, '#383856', { top: '#4c4a68' }).box(0, -SLAB - 0.05, D / 2 + 0.16, W + 0.3, 0.06, 0.08, C.warm, { e: 1.5 });
  k.box(0, 0, D / 2 + 0.06, W + 0.5, 0.26, 0.16, '#54547c', { p: P.PANEL }).box(0, 0, -D / 2 - 0.06, W + 0.5, 0.3, 0.16, '#54547c', { p: P.PANEL });
  for (const s of [-1, 1]) k.box(s * (W / 2 + 0.17), 0, 0, 0.16, 0.26, D + 0.3, '#54547c', { p: P.PANEL }).box(s * (W / 2 + 0.17), 0.26, D / 2 + 0.06, 0.14, 0.14, 0.14, C.red, { e: 2, p: P.FLICKER });
  k.box(W / 2 + 0.72, -SLAB, 0, 1.24, 0.95, 1.3, '#54547c', { p: P.PANEL }).box(W / 2 + 0.72, 0.1, 0.67, 0.6, 0.2, 0.04, C.mint, { e: 1.2 });
  // Water tank on stilts
  for (const [dx, dz] of [[-0.32, 0.3], [0.32, 0.3], [-0.32, -0.3], [0.32, -0.3]]) k.box(-3.6 + dx, 0, dz - 0.4, 0.08, 0.7, 0.08, C.steel);
  k.cyl(-3.6, 1.2, -0.4, 0.52, 1.0, 'y', '#7a4a4a', { seg: 12, p: P.BRICK }).cyl(-3.6, 1.82, -0.4, 0.58, 0.26, 'y', '#5a3440', { seg: 12, r2: 0.1 }).ring(-3.6, 1.0, -0.4, 0.55, 0.06, 'y', C.steel, { seg: 16 });
  // Air handlers with glowing vents
  k.box(3.3, 0, -0.5, 1.3, 0.75, 0.9, C.light, { p: P.PANEL }).box(3.05, 0.2, -0.03, 0.5, 0.36, 0.04, C.ink, { p: P.GRATE }).box(3.6, 0.2, -0.03, 0.4, 0.36, 0.04, C.ink, { p: P.GRATE }).cyl(3.3, 0.8, -0.5, 0.3, 0.12, 'y', C.ink, { seg: 10 });
  k.box(2.2, 0, 0.5, 0.5, 0.4, 0.5, C.steel, { p: P.PANEL }).cyl(-2.4, 0.3, 0.7, 0.12, 0.6, 'y', '#7a5a5a').cyl(-2.2, 0.2, 0.9, 0.09, 0.4, 'y', '#7a5a5a');
  // The big rooftop sign
  const s = 1 / 9, w = (name.length * 6 - 1) * s;
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 6) k.box(x, 0, -1.3, 0.07, 3.1, 0.07, C.steel);
  k.box(0, 1.93, -1.3, w + 0.5, 0.07, 0.07, C.steel).box(0, 3.08, -1.3, w + 0.5, 0.07, 0.07, C.steel).box(0, 0.8, -1.3, w + 0.2, 0.05, 0.05, C.steel).box(0, 1.98, -1.24, w + 0.44, 1.12, 0.05, '#0f0c22', { e: 0.05 });
  // Radio mast
  k.box(4.3, 0, -1.0, 0.09, 3.4, 0.09, C.light).box(4.3, 2.2, -1.0, 0.5, 0.05, 0.05, C.light).box(4.3, 2.7, -1.0, 0.34, 0.05, 0.05, C.light).box(4.3, 3.4, -1.0, 0.15, 0.15, 0.15, C.red, { e: 2.6, p: P.FLICKER });
}
export function buildSign(k, name) {
  const s = 1 / 9, w = (name.length * 6 - 1) * s;
  k.sign(name.slice(0, 4), -w / 2, 2.98, -1.16, s, '#ff4a80', { e: 0.95 });
  k.sign(name.slice(4), -w / 2 + 24 * s, 2.98, -1.16, s, '#3cf0d8', { e: 0.75 });
}

// ---- The sentry --------------------------------------------------------------
// Grows with the upgrades you buy. `t` holds the step count of each part, see
// SENTRY_PARTS in data.js. Everything is sized to read at 18 pixels per unit.
const AMMO = ['#7ff5e0', '#ffc24a', '#a56bff', '#4fb8ff'];
export const ammoColor = t => AMMO[t.ammo];
export function barrelLayout(t) {
  const n = 1 + t.barrels, wide = 0.22 + t.calibre * 0.035, gap = wide + 0.13;
  return { xs: Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap), wide, len: 0.95 + t.calibre * 0.13 + (t.ammo === 3 ? 0.25 : 0) };
}
export function buildTurretBase(k, t) {
  const pl = t.plating, z = 0.35, metal = pl >= 3 ? '#c9a24e' : C.steel;
  k.cyl(0, 0.16, z, 0.85, 0.32, 'y', C.steel, { seg: 12 }).cyl(0, 0.36, z, 0.66, 0.1, 'y', C.hazard, { seg: 12, p: P.HAZARD }).cyl(0, 0.6, z, 0.4, 0.5, 'y', C.dark, { seg: 10 }).ring(0, 0.46, z, 0.5, 0.06, 'y', ammoColor(t), { e: 1.4, seg: 14 });
  // Armour: sandbag-low skirts first, then wings, then a full bunker
  if (pl >= 1) for (const s of [-1, 1]) k.box(s * 0.78, 0, z + 0.3, 0.5, 0.52, 0.5, metal, { p: P.PANEL, top: C.light }).box(s * 0.78, 0.18, z + 0.57, 0.3, 0.1, 0.03, C.mint, { e: 1.2 });
  if (pl >= 2) { for (const s of [-1, 1]) k.box(s * 1.24, 0, z + 0.1, 0.5, 0.78, 0.8, '#5d6088', { p: P.PANEL, top: C.light }).box(s * 1.24, 0.78, z + 0.1, 0.34, 0.1, 0.6, metal); k.box(0, 0, z + 0.72, 1.1, 0.34, 0.22, C.hazard, { p: P.HAZARD }); }
  if (pl >= 3) for (const s of [-1, 1]) k.box(s * 1.66, 0, z, 0.42, 1.06, 0.9, '#6d7099', { p: P.PANEL, top: metal }).box(s * 1.66, 0.3, z + 0.47, 0.16, 0.5, 0.03, C.mint, { e: 1.6 }).box(s * 1.24, 0.88, z, 0.3, 0.2, 0.3, metal);
  if (pl >= 4) for (const s of [-1, 1]) k.box(s * 1.66, 1.06, z, 0.5, 0.14, 1.0, metal).box(s * 1.66, 1.2, z, 0.22, 0.26, 0.22, C.pale).box(s * 1.66, 1.46, z, 0.28, 0.1, 0.28, C.mint, { e: 2 }).box(s * 0.78, 0.52, z + 0.3, 0.56, 0.1, 0.56, metal);
  // Shield pylons at the roof corners
  if (t.pylons >= 1) for (const s of [-1, 1]) {
    const h = t.pylons >= 2 ? 1.25 : 0.8;
    k.box(s * 2.75, 0, 1.05, 0.34, 0.2, 0.34, C.steel).box(s * 2.75, 0.2, 1.05, 0.14, h, 0.14, C.pale).ring(s * 2.75, 0.2 + h * 0.55, 1.05, 0.2, 0.06, 'y', '#4fe6c4', { e: 1.8, seg: 10 }).box(s * 2.75, 0.2 + h, 1.05, 0.26, 0.26, 0.26, '#4fe6c4', { e: 2 });
    if (t.pylons >= 2) k.ring(s * 2.75, 0.2 + h * 0.85, 1.05, 0.26, 0.06, 'y', '#4fe6c4', { e: 1.8, seg: 10 });
  }
}
// Points up (+y); the renderer rolls it toward its target
export function buildTurretHead(k, t) {
  const { xs, wide: w, len } = barrelLayout(t), col = ammoColor(t), r = 0.42 + t.calibre * 0.035 + t.barrels * 0.03, half = (xs[xs.length - 1] - xs[0]) / 2 + w / 2;
  const gold = t.halo > 0, body = gold ? '#d8b25a' : ['#5d5f86', '#666a94', '#7277a4', '#8288b6', '#959bc8'][t.calibre];
  k.cyl(0, 0, 0, r, 0.56, 'z', body, { seg: 12 }).cyl(0, 0, 0.3, r * 0.58, 0.08, 'z', col, { e: 1.5, seg: 10 }).cyl(0, 0, 0.35, r * 0.28, 0.06, 'z', C.ink, { seg: 8 });
  k.box(0, 0.16, 0, half * 2 + 0.1, 0.22, 0.42, body, { p: P.PANEL });
  for (const x of xs) {
    if (t.ammo === 3) { // Rail-Lance: two rails with the charge glowing between them
      for (const s of [-1, 1]) k.box(x + s * w * 0.36, 0.3, 0, w * 0.32, len, 0.26, C.pale);
      k.box(x, 0.3, -0.02, w * 0.4, len - 0.06, 0.12, col, { e: 1.1 });
      for (const q of [0.3, 0.62, 0.94]) k.box(x, 0.3 + (len - 0.12) * q, 0, w + 0.1, 0.1, 0.32, C.steel);
    } else {
      k.box(x, 0.2, 0, w * 0.82, len, 0.22, C.pale).box(x, 0.2 + len * 0.42, 0, w + 0.06, 0.12, 0.28, C.hazard);
      if (t.ammo === 2) for (const q of [0.24, 0.6, 0.78]) k.box(x, 0.2 + len * q, 0, w + 0.08, 0.08, 0.32, col, { e: 1.3 });
      k.box(x, 0.2 + len, 0, w + 0.06 + t.calibre * 0.02, 0.18, 0.28, C.steel).box(x, 0.38 + len, 0, w * 0.5, 0.04, 0.13, t.ammo ? col : C.warm, { e: 1.8 });
    }
  }
  // Ammo drums on the shoulders
  const sx = Math.max(r, half) + 0.1;
  k.box(-sx, -0.24, 0, 0.18, 0.5, 0.4, C.steel).box(sx, -0.24, 0, 0.18, 0.5, 0.4, C.steel).box(0, -0.52, 0, 0.6, 0.2, 0.36, C.dark);
  for (let i = 0; i < t.loader; i++) for (const s of [-1, 1]) k.cyl(s * (sx + 0.24), -0.18 + i * 0.27, 0.02, 0.17, 0.32, 'z', i % 2 ? '#c2813a' : '#d8963f', { seg: 8 }).cyl(s * (sx + 0.24), -0.18 + i * 0.27, 0.2, 0.08, 0.03, 'z', C.cream, { e: 0.9, seg: 6 });
  // Targeting optics
  if (t.optics >= 1) k.box(0, 0.3, 0.3, 0.2, 0.24, 0.24, C.ink).box(0, 0.36, 0.44, 0.12, 0.12, 0.04, C.red, { e: 2.6 });
  if (t.optics >= 2) for (const s of [-1, 1]) k.box(s * 0.26, 0.3, 0.3, 0.16, 0.2, 0.2, C.ink).box(s * 0.26, 0.35, 0.42, 0.09, 0.09, 0.04, C.red, { e: 2.4 });
}
export function buildHalo(k) {
  k.ring(0, 0, 0, 1.55, 0.1, 'y', '#ffc83a', { e: 1.5, seg: 28 }).ring(0, 0, 0, 1.3, 0.05, 'y', '#ff5fc8', { e: 1.4, seg: 28 });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.box(Math.cos(a) * 1.55, -0.12, Math.sin(a) * 1.55, 0.2, 0.24, 0.2, '#ffe9a0', { e: 1.4 }); }
}

// ---- Raiders: the repo company's machines ------------------------------------
export const ENEMY_MODELS = {
  drone(k) {
    k.box(0, -0.16, 0, 0.6, 0.32, 0.4, '#3a3448').box(0, 0.12, 0, 0.4, 0.12, 0.3, '#6a5a78').box(0, -0.07, 0.21, 0.32, 0.12, 0.04, C.red, { e: 2.4 });
    for (const s of [-1, 1]) k.box(s * 0.45, 0.02, 0, 0.34, 0.07, 0.1, '#6a5a78').box(s * 0.62, 0.08, 0, 0.5, 0.04, 0.1, '#a094b4').box(s * 0.2, -0.32, 0.06, 0.07, 0.18, 0.07, '#a094b4');
  },
  fast(k) {
    k.box(0, -0.1, 0, 0.26, 0.2, 0.5, '#4a2f48').box(0, 0.06, -0.1, 0.12, 0.24, 0.2, '#7a4f70').box(0, -0.05, 0.27, 0.18, 0.1, 0.04, '#ff8a3a', { e: 2.6 });
    for (const s of [-1, 1]) k.box(s * 0.32, -0.02, -0.08, 0.42, 0.06, 0.2, '#7a4f70').box(s * 0.52, -0.08, -0.08, 0.06, 0.2, 0.26, '#ff8a3a', { e: 0.8 });
  },
  tank(k) {
    k.box(0, -0.34, 0, 0.96, 0.62, 0.7, '#4c4a5e', { p: P.PANEL }).box(0, 0.28, 0, 0.7, 0.16, 0.5, '#6e6c86').box(0, -0.2, 0.37, 0.96, 0.14, 0.04, C.hazard, { p: P.HAZARD }).box(0, 0.02, 0.37, 0.5, 0.13, 0.04, C.red, { e: 2.2 });
    for (const s of [-1, 1]) k.box(s * 0.66, -0.28, 0, 0.3, 0.46, 0.46, '#6e6c86').cyl(s * 0.66, -0.38, 0, 0.13, 0.18, 'y', '#ff9a4a', { e: 1.4 }).box(s * 0.3, -0.52, 0.1, 0.12, 0.2, 0.12, C.ink);
  },
  boss(k) {
    k.box(0, -0.5, 0, 2.5, 0.8, 0.9, '#3a3448', { p: P.PANEL }).box(0, 0.3, -0.05, 1.5, 0.36, 0.66, '#544a64', { p: P.PANEL }).box(0, 0.36, 0.3, 0.9, 0.16, 0.05, C.red, { e: 2.2 });
    k.box(0, -0.62, 0.02, 1.7, 0.14, 0.7, C.hazard, { p: P.HAZARD }).text('REPO', -0.62, 0.06, 0.48, 1 / 12, C.cream, { e: 1.3, depth: 0.04 });
    for (const s of [-1, 1]) {
      k.box(s * 1.5, -0.06, 0, 0.7, 0.16, 0.4, '#6a5a78').cyl(s * 1.86, 0.06, 0, 0.36, 0.3, 'y', '#544a64', { seg: 10 }).cyl(s * 1.86, -0.16, 0, 0.27, 0.12, 'y', '#ff8a4a', { e: 1.7, seg: 10 }).box(s * 1.86, 0.24, 0, 0.9, 0.05, 0.12, '#a094b4');
      k.box(s * 0.7, -0.86, 0.2, 0.2, 0.36, 0.2, C.ink).box(s * 0.7, -0.9, 0.2, 0.12, 0.06, 0.12, C.red, { e: 2 }).box(s * 1.18, -0.3, 0.47, 0.12, 0.2, 0.03, C.red, { e: 1.6, p: P.FLICKER });
    }
  }
};
export function buildCourier(k) {
  k.box(0, -0.2, 0, 0.7, 0.44, 0.5, '#e0a030').box(0, -0.06, 0.26, 0.7, 0.1, 0.03, '#fff1b0', { e: 1.8 }).box(0, 0.24, 0, 0.36, 0.1, 0.36, '#fff1b0', { e: 0.8 });
  for (const s of [-1, 1]) k.box(s * 0.52, 0.12, 0, 0.36, 0.07, 0.12, C.cream).box(s * 0.7, 0.2, 0, 0.54, 0.04, 0.12, '#ffffff', { e: 0.6 });
  k.text('?', -0.12, 0.17, 0.3, 0.085, '#7a3a10', { e: 0, depth: 0.03 });
}

// ---- Street ---------------------------------------------------------------------
export function buildTruck(k, body) {
  k.box(-0.3, 0.34, 0, 1.75, 1.05, 0.95, body, { p: P.PANEL }).box(-0.3, 1.39, 0, 1.65, 0.07, 0.85, C.pale).box(-0.3, 0.52, 0.49, 1.6, 0.1, 0.03, C.mint, { e: 1.3 });
  k.text('NF', -0.78, 1.26, 0.5, 1 / 9, C.cream, { e: 0.8, depth: 0.03 });
  k.box(0.92, 0.28, 0, 0.62, 0.72, 0.88, '#c84a5e').box(1.0, 0.66, 0.03, 0.5, 0.3, 0.86, '#8fd8ff', { e: 0.55 }).box(0.88, 1.0, 0, 0.52, 0.08, 0.8, '#c84a5e');
  k.box(1.24, 0.34, 0.28, 0.05, 0.14, 0.18, '#fff3c0', { e: 2.4 }).box(1.24, 0.34, -0.28, 0.05, 0.14, 0.18, '#fff3c0', { e: 2.4 }).box(-1.19, 0.4, 0.34, 0.04, 0.14, 0.14, C.red, { e: 2.2 });
  k.box(0, 0.2, 0, 2.4, 0.16, 0.8, C.ink);
  for (const x of [-0.8, -0.35, 0.85]) k.cyl(x, 0.2, 0.42, 0.2, 0.16, 'z', '#1c1a2c', { seg: 10 }).cyl(x, 0.2, 0.51, 0.08, 0.03, 'z', C.light, { seg: 6 });
}
export function buildStreet(k) {
  // Lamp posts
  for (const x of [-5.6, 6.6, -14, 15]) {
    k.box(x, 0, 2.5, 0.12, 2.9, 0.12, C.steel).box(x + 0.35, 2.84, 2.5, 0.8, 0.09, 0.14, C.steel).box(x + 0.6, 2.76, 2.5, 0.36, 0.09, 0.2, '#ffd08a', { e: 2.6 }).box(x, 0, 2.5, 0.26, 0.26, 0.26, C.dark);
  }
  // Noodle cart with lanterns
  const nx = -7.4;
  k.box(nx, 0.2, 1.3, 1.8, 0.75, 0.9, '#a8443a', { p: P.PANEL }).box(nx, 0.95, 1.4, 2.0, 0.08, 1.1, '#d8a24a').box(nx, 1.95, 1.4, 2.3, 0.14, 1.4, '#c8384e', { p: P.SHUTTER });
  for (const s of [-1, 1]) k.box(nx + s * 0.9, 0.95, 1.9, 0.07, 1.05, 0.07, '#6a4a3a').cyl(nx + s * 0.75, 1.7, 2.1, 0.15, 0.26, 'y', '#ff7a4a', { e: 1.5, seg: 8 });
  k.text('RAMEN', nx - 1.1, 2.66, 1.9, 1 / 9, '#ffd24a', { e: 1.6, depth: 0.06 }).box(nx - 0.3, 1.03, 1.5, 0.36, 0.24, 0.3, C.light).box(nx + 0.35, 1.03, 1.5, 0.3, 0.16, 0.3, C.cream);
  // Vending machines
  k.box(5.95, 0, 2.05, 0.62, 1.3, 0.5, '#2f6a8a').box(5.88, 0.5, 2.31, 0.4, 0.66, 0.03, '#8ff0ff', { e: 1.2, p: P.SCREEN }).box(6.6, 0, 1.95, 0.6, 1.24, 0.5, '#a83a5a').box(6.55, 0.5, 2.21, 0.38, 0.6, 0.03, '#ffc0d8', { e: 1.1, p: P.SCREEN });
  for (const x of [-4.9, 5.2, 9, -10]) k.cyl(x, 0.2, 2.62, 0.11, 0.4, 'y', C.hazard, { seg: 8 }).box(x, 0.36, 2.62, 0.24, 0.07, 0.24, C.red, { e: 0.8 });
  // Tenements either side fill out wide screens
  for (const [x, h, w, c] of [[-9.6, 8.6, 4.6, '#4a4070'], [-14.8, 12.2, 4.8, '#3c3a66'], [-20, 7.5, 5, '#4a4070'], [9.8, 6.6, 4.6, '#54406a'], [15, 10.4, 5, '#3c3a66'], [20.6, 13.5, 5, '#4a4070']]) {
    k.box(x, 0, -3.4, w, h, 2.6, c, { p: P.WINDOWS }).box(x, h, -3.4, w + 0.3, 0.25, 2.9, '#2e2a50').box(x - w * 0.2, h + 0.25, -3.6, 1.1, 0.8, 1, '#3a3560', { p: P.PANEL }).box(x + w * 0.3, h + 0.25, -3, 0.07, 1.6, 0.07, C.steel).box(x + w * 0.3, h + 1.85, -3, 0.14, 0.14, 0.14, C.red, { e: 2, p: P.FLICKER });
    k.box(x, 1.5, -1.95, w * 0.8, 0.14, 0.5, x < 0 ? C.red : C.mint, { e: 0.8 });
  }
  k.text('HOTEL', -11.2, 7.6, -1.95, 0.14, '#ffb84a', { e: 1.5, vertical: true }).text('BAR', 8.4, 5.6, -1.95, 0.17, '#ff4f8a', { e: 1.6 }).text('24H', 13.8, 8.4, -1.95, 0.2, '#35e8d0', { e: 1.4 });
}
export function buildPedestrian(k) {
  k.box(0, 0, 0, 0.2, 0.26, 0.16, C.ink).box(0, 0.24, 0, 0.28, 0.32, 0.22, '#8a86a8').box(0, 0.56, 0, 0.2, 0.18, 0.18, '#d8a888').box(0.12, 0.4, 0.08, 0.04, 0.6, 0.04, C.light);
  k.cyl(0.08, 0.98, 0.02, 0.42, 0.18, 'y', '#ffffff', { e: 0.45, seg: 8, r2: 0.06 });
}
export function buildWorker(k) {
  k.box(0, 0.12, 0, 0.3, 0.28, 0.24, C.pale).box(0, 0.4, 0, 0.26, 0.2, 0.22, C.hazard).box(0.02, 0.46, 0.12, 0.18, 0.08, 0.03, '#7ff5e0', { e: 2 }).box(0, 0.6, 0, 0.04, 0.12, 0.04, C.light);
  k.box(-0.08, 0, 0, 0.09, 0.13, 0.13, C.dark).box(0.08, 0, 0, 0.09, 0.13, 0.13, C.dark).box(-0.19, 0.16, 0.02, 0.08, 0.2, 0.1, C.steel).box(0.19, 0.16, 0.02, 0.08, 0.2, 0.1, C.steel);
}
export function kitGeo(fn, ...args) { const k = new Kit(); fn(k, ...args); return k.geometry(); }
