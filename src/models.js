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

// Room mood per line: wall colour, floor colour, lamp colour, lamp strength
export const ROOM = {
  scrap_bot: ['#7a4a36', '#5a4238', '#ffb46a', 0.95], wafer_etcher: ['#7fa8a4', '#7d9698', '#dcfff0', 0.8],
  optic_spinner: ['#2a2444', '#2c2840', '#ff9ad8', 0.74], deck_stamper: ['#8a3a4c', '#5a3444', '#ffc890', 0.8],
  synapse_loom: ['#2c6a4e', '#3a5a4c', '#a8ffc0', 0.85], drone_foundry: ['#4a5c86', '#3c4660', '#cfe6ff', 1.0],
  quantum_forge: ['#4a2630', '#3a2228', '#ff7a4a', 0.95], singularity_core: ['#4a2f8a', '#33244e', '#e2b8ff', 0.85]
};

// ---- Eight rooms, eight workplaces -------------------------------------------
// A full floor of machines hides most of the back wall, so each room is told
// apart by what stays in view: the ceiling edge (z = FR), the pillars, the two
// corners, the light, the crew, and whatever is in the air (see roomLife).
const FR = 1.5, CEIL = H - SLAB, BZ = -D / 2 + 0.04;
const hang = (k, x, len, w, col, o) => k.box(x, CEIL - len, FR, w, len, w, col, o);
const ROOMS = {
  // A breaker's yard: rusted sheet, chains, a magnet and a heap that never shrinks
  scrap_bot: {
    pat: P.SHUTTER, pillar: ['#8a5636', P.HAZARD], belt: '#5c4a40', rail: '#e8a93a',
    dress(k, a) {
      k.box(0, CEIL - 0.16, FR, W - 0.4, 0.14, 0.12, '#c98a2c', { p: P.PANEL });
      for (const [x, n] of [[-3.3, 4], [-1.1, 2], [0.95, 3], [2.5, 2]]) { for (let i = 0; i < n; i++) k.box(x + (i % 2 ? 0.03 : -0.03), CEIL - 0.3 - i * 0.14, FR, 0.09, 0.1, 0.06, i % 2 ? C.light : C.steel); k.box(x, CEIL - 0.34 - n * 0.14, FR, 0.2, 0.07, 0.07, C.light).box(x + 0.09, CEIL - 0.28 - n * 0.14, FR, 0.06, 0.12, 0.07, C.light); }
      k.box(3.35, CEIL - 0.44, FR, 0.1, 0.3, 0.1, C.steel).cyl(3.35, CEIL - 0.52, FR, 0.36, 0.16, 'y', C.red, { seg: 10 }).box(3.3, CEIL - 0.76, FR, 0.3, 0.18, 0.2, '#9a8a78').box(3.5, CEIL - 0.84, FR, 0.12, 0.2, 0.12, a);
      const heap = ['#8f95b8', '#a85a3a', '#5f7a7a', '#c98a3c', '#6a6a88', '#8a4a3a'];
      for (let i = 0; i < 16; i++) { const lay = i < 7 ? 0 : i < 12 ? 1 : i < 15 ? 2 : 3; k.box(-4.0 + ((i * 7) % 5 - 2) * 0.13 * (1 - lay * 0.2), 0.02 + lay * 0.26, -0.9 + ((i * 3) % 4) * 0.4 * (1 - lay * 0.25), 0.34 - lay * 0.03, 0.3, 0.32, heap[i % 6], { p: i % 3 ? 0 : P.PANEL }); }
      k.ring(-3.72, 0.72, 0.5, 0.26, 0.12, 'z', C.light, { seg: 10 });
      for (const [y, c] of [[0.3, '#a8443a'], [0.92, '#3f7a78']]) k.cyl(4.05, y, -0.2, 0.3, 0.58, 'y', c, { seg: 10 }).ring(4.05, y, -0.2, 0.31, 0.05, 'y', C.hazard, { seg: 12 });
      for (const x of [-0.88, 0.88, 2.6]) k.box(x, 0.7, BZ, 0.5, 0.75, 0.05, '#c98a3c').box(x - 0.13, 0.82, BZ + 0.05, 0.08, 0.5, 0.04, C.pale).box(x - 0.13, 1.24, BZ + 0.05, 0.2, 0.1, 0.04, C.pale).box(x + 0.12, 0.82, BZ + 0.05, 0.08, 0.36, 0.04, C.red).box(x + 0.12, 1.14, BZ + 0.05, 0.08, 0.2, 0.04, C.light);
    }
  },
  // A clean room: white tile, strip light, plastic curtains
  wafer_etcher: {
    pat: P.TILE, pillar: ['#b4ccc8', P.TILE], belt: '#7f9a9a', rail: '#ffffff', strip: true,
    dress(k, a) {
      k.box(0, CEIL - 0.12, FR, W - 0.4, 0.1, 0.2, '#e6f2ee').box(0, CEIL - 0.17, FR, W - 0.8, 0.05, 0.12, '#eafff6', { e: 1.6 });
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.box(s * (4.18 - i * 0.17), CEIL - 1.0 - (i % 2) * 0.12, FR - 0.05 + (i % 2) * 0.05, 0.11, 0.86 + (i % 2) * 0.12, 0.02, '#8fe8d4', { e: 0.18 });
      k.box(-0.88, CEIL - 0.72, FR, 1.28, 0.42, 0.06, '#0c2422').text('CLEAN', -0.88 - 0.5, CEIL - 0.37, FR + 0.05, 1 / 18, '#a8ffdc', { e: 2.4, depth: 0.02 }); for (const x of [-1.4, -0.36]) k.box(x, CEIL - 0.3, FR, 0.05, 0.24, 0.05, C.steel);
      for (const [x, y] of [[-4.05, 0], [-3.95, 0.02]]) k.box(x, y, -0.7, 0.5, 1.5, 0.6, '#c4d8d4', { p: P.PANEL });
      for (let i = 0; i < 2; i++) k.box(-3.98, 0.25 + i * 0.62, -0.36, 0.34, 0.5, 0.03, '#5de0b8', { e: 0.8 });
      k.box(4.02, 0, -0.5, 0.56, 1.35, 0.7, '#c4d8d4', { p: P.PANEL }).cyl(3.98, 0.85, -0.12, 0.2, 0.06, 'z', '#1f4a48', { seg: 10 }).ring(3.98, 0.85, -0.08, 0.2, 0.05, 'z', a, { e: 1, seg: 12 }).box(4, 0.2, -0.13, 0.34, 0.14, 0.03, '#1f4a48', { p: P.GRATE });
    }
  },
  // A laser lab: black walls, spools of light, beams through the dark
  optic_spinner: {
    pat: P.FLAT, pillar: ['#1c1a30', P.PANEL], belt: '#3a3654', rail: '#ff5fb8',
    dress(k) {
      k.box(0, CEIL - 0.14, FR, W - 0.4, 0.12, 0.14, '#15132a').box(0, CEIL - 0.16, FR + 0.08, W - 0.6, 0.03, 0.02, '#ff5fb8', { e: 1.6 });
      for (const [x, c] of [[-3.1, '#ff5fb8'], [-0.88, '#5de0ff'], [0.88, '#ffd24a'], [3.1, '#ff5fb8']]) k.box(x, CEIL - 0.34, FR, 0.3, 0.22, 0.24, C.steel).box(x, CEIL - 0.42, FR, 0.14, 0.1, 0.14, C.ink).box(x, CEIL - 0.45, FR, 0.1, 0.05, 0.1, c, { e: 2.4 });
      const spool = (x, y, z, c) => k.cyl(x, y, z, 0.27, 0.34, 'z', c, { e: 0.95, seg: 10 }).cyl(x, y, z + 0.19, 0.31, 0.05, 'z', C.ink, { seg: 10 }).cyl(x, y, z + 0.23, 0.12, 0.04, 'z', c, { e: 1.6, seg: 8 });
      spool(-4.02, 0.32, 0.1, '#ff5fb8'); spool(-4.0, 0.92, 0, '#5de0ff'); spool(-3.96, 1.5, -0.1, '#ffd24a'); spool(4.02, 0.32, 0.1, '#5de0ff'); spool(4.0, 0.92, 0, '#b98bff');
      for (const x of [-2.6, 0.9, 2.6]) k.box(x, 0.5, BZ, 0.5, 0.8, 0.05, '#120f24').box(x, 0.56, BZ + 0.04, 0.4, 0.68, 0.02, '#7a3a8a', { e: 0.6, p: P.SCREEN });
    }
  },
  // A backroom arcade that prints cyberdecks: brick, neon, fairy lights
  deck_stamper: {
    pat: P.BRICK, pillar: ['#7a3444', P.BRICK], belt: '#5a4450', rail: '#ff4a80',
    dress(k) {
      const bulbs = ['#ffd24a', '#ff5a8a', '#5de0ff', '#8dff9a'];
      for (let i = 0; i < 26; i++) { const x = -4.2 + i * 0.336, sag = 0.12 + Math.pow(Math.sin((i % 13) / 13 * Math.PI), 1) * 0.2; k.box(x, CEIL - sag, FR, 0.34, 0.035, 0.03, C.ink); if (i % 2) k.box(x, CEIL - sag - 0.1, FR, 0.1, 0.1, 0.08, bulbs[(i >> 1) % 4], { e: 2.2, p: i % 4 === 1 ? P.FLICKER : 0 }); }
      const cab = (x, z, c, scr) => k.box(x, 0, z, 0.54, 0.62, 0.6, c, { p: P.PANEL }).box(x, 0.62, z - 0.1, 0.54, 0.62, 0.4, c).box(x, 0.68, z + 0.12, 0.4, 0.42, 0.03, scr, { e: 1.2, p: P.SCREEN }).box(x, 1.2, z + 0.06, 0.54, 0.18, 0.16, scr, { e: 1.5 }).box(x, 0.54, z + 0.28, 0.44, 0.08, 0.2, C.ink).box(x - 0.1, 0.62, z + 0.3, 0.06, 0.1, 0.06, C.red, { e: 1.4 });
      cab(-4.02, 0.0, '#3f2f6a', '#5de0ff'); cab(4.02, 0.0, '#6a2f4a', '#ff8ac0');
      k.box(-0.88, 0.32, BZ, 0.42, 1.5, 0.05, '#1c1230').text('PLAY', -0.88 - 1 / 12, 1.58, BZ + 0.06, 1 / 18, '#ff4a80', { e: 2.2, depth: 0.05, vertical: true }).box(0.88, 0.55, BZ, 0.6, 0.76, 0.04, '#e8c05a').box(0.88, 0.8, BZ + 0.03, 0.4, 0.36, 0.02, '#3f2f6a').box(2.6, 0.6, BZ, 0.56, 0.7, 0.04, '#5de0b8').box(2.6, 0.72, BZ + 0.03, 0.3, 0.3, 0.02, '#ff4a80', { e: 0.5 });
    }
  },
  // A bio-lab gone to jungle: vines, planters, brains in jars
  synapse_loom: {
    pat: P.GRATE, pillar: ['#2a6a5a', P.PANEL], belt: '#3a5458', rail: '#5de0b8',
    dress(k) {
      const leaf = ['#2f8a5a', '#3fae6a', '#1f6a50'], glow = ['#ff7ad8', '#6ff0dc', '#c9a4ff'];
      k.box(0, CEIL - 0.1, FR, W - 0.4, 0.1, 0.24, '#1f5a44');
      for (let i = 0; i < 24; i++) { const x = -4.15 + i * 0.36, n = 1 + ((i * 7) % 5) * ((x > -3.3 && x < 3.3) ? 0.5 : 1); for (let q = 0; q < n; q++) k.box(x + (q % 2 ? 0.05 : -0.03), CEIL - 0.2 - q * 0.13, FR + ((i % 3) - 1) * 0.06, 0.12, 0.13, 0.08, leaf[(i + q) % 3]); if (i % 3 === 0) k.box(x, CEIL - 0.3 - n * 0.13, FR, 0.13, 0.13, 0.12, glow[(i / 3) % 3], { e: 1.9 }); }
      const jar = (x, z, c) => k.cyl(x, 0.12, z, 0.32, 0.24, 'y', C.steel, { seg: 12 }).cyl(x, 0.72, z, 0.27, 0.96, 'y', '#2a7a7a', { e: 0.4, seg: 12 }).cyl(x, 1.26, z, 0.32, 0.14, 'y', C.steel, { seg: 12 }).box(x, 0.62, z + 0.2, 0.26, 0.22, 0.16, c, { e: 1.2 }).box(x, 0.84, z + 0.2, 0.18, 0.08, 0.14, c, { e: 1.2 }).box(x, 0.42, z + 0.22, 0.05, 0.2, 0.05, c, { e: 0.9 });
      jar(-4.0, 0.0, '#ff8ac8'); jar(4.0, 0.0, '#ff8ac8'); jar(4.02, -1.1, '#c9a4ff');
      for (const x of [-2.6, -0.88, 0.88, 2.6]) { k.box(x, 0, BZ + 0.24, 0.5, 0.3, 0.4, '#5a4a3a'); for (let q = 0; q < 5; q++) k.box(x + (q - 2) * 0.1, 0.3, BZ + 0.24, 0.08, 0.4 + ((q * 3) % 4) * 0.16, 0.08, leaf[q % 3]); }
    }
  },
  // A launch bay: hangar doors, a rail of finished drones, runway lights
  drone_foundry: {
    pat: P.PANEL, pillar: ['#e0a83a', P.HAZARD], belt: '#4a5674', rail: '#8fd8ff', runway: true,
    dress(k) {
      k.box(0, CEIL - 0.14, FR, W - 0.4, 0.12, 0.12, C.pale).box(0, CEIL - 0.18, FR, W - 0.4, 0.05, 0.06, C.steel);
      for (const x of [-2.63, -0.88, 0.88, 2.63]) { k.box(x, CEIL - 0.32, FR, 0.06, 0.16, 0.06, C.steel).box(x, CEIL - 0.5, FR, 0.3, 0.18, 0.26, '#c3cbe8').box(x, CEIL - 0.44, FR + 0.14, 0.14, 0.07, 0.03, '#5de0ff', { e: 2.2 }); for (const s of [-1, 1]) k.box(x + s * 0.27, CEIL - 0.38, FR, 0.26, 0.04, 0.08, C.steel).box(x + s * 0.38, CEIL - 0.34, FR, 0.26, 0.03, 0.08, '#8f95b8'); }
      k.box(0, 0, BZ, 6.6, 1.5, 0.05, '#2c3a5c', { p: P.SHUTTER }).box(0, 1.42, BZ + 0.03, 6.8, 0.14, 0.06, C.hazard, { p: P.HAZARD });
      k.box(-4.02, 0, -0.5, 0.5, 0.9, 0.7, '#54628a', { p: P.PANEL }).box(-4.0, 0.9, -0.5, 0.56, 0.44, 0.6, '#2c3a5c').box(-3.98, 0.98, -0.18, 0.46, 0.28, 0.03, '#8fe0ff', { e: 1.3, p: P.SCREEN }).box(-4.0, 1.34, -0.4, 0.06, 0.3, 0.06, C.pale).box(-4.0, 1.6, -0.4, 0.14, 0.12, 0.14, C.red, { e: 2.2, p: P.FLICKER });
      for (let i = 0; i < 3; i++) k.box(4.02, i * 0.42, -0.4 + (i % 2) * 0.1, 0.56, 0.4, 0.6, ['#c98a3c', '#54628a', '#c98a3c'][i], { p: P.PANEL }).box(4.02, 0.14 + i * 0.42, -0.08 + (i % 2) * 0.1, 0.2, 0.12, 0.03, C.cream);
    }
  },
  // A reactor hall: basalt, open melt, beacons
  quantum_forge: {
    pat: P.PANEL, pillar: ['#5a2a2c', P.PANEL], belt: '#4a3038', rail: '#ff6a3a',
    dress(k) {
      k.box(0, CEIL - 0.24, FR, W - 0.4, 0.22, 0.1, '#5c3a3e', { p: P.PANEL });
      for (const x of [-3.5, -1.75, 0, 1.75, 3.5]) k.box(x, CEIL - 0.3, FR + 0.02, 0.24, 0.28, 0.14, C.hazard, { p: P.HAZARD });
      for (const x of [-2.63, 2.63]) k.box(x, CEIL - 0.32, FR, 0.3, 0.08, 0.2, C.steel).cyl(x, CEIL - 0.44, FR, 0.13, 0.2, 'y', '#ff3b3b', { e: 2.4, seg: 8 });
      for (const x of [-0.88, 0.88]) k.cyl(x, CEIL - 0.36, FR, 0.17, 0.08, 'z', C.pale, { seg: 10 }).box(x + 0.04, CEIL - 0.36, FR + 0.05, 0.04, 0.12, 0.02, C.red, { e: 1 });
      k.box(0, 0.02, BZ + 0.1, W - 0.3, 0.42, 0.1, '#ff6a2a', { e: 1.5, p: P.MELT });
      for (const s of [-1, 1]) k.box(s * 4.05, 0, -0.9, 0.42, CEIL, 0.3, '#ff6a2a', { e: 1.5, p: P.MELT }).box(s * 4.05, 0.7, -0.72, 0.6, 0.22, 0.12, '#5c3a3e', { p: P.PANEL }).box(s * 4.05, 1.4, -0.72, 0.6, 0.22, 0.12, '#5c3a3e', { p: P.PANEL }).box(s * 4.05, 0, -0.5, 0.66, 0.3, 0.5, '#2a181c');
    }
  },
  // A shrine around a caught star: void walls, gold arches, nothing touches the floor
  singularity_core: {
    pat: P.STARS, pillar: ['#caa24a', P.FLAT], belt: '#4a3a70', rail: '#ffd86a',
    dress(k) {
      const gold = '#e0b450';
      for (let i = 0; i < 5; i++) { const x = -3.5 + i * 1.75; k.box(x, CEIL - 0.1, FR, 1.7, 0.1, 0.12, gold); for (const s of [-1, 1]) k.box(x + s * 0.72, CEIL - 0.24, FR, 0.26, 0.14, 0.12, gold).box(x + s * 0.83, CEIL - 0.4, FR, 0.1, 0.18, 0.12, gold); k.box(x, CEIL - 0.22, FR, 0.14, 0.14, 0.12, '#c9a4ff', { e: 2 }).box(x, CEIL - 0.3, FR, 0.07, 0.09, 0.07, '#ffffff', { e: 2 }); }
      for (const s of [-1, 1]) { k.box(s * 4.0, 0, -0.1, 0.46, 0.2, 0.5, gold).box(s * 4.0, 0.2, -0.1, 0.34, 1.05, 0.36, '#2a1a4a').box(s * 4.0, 1.25, -0.1, 0.22, 0.2, 0.24, gold); for (let q = 0; q < 4; q++) k.box(s * 4.0 + (q % 2 ? 0.05 : -0.04), 0.34 + q * 0.23, 0.1, 0.16, 0.08, 0.03, '#ffd86a', { e: 1.7 }); }
      k.box(0, 0.24, BZ + 0.03, W - 0.4, 0.07, 0.06, gold).box(0, 1.35, BZ + 0.03, W - 0.4, 0.07, 0.06, gold);
    }
  }
};

// ---- One tower floor ----------------------------------------------------------
export function buildFloor(k, id, accent) {
  const [wall, floor, lamp] = ROOM[id], R = ROOMS[id], top = CEIL;
  k.box(0, -SLAB, 0, W + 0.3, SLAB, D + 0.2, '#2b2f52', { top: floor });
  k.box(0, -SLAB - 0.05, D / 2 + 0.06, W + 0.1, 0.06, 0.08, accent, { e: 1.5 });
  if (R.runway) for (let i = 0; i < 9; i++) k.box(-4 + i, 0.001, D / 2 - 0.05, 0.5, 0.03, 0.12, i % 2 ? '#ffffff' : '#ffd24a', { e: 1.2 });
  else k.box(0, 0.001, D / 2 - 0.05, W - 0.4, 0.02, 0.16, C.hazard, { p: P.HAZARD });
  k.box(0, 0, -D / 2 - 0.1, W, top, 0.2, wall, { p: R.pat, e: R.pat === P.STARS ? 0.5 : 0 });
  k.box(0, 0, BZ - 0.02, W - 0.3, 0.24, 0.06, C.ink).box(0, 0.24, BZ - 0.02, W - 0.3, 0.05, 0.07, accent, { e: 0.35 });
  for (const s of [-1, 1]) {
    k.box(s * (W / 2 + 0.02), 0, -0.1, 0.24, top, D - 0.1, wall, { p: R.pat === P.STARS ? P.FLAT : R.pat });
    k.box(s * (W / 2 + 0.02), 0, D / 2 - 0.06, 0.36, top, 0.3, R.pillar[0], { p: R.pillar[1] });
    k.box(s * (W / 2 + 0.02), 0.5, D / 2 + 0.1, 0.12, 0.5, 0.03, s < 0 ? accent : R.rail, { e: 1.1, p: P.FLICKER });
  }
  // Ceiling lamps: these stay where the shader's light formula expects them
  k.box(0, top - 0.1, -0.5, W - 0.4, 0.08, 0.36, C.ink, { p: P.GRATE });
  for (const x of [-2.9, 0, 2.9]) k.box(x, top - 0.2, 0.55, 0.05, 0.2, 0.05, C.ink).box(x, top - 0.32, 0.55, R.strip ? 2.4 : 0.7, 0.12, 0.34, C.ink).box(x, top - 0.36, 0.55, R.strip ? 2.3 : 0.58, 0.05, 0.26, lamp, { e: 2.6 });
  R.dress(k, accent);
  // Conveyor across the front
  k.box(0, 0.3, 1.02, W - 0.35, 0.1, 0.62, R.belt, { p: P.BELT });
  k.box(0, 0.22, 1.36, W - 0.35, 0.16, 0.06, R.rail).box(0, 0.22, 0.68, W - 0.35, 0.16, 0.06, C.steel);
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
export function buildPedestrian(k) {
  k.box(0, 0, 0, 0.2, 0.26, 0.16, C.ink).box(0, 0.24, 0, 0.28, 0.32, 0.22, '#8a86a8').box(0, 0.56, 0, 0.2, 0.18, 0.18, '#d8a888').box(0.12, 0.4, 0.08, 0.04, 0.6, 0.04, C.light);
  k.cyl(0.08, 0.98, 0.02, 0.42, 0.18, 'y', '#ffffff', { e: 0.45, seg: 8, r2: 0.06 });
}
// Every floor has its own crew. No id = the dock hand.
export function buildWorker(k, id) {
  const legs = c => k.box(-0.08, 0, 0, 0.09, 0.13, 0.13, c).box(0.08, 0, 0, 0.09, 0.13, 0.13, c), arms = c => k.box(-0.19, 0.16, 0.02, 0.08, 0.2, 0.1, c).box(0.19, 0.16, 0.02, 0.08, 0.2, 0.1, c), body = c => k.box(0, 0.12, 0, 0.3, 0.28, 0.24, c);
  if (id === 'wafer_etcher') { // sealed white suit, green visor
    legs('#dfeeea'); arms('#dfeeea'); body('#f0fbf7'); k.box(0, 0.4, 0, 0.32, 0.28, 0.28, '#f0fbf7').box(0, 0.47, 0.14, 0.22, 0.13, 0.03, '#5de0b8', { e: 1.8 }).box(0, 0.16, -0.16, 0.2, 0.26, 0.1, '#8fc8b8');
  } else if (id === 'optic_spinner') { // black coat, big pink goggles
    legs('#1c1a30'); arms('#2c2848'); body('#2c2848'); k.box(0, 0.4, 0, 0.24, 0.2, 0.2, '#d8a888').box(0, 0.47, 0.1, 0.28, 0.1, 0.08, '#ff5fb8', { e: 2.4 }).box(0, 0.58, 0, 0.26, 0.06, 0.22, '#1c1a30');
  } else if (id === 'deck_stamper') { // hoodie and mohawk
    legs('#2a2440'); arms('#3f8a8a'); body('#3f8a8a'); k.box(0, 0.4, 0, 0.24, 0.2, 0.2, '#d8a070').box(0, 0.6, -0.02, 0.08, 0.16, 0.24, '#ff4a90', { e: 0.8 }).box(0, 0.24, 0.13, 0.14, 0.08, 0.02, '#ffd24a', { e: 1.2 });
  } else if (id === 'synapse_loom') { // lab coat, violet hair, glowing notes
    legs('#3a3a60'); arms('#e6e0f4'); body('#e6e0f4'); k.box(0, 0.4, 0, 0.22, 0.18, 0.2, '#c89878').box(0, 0.55, -0.02, 0.28, 0.1, 0.26, '#a05ae0').box(-0.12, 0.36, -0.08, 0.06, 0.22, 0.12, '#a05ae0').box(0.2, 0.26, 0.14, 0.14, 0.16, 0.03, '#6ff0dc', { e: 1.6 });
  } else if (id === 'drone_foundry') { // marshal with light batons
    legs('#2c3a5c'); arms('#ff8a3a'); body('#ff8a3a'); k.box(0, 0.22, 0.13, 0.3, 0.05, 0.02, '#fff3c0', { e: 1 }).box(0, 0.4, 0, 0.24, 0.2, 0.2, '#d8a888').box(0, 0.52, 0, 0.3, 0.1, 0.26, '#cfe0ff');
    for (const s of [-1, 1]) k.box(s * 0.24, 0.34, 0.06, 0.06, 0.26, 0.06, '#ff5a4a', { e: 2.4 });
  } else if (id === 'quantum_forge') { // silver heat suit, amber visor
    legs('#8f95b8'); arms('#c3c8dc'); body('#c3c8dc'); k.box(0, 0.4, 0, 0.3, 0.28, 0.26, '#d8dcea').box(0, 0.46, 0.13, 0.2, 0.12, 0.03, '#ffa03a', { e: 2 }).box(0, 0.12, 0.13, 0.2, 0.18, 0.02, '#8a4a3a');
  } else if (id === 'singularity_core') { // robed keeper with a halo
    k.box(0, 0, 0, 0.32, 0.18, 0.26, '#5a3a9a').box(0, 0.18, 0, 0.27, 0.22, 0.22, '#6a48b0').box(0, 0.4, 0, 0.24, 0.22, 0.22, '#3a2468').box(0, 0.44, 0.11, 0.13, 0.1, 0.02, '#ffe9a0', { e: 2 }).ring(0, 0.76, 0, 0.17, 0.05, 'y', '#ffd86a', { e: 2.2, seg: 10 });
  } else { // hard hat (scrap pit and the dock)
    legs(C.dark); arms(C.steel); body(id ? '#c97a4a' : C.pale); k.box(0, 0.4, 0, 0.26, 0.2, 0.22, id ? '#d8a888' : C.hazard).box(0.02, 0.46, 0.12, 0.18, 0.08, 0.03, '#7ff5e0', { e: 2 }).box(0, 0.58, 0, 0.32, 0.09, 0.28, C.hazard).box(0, 0.67, 0, 0.18, 0.05, 0.18, C.hazard);
  }
}
export function kitGeo(fn, ...args) { const k = new Kit(); fn(k, ...args); return k.geometry(); }
