// ============================================================================
// NEONFORGE // LOWER LEVELS — Gritty 3D Pixel-Cyberpunk Workshop Engine
// Aesthetic: Probably Stolen (gritty matte weathered pixel-3D, rust, grime,
// warm dim tungsten lamps, shadows) x Egg, Inc. (multi-bay Truck Loading Docks
// + prominent mechanical lever) x The Tower (clean deep incremental HUD).
// ============================================================================

import * as THREE from '../vendor/three.module.min.js';

// ---- PROCEDURAL INDUSTRIAL AUDIO SYNTH ----
class SoundSynth {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }
  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
  play(kind) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = (type, f1, f2, dur, vol = 0.07, delay = 0) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, now + delay);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + delay + dur);
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + delay);
      o.stop(now + delay + dur);
    };
    if (kind === 'tap') {
      osc('triangle', 210, 340, 0.05, 0.045);
      osc('square', 110, 82, 0.035, 0.02);
    } else if (kind === 'lever_pull') {
      osc('sawtooth', 145, 48, 0.14, 0.09);
      osc('square', 84, 56, 0.10, 0.065, 0.025);
      osc('triangle', 260, 420, 0.08, 0.04, 0.045);
    } else if (kind === 'lever_release') {
      osc('triangle', 200, 115, 0.08, 0.05);
      osc('square', 120, 175, 0.04, 0.025, 0.025);
    } else if (kind === 'crit') {
      osc('square', 460, 920, 0.09, 0.06);
      osc('triangle', 680, 1180, 0.11, 0.045, 0.035);
    } else if (kind === 'buy') {
      osc('square', 280, 410, 0.065, 0.055);
      osc('square', 410, 590, 0.08, 0.045, 0.045);
    } else if (kind === 'upgrade') {
      osc('triangle', 340, 460, 0.09, 0.06);
      osc('triangle', 460, 580, 0.09, 0.06, 0.075);
      osc('triangle', 580, 720, 0.14, 0.07, 0.15);
    } else if (kind === 'milestone' || kind === 'medal') {
      [440, 554, 659, 880].forEach((f, i) => osc('square', f, f * 1.01, 0.13, 0.055, i * 0.065));
    } else if (kind === 'drone') {
      osc('sawtooth', 760, 200, 0.15, 0.075);
      osc('square', 520, 1080, 0.13, 0.055, 0.055);
    } else if (kind === 'reboot') {
      osc('sawtooth', 110, 52, 0.32, 0.095);
      [220, 277, 330, 440, 659].forEach((f, i) => osc('triangle', f, f * 1.02, 0.22, 0.06, 0.1 + i * 0.075));
    }
  }
}
window.SFX = new SoundSynth();

// ---- DETERMINISTIC GRITTY PIXEL-ART TEXTURE FACTORY ----
function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function addGrit(ctx, w, h, seed, amount = 0.14, rustSpots = 6) {
  const rnd = seededRand(seed);
  // Fine soot / dust / weathered paint grain
  const count = Math.floor(w * h * amount);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rnd() * w);
    const y = Math.floor(rnd() * h);
    const dark = rnd() > 0.38;
    ctx.fillStyle = dark
      ? `rgba(8, 10, 12, ${(0.12 + rnd() * 0.24).toFixed(2)})`
      : `rgba(195, 185, 165, ${(0.05 + rnd() * 0.10).toFixed(2)})`;
    ctx.fillRect(x, y, 1, 1);
  }
  // Oxidized rust & oil stains
  for (let i = 0; i < rustSpots; i++) {
    const rx = Math.floor(rnd() * (w - 6));
    const ry = Math.floor(rnd() * (h - 6));
    const rw = 2 + Math.floor(rnd() * 6);
    const rh = 2 + Math.floor(rnd() * 8);
    ctx.fillStyle = rnd() > 0.4 ? 'rgba(92, 50, 28, 0.42)' : 'rgba(22, 20, 18, 0.38)';
    ctx.fillRect(rx, ry, rw, rh);
    if (rnd() > 0.5) {
      ctx.fillStyle = 'rgba(118, 65, 34, 0.30)';
      ctx.fillRect(rx + 1, ry + 1, Math.max(1, rw - 2), Math.max(1, rh - 2));
    }
  }
}

function makePixelTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

// ---- GRITTY FULL-SCREEN 3D PIXEL-CYBERPUNK WORKSHOP ENGINE ----
class DioramaRenderer {
  constructor(canvas, engine, onInteract, onOpenTab) {
    this.canvas = canvas;
    this.engine = engine;
    this.onInteract = onInteract;
    this.onOpenTab = onOpenTab;
    this.clock = 0;

    // Tactile smooth lever & camera pan state
    this.holdingLever = false;
    this.holdAccum = 0;
    this.leverAngle = -0.44;
    this.leverTarget = -0.44;
    this.leverShake = 0;
    this.panX = 0;
    this.panTarget = 0;
    this.draggingPan = false;
    this.dragStartX = 0;
    this.dragStartPan = 0;
    this.dragMoved = false;

    this.beltItems = [];
    this.dockChuteItems = [];
    this.sparks = [];
    this.popups = [];
    this.itemSpawnAccum = 0;
    this.laserLife = 0;
    this.laserMesh = null;
    this.crtAccum = 0;
    this.nextDockIdx = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    // Minimal crisp 2D overlay (only +₡ popups, Golden Drone reticle, subtle lever label when tutorial step 0)
    this.overlay = document.createElement('canvas');
    this.overlay.className = 'diorama-overlay';
    this.canvas.parentElement.appendChild(this.overlay);
    this.octx = this.overlay.getContext('2d');

    this.initTextures();
    this.initThree();
    this.buildWorkshopShell();
    this.buildSkylineWindow();
    this.buildBackWallProps();
    this.buildConveyor();
    this.buildMachineBays();
    this.buildTruckLoadingDocks();
    this.buildForegroundWorkbench();
    this.buildUpgradeVisuals();
    this.buildGoldenDrone();
    this.bindInput();
    this.resize();
  }

  initTextures() {
    this.tex = {};

    // 1. Gritty Oil-Stained Concrete & Riveted Steel Floor
    this.tex.floor = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#262b2d';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#2e3436';
      g.fillRect(2, 2, 28, 28);
      g.fillRect(34, 34, 28, 28);
      g.fillStyle = '#23282a';
      g.fillRect(34, 2, 28, 28);
      g.fillRect(2, 34, 28, 28);
      // Grate lines
      g.fillStyle = '#181c1e';
      for (let y = 6; y < 60; y += 6) {
        g.fillRect(5, y, 22, 2);
        g.fillRect(37, y, 22, 2);
      }
      // Subtle rivets
      g.fillStyle = '#4e575a';
      for (const [bx, by] of [[3,3],[28,3],[3,28],[28,28],[35,35],[60,35],[35,60],[60,60]]) {
        g.fillRect(bx, by, 2, 2);
      }
      addGrit(g, 64, 64, 101, 0.22, 10);
    }, 6, 5);

    // 2. Wet Rainy Concrete Tarmac (Truck Loading Yard)
    this.tex.asphalt = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#1d2124';
      g.fillRect(0, 0, 64, 64);
      // Cracks & tire skid marks
      g.fillStyle = '#15181a';
      g.fillRect(0, 12, 64, 5);
      g.fillRect(0, 44, 64, 5);
      g.fillStyle = '#272c30';
      g.fillRect(10, 26, 20, 2);
      g.fillRect(38, 28, 16, 1);
      addGrit(g, 64, 64, 202, 0.30, 8);
    }, 4, 4);

    // 3. Weathered Oxidized Bulkhead Wall (Probably Stolen Lower Levels)
    this.tex.wall = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#283032';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#313b3d';
      g.fillRect(2, 2, 60, 28);
      g.fillRect(2, 34, 60, 28);
      g.fillStyle = '#191f21';
      g.fillRect(0, 31, 64, 2);
      g.fillRect(31, 0, 2, 64);
      // Vertical rust drip streaks under panel seams
      g.fillStyle = '#573524';
      g.fillRect(12, 33, 4, 14);
      g.fillRect(46, 3, 5, 11);
      g.fillRect(24, 33, 3, 9);
      g.fillStyle = '#536064';
      for (let x = 5; x < 62; x += 12) {
        g.fillRect(x, 4, 2, 2);
        g.fillRect(x, 26, 2, 2);
        g.fillRect(x, 36, 2, 2);
        g.fillRect(x, 58, 2, 2);
      }
      addGrit(g, 64, 64, 303, 0.24, 12);
    }, 5, 3);

    // 4. Scuffed Steel & Dark Oak Workbench Counter (matte, heavily worn)
    this.tex.desk = makePixelTex(64, 32, (g) => {
      g.fillStyle = '#2b2825';
      g.fillRect(0, 0, 64, 32);
      g.fillStyle = '#35312c';
      g.fillRect(2, 2, 60, 28);
      g.fillStyle = '#1d1b19';
      g.fillRect(0, 0, 64, 2);
      g.fillRect(0, 30, 64, 2);
      // Scratches & coffee ring stain
      g.fillStyle = '#4c463f';
      g.fillRect(10, 9, 15, 1);
      g.fillRect(35, 20, 17, 1);
      g.fillStyle = '#593c28';
      g.fillRect(46, 7, 7, 6);
      g.fillStyle = '#8f6c3a';
      g.fillRect(3, 4, 2, 2); g.fillRect(59, 4, 2, 2);
      g.fillRect(3, 26, 2, 2); g.fillRect(59, 26, 2, 2);
      addGrit(g, 64, 32, 404, 0.22, 6);
    }, 3, 1);

    // 5. Gritty Rubber Industrial Conveyor Belt (dark ribbed rubber + faded ochre arrows)
    this.tex.belt = makePixelTex(64, 32, (g) => {
      g.fillStyle = '#1c2022';
      g.fillRect(0, 0, 64, 32);
      g.fillStyle = '#272c2f';
      for (let x = 0; x < 64; x += 8) g.fillRect(x, 2, 6, 28);
      g.fillStyle = '#131618';
      for (let x = 0; x < 64; x += 8) g.fillRect(x + 6, 0, 2, 32);
      // Worn muted ochre paint chevrons (NOT bright glowing neon!)
      g.fillStyle = '#9c7838';
      for (let i = 0; i < 5; i++) {
        g.fillRect(14 + i * 2, 11 + i, 2, 2);
        g.fillRect(14 + i * 2, 19 - i, 2, 2);
        g.fillRect(46 + i * 2, 11 + i, 2, 2);
        g.fillRect(46 + i * 2, 19 - i, 2, 2);
      }
      addGrit(g, 64, 32, 505, 0.22, 5);
    }, 4, 1);

    // 6. Heavily Weathered Muted Ochre/Charcoal Hazard Stripes
    this.tex.hazard = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#a87d2e';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#1d1f21';
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          if (((x + y) % 16) < 8) g.fillRect(x, y, 1, 1);
        }
      }
      addGrit(g, 32, 32, 606, 0.28, 6);
    }, 3, 1);

    // 7. Corrugated Roll-Up Dock Bay Shutter Door
    this.tex.shutter = makePixelTex(32, 48, (g) => {
      g.fillStyle = '#2d3438';
      g.fillRect(0, 0, 32, 48);
      for (let y = 0; y < 48; y += 4) {
        g.fillStyle = '#3c454a';
        g.fillRect(0, y, 32, 2);
        g.fillStyle = '#1d2225';
        g.fillRect(0, y + 2, 32, 1);
      }
      // Faded yellow safety bar at bottom
      g.fillStyle = '#8c6928';
      g.fillRect(0, 42, 32, 4);
      addGrit(g, 32, 48, 707, 0.24, 6);
    });

    // 8. Gritty Weathered Machine Housing Texture (vents, rust, chipped enamel)
    this.tex.machinePanel = makePixelTex(48, 48, (g) => {
      g.fillStyle = '#3b4448';
      g.fillRect(0, 0, 48, 48);
      g.fillStyle = '#2e3639';
      g.fillRect(3, 3, 42, 42);
      // Louver vents
      g.fillStyle = '#161b1d';
      for (let y = 8; y <= 20; y += 4) g.fillRect(6, y, 18, 2);
      // Small recessed amber/green status meter
      g.fillStyle = '#101c19';
      g.fillRect(28, 8, 12, 10);
      g.fillStyle = '#4cb888';
      g.fillRect(30, 11, 5, 2);
      g.fillStyle = '#c98e38';
      g.fillRect(30, 14, 8, 2);
      // Worn warning stencil
      g.fillStyle = '#9c752b';
      g.fillRect(6, 30, 14, 7);
      g.fillStyle = '#1a1d1f';
      g.fillRect(8, 32, 10, 3);
      // Rivets
      g.fillStyle = '#626f75';
      g.fillRect(4, 4, 2, 2); g.fillRect(42, 4, 2, 2);
      g.fillRect(4, 42, 2, 2); g.fillRect(42, 42, 2, 2);
      addGrit(g, 48, 48, 808, 0.25, 8);
    });

    // 9. Gritty Stenciled Shipping Crate (matte wood/steel cargo box — NO neon!)
    this.tex.crate = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#6e5033';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#7d5c3b';
      g.fillRect(3, 3, 26, 26);
      g.fillStyle = '#523922';
      g.fillRect(3, 10, 26, 2);
      g.fillRect(3, 20, 26, 2);
      // Dark steel edge brackets
      g.fillStyle = '#333b40';
      g.fillRect(0, 0, 32, 3); g.fillRect(0, 29, 32, 3);
      g.fillRect(0, 0, 3, 32); g.fillRect(29, 0, 3, 32);
      // Paper shipping manifest label
      g.fillStyle = '#c4baa3';
      g.fillRect(8, 12, 14, 7);
      g.fillStyle = '#242424';
      g.fillRect(10, 14, 2, 3); g.fillRect(13, 14, 1, 3); g.fillRect(16, 14, 4, 3);
      addGrit(g, 32, 32, 909, 0.22, 4);
    });

    // 10. Gritty Belt Item Textures (matte weathered scrap, dark PCB box, brass coil, military deck)
    this.tex.scrapItem = makePixelTex(24, 24, (g) => {
      g.fillStyle = '#4e5559';
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = '#6b422a';
      g.fillRect(3, 4, 10, 8);
      g.fillStyle = '#2d3336';
      g.fillRect(0, 11, 24, 3);
      g.fillStyle = '#8f7245';
      g.fillRect(14, 15, 6, 5);
      addGrit(g, 24, 24, 910, 0.25, 3);
    });

    this.tex.pcbItem = makePixelTex(24, 24, (g) => {
      g.fillStyle = '#1f362c';
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = '#2a4a3c';
      g.fillRect(2, 2, 20, 20);
      g.fillStyle = '#a8843b';
      g.fillRect(4, 5, 16, 2);
      g.fillRect(4, 15, 12, 2);
      g.fillStyle = '#1a1e20';
      g.fillRect(8, 8, 8, 6);
      addGrit(g, 24, 24, 911, 0.16, 2);
    });

    this.tex.caseItem = makePixelTex(24, 24, (g) => {
      g.fillStyle = '#38403b';
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = '#242926';
      g.fillRect(2, 10, 20, 4);
      g.fillStyle = '#9e7a3c';
      g.fillRect(5, 9, 4, 6);
      g.fillRect(15, 9, 4, 6);
      addGrit(g, 24, 24, 912, 0.22, 3);
    });

    // 11. Gritty Weathered Box-Truck Trailer Side Texture (corrugated steel + stenciled "SEC-09")
    this.tex.trailerSide = makePixelTex(64, 40, (g) => {
      g.fillStyle = '#454e4c';
      g.fillRect(0, 0, 64, 40);
      for (let x = 2; x < 62; x += 6) {
        g.fillStyle = '#515c59';
        g.fillRect(x, 3, 3, 34);
        g.fillStyle = '#333b39';
        g.fillRect(x + 3, 3, 1, 34);
      }
      // Rust along bottom skirt
      g.fillStyle = '#633c26';
      g.fillRect(0, 33, 64, 7);
      // Faded stencil stripe & number
      g.fillStyle = '#a37e37';
      g.fillRect(0, 26, 64, 4);
      g.fillStyle = '#d4ccb8';
      g.font = 'bold 9px monospace';
      g.fillText('SEC-09', 14, 18);
      addGrit(g, 64, 40, 1010, 0.26, 8);
    });

    // 12. Weathered SYNTH-COLA Vending Machine (toned down & grimy, Probably Stolen vibe!)
    this.tex.vending = makePixelTex(48, 80, (g) => {
      g.fillStyle = '#66282e';
      g.fillRect(0, 0, 48, 80);
      g.fillStyle = '#7d333b';
      g.fillRect(2, 2, 44, 76);
      g.fillStyle = '#181e21';
      g.fillRect(4, 4, 40, 12);
      g.fillStyle = '#d49a45';
      g.font = 'bold 9px monospace';
      g.textAlign = 'center';
      g.fillText('SYNTH', 24, 13);
      g.fillStyle = '#18282b';
      g.fillRect(5, 19, 26, 36);
      const cols = ['#56a887', '#c78c3c', '#a8424b', '#4d8ca3'];
      for (let r = 0; r < 4; r++) {
        g.fillStyle = '#253136';
        g.fillRect(6, 26 + r * 8, 24, 1);
        for (let c = 0; c < 4; c++) {
          g.fillStyle = cols[(r + c) % cols.length];
          g.fillRect(7 + c * 6, 21 + r * 8, 4, 5);
        }
      }
      g.fillStyle = '#252c30';
      g.fillRect(34, 21, 10, 28);
      g.fillStyle = '#56b58f';
      g.fillRect(36, 24, 6, 3);
      g.fillStyle = '#121618';
      g.fillRect(6, 60, 36, 13);
      addGrit(g, 48, 80, 1111, 0.24, 7);
    });

    // 13. Torn Grungy Wall Posters
    this.tex.poster1 = makePixelTex(48, 64, (g) => {
      g.fillStyle = '#b5a482';
      g.fillRect(0, 0, 48, 64);
      g.fillStyle = '#222a2e';
      g.fillRect(3, 3, 42, 58);
      g.fillStyle = '#8c353d';
      g.fillRect(3, 3, 42, 13);
      g.fillStyle = '#e0d3b6';
      g.font = 'bold 8px monospace';
      g.textAlign = 'center';
      g.fillText('SECTOR 09', 24, 12);
      g.fillStyle = '#b88537';
      g.fillRect(14, 22, 20, 18);
      g.fillStyle = '#1b2024';
      g.fillRect(17, 27, 5, 4);
      g.fillRect(26, 27, 5, 4);
      g.fillStyle = '#d4c7a9';
      g.font = 'bold 6px monospace';
      g.fillText('NO REFUNDS', 24, 52);
      g.fillStyle = '#9c8860';
      g.fillRect(0, 0, 9, 4); g.fillRect(39, 0, 9, 4);
      addGrit(g, 48, 64, 1212, 0.24, 5);
    });

    this.tex.poster2 = makePixelTex(48, 48, (g) => {
      g.fillStyle = '#243030';
      g.fillRect(0, 0, 48, 48);
      g.strokeStyle = '#598f79';
      g.lineWidth = 2;
      g.strokeRect(2, 2, 44, 44);
      g.fillStyle = '#c79340';
      g.font = 'bold 7px monospace';
      g.textAlign = 'center';
      g.fillText('PROBABLY', 24, 15);
      g.fillStyle = '#7bc2a4';
      g.fillText('LEGAL™', 24, 25);
      g.fillStyle = '#8a3940';
      g.fillRect(8, 31, 32, 9);
      g.fillStyle = '#e6dcc5';
      g.font = 'bold 6px monospace';
      g.fillText('DOCKS 1-3', 24, 38);
      addGrit(g, 48, 48, 1313, 0.24, 5);
    });

    // 14. Painted Industrial "TRUCK DOCKS" Signboard (matte painted steel, not neon!)
    this.tex.signDock = makePixelTex(128, 40, (g) => {
      g.fillStyle = '#22282b';
      g.fillRect(0, 0, 128, 40);
      g.strokeStyle = '#8c6928';
      g.lineWidth = 3;
      g.strokeRect(2, 2, 124, 36);
      g.fillStyle = '#d9b56c';
      g.font = 'bold 14px monospace';
      g.textAlign = 'center';
      g.fillText('TRUCK DOCKS', 64, 20);
      g.fillStyle = '#83a399';
      g.font = 'bold 9px monospace';
      g.fillText('BAY 01 · 02 · 03', 64, 33);
      addGrit(g, 128, 40, 1414, 0.22, 6);
    });

    // 15. Cast-Iron Lever Housing Faceplate (gritty dark metal + brass bolts)
    this.tex.leverPlate = makePixelTex(112, 44, (g) => {
      g.fillStyle = '#23282b';
      g.fillRect(0, 0, 112, 44);
      g.strokeStyle = '#5c666b';
      g.lineWidth = 2;
      g.strokeRect(2, 2, 108, 40);
      // Faded hazard accents only on thin left/right edges
      g.fillStyle = '#99722a';
      g.fillRect(4, 4, 8, 36);
      g.fillRect(100, 4, 8, 36);
      g.fillStyle = '#1b1e20';
      for (let y = 4; y < 40; y += 8) {
        g.fillRect(4, y, 8, 4);
        g.fillRect(100, y + 4, 8, 4);
      }
      g.fillStyle = '#d6b26f';
      g.font = 'bold 11px monospace';
      g.textAlign = 'center';
      g.fillText('OVERCLOCK', 56, 20);
      g.fillStyle = '#88999e';
      g.font = 'bold 8px monospace';
      g.fillText('PULL & HOLD', 56, 33);
      addGrit(g, 112, 44, 1515, 0.22, 4);
    });

    // 16. Live Phosphor-Green CRT Monitor Screen (subtle realistic scanline glow)
    this.crtCanvas = document.createElement('canvas');
    this.crtCanvas.width = 96;
    this.crtCanvas.height = 64;
    this.crtCtx = this.crtCanvas.getContext('2d');
    this.crtCtx.imageSmoothingEnabled = false;
    this.tex.crtScreen = new THREE.CanvasTexture(this.crtCanvas);
    this.tex.crtScreen.magFilter = THREE.NearestFilter;
    this.tex.crtScreen.minFilter = THREE.NearestFilter;
    this.tex.crtScreen.colorSpace = THREE.SRGBColorSpace;
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x111619);
    this.scene.fog = new THREE.FogExp2(0x13191c, 0.028);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 80);
    this.camera.position.set(0, 4.35, 10.6);
    this.camera.lookAt(0, 1.85, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    // Real grounded shadows eliminate the "floating glowy polygon" look!
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // ---- GRITTY, MOODY, SHADOWED "PROBABLY STOLEN" WORKSHOP LIGHTING ----
    // Soft overcast cool-warm bounce (matte & readable on mobile, ZERO neon blowout!)
    this.scene.add(new THREE.HemisphereLight(0xc9b698, 0x263138, 1.25));
    this.scene.add(new THREE.AmbientLight(0x69767d, 0.78));

    // Main Warm Overhead Tungsten Shop Key Light WITH real 3D shadows!
    const keyLight = new THREE.DirectionalLight(0xe6be84, 1.95);
    keyLight.position.set(-2.5, 9.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 6.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0006;
    this.scene.add(keyLight);

    // Subtle rainy blue-grey dust light coming through the blast window
    const windowRim = new THREE.DirectionalLight(0x7a96a6, 0.85);
    windowRim.position.set(3.5, 5.5, -6);
    this.scene.add(windowRim);

    // Focused warm tungsten desk work-lamp over the 3D Cast-Iron Lever & Workbench
    this.deskLight = new THREE.PointLight(0xdda458, 3.2, 9.5, 1.35);
    this.deskLight.position.set(0.25, 3.1, 6.3);
    this.scene.add(this.deskLight);

    // Overhead shop lamp (subtly warms deeper amber-orange during Overclock!)
    this.overclockLight = new THREE.PointLight(0xd99b4e, 2.4, 12, 1.35);
    this.overclockLight.position.set(-0.6, 4.1, 0.4);
    this.scene.add(this.overclockLight);

    // Warm tungsten dock canopy floodlight illuminating Truck Bays 1–3 cleanly
    this.dockLight = new THREE.PointLight(0xdcb880, 3.6, 10, 1.25);
    this.dockLight.position.set(1.75, 2.35, 0.25);
    this.scene.add(this.dockLight);
  }

  buildWorkshopShell() {
    // Left Workshop Concrete/Grated Floor (x < +0.85)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 16),
      new THREE.MeshStandardMaterial({ map: this.tex.floor, roughness: 0.88, metalness: 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-4.9, 0, 1.8);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Right Outdoor/Open Wet Asphalt Truck Freight Yard (x >= +0.85)
    const tarmac = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 16),
      new THREE.MeshStandardMaterial({ map: this.tex.asphalt, roughness: 0.78, metalness: 0.12 })
    );
    tarmac.rotation.x = -Math.PI / 2;
    tarmac.position.set(6.85, 0.005, 1.8);
    tarmac.receiveShadow = true;
    this.scene.add(tarmac);

    // Lower back bulkhead wall (workshop side)
    const wallMat = new THREE.MeshStandardMaterial({ map: this.tex.wall, roughness: 0.88, metalness: 0.14 });
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.45, 0.35), wallMat);
    lowerWall.position.set(-4.35, 1.225, -2.55);
    lowerWall.receiveShadow = true;
    this.scene.add(lowerWall);

    // Structural riveted steel pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x313a3d, roughness: 0.8, metalness: 0.22 });
    for (const px of [-4.6, -2.65, 0.88, 3.65]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.38, 6.6, 0.50), pillarMat);
      p.position.set(px, 3.3, -2.42);
      p.castShadow = true;
      p.receiveShadow = true;
      this.scene.add(p);
    }

    const header = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 0.60), pillarMat);
    header.position.set(0, 5.75, -2.35);
    this.scene.add(header);

    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.20, 0.48),
      new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.82, metalness: 0.1 })
    );
    sill.position.set(-2.7, 2.46, -2.36);
    this.scene.add(sill);

    // Upper Grated Catwalk Mezzanine (for Tier 5–8 Machines)
    const mezzMat = new THREE.MeshStandardMaterial({ map: this.tex.floor, roughness: 0.85, metalness: 0.18 });
    const mezzDeck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 1.40), mezzMat);
    mezzDeck.position.set(-0.95, 2.25, -1.65);
    mezzDeck.castShadow = true;
    mezzDeck.receiveShadow = true;
    this.scene.add(mezzDeck);

    const strutMat = new THREE.MeshStandardMaterial({ color: 0x3a4448, roughness: 0.78, metalness: 0.25 });
    for (const sx of [-2.4, 0.5]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.14), strutMat);
      st.position.set(sx, 1.125, -1.0);
      st.castShadow = true;
      this.scene.add(st);
    }
    // Worn muted ochre safety railing
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9c762e, roughness: 0.75, metalness: 0.18 });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.055, 0.055), railMat);
    topRail.position.set(-0.95, 2.70, -0.98);
    this.scene.add(topRail);
    for (let rx = -2.45; rx <= 0.55; rx += 0.75) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), railMat);
      post.position.set(rx, 2.48, -0.98);
      this.scene.add(post);
    }

    // Hanging Industrial Caged Tungsten Lamps (warm realistic filaments, NOT blinding orbs)
    this.lampBulbs = [];
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x161a1c });
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.75, metalness: 0.3 });
    for (const lx of [-1.65, -0.15, 1.65]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), cordMat);
      cord.position.set(lx, 5.2, 0.15);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.20, 8), shadeMat);
      shade.position.set(lx, 4.55, 0.15);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xe8c488, emissive: 0xc98b36, emissiveIntensity: 1.15
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bulbMat);
      bulb.position.set(lx, 4.46, 0.15);
      this.scene.add(cord, shade, bulb);
      this.lampBulbs.push(bulbMat);
    }

    // Dangling Insulated Power Cables
    const cableMat1 = new THREE.MeshStandardMaterial({ color: 0x181c1f, roughness: 0.9 });
    const cableMat2 = new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.85 });
    const curves = [
      [new THREE.Vector3(-4.2, 5.1, -2.1), new THREE.Vector3(-2.6, 4.35, -2.0), new THREE.Vector3(-1.2, 5.0, -2.1)],
      [new THREE.Vector3(-1.0, 5.2, -2.1), new THREE.Vector3(0.6, 4.5, -2.0), new THREE.Vector3(2.4, 5.1, -2.1)],
      [new THREE.Vector3(-2.6, 2.35, -2.2), new THREE.Vector3(-1.3, 1.95, -2.15), new THREE.Vector3(0.1, 2.35, -2.2)]
    ];
    curves.forEach((pts, i) => {
      const curve = new THREE.QuadraticBezierCurve3(pts[0], pts[1], pts[2]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.032, 6, false), i === 2 ? cableMat2 : cableMat1);
      this.scene.add(tube);
    });
  }

  buildSkylineWindow() {
    // Moody smoky Lower-Levels industrial chasm outside the blast window
    const towerPalette = [0x171e22, 0x1c2429, 0x20282c, 0x192024];
    const dimLights = [0xb3823e, 0x4b8778, 0x8f4646, 0x5c7c8a];

    for (let i = 0; i < 16; i++) {
      const bx = -8.5 + i * 1.15 + (i % 2) * 0.2;
      const bw = 0.72 + (i % 3) * 0.34;
      const bh = 3.8 + ((i * 19) % 7) * 0.78;
      const bz = -6.8 - (i % 4) * 2.4;

      const b = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bw * 0.8),
        new THREE.MeshStandardMaterial({ color: towerPalette[i % towerPalette.length], roughness: 0.92 })
      );
      b.position.set(bx, 1.2 + bh * 0.5, bz);
      this.scene.add(b);

      // Subtle dim apartment lights (NOT blinding neon!)
      const wMat = new THREE.MeshBasicMaterial({ color: dimLights[i % dimLights.length] });
      for (let r = 0; r < 3; r++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.55, 0.065, 0.04), wMat);
        strip.position.set(bx, 2.7 + r * 0.78 + (i % 2) * 0.25, bz + bw * 0.42);
        this.scene.add(strip);
      }
    }

    // Distant slow sky-barges
    this.skyCars = [];
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.075, 0.10),
        new THREE.MeshBasicMaterial({ color: dir > 0 ? 0xc99242 : 0x5f9c8c })
      );
      car.position.set(-7 + i * 3.1, 3.2 + (i % 3) * 0.70, -5.0 - (i % 2) * 1.6);
      this.scene.add(car);
      this.skyCars.push({ mesh: car, dir, speed: 1.0 + (i % 3) * 0.45 });
    }

    // Gritty atmospheric rain streaks
    const rainCount = 90;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 13;
      rainPos[i * 3 + 1] = 2.4 + Math.random() * 4.2;
      rainPos[i * 3 + 2] = -3.2 - Math.random() * 3.5;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x7c989e, size: 0.075, transparent: true, opacity: 0.42 })
    );
    this.scene.add(this.rainPoints);
  }

  buildBackWallProps() {
    // Grimy SYNTH-COLA Vending Machine on far left wall
    const vendSide = new THREE.MeshStandardMaterial({ color: 0x542228, roughness: 0.82, metalness: 0.18 });
    const vendFront = new THREE.MeshStandardMaterial({ map: this.tex.vending, roughness: 0.72, metalness: 0.12 });
    const vend = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 1.58, 0.58),
      [vendSide, vendSide, vendSide, vendSide, vendFront, vendSide]
    );
    vend.position.set(-2.62, 0.79, -1.95);
    vend.castShadow = true;
    vend.receiveShadow = true;
    this.scene.add(vend);

    // Torn wall posters
    const p1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.86),
      new THREE.MeshStandardMaterial({ map: this.tex.poster1, roughness: 0.92 })
    );
    p1.position.set(-2.65, 3.35, -2.14);
    p1.rotation.z = 0.04;
    this.scene.add(p1);

    const p2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.66),
      new THREE.MeshStandardMaterial({ map: this.tex.poster2, roughness: 0.92 })
    );
    p2.position.set(0.88, 3.45, -2.14);
    p2.rotation.z = -0.05;
    this.scene.add(p2);

    // Rusted Breaker Box with tiny realistic blinking LED
    const breaker = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.62, 0.20),
      new THREE.MeshStandardMaterial({ color: 0x394347, roughness: 0.82, metalness: 0.22 })
    );
    breaker.position.set(0.88, 2.05, -2.18);
    breaker.castShadow = true;
    this.scene.add(breaker);
    this.breakerLedMat = new THREE.MeshBasicMaterial({ color: 0x4cb888 });
    const bLed = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.04), this.breakerLedMat);
    bLed.position.set(1.0, 2.22, -2.07);
    this.scene.add(bLed);
  }

  buildConveyor() {
    this.conveyorGroup = new THREE.Group();
    this.conveyorGroup.position.set(-0.88, 0, 0.52);

    const legMat = new THREE.MeshStandardMaterial({ color: 0x353e42, roughness: 0.82, metalness: 0.24 });
    for (const lx of [-1.35, -0.45, 0.45, 1.35]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.88, 0.98), legMat);
      leg.position.set(lx, 0.44, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      this.conveyorGroup.add(leg);
    }

    // Matte weathered steel side rails (subtle paint trim upgrades by tier — no blinding glow!)
    this.railMat = new THREE.MeshStandardMaterial({
      color: 0x455054, roughness: 0.72, metalness: 0.28
    });
    for (const rz of [-0.46, 0.46]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.20, 0.10), this.railMat);
      rail.position.set(0, 0.92, rz);
      rail.castShadow = true;
      rail.receiveShadow = true;
      this.conveyorGroup.add(rail);
    }

    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.10, 0.84),
      new THREE.MeshStandardMaterial({ map: this.tex.belt, roughness: 0.88, metalness: 0.08 })
    );
    belt.position.set(0, 0.92, 0);
    belt.receiveShadow = true;
    this.conveyorGroup.add(belt);

    this.rollers = [];
    const rollerGeo = new THREE.CylinderGeometry(0.085, 0.085, 1.04, 8);
    rollerGeo.rotateX(Math.PI / 2);
    const rollerMat = new THREE.MeshStandardMaterial({ color: 0x5c686e, roughness: 0.65, metalness: 0.35 });
    for (let i = 0; i < 7; i++) {
      const r = new THREE.Mesh(rollerGeo, rollerMat);
      r.position.set(-1.3 + i * 0.43, 0.82, 0);
      this.conveyorGroup.add(r);
      this.rollers.push(r);
    }

    // Gritty matte cargo geometries & textures (ZERO glowing plastic blocks!)
    this.itemGeos = {
      scrap_bot: new THREE.BoxGeometry(0.26, 0.18, 0.24),
      wafer_etcher: new THREE.BoxGeometry(0.28, 0.10, 0.26),
      optic_spinner: new THREE.CylinderGeometry(0.12, 0.12, 0.22, 10),
      deck_stamper: new THREE.BoxGeometry(0.32, 0.13, 0.22),
      synapse_loom: new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8),
      drone_foundry: new THREE.BoxGeometry(0.28, 0.22, 0.28),
      quantum_forge: new THREE.BoxGeometry(0.26, 0.24, 0.26),
      singularity_core: new THREE.BoxGeometry(0.28, 0.26, 0.28)
    };

    this.itemMats = {
      scrap_bot: new THREE.MeshStandardMaterial({ map: this.tex.scrapItem, roughness: 0.85, metalness: 0.22 }),
      wafer_etcher: new THREE.MeshStandardMaterial({ map: this.tex.pcbItem, roughness: 0.72, metalness: 0.18 }),
      optic_spinner: new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.58, metalness: 0.42 }),
      deck_stamper: new THREE.MeshStandardMaterial({ map: this.tex.caseItem, roughness: 0.80, metalness: 0.20 }),
      synapse_loom: new THREE.MeshStandardMaterial({ color: 0x5e506b, roughness: 0.68, metalness: 0.25 }),
      drone_foundry: new THREE.MeshStandardMaterial({ map: this.tex.crate, roughness: 0.84, metalness: 0.12 }),
      quantum_forge: new THREE.MeshStandardMaterial({ map: this.tex.crate, color: 0xc2b08a, roughness: 0.78, metalness: 0.2 }),
      singularity_core: new THREE.MeshStandardMaterial({ map: this.tex.crate, color: 0xd4b26a, roughness: 0.72, metalness: 0.28 })
    };

    this.scene.add(this.conveyorGroup);
  }

  buildMachineBays() {
    // Gritty industrial muted paint schemes per machine tier (matte steel + rusted enamel!)
    const specs = [
      { id: 'scrap_bot',     x: -2.02, y: 0,    z: -0.52, col: 0x4c6e5f, accent: 0xc48b3b, kind: 'welder',  label: 'SCRAP BOT' },
      { id: 'wafer_etcher',  x: -1.24, y: 0,    z: -0.52, col: 0x455f6e, accent: 0x54a886, kind: 'laser',   label: 'WAFER ETCH' },
      { id: 'optic_spinner', x: -0.46, y: 0,    z: -0.52, col: 0x7a5c38, accent: 0xb56145, kind: 'spinner', label: 'OPTIC SPIN' },
      { id: 'deck_stamper',  x:  0.30, y: 0,    z: -0.52, col: 0x6e4346, accent: 0xc99642, kind: 'press',   label: 'DECK STAMP' },
      { id: 'synapse_loom',  x: -1.55, y: 2.34, z: -1.55, col: 0x594a66, accent: 0x5cb38c, kind: 'vat',     label: 'SYNAPSE' },
      { id: 'quantum_forge', x: -0.25, y: 2.34, z: -1.55, col: 0x7d6a36, accent: 0x62a0b5, kind: 'reactor', label: 'QUANTUM', altIds: ['drone_foundry', 'singularity_core'] }
    ];

    this.bays = [];
    this.bayHitboxes = [];

    specs.forEach((sp, idx) => {
      const g = new THREE.Group();
      g.position.set(sp.x, sp.y, sp.z);

      // Gritty weathered bolted floor mounting pad
      const padBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.70, 0.12, 0.80),
        new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.86, metalness: 0.12 })
      );
      padBase.position.y = 0.06;
      padBase.receiveShadow = true;
      g.add(padBase);

      const bodyGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        map: this.tex.machinePanel, color: 0x9aa6ab, roughness: 0.80, metalness: 0.22
      });
      const paintMat = new THREE.MeshStandardMaterial({
        color: sp.col, roughness: 0.72, metalness: 0.25
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xb89044, roughness: 0.45, metalness: 0.48
      });
      const ledMat = new THREE.MeshStandardMaterial({
        color: sp.accent, emissive: sp.accent, emissiveIntensity: 0.55, roughness: 0.4
      });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.64), bodyMat);
      chassis.position.y = 0.51;
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      bodyGroup.add(chassis);

      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.70), paintMat);
      roofTrim.position.y = 0.94;
      roofTrim.castShadow = true;
      bodyGroup.add(roofTrim);

      // Tiny realistic status indicator diode on front of chassis
      const diode = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.04), ledMat);
      diode.position.set(0.20, 0.76, 0.33);
      bodyGroup.add(diode);

      let animPart = null;
      let animPart2 = null;

      if (sp.kind === 'welder') {
        const arm = new THREE.Group();
        arm.position.set(0, 0.98, 0.10);
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.12), paintMat);
        mast.position.y = 0.20;
        mast.castShadow = true;
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.36), brassMat);
        tip.position.set(0, 0.38, 0.18);
        const torch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), ledMat);
        torch.position.set(0, 0.38, 0.38);
        arm.add(mast, tip, torch);
        bodyGroup.add(arm);
        animPart = arm;
      } else if (sp.kind === 'laser') {
        const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.11, 0.24), paintMat);
        gantry.position.set(0, 1.32, 0.08);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 8), brassMat);
        head.position.set(0, 1.08, 0.12);
        bodyGroup.add(gantry, head);
        animPart = head;
      } else if (sp.kind === 'spinner') {
        const spool = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 12), brassMat);
        spool.position.y = 1.26;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.34, 8), paintMat);
        core.rotation.x = Math.PI / 2;
        core.position.y = 1.26;
        bodyGroup.add(spool, core);
        animPart = spool;
      } else if (sp.kind === 'press') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.13), bodyMat);
        frame.position.set(0, 1.26, -0.20);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.42), paintMat);
        head.position.set(0, 1.38, 0.05);
        bodyGroup.add(frame, head);
        animPart = head;
      } else if (sp.kind === 'vat') {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.21, 0.21, 0.56, 10),
          new THREE.MeshStandardMaterial({ color: 0x5c7a6b, roughness: 0.35, metalness: 0.15, transparent: true, opacity: 0.85 })
        );
        tube.position.y = 1.28;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 10), bodyMat);
        cap.position.y = 1.58;
        bodyGroup.add(tube, cap);
        animPart = tube;
      } else {
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), brassMat);
        r1.position.y = 1.34;
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 14), paintMat);
        r2.position.y = 1.34;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), ledMat);
        orb.position.y = 1.34;
        bodyGroup.add(r1, r2, orb);
        animPart = r1;
        animPart2 = r2;
      }

      bodyGroup.scale.set(0.001, 0.001, 0.001);
      g.add(bodyGroup);

      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 1.48, 0.82),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.75;
      hitMesh.userData = { machineId: sp.id };
      g.add(hitMesh);
      this.bayHitboxes.push(hitMesh);

      this.scene.add(g);
      this.bays.push({
        spec: sp, idx, group: g, bodyGroup, roofTrim, trimMat: paintMat, goldMat: brassMat,
        animPart, animPart2, builtScale: 0, bounceTimer: 0
      });
    });
  }

  // ---- REDONE 3-BAY GROUNDED CONCRETE TRUCK LOADING DOCKS (Egg, Inc. x Probably Stolen!) ----
  buildTruckLoadingDocks() {
    const dockGroup = new THREE.Group();

    const concMat = new THREE.MeshStandardMaterial({ map: this.tex.floor, color: 0x9aa19e, roughness: 0.90, metalness: 0.08 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x384145, roughness: 0.78, metalness: 0.25 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.95 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.85, metalness: 0.1 });
    const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0x8f712f });

    // 1. Raised Concrete Loading Dock Platform running back along x = 0.65..1.12 (serving all 3 Truck Bays!)
    const platform = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 3.65), concMat);
    platform.position.set(0.84, 0.26, -0.35);
    platform.castShadow = true;
    platform.receiveShadow = true;
    dockGroup.add(platform);

    // Hazard-painted concrete dock edge facing the trucks
    const dockLip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 3.65), hazardMat);
    dockLip.position.set(1.13, 0.46, -0.35);
    dockGroup.add(dockLip);

    // Dock Distribution Roller Track along top of the loading platform feeding Bays 1, 2, 3
    const distTrack = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 3.1),
      new THREE.MeshStandardMaterial({ map: this.tex.belt, roughness: 0.85 })
    );
    distTrack.position.set(0.82, 0.56, -0.35);
    dockGroup.add(distTrack);

    // Industrial Dock Wall & Overhead Steel Canopy Framing the 3 Bays
    const dockCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 3.85), steelMat);
    dockCanopy.position.set(1.38, 2.48, -0.35);
    dockCanopy.rotation.z = -0.08;
    dockCanopy.castShadow = true;
    dockGroup.add(dockCanopy);

    for (const pz of [-2.05, 1.35]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.50, 0.12), steelMat);
      col.position.set(1.12, 1.25, pz);
      col.castShadow = true;
      dockGroup.add(col);
    }

    // Weathered Painted "TRUCK DOCKS // BAY 01·02·03" Signboard
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.42),
      new THREE.MeshBasicMaterial({ map: this.tex.signDock })
    );
    sign.position.set(1.42, 2.74, -0.35);
    dockGroup.add(sign);

    // 2. Build the 3 Individual Truck Loading Bays (Bay 1 front z=+0.65, Bay 2 mid z=-0.38, Bay 3 back z=-1.41)
    const baySpecs = [
      { z:  0.65, cabCol: 0x8f592c, unlockMachines: 0 },  // Bay 1: Always active!
      { z: -0.38, cabCol: 0x455c52, unlockMachines: 5 },  // Bay 2: Opens at 5 machines
      { z: -1.41, cabCol: 0x6e3a38, unlockMachines: 15 }  // Bay 3: Opens at 15 machines
    ];

    this.truckBays = [];
    const crateMat = new THREE.MeshStandardMaterial({ map: this.tex.crate, roughness: 0.85, metalness: 0.1 });

    baySpecs.forEach((bs, bIdx) => {
      // Painted parking bay lane lines on the wet tarmac
      for (const lz of [-0.46, 0.46]) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.05), yellowPaintMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(2.05, 0.014, bs.z + lz);
        dockGroup.add(line);
      }

      // Black rubber dock bumpers on the concrete edge
      for (const bz of [-0.28, 0.28]) {
        const bump = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.12), rubberMat);
        bump.position.set(1.15, 0.36, bs.z + bz);
        dockGroup.add(bump);
      }

      // Steel ramp plate bridging dock platform into truck rear door
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.56), steelMat);
      ramp.position.set(1.14, 0.54, bs.z);
      ramp.rotation.z = -0.10;
      dockGroup.add(ramp);

      // Roll-up corrugated bay door behind dock edge (open when active, closed when locked!)
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.92, 0.72),
        new THREE.MeshStandardMaterial({ map: this.tex.shutter, roughness: 0.82, metalness: 0.25 })
      );
      door.position.set(0.64, 1.02, bs.z);
      dockGroup.add(door);

      // ---- GROUNDED 6-WHEELED CYBERPUNK BOX-TRUCK (Drives on wheels along tarmac!) ----
      const truck = new THREE.Group();
      truck.position.set(1.18, 0, bs.z);

      const trailerMat = new THREE.MeshStandardMaterial({ map: this.tex.trailerSide, roughness: 0.82, metalness: 0.22 });
      const trailerDark = new THREE.MeshStandardMaterial({ color: 0x262c2e, roughness: 0.88, metalness: 0.2 });
      const cabMat = new THREE.MeshStandardMaterial({ color: bs.cabCol, roughness: 0.74, metalness: 0.22 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a4542, roughness: 0.28, metalness: 0.35 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xd9a84e, emissiveIntensity: 1.1 });
      const brakeMat = new THREE.MeshStandardMaterial({ color: 0xaa2828, emissive: 0x991f1f, emissiveIntensity: 0.9 });

      // Hollow Box-Truck Cargo Trailer (open rear facing left toward dock so crates stack visibly inside!)
      const tFloor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.68), trailerDark);
      tFloor.position.set(0.45, 0.34, 0);
      tFloor.castShadow = true;
      tFloor.receiveShadow = true;
      truck.add(tFloor);

      const tRoof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.68), trailerDark);
      tRoof.position.set(0.45, 1.02, 0);
      tRoof.castShadow = true;
      truck.add(tRoof);

      // Left & right corrugated trailer walls (front side slightly lower/cutaway window so player sees crates inside!)
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.05), trailerMat);
      backWall.position.set(0.45, 0.68, -0.33);
      backWall.castShadow = true;
      truck.add(backWall);

      const frontWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.05), trailerMat);
      frontWallLower.position.set(0.45, 0.48, 0.33);
      frontWallLower.castShadow = true;
      truck.add(frontWallLower);

      const cabDivider = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.68), trailerDark);
      cabDivider.position.set(0.88, 0.68, 0);
      truck.add(cabDivider);

      // Rear Roll-Up Truck Shutter (raises when loading, shuts before driving off!)
      const rearDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.62, 0.62),
        new THREE.MeshStandardMaterial({ map: this.tex.shutter, roughness: 0.8 })
      );
      rearDoor.position.set(0.03, 0.96, 0);
      rearDoor.scale.y = 0.12;
      truck.add(rearDoor);

      // Chunky Matte Armored Truck Cab (facing right toward road!)
      const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.66), cabMat);
      cabBody.position.set(1.12, 0.58, 0);
      cabBody.castShadow = true;
      truck.add(cabBody);

      const cabHood = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, 0.62), cabMat);
      cabHood.position.set(1.40, 0.45, 0);
      cabHood.castShadow = true;
      truck.add(cabHood);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.56), glassMat);
      windshield.position.set(1.33, 0.72, 0);
      windshield.rotation.z = 0.15;
      truck.add(windshield);

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.68), steelMat);
      bumper.position.set(1.50, 0.28, 0);
      truck.add(bumper);

      // Warm Headlights & Rear Brake Lights
      for (const hz of [-0.21, 0.21]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.11), headMat);
        hl.position.set(1.49, 0.44, hz);
        truck.add(hl);
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.09), brakeMat);
        bl.position.set(0.01, 0.36, hz);
        truck.add(bl);
      }

      // 6 Real Grounded Rubber Wheels on the asphalt (y = 0.16, radius = 0.16 -> sits flush at y = 0!)
      const wheels = [];
      const tireGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.11, 10);
      tireGeo.rotateX(Math.PI / 2);
      const hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.125, 8);
      hubGeo.rotateX(Math.PI / 2);
      const hubMat = new THREE.MeshStandardMaterial({ color: 0x626b70, roughness: 0.6, metalness: 0.35 });
      for (const [wx, wz] of [[0.24, -0.34], [0.24, 0.34], [0.58, -0.34], [0.58, 0.34], [1.24, -0.34], [1.24, 0.34]]) {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.16, wz);
        wg.add(new THREE.Mesh(tireGeo, rubberMat), new THREE.Mesh(hubGeo, hubMat));
        truck.add(wg);
        wheels.push(wg);
      }

      // 4 Visible Gritty Crates inside the open box-truck bed!
      const crates = [];
      const slots = [[0.22, 0.51, -0.15], [0.22, 0.51, 0.15], [0.58, 0.51, -0.15], [0.58, 0.51, 0.15]];
      slots.forEach(([cx, cy, cz]) => {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.26), crateMat);
        cr.position.set(cx, cy, cz);
        cr.castShadow = true;
        cr.visible = false;
        truck.add(cr);
        crates.push(cr);
      });

      truck.visible = bIdx === 0;
      dockGroup.add(truck);

      this.truckBays.push({
        idx: bIdx,
        z: bs.z,
        unlockMachines: bs.unlockMachines,
        active: bIdx === 0,
        door,
        truck,
        rearDoor,
        brakeMat,
        wheels,
        crates,
        crateCount: 0,
        state: 'docked', // 'docked' | 'closing' | 'departing' | 'arriving'
        timer: 0,
        speed: 0
      });
    });

    this.scene.add(dockGroup);
    this.dockGroup = dockGroup;
  }

  // ---- GRITTY FOREGROUND WORKBENCH + PROMINENT SLEEK CAST-IRON 3D LEVER ----
  buildForegroundWorkbench() {
    this.benchGroup = new THREE.Group();
    this.benchGroup.position.set(0, 0, 6.2);

    const deskMat = new THREE.MeshStandardMaterial({ map: this.tex.desk, roughness: 0.86, metalness: 0.12 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3336, roughness: 0.72, metalness: 0.35 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0x9e783d, roughness: 0.45, metalness: 0.52 });

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.24, 1.75), deskMat);
    deskTop.position.set(0, 0.90, 0);
    deskTop.receiveShadow = true;
    this.benchGroup.add(deskTop);

    const deskFront = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.90, 1.55), ironMat);
    deskFront.position.set(0, 0.38, 0.05);
    this.benchGroup.add(deskFront);

    const deskEdge = new THREE.Mesh(new THREE.BoxGeometry(6.84, 0.07, 0.10), brassMat);
    deskEdge.position.set(0, 1.00, 0.85);
    this.benchGroup.add(deskEdge);

    // ---- LEFT OF WORKBENCH: COZY GRITTY 3D CRT TERMINAL + CASSETTE PLAYER + MUG ----
    const crtGroup = new THREE.Group();
    crtGroup.position.set(-0.84, 1.02, -0.05);
    crtGroup.rotation.y = 0.28;

    const crtCaseMat = new THREE.MeshStandardMaterial({ color: 0x3b4346, roughness: 0.80, metalness: 0.16 });
    const crtHousing = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 0.52), crtCaseMat);
    crtHousing.position.y = 0.27;
    crtHousing.castShadow = true;
    crtGroup.add(crtHousing);

    const crtBezel = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.08), new THREE.MeshStandardMaterial({ color: 0x1b2022, roughness: 0.85 }));
    crtBezel.position.set(0, 0.28, 0.24);
    crtGroup.add(crtBezel);

    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.50, 0.36),
      new THREE.MeshBasicMaterial({ map: this.tex.crtScreen })
    );
    crtScreen.position.set(0, 0.28, 0.29);
    crtGroup.add(crtScreen);

    this.crtHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.66, 0.62),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.crtHitbox.position.y = 0.30;
    crtGroup.add(this.crtHitbox);
    this.benchGroup.add(crtGroup);

    const cass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.22), new THREE.MeshStandardMaterial({ color: 0x2f363a, roughness: 0.82 }));
    cass.position.set(-0.78, 1.07, 0.46);
    cass.rotation.y = 0.20;
    this.benchGroup.add(cass);
    this.cassSpool1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 8), brassMat);
    this.cassSpool1.position.set(-0.83, 1.13, 0.46);
    this.cassSpool2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 8), brassMat);
    this.cassSpool2.position.set(-0.72, 1.13, 0.46);
    this.benchGroup.add(this.cassSpool1, this.cassSpool2);

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.072, 0.17, 10),
      new THREE.MeshStandardMaterial({ color: 0x8f4e2b, roughness: 0.68 })
    );
    mug.position.set(-0.46, 1.10, 0.44);
    this.benchGroup.add(mug);

    // ---- PROMINENT CENTER-RIGHT FOREGROUND: SLEEK HEAVY CAST-IRON 3D OVERCLOCK LEVER ----
    const leverRig = new THREE.Group();
    leverRig.position.set(0.32, 1.02, 0.12);
    leverRig.rotation.y = -0.06;
    leverRig.scale.set(1.22, 1.22, 1.22);

    // Heavy matte cast-iron steel console box (NO garish neon stripes!)
    const leverBox = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.34, 0.84), ironMat);
    leverBox.position.y = 0.17;
    leverBox.castShadow = true;
    leverBox.receiveShadow = true;
    leverRig.add(leverBox);

    // Brushed gunmetal steel top plate with 4 brass hex corner bolts
    const topPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.05, 0.88),
      new THREE.MeshStandardMaterial({ map: this.tex.machinePanel, color: 0x6b777d, roughness: 0.72, metalness: 0.32 })
    );
    topPlate.position.y = 0.35;
    topPlate.receiveShadow = true;
    leverRig.add(topPlate);

    for (const [bx, bz] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6), brassMat);
      bolt.position.set(bx, 0.38, bz);
      leverRig.add(bolt);
    }

    // Deep recessed machined steel guide track
    const slotRim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.66), brassMat);
    slotRim.position.set(0.10, 0.37, 0);
    leverRig.add(slotRim);
    const slotCut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.60), new THREE.MeshBasicMaterial({ color: 0x090b0d }));
    slotCut.position.set(0.10, 0.38, 0);
    leverRig.add(slotCut);

    // Crisp weathered riveted "OVERCLOCK // PULL & HOLD" nameplate on front
    const plateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.30),
      new THREE.MeshBasicMaterial({ map: this.tex.leverPlate })
    );
    plateMesh.position.set(0, 0.18, 0.43);
    leverRig.add(plateMesh);

    // 8 Subtle Realistic Recessed Vacuum-Tube / Amber Indicator Bars (NO harsh neon!)
    this.leverLeds = [];
    for (let i = 0; i < 8; i++) {
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x1e2528, emissive: 0x4cb888, emissiveIntensity: 0.04, roughness: 0.4
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.055), ledMat);
      led.position.set(-0.26, 0.40, 0.27 - i * 0.078);
      leverRig.add(led);
      this.leverLeds.push(ledMat);
    }

    // ---- ARTICULATED HEAVY INDUSTRIAL 3D LEVER SHAFT & WEATHERED CRIMSON T-HANDLE ----
    this.leverPivot = new THREE.Group();
    this.leverPivot.position.set(0.10, 0.28, 0.0);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 12), brassMat);
    drum.rotation.z = Math.PI / 2;
    this.leverPivot.add(drum);

    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x8d9aa1, roughness: 0.38, metalness: 0.58 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.066, 0.78, 10), shaftMat);
    shaft.position.y = 0.39;
    shaft.castShadow = true;
    this.leverPivot.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 10), brassMat);
    collar.position.y = 0.70;
    this.leverPivot.add(collar);

    // Weathered matte crimson industrial grip (tactile, weighty, NOT glowy plastic!)
    this.leverGripMat = new THREE.MeshStandardMaterial({
      color: 0xa62632, emissive: 0x3d090e, emissiveIntensity: 0.28, roughness: 0.52, metalness: 0.18
    });
    const gripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.64, 14), this.leverGripMat);
    gripBar.rotation.z = Math.PI / 2;
    gripBar.position.y = 0.80;
    gripBar.castShadow = true;
    this.leverPivot.add(gripBar);

    for (const gx of [-0.33, 0.33]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.075, 12), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(gx, 0.80, 0);
      this.leverPivot.add(cap);
    }

    this.leverPivot.rotation.x = this.leverAngle;
    leverRig.add(this.leverPivot);

    // Generous 3D thumb hitbox so grabbing or dragging down the lever is effortless!
    this.leverHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.50, 1.55, 1.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.leverHitbox.position.set(0.05, 0.66, 0.18);
    leverRig.add(this.leverHitbox);

    this.leverRig = leverRig;
    this.benchGroup.add(leverRig);
    this.scene.add(this.benchGroup);
  }

  buildUpgradeVisuals() {
    this.loaderArms = new THREE.Group();
    this.loaderArmNodes = [];
    const armMat = new THREE.MeshStandardMaterial({ color: 0x525e64, roughness: 0.65, metalness: 0.35 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x9e783d, roughness: 0.55, metalness: 0.35 });
    for (const ax of [-1.65, -0.65, 0.35]) {
      const pivot = new THREE.Group();
      pivot.position.set(ax, 4.45, 0.35);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.3, 0.10), armMat);
      shaft.position.y = -0.65;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.18), gripMat);
      grip.position.y = -1.32;
      pivot.add(shaft, grip);
      this.loaderArms.add(pivot);
      this.loaderArmNodes.push(pivot);
    }
    this.loaderArms.visible = false;
    this.scene.add(this.loaderArms);

    this.bayDrones = [];
    for (let i = 0; i < 2; i++) {
      const dg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.24), armMat);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.26), new THREE.MeshBasicMaterial({ color: 0x5cb38c }));
      dg.add(body, eye);
      dg.position.set(i === 0 ? -1.5 : 0.6, 3.25 + i * 0.38, -0.2);
      dg.visible = false;
      this.scene.add(dg);
      this.bayDrones.push({ group: dg, dir: i === 0 ? 1 : -1, spd: 1.4 + i * 0.4 });
    }
  }

  buildGoldenDrone() {
    this.goldenGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4a437, emissive: 0x735212, emissiveIntensity: 0.85, roughness: 0.35, metalness: 0.55
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xd94854 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.48), goldMat);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), coreMat);
    core.position.z = 0.20;
    this.goldenGroup.add(body, core);

    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.goldenGroup.add(hitbox);
    this.goldenHitbox = hitbox;

    const rGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.03, 10);
    const rMat = new THREE.MeshBasicMaterial({ color: 0x99b3bd });
    for (const [rx, rz] of [[-0.42, -0.25], [0.42, -0.25], [-0.42, 0.25], [0.42, 0.25]]) {
      const r = new THREE.Mesh(rGeo, rMat);
      r.position.set(rx, 0.14, rz);
      this.goldenGroup.add(r);
    }
    this.goldenGroup.visible = false;
    this.scene.add(this.goldenGroup);
  }

  // ---- SILKY-SMOOTH DIRECT 3D INTERACTION ----
  bindInput() {
    const getNDC = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
    };

    this.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      const { sx, sy } = getNDC(e);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      if (this.engine.goldenDrone && this.goldenGroup.visible) {
        if (this.raycaster.intersectObject(this.goldenHitbox, true).length > 0) {
          this.blastGoldenDrone();
          return;
        }
      }

      if (this.raycaster.intersectObject(this.leverHitbox, true).length > 0) {
        this.setLeverHeld(true);
        return;
      }

      if (this.raycaster.intersectObject(this.crtHitbox, true).length > 0) {
        if (this.onOpenTab) this.onOpenTab('upgrades');
        return;
      }

      this.draggingPan = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartPan = this.panTarget;
      this._downPos = { sx, sy };
    });

    window.addEventListener('pointermove', e => {
      if (!this.draggingPan) return;
      const dx = e.clientX - this.dragStartX;
      if (Math.abs(dx) > 10) this.dragMoved = true;
      if (this.dragMoved) {
        this.panTarget = Math.max(-1.4, Math.min(1.6, this.dragStartPan - dx * 0.0075));
      }
    });

    const endPointer = (e) => {
      if (this.holdingLever) this.setLeverHeld(false);
      if (this.draggingPan) {
        const wasClick = !this.dragMoved && this._downPos;
        this.draggingPan = false;
        if (wasClick && e && e.clientX !== undefined) {
          const { sx, sy } = getNDC(e);
          this.raycaster.setFromCamera(this.pointerNDC, this.camera);
          const bayHits = this.raycaster.intersectObjects(this.bayHitboxes, false);
          if (bayHits.length > 0) {
            const mId = bayHits[0].object.userData.machineId;
            if (this.engine.buyMachine(mId, 1)) {
              const bay = this.bays.find(b => b.spec.id === mId);
              if (bay) {
                bay.bounceTimer = 0.24;
                const pos = bay.group.position.clone().add(new THREE.Vector3(0, 1.0, 0));
                this.spawn3DSparks(pos, 0xd49a45, 9);
                const sp = this.projectToScreen(pos);
                this.spawnPopup(sp.x, sp.y - 12, `${bay.spec.label} +1`, '#7bc2a4');
              }
              if (this.onInteract) this.onInteract(true);
              return;
            }
          }
          this.doPulse(sx, sy);
        }
      }
    };

    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    window.addEventListener('blur', () => this.setLeverHeld(false));
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  setLeverHeld(isHeld) {
    if (isHeld && !this.holdingLever) {
      this.holdingLever = true;
      this.leverTarget = 0.56;
      this.leverShake = 0.14;
      this.holdAccum = 0;
      if (window.SFX) window.SFX.play('lever_pull');
      this.spawn3DSparks(new THREE.Vector3(this.benchGroup.position.x + 0.32, 1.48, 6.2), 0xd99b43, 6);
      const sp = this.projectToScreen(new THREE.Vector3(this.benchGroup.position.x + 0.32, 2.05, 6.0));
      this.doPulse(sp.x, sp.y - 12);
    } else if (!isHeld && this.holdingLever) {
      this.holdingLever = false;
      this.leverTarget = -0.44;
      if (window.SFX) window.SFX.play('lever_release');
    }
  }

  blastGoldenDrone() {
    const worldPos = this.goldenGroup.position.clone();
    const res = this.engine.hitGoldenDrone();
    if (!res) return;

    if (this.laserMesh) this.scene.remove(this.laserMesh);
    const start = new THREE.Vector3(0, 4.9, -2.0);
    const dir = new THREE.Vector3().subVectors(worldPos, start);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(0.04, 0.06, len, 6);
    geo.translate(0, len / 2, 0);
    geo.rotateX(Math.PI / 2);
    this.laserMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe8b864 }));
    this.laserMesh.position.copy(start);
    this.laserMesh.lookAt(worldPos);
    this.scene.add(this.laserMesh);
    this.laserLife = 0.28;

    this.spawn3DSparks(worldPos, 0xd9a84e, 14);
    const sp = this.projectToScreen(worldPos);
    this.spawnPopup(sp.x, Math.max(64, sp.y - 10), res.shortLabel, '#e8c474');
    if (this.onInteract) this.onInteract(true);
  }

  doPulse(screenX, screenY) {
    const res = this.engine.tapFactory();
    const color = res.crit ? '#e8c474' : '#7bc2a4';
    this.spawnPopup(screenX, Math.max(70, screenY - 8), `${res.crit ? '★' : '+'}₡${fmt(res.amount)}`, color);
    this.spawnBeltItem(null, res.crit);
    this.spawn3DSparks(new THREE.Vector3(-1.4 + Math.random() * 1.9, 1.15, 0.52), 0xd49a45, res.crit ? 7 : 3);
    if (this.onInteract) this.onInteract(false);
  }

  spawnBeltItem(machineId = null, isCrit = false) {
    if (this.beltItems.length >= 18) return;
    let id = machineId;
    if (!id) {
      const owned = MACHINES.filter(m => (this.engine.machines[m.id] || 0) > 0);
      const pick = owned.length > 0 ? owned[Math.floor(Math.random() * owned.length)] : MACHINES[0];
      id = pick.id;
    }
    const crit = isCrit || (Math.random() < this.engine.getCritChance());
    const geo = this.itemGeos[id] || this.itemGeos.scrap_bot;
    const mat = this.itemMats[id] || this.itemMats.scrap_bot;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const bayXMap = { scrap_bot: -2.02, wafer_etcher: -1.24, optic_spinner: -0.46, deck_stamper: 0.30, synapse_loom: -1.55, drone_foundry: -0.25, quantum_forge: -0.25, singularity_core: -0.25 };
    const startX = (bayXMap[id] ?? -2.02) + (Math.random() - 0.5) * 0.20;
    mesh.position.set(startX, 1.38, 0.52 + (Math.random() - 0.5) * 0.18);
    this.scene.add(mesh);
    this.beltItems.push({ mesh, id, crit, vy: 0, spin: (Math.random() - 0.5) * 1.4 });
  }

  spawn3DSparks(origin, colorHex, count = 6) {
    if (this.sparks.length > 75) return;
    const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 3.2,
        vy: 1.4 + Math.random() * 2.6,
        vz: (Math.random() - 0.5) * 2.2,
        life: 0.26 + Math.random() * 0.20
      });
    }
  }

  spawnPopup(x, y, text, color) {
    if (this.popups.length > 14) this.popups.shift();
    this.popups.push({ x, y, text, color, life: 0.80, maxLife: 0.80 });
  }

  projectToScreen(vec3) {
    const v = vec3.clone().project(this.camera);
    const w = this.overlay.width;
    const h = this.overlay.height;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h
    };
  }

  updateDeskCRT() {
    const g = this.crtCtx;
    const eng = this.engine;
    g.fillStyle = '#0c1714';
    g.fillRect(0, 0, 96, 64);
    g.fillStyle = '#132621';
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 96, 1);
    for (let x = 0; x < 96; x += 12) g.fillRect(x, 0, 1, 64);

    g.fillStyle = '#5bb890';
    g.font = 'bold 8px monospace';
    g.fillText('SECTOR-09 CRT', 5, 11);

    g.fillStyle = '#d4a14c';
    g.font = 'bold 10px monospace';
    g.fillText(`+${fmt(eng.getTotalCps())}/s`, 5, 25);

    g.fillStyle = '#5bb890';
    const amp = 4 + (eng.combo - 1) * 3.5;
    for (let x = 4; x < 92; x += 3) {
      const y = 42 + Math.round(Math.sin(x * 0.16 + this.clock * 6) * Math.min(10, amp));
      g.fillRect(x, y, 2, 2);
    }

    const availUpg = UPGRADE_TREE.filter(u => eng.canBuyUpgrade(u.id)).length;
    g.fillStyle = availUpg > 0 ? '#d9b56c' : '#4a856d';
    g.font = 'bold 7px monospace';
    g.fillText(availUpg > 0 ? 'TAP: TECH READY' : 'TAP FOR TECH >>', 5, 59);
    this.tex.crtScreen.needsUpdate = true;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    if (this._lastW !== w || this._lastH !== h) {
      this._lastW = w;
      this._lastH = h;
      this.renderer.setSize(w, h, false);
      const aspect = w / h;
      this.camera.aspect = aspect;
      this.camera.fov = aspect < 0.7 ? 56 : aspect < 1.1 ? 50 : 44;
      this.camera.updateProjectionMatrix();
      this.overlay.width = w;
      this.overlay.height = h;
    }
  }

  render(dt) {
    this.resize();
    this.clock += dt;
    const t = this.clock;
    const eng = this.engine;
    const frenzy = eng.frenzyTimer > 0;

    // Smooth camera pan + subtle micro-shake when slamming the heavy cast-iron lever
    this.panX += (this.panTarget - this.panX) * Math.min(1, dt * 8);
    if (this.leverShake > 0) this.leverShake = Math.max(0, this.leverShake - dt);
    const sx = this.leverShake > 0 ? (Math.random() - 0.5) * 0.06 : 0;
    const sy = this.leverShake > 0 ? (Math.random() - 0.5) * 0.05 : 0;

    const aspect = this.camera.aspect;
    const camZ = aspect < 0.7 ? 10.6 : 9.4;
    const camY = aspect < 0.7 ? 4.35 : 4.05;
    this.camera.position.set(this.panX * 0.55 + sx, camY + sy, camZ);
    this.camera.lookAt(this.panX, 1.88, 0);

    this.benchGroup.position.x = this.panX * 0.55;

    // Smooth physical 3D Overclock Lever spring physics
    this.leverAngle += (this.leverTarget - this.leverAngle) * Math.min(1, dt * 18);
    this.leverPivot.rotation.x = this.leverAngle;
    const pullAmt = Math.max(0, (this.leverAngle + 0.44) / 1.0);
    this.leverGripMat.emissive.setHex(this.holdingLever ? 0x8f1a24 : 0x3d090e);
    this.leverGripMat.emissiveIntensity = this.holdingLever ? 0.85 : 0.25;

    if (this.holdingLever) {
      this.holdAccum += dt;
      if (this.holdAccum >= 0.16) {
        this.holdAccum -= 0.16;
        const sp = this.projectToScreen(new THREE.Vector3(this.benchGroup.position.x + 0.32, 1.95, 6.15));
        this.doPulse(sp.x + (Math.random() - 0.5) * 36, sp.y - 20);
      }
    }

    if (eng.didAutoPulseVisual) {
      eng.didAutoPulseVisual = false;
      this.spawnBeltItem();
    }

    // Subtle realistic 8-bar vacuum-tube meter on the lever console
    const comboRatio = Math.min(1, (eng.combo - 1) / Math.max(0.1, eng.getMaxCombo() - 1));
    const litCount = Math.round(comboRatio * 8);
    for (let i = 0; i < this.leverLeds.length; i++) {
      const m = this.leverLeds[i];
      const on = i < litCount || (this.holdingLever && i === 0);
      const col = i >= 6 ? 0xc9424b : i >= 3 ? 0xd4963f : 0x52b086;
      m.color.setHex(on ? col : 0x1e2528);
      m.emissive.setHex(col);
      m.emissiveIntensity = on ? 1.1 : 0.03;
    }

    // Subtle warm tungsten light response (grounded, never loud neon)
    this.overclockLight.intensity = frenzy ? 3.8 : 1.9 + comboRatio * 1.6 + pullAmt * 0.9;
    this.overclockLight.color.setHex(frenzy ? 0xd96848 : 0xd99b4e);
    this.deskLight.intensity = 2.6 + pullAmt * 1.2;
    this.breakerLedMat.color.setHex(Math.sin(t * 3.5) > 0 ? 0x4cb888 : 0xc48b3b);

    this.cassSpool1.rotation.y += dt * 3.8;
    this.cassSpool2.rotation.y += dt * 3.8;

    this.crtAccum += dt;
    if (this.crtAccum >= 0.14) {
      this.crtAccum = 0;
      this.updateDeskCRT();
    }

    // Belt tier trim color (matte industrial paint upgrades)
    const beltTier = eng.hasUpgrade('u_belt_2') ? 2 : eng.hasUpgrade('u_belt_1') ? 1 : 0;
    this.railMat.color.setHex(beltTier === 2 ? 0x9c7b38 : beltTier === 1 ? 0x4a6b60 : 0x455054);

    const beltSpeed = (1.3 + beltTier * 0.48) * (1 + (eng.combo - 1) * 0.32) * (frenzy ? 1.7 : 1);
    this.tex.belt.offset.x -= beltSpeed * 0.36 * dt;
    for (const r of this.rollers) r.rotation.z -= beltSpeed * 2.3 * dt;

    // Unlock Truck Dock Bays 2 & 3 automatically as your factory grows!
    const totalOwned = eng.getTotalMachines();
    for (const bay of this.truckBays) {
      const shouldBeActive = totalOwned >= bay.unlockMachines;
      if (shouldBeActive && !bay.active) {
        bay.active = true;
        bay.truck.visible = true;
        bay.truck.position.x = 4.6;
        bay.state = 'arriving';
      }
      // Open dock wall shutter when active, keep closed when locked
      const targetDoorY = bay.active ? 1.85 : 1.02;
      bay.door.position.y += (targetDoorY - bay.door.position.y) * Math.min(1, dt * 6);
    }

    // Spawn passive belt items
    if (totalOwned > 0) {
      const rate = Math.min(4.6, 0.7 + Math.log2(totalOwned + 1) * 0.78) * (frenzy ? 1.45 : 1);
      this.itemSpawnAccum += rate * dt;
      if (this.itemSpawnAccum >= 1) {
        this.itemSpawnAccum -= 1;
        this.spawnBeltItem();
      }
    }

    // Move gritty 3D items down belt -> route onto Concrete Truck Dock Distribution Track -> load into active docked Truck!
    for (let i = this.beltItems.length - 1; i >= 0; i--) {
      const it = this.beltItems[i];
      if (it.mesh.position.y > 1.06) {
        it.vy -= 9.0 * dt;
        it.mesh.position.y = Math.max(1.06, it.mesh.position.y + it.vy * dt);
      }
      it.mesh.position.x += beltSpeed * 0.88 * dt;
      it.mesh.rotation.y += it.spin * dt;

      if (it.mesh.position.x >= 0.68) {
        // Pick an active docked truck bay (round-robin across Docks 1..3!)
        const dockedBays = this.truckBays.filter(b => b.active && b.state === 'docked');
        const targetBay = dockedBays.length > 0
          ? dockedBays[(this.nextDockIdx++) % dockedBays.length]
          : this.truckBays[0];

        this.beltItems.splice(i, 1);
        this.dockChuteItems.push({
          mesh: it.mesh,
          crit: it.crit,
          bay: targetBay,
          phase: 'route' // 'route' along dock platform z -> 'load' into truck trailer!
        });
      }
    }

    // Route items along Dock Platform into the target Truck's open rear doors!
    for (let i = this.dockChuteItems.length - 1; i >= 0; i--) {
      const di = this.dockChuteItems[i];
      const bay = di.bay;
      if (di.phase === 'route') {
        di.mesh.position.x += (0.82 - di.mesh.position.x) * Math.min(1, dt * 10);
        di.mesh.position.y += (0.72 - di.mesh.position.y) * Math.min(1, dt * 10);
        const dz = bay.z - di.mesh.position.z;
        const step = Math.sign(dz) * Math.min(Math.abs(dz), beltSpeed * 1.45 * dt);
        di.mesh.position.z += step;
        if (Math.abs(bay.z - di.mesh.position.z) < 0.05) {
          di.phase = 'load';
        }
      } else {
        di.mesh.position.x += beltSpeed * 1.35 * dt;
        di.mesh.position.y = Math.max(0.55, di.mesh.position.y - 0.8 * dt);
        if (di.mesh.position.x >= 1.24) {
          this.scene.remove(di.mesh);
          this.dockChuteItems.splice(i, 1);

          if (bay.active && bay.state === 'docked') {
            bay.crateCount = Math.min(4, bay.crateCount + 1);
            for (let c = 0; c < bay.crates.length; c++) {
              bay.crates[c].visible = c < bay.crateCount;
            }
            if (bay.crateCount >= 4) {
              bay.state = 'closing';
              bay.timer = 0;
            }
          }
        }
      }
    }

    // Animate Grounded 6-Wheeled Cargo Trucks across all 3 Loading Docks!
    for (const bay of this.truckBays) {
      if (!bay.active) continue;

      if (bay.state === 'docked') {
        bay.truck.position.x = 1.18;
        bay.rearDoor.scale.y += (0.10 - bay.rearDoor.scale.y) * Math.min(1, dt * 10);
        bay.rearDoor.position.y = 0.98 - bay.rearDoor.scale.y * 0.30;
        bay.brakeMat.emissiveIntensity = 0.9;
      } else if (bay.state === 'closing') {
        bay.timer += dt;
        bay.rearDoor.scale.y = Math.min(1, 0.10 + bay.timer * 3.0);
        bay.rearDoor.position.y = 0.98 - bay.rearDoor.scale.y * 0.30;
        if (bay.timer >= 0.36) {
          bay.state = 'departing';
          bay.timer = 0;
          bay.speed = 0;
          bay.brakeMat.emissiveIntensity = 0.1;
          const tp = this.projectToScreen(new THREE.Vector3(1.75, 1.35, bay.z));
          this.spawnPopup(tp.x, tp.y, `DOCK 0${bay.idx + 1} SENT`, '#7bc2a4');
        }
      } else if (bay.state === 'departing') {
        bay.speed = Math.min(3.4, bay.speed + dt * 3.6);
        const dx = bay.speed * dt;
        bay.truck.position.x += dx;
        for (const w of bay.wheels) w.rotation.z -= dx / 0.16;
        if (bay.truck.position.x > 5.4) {
          bay.state = 'arriving';
          bay.crateCount = 0;
          for (const cr of bay.crates) cr.visible = false;
          bay.truck.position.x = 5.0;
          bay.rearDoor.scale.y = 1.0;
          bay.rearDoor.position.y = 0.68;
          bay.speed = 2.4;
        }
      } else if (bay.state === 'arriving') {
        // Fresh empty truck smoothly backs into the loading dock bay on spinning wheels!
        const dist = bay.truck.position.x - 1.18;
        const step = Math.min(dist, Math.max(0.55, dist * 1.9) * dt);
        bay.truck.position.x -= step;
        for (const w of bay.wheels) w.rotation.z += step / 0.16;
        // Blink rear backup lights while reversing
        bay.brakeMat.emissiveIntensity = Math.sin(t * 14) > 0 ? 1.1 : 0.15;
        if (dist <= 0.04) {
          bay.truck.position.x = 1.18;
          bay.state = 'docked';
        }
      }
    }

    // Animate 3D Machines
    for (const bay of this.bays) {
      let count = eng.machines[bay.spec.id] || 0;
      if (bay.spec.altIds) {
        for (const aid of bay.spec.altIds) count += (eng.machines[aid] || 0);
      }
      const targetS = count > 0 ? 1 : 0.001;
      bay.builtScale += (targetS - bay.builtScale) * Math.min(1, dt * 8);

      let bounce = 1;
      if (bay.bounceTimer > 0) {
        bay.bounceTimer = Math.max(0, bay.bounceTimer - dt);
        bounce = 1 + Math.sin((bay.bounceTimer / 0.24) * Math.PI) * 0.14;
      }
      const s = Math.max(0.001, bay.builtScale) * bounce;
      bay.bodyGroup.scale.set(s, s, s);
      bay.bodyGroup.visible = bay.builtScale > 0.02;

      if (count > 0) {
        bay.roofTrim.material = count >= 25 ? bay.goldMat : bay.trimMat;
        const spd = 1 + (eng.combo - 1) * 0.42;
        if (bay.spec.kind === 'welder') {
          bay.animPart.rotation.x = 0.26 + Math.sin(t * 5.0 * spd) * 0.30;
        } else if (bay.spec.kind === 'laser') {
          bay.animPart.position.x = Math.sin(t * 4.2 * spd) * 0.18;
        } else if (bay.spec.kind === 'spinner') {
          bay.animPart.rotation.z += dt * 4.2 * spd;
        } else if (bay.spec.kind === 'press') {
          bay.animPart.position.y = 1.22 + Math.abs(Math.sin(t * 4.0 * spd)) * 0.22;
        } else if (bay.spec.kind === 'vat') {
          bay.animPart.scale.y = 0.95 + Math.sin(t * 3.2) * 0.06;
        } else {
          bay.animPart.rotation.y += dt * 2.4 * spd;
          bay.animPart.rotation.x += dt * 1.2 * spd;
          bay.animPart2.rotation.z -= dt * 3.0 * spd;
        }
      }
    }

    // Upgrade Visuals
    const hasArms = eng.hasUpgrade('u_arms');
    this.loaderArms.visible = hasArms;
    if (hasArms) {
      this.loaderArmNodes.forEach((p, i) => {
        p.rotation.z = Math.sin(t * 2.4 + i * 1.8) * 0.32;
      });
    }
    const hasDrones = eng.hasUpgrade('u_sky_drones') || (eng.machines.drone_foundry || 0) > 0;
    this.bayDrones.forEach((bd, i) => {
      bd.group.visible = hasDrones;
      if (hasDrones) {
        bd.group.position.x += bd.dir * bd.spd * dt;
        bd.group.position.y = 3.25 + i * 0.35 + Math.sin(t * 4.5 + i) * 0.07;
        if (bd.group.position.x > 1.8) bd.dir = -1;
        if (bd.group.position.x < -2.2) bd.dir = 1;
      }
    });

    // Sky-barges & Rain
    for (const car of this.skyCars) {
      car.mesh.position.x += car.dir * car.speed * dt;
      if (car.mesh.position.x > 8) car.mesh.position.x = -8;
      if (car.mesh.position.x < -8) car.mesh.position.x = 8;
    }
    const rp = this.rainPoints.geometry.attributes.position.array;
    for (let i = 0; i < rp.length; i += 3) {
      rp[i + 1] -= dt * 5.2;
      rp[i] -= dt * 0.35;
      if (rp[i + 1] < 2.2) {
        rp[i + 1] = 6.2;
        rp[i] = (Math.random() - 0.5) * 13;
      }
    }
    this.rainPoints.geometry.attributes.position.needsUpdate = true;

    // Golden Glitch Drone
    if (eng.goldenDrone) {
      const gd = eng.goldenDrone;
      this.goldenGroup.visible = true;
      this.goldenGroup.position.set(-2.3 + gd.x * 4.4, 3.15 + Math.sin(t * 5.0) * 0.22, -0.5);
      this.goldenGroup.rotation.y = Math.sin(t * 2.2) * 0.28;
    } else {
      this.goldenGroup.visible = false;
    }

    if (this.laserLife > 0 && this.laserMesh) {
      this.laserLife -= dt;
      if (this.laserLife <= 0) {
        this.scene.remove(this.laserMesh);
        this.laserMesh.geometry.dispose();
        this.laserMesh.material.dispose();
        this.laserMesh = null;
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy -= 9.5 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      const sc = Math.max(0.01, sp.life * 2.2);
      sp.mesh.scale.set(sc, sc, sc);
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        this.sparks.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.renderOverlay(dt);
  }

  renderOverlay(dt) {
    const ctx = this.octx;
    const w = this.overlay.width;
    const h = this.overlay.height;
    ctx.clearRect(0, 0, w, h);

    const eng = this.engine;
    ctx.textAlign = 'center';

    // Clean, minimal diegetic Lever Combo Readout tucked right below the 3D lever handle (ZERO belt overlap!)
    const leverBasePos = this.projectToScreen(new THREE.Vector3(this.benchGroup.position.x + 0.32, 1.48, 6.62));
    if (leverBasePos.y > 140 && leverBasePos.y < h - 66) {
      const isTutStep0 = eng.tutorialStep === 0;
      const comboTxt = `${eng.combo.toFixed(1)}×`;
      const txt = this.holdingLever
        ? `OVERCLOCK ${comboTxt}`
        : (isTutStep0 ? '▲ GRAB & HOLD LEVER ▲' : `COMBO ${comboTxt}`);
      ctx.font = 'bold 10px monospace';
      const tw = Math.max(96, ctx.measureText(txt).width + 16);
      const bx = Math.min(w - tw / 2 - 8, Math.max(tw / 2 + 8, leverBasePos.x));
      const by = Math.min(h - 76, leverBasePos.y);

      ctx.fillStyle = this.holdingLever ? 'rgba(84, 22, 26, 0.90)' : 'rgba(18, 22, 25, 0.86)';
      ctx.strokeStyle = this.holdingLever ? '#c9424b' : (isTutStep0 ? '#d9b56c' : '#58666b');
      ctx.lineWidth = isTutStep0 ? 1.8 : 1.2;
      ctx.fillRect(bx - tw / 2, by - 10, tw, 20);
      ctx.strokeRect(bx - tw / 2, by - 10, tw, 20);
      ctx.fillStyle = this.holdingLever ? '#f2d394' : (isTutStep0 ? '#e8c474' : '#c4d0d4');
      ctx.fillText(txt, bx, by + 3);
    }

    // Golden Glitch Drone targeting reticle
    if (eng.goldenDrone && this.goldenGroup.visible) {
      const p = this.projectToScreen(this.goldenGroup.position);
      const pulse = 17 + Math.sin(this.clock * 10) * 2.5;
      ctx.strokeStyle = '#d9b56c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(16, 20, 22, 0.9)';
      ctx.fillRect(p.x - 36, p.y - pulse - 16, 72, 13);
      ctx.fillStyle = '#e8c474';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('TAP DRONE', p.x, p.y - pulse - 7);
    }

    // Crisp floating +₡ popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= dt * 40;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = '#0a0d0f';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
  }
}

window.DioramaRenderer = DioramaRenderer;
