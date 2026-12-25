// ============================================================================
// NEONFORGE // LOWER LEVELS — Elevated Control Tower 3D Factory Engine
// Perspective: First-person gritty elevated Control Tower looking DOWN through
// angled observation windows at 3 parallel conveyors, all 8 machines, 3-bay
// grounded Truck Loading Docks, and giant hangar windows onto a rainy
// cyberpunk megacity — with a BIG foreground 3D Control Panel featuring the
// mechanical Overclock Lever AND the tactile 3D Upgrade Block of Controls!
// ============================================================================

import * as THREE from '../vendor/three.module.min.js';

// ---- PROCEDURAL INDUSTRIAL AUDIO SYNTH + LO-FI RAIN AMBIENCE ----
class SoundSynth {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.ambStarted = false;
    this.ambGain = null;
    this.noiseBuf = null;
  }
  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ctx && !this.ambStarted) this.startAmbience();
  }
  ensureNoiseBuf() {
    if (this.noiseBuf || !this.ctx) return this.noiseBuf;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.02) * 0.55;
    }
    this.noiseBuf = buf;
    return buf;
  }
  startAmbience() {
    if (!this.ctx || this.ambStarted) return;
    this.ambStarted = true;
    try {
      const master = this.ctx.createGain();
      master.gain.value = this.enabled ? 0.24 : 0.0001;
      master.connect(this.ctx.destination);
      this.ambGain = master;

      // 1. Soft filtered rain-on-window pink noise
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = this.ensureNoiseBuf();
      rainSrc.loop = true;
      const rainFilt = this.ctx.createBiquadFilter();
      rainFilt.type = 'bandpass';
      rainFilt.frequency.value = 980;
      rainFilt.Q.value = 0.65;
      const rainGain = this.ctx.createGain();
      rainGain.gain.value = 0.085;
      rainSrc.connect(rainFilt);
      rainFilt.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      // 2. Warm distant Lower-Levels generator hum (56 Hz + subtle 112 Hz harmonic)
      const hum = this.ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = 56;
      const humGain = this.ctx.createGain();
      humGain.gain.value = 0.055;
      hum.connect(humGain);
      humGain.connect(master);
      hum.start();

      const sub = this.ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.value = 112;
      const subFilt = this.ctx.createBiquadFilter();
      subFilt.type = 'lowpass';
      subFilt.frequency.value = 190;
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.024;
      sub.connect(subFilt);
      subFilt.connect(subGain);
      subGain.connect(master);
      sub.start();
    } catch (_) {}
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.ambGain && this.ctx) {
      this.ambGain.gain.setTargetAtTime(this.enabled ? 0.24 : 0.0001, this.ctx.currentTime, 0.08);
    }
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
    const noiseBurst = (dur, freq = 1400, vol = 0.08, delay = 0) => {
      const buf = this.ensureNoiseBuf();
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(freq, now + delay);
      filt.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 0.28), now + delay + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.ctx.destination);
      src.start(now + delay);
      src.stop(now + delay + dur);
    };

    if (kind === 'tap') {
      osc('triangle', 210, 340, 0.05, 0.045);
      osc('square', 110, 82, 0.035, 0.02);
    } else if (kind === 'switch') {
      osc('square', 320, 140, 0.045, 0.065);
      osc('triangle', 540, 380, 0.035, 0.04, 0.02);
    } else if (kind === 'lever_pull') {
      osc('sawtooth', 145, 48, 0.14, 0.09);
      osc('square', 84, 56, 0.10, 0.065, 0.025);
      osc('triangle', 260, 420, 0.08, 0.04, 0.045);
    } else if (kind === 'lever_release') {
      osc('triangle', 200, 115, 0.08, 0.05);
      osc('square', 120, 175, 0.04, 0.025, 0.025);
    } else if (kind === 'steam_vent') {
      // Pressurized pneumatic steam hiss + deep bass thump + golden chime!
      noiseBurst(0.42, 2200, 0.16, 0);
      osc('sawtooth', 130, 42, 0.22, 0.11, 0);
      osc('triangle', 523, 784, 0.14, 0.065, 0.06);
      osc('triangle', 784, 1046, 0.18, 0.055, 0.14);
    } else if (kind === 'overheat') {
      noiseBurst(0.32, 1600, 0.12, 0);
      osc('sawtooth', 320, 180, 0.16, 0.07, 0);
      osc('sawtooth', 260, 140, 0.18, 0.07, 0.18);
    } else if (kind === 'truck_pay') {
      osc('triangle', 587, 587, 0.06, 0.04, 0);
      osc('triangle', 880, 900, 0.11, 0.045, 0.05);
    } else if (kind === 'radio_call') {
      noiseBurst(0.08, 1900, 0.06, 0);
      osc('square', 920, 920, 0.07, 0.05, 0.06);
      osc('square', 1180, 1180, 0.09, 0.05, 0.16);
      noiseBurst(0.06, 1700, 0.045, 0.25);
    } else if (kind === 'shift_clear') {
      [261.6, 329.6, 392.0, 523.2, 659.2].forEach((f, i) => osc('triangle', f, f * 1.006, 0.26, 0.065, i * 0.07));
      osc('sawtooth', 130.8, 130.8, 0.36, 0.055, 0.04);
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
    } else if (kind === 'drone' || kind === 'golden') {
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

function addGrit(ctx, w, h, seed, amount = 0.18, rustSpots = 6) {
  const rnd = seededRand(seed);
  const count = Math.floor(w * h * amount);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rnd() * w);
    const y = Math.floor(rnd() * h);
    const dark = rnd() > 0.38;
    ctx.fillStyle = dark
      ? `rgba(8, 10, 12, ${(0.12 + rnd() * 0.22).toFixed(2)})`
      : `rgba(195, 185, 165, ${(0.05 + rnd() * 0.09).toFixed(2)})`;
    ctx.fillRect(x, y, 1, 1);
  }
  for (let i = 0; i < rustSpots; i++) {
    const rx = Math.floor(rnd() * (w - 6));
    const ry = Math.floor(rnd() * (h - 6));
    const rw = 2 + Math.floor(rnd() * 6);
    const rh = 2 + Math.floor(rnd() * 7);
    ctx.fillStyle = rnd() > 0.42 ? 'rgba(94, 52, 28, 0.38)' : 'rgba(20, 18, 16, 0.34)';
    ctx.fillRect(rx, ry, rw, rh);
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

function makeRadialTex(innerColor, midColor, outerColor = 'rgba(0,0,0,0)') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1, outerColor);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---- CONTROL TOWER 3D WORKSHOP RENDERER ----
class DioramaRenderer {
  constructor(canvas, engine, onInteract, onOpenTab, onOpenRadio) {
    this.canvas = canvas;
    this.engine = engine;
    this.onInteract = onInteract;
    this.onOpenTab = onOpenTab;
    this.onOpenRadio = onOpenRadio;
    this.clock = 0;

    // Tactile smooth lever, button press, and gentle look-around pan
    this.holdingLever = false;
    this.holdAccum = 0;
    this.leverAngle = -0.42;
    this.leverTarget = -0.42;
    this.leverShake = 0;
    this.panX = 0;
    this.panTarget = 0;
    this.draggingPan = false;
    this.dragStartX = 0;
    this.dragStartPan = 0;
    this.dragMoved = false;

    this.beltItems = [];
    this.sparks = [];
    this.steamBursts = [];
    this.popups = [];
    this.itemSpawnAccum = 0;
    this.laserLife = 0;
    this.laserMesh = null;
    this.crtAccum = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    // Minimal crisp overlay (+₡ popups, Golden Drone reticle, live Boiler PSI lever callout)
    this.overlay = document.createElement('canvas');
    this.overlay.className = 'diorama-overlay';
    this.canvas.parentElement.appendChild(this.overlay);
    this.octx = this.overlay.getContext('2d');

    this.initTextures();
    this.initThree();
    this.buildWarehouseFloorAndWalls();
    this.buildCyberpunkCitySkyline();
    this.buildParallelConveyors();
    this.buildMachineBays();
    this.buildTruckLoadingDocks();
    this.buildFactoryLifeAndClutter();
    this.buildControlTowerBoothAndPanel();
    this.buildUpgradeVisuals();
    this.buildGoldenDrone();
    this.bindInput();
    this.resize();
  }

  initTextures() {
    this.tex = {};

    // 1. Gritty Oiled Concrete & Steel Grate Warehouse Floor
    this.tex.floor = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#2a3033';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#333a3d';
      g.fillRect(2, 2, 28, 28);
      g.fillRect(34, 34, 28, 28);
      g.fillStyle = '#262c2e';
      g.fillRect(34, 2, 28, 28);
      g.fillRect(2, 34, 28, 28);
      g.fillStyle = '#1b2022';
      for (let y = 6; y < 60; y += 6) {
        g.fillRect(5, y, 22, 2);
        g.fillRect(37, y, 22, 2);
      }
      g.fillStyle = '#535d61';
      for (const [bx, by] of [[3,3],[28,3],[3,28],[28,28],[35,35],[60,35],[35,60],[60,60]]) {
        g.fillRect(bx, by, 2, 2);
      }
      addGrit(g, 64, 64, 101, 0.20, 9);
    }, 7, 6);

    // 2. Wet Asphalt Freight Yard Tarmac
    this.tex.asphalt = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#1e2326';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#161a1c';
      g.fillRect(0, 12, 64, 5);
      g.fillRect(0, 44, 64, 5);
      g.fillStyle = '#282e32';
      g.fillRect(10, 26, 22, 2);
      addGrit(g, 64, 64, 202, 0.28, 7);
    }, 4, 4);

    // 3. Weathered Industrial Bulkhead Wall
    this.tex.wall = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#2b3336';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#343e42';
      g.fillRect(2, 2, 60, 28);
      g.fillRect(2, 34, 60, 28);
      g.fillStyle = '#1a2022';
      g.fillRect(0, 31, 64, 2);
      g.fillRect(31, 0, 2, 64);
      g.fillStyle = '#593625';
      g.fillRect(12, 33, 4, 13);
      g.fillRect(46, 3, 5, 10);
      addGrit(g, 64, 64, 303, 0.22, 10);
    }, 5, 2);

    // 4. Control Tower Sloped Steel Console Surface (scuffed dark brushed gunmetal)
    this.tex.console = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#2a3135';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#323a3f';
      g.fillRect(2, 2, 60, 60);
      g.fillStyle = '#1d2225';
      g.fillRect(0, 31, 64, 2);
      g.fillRect(31, 0, 2, 64);
      // Recessed vent louvers & hex bolts
      g.fillStyle = '#4c575c';
      for (const [x, y] of [[4,4],[58,4],[4,58],[58,58],[34,4],[34,58]]) g.fillRect(x, y, 2, 2);
      addGrit(g, 64, 64, 404, 0.20, 6);
    }, 2, 1);

    // 5. Gritty Rubber Conveyor Belt with muted ochre arrows
    this.tex.belt = makePixelTex(64, 32, (g) => {
      g.fillStyle = '#1c2124';
      g.fillRect(0, 0, 64, 32);
      g.fillStyle = '#282e32';
      for (let x = 0; x < 64; x += 8) g.fillRect(x, 2, 6, 28);
      g.fillStyle = '#14171a';
      for (let x = 0; x < 64; x += 8) g.fillRect(x + 6, 0, 2, 32);
      g.fillStyle = '#a67f38';
      for (let i = 0; i < 5; i++) {
        g.fillRect(14 + i * 2, 11 + i, 2, 2);
        g.fillRect(14 + i * 2, 19 - i, 2, 2);
        g.fillRect(46 + i * 2, 11 + i, 2, 2);
        g.fillRect(46 + i * 2, 19 - i, 2, 2);
      }
      addGrit(g, 64, 32, 505, 0.20, 4);
    }, 4, 1);

    // 6. Weathered Muted Hazard Stripes
    this.tex.hazard = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#a87d2e';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#1d1f21';
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          if (((x + y) % 16) < 8) g.fillRect(x, y, 1, 1);
        }
      }
      addGrit(g, 32, 32, 606, 0.26, 5);
    }, 3, 1);

    // 7. Corrugated Dock Roll-Up Shutter Door
    this.tex.shutter = makePixelTex(32, 48, (g) => {
      g.fillStyle = '#2f363a';
      g.fillRect(0, 0, 32, 48);
      for (let y = 0; y < 48; y += 4) {
        g.fillStyle = '#3f484d';
        g.fillRect(0, y, 32, 2);
        g.fillStyle = '#1d2225';
        g.fillRect(0, y + 2, 32, 1);
      }
      g.fillStyle = '#8c6928';
      g.fillRect(0, 42, 32, 4);
      addGrit(g, 32, 48, 707, 0.22, 5);
    });

    // 8. Machine Housing Metal Panel
    this.tex.machinePanel = makePixelTex(48, 48, (g) => {
      g.fillStyle = '#404a4f';
      g.fillRect(0, 0, 48, 48);
      g.fillStyle = '#313a3e';
      g.fillRect(3, 3, 42, 42);
      g.fillStyle = '#171c1f';
      for (let y = 8; y <= 20; y += 4) g.fillRect(6, y, 18, 2);
      g.fillStyle = '#111f1b';
      g.fillRect(28, 8, 12, 10);
      g.fillStyle = '#52b58b';
      g.fillRect(30, 11, 5, 2);
      g.fillStyle = '#c98e38';
      g.fillRect(30, 14, 8, 2);
      g.fillStyle = '#9c752b';
      g.fillRect(6, 30, 14, 7);
      g.fillStyle = '#1a1d1f';
      g.fillRect(8, 32, 10, 3);
      addGrit(g, 48, 48, 808, 0.24, 7);
    });

    // 9. Gritty Matte Cargo Crates & Belt Items
    this.tex.crate = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#735334';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#85613e';
      g.fillRect(3, 3, 26, 26);
      g.fillStyle = '#543b23';
      g.fillRect(3, 10, 26, 2);
      g.fillRect(3, 20, 26, 2);
      g.fillStyle = '#333b40';
      g.fillRect(0, 0, 32, 3); g.fillRect(0, 29, 32, 3);
      g.fillRect(0, 0, 3, 32); g.fillRect(29, 0, 3, 32);
      g.fillStyle = '#c7bda6';
      g.fillRect(8, 12, 14, 7);
      g.fillStyle = '#242424';
      g.fillRect(10, 14, 2, 3); g.fillRect(13, 14, 1, 3); g.fillRect(16, 14, 4, 3);
      addGrit(g, 32, 32, 909, 0.20, 4);
    });

    this.tex.scrapItem = makePixelTex(24, 24, (g) => {
      g.fillStyle = '#545c61';
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = '#73472d';
      g.fillRect(3, 4, 10, 8);
      g.fillStyle = '#2d3336';
      g.fillRect(0, 11, 24, 3);
      g.fillStyle = '#997a49';
      g.fillRect(14, 15, 6, 5);
      addGrit(g, 24, 24, 910, 0.22, 3);
    });

    this.tex.pcbItem = makePixelTex(24, 24, (g) => {
      g.fillStyle = '#233d32';
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = '#2f5243';
      g.fillRect(2, 2, 20, 20);
      g.fillStyle = '#b08b3e';
      g.fillRect(4, 5, 16, 2);
      g.fillRect(4, 15, 12, 2);
      g.fillStyle = '#1a1e20';
      g.fillRect(8, 8, 8, 6);
      addGrit(g, 24, 24, 911, 0.16, 2);
    });

    this.tex.caseItem = makePixelTex(24, 24, (g) => {
      g.fillStyle = '#3d4741';
      g.fillRect(0, 0, 24, 24);
      g.fillStyle = '#242926';
      g.fillRect(2, 10, 20, 4);
      g.fillStyle = '#a37e3e';
      g.fillRect(5, 9, 4, 6);
      g.fillRect(15, 9, 4, 6);
      addGrit(g, 24, 24, 912, 0.20, 3);
    });

    // 10. Box-Truck Trailer Side ("SEC-09")
    this.tex.trailerSide = makePixelTex(64, 40, (g) => {
      g.fillStyle = '#4a5452';
      g.fillRect(0, 0, 64, 40);
      for (let x = 2; x < 62; x += 6) {
        g.fillStyle = '#586360';
        g.fillRect(x, 3, 3, 34);
        g.fillStyle = '#363f3d';
        g.fillRect(x + 3, 3, 1, 34);
      }
      g.fillStyle = '#694029';
      g.fillRect(0, 33, 64, 7);
      g.fillStyle = '#ad863b';
      g.fillRect(0, 26, 64, 4);
      g.fillStyle = '#dcd4c0';
      g.font = 'bold 9px monospace';
      g.fillText('SEC-09', 14, 18);
      addGrit(g, 64, 40, 1010, 0.24, 7);
    });

    // 11. Distant Cyberpunk City Billboards (hazy weathered megacity ads!)
    this.tex.citySign1 = makePixelTex(96, 40, (g) => {
      g.fillStyle = '#1b262c';
      g.fillRect(0, 0, 96, 40);
      g.strokeStyle = '#c48f3e';
      g.lineWidth = 3;
      g.strokeRect(2, 2, 92, 36);
      g.fillStyle = '#d9a44c';
      g.font = 'bold 14px monospace';
      g.textAlign = 'center';
      g.fillText('SECTOR-09', 48, 22);
      g.fillStyle = '#62a88c';
      g.font = 'bold 8px monospace';
      g.fillText('LOWER LEVELS', 48, 34);
      addGrit(g, 96, 40, 1301, 0.18, 4);
    });

    this.tex.citySign2 = makePixelTex(64, 72, (g) => {
      g.fillStyle = '#261a1e';
      g.fillRect(0, 0, 64, 72);
      g.strokeStyle = '#9e3e47';
      g.lineWidth = 3;
      g.strokeRect(2, 2, 60, 68);
      g.fillStyle = '#cf5761';
      g.font = 'bold 12px monospace';
      g.textAlign = 'center';
      g.fillText('SYNTH', 32, 24);
      g.fillStyle = '#d4a14c';
      g.fillText('COLA', 32, 42);
      g.fillStyle = '#75b59a';
      g.font = 'bold 8px monospace';
      g.fillText('₡2.50', 32, 60);
      addGrit(g, 64, 72, 1302, 0.18, 4);
    });

    // 12. Painted "TRUCK DOCKS" Hangar Sign
    this.tex.signDock = makePixelTex(128, 36, (g) => {
      g.fillStyle = '#22282b';
      g.fillRect(0, 0, 128, 36);
      g.strokeStyle = '#8f6b29';
      g.lineWidth = 3;
      g.strokeRect(2, 2, 124, 32);
      g.fillStyle = '#d9b56c';
      g.font = 'bold 13px monospace';
      g.textAlign = 'center';
      g.fillText('TRUCK DOCKS', 64, 18);
      g.fillStyle = '#85a69b';
      g.font = 'bold 8px monospace';
      g.fillText('BAY 01 · 02 · 03', 64, 30);
      addGrit(g, 128, 36, 1414, 0.20, 5);
    });

    // 13. Tactile 3D Control Panel Keycap Labels ("BUILD", "TECH", "REBOOT") & Lever Plate
    const makeKeycap = (label, bg, fg, border) => makePixelTex(64, 36, (g) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 64, 36);
      g.strokeStyle = border;
      g.lineWidth = 3;
      g.strokeRect(2, 2, 60, 32);
      g.fillStyle = fg;
      g.font = 'bold 13px monospace';
      g.textAlign = 'center';
      g.fillText(label, 32, 23);
      addGrit(g, 64, 36, label.charCodeAt(0) * 17, 0.14, 2);
    });
    this.tex.btnBuild  = makeKeycap('BUILD',  '#473519', '#f0ca78', '#c4903b');
    this.tex.btnTech   = makeKeycap('TECH',   '#19382d', '#82e0b9', '#4fa883');
    this.tex.btnReboot = makeKeycap('REBOOT', '#421d21', '#f0959c', '#b5454e');

    this.tex.blockHeader = makePixelTex(128, 24, (g) => {
      g.fillStyle = '#1b2124';
      g.fillRect(0, 0, 128, 24);
      g.fillStyle = '#9c7838';
      g.fillRect(0, 21, 128, 3);
      g.fillStyle = '#cfd6d2';
      g.font = 'bold 11px monospace';
      g.textAlign = 'center';
      g.fillText('UPGRADE CONTROLS', 64, 15);
      addGrit(g, 128, 24, 1510, 0.14, 2);
    });

    this.tex.leverLabel = makePixelTex(96, 28, (g) => {
      g.fillStyle = '#1d2226';
      g.fillRect(0, 0, 96, 28);
      g.fillStyle = '#a37b30';
      g.fillRect(2, 2, 7, 24);
      g.fillRect(87, 2, 7, 24);
      g.fillStyle = '#dfc07c';
      g.font = 'bold 10px monospace';
      g.textAlign = 'center';
      g.fillText('OVERCLOCK', 48, 17);
      addGrit(g, 96, 28, 1515, 0.16, 2);
    });

    // 14. Live Phosphor-Green CRT Monitor Screen embedded inside the Control Panel!
    this.crtCanvas = document.createElement('canvas');
    this.crtCanvas.width = 96;
    this.crtCanvas.height = 56;
    this.crtCtx = this.crtCanvas.getContext('2d');
    this.crtCtx.imageSmoothingEnabled = false;
    this.tex.crtScreen = new THREE.CanvasTexture(this.crtCanvas);
    this.tex.crtScreen.magFilter = THREE.NearestFilter;
    this.tex.crtScreen.minFilter = THREE.NearestFilter;
    this.tex.crtScreen.colorSpace = THREE.SRGBColorSpace;

    // 15. Rusted Ribbed Industrial Oil / Chemical Barrel
    this.tex.barrel = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#4e392a';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#6e432b';
      g.fillRect(0, 4, 32, 8);
      g.fillRect(0, 20, 32, 8);
      // Steel ribs
      g.fillStyle = '#252a2e';
      g.fillRect(0, 10, 32, 2);
      g.fillRect(0, 20, 32, 2);
      // Faded yellow hazmat band
      g.fillStyle = '#9c7832';
      g.fillRect(0, 13, 32, 6);
      g.fillStyle = '#1b1d1f';
      g.fillRect(12, 14, 8, 4);
      addGrit(g, 32, 32, 1601, 0.28, 5);
    });

    // 16. Weathered Timber Shipping Pallet
    this.tex.pallet = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#3d2c1c';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#6b4e32';
      for (let y = 1; y < 31; y += 6) g.fillRect(1, y, 30, 4);
      addGrit(g, 32, 32, 1602, 0.24, 4);
    });

    // 17. Yellowed Taped Control-Tower Sticky Note ("PAY RENT / DOCK 2")
    this.tex.stickyNote = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#c9b36b';
      g.fillRect(2, 4, 28, 26);
      g.fillStyle = '#8f7d4d';
      g.fillRect(10, 1, 12, 5); // tape strip
      g.fillStyle = '#2b261e';
      g.fillRect(5, 10, 18, 2);
      g.fillRect(5, 15, 22, 2);
      g.fillRect(5, 20, 14, 2);
      g.fillStyle = '#8f2929';
      g.fillRect(5, 25, 16, 2);
      addGrit(g, 32, 32, 1603, 0.14, 2);
    });

    // 18. Brass Analog Boiler Pressure Dial (for Overclock Lever!)
    this.tex.pressureDial = makePixelTex(48, 48, (g) => {
      g.fillStyle = '#14191c';
      g.fillRect(0, 0, 48, 48);
      g.strokeStyle = '#9e783d';
      g.lineWidth = 4;
      g.beginPath(); g.arc(24, 24, 21, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#1e2629';
      g.beginPath(); g.arc(24, 24, 18, 0, Math.PI * 2); g.fill();
      // Green -> Amber -> Red arc ticks
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
        g.fillStyle = i >= 8 ? '#c9424b' : i >= 5 ? '#d49a45' : '#5cb38c';
        g.fillRect(Math.round(24 + Math.cos(a) * 14) - 1, Math.round(24 + Math.sin(a) * 14) - 1, 2, 2);
      }
      g.fillStyle = '#9aa8ad';
      g.font = 'bold 7px monospace';
      g.textAlign = 'center';
      g.fillText('PSI', 24, 38);
    });

    // 19. Subtle Raindrops & Grime Streaks on Control Tower Glass
    this.tex.glassRain = makePixelTex(64, 128, (g) => {
      g.clearRect(0, 0, 64, 128);
      const rnd = seededRand(1777);
      for (let i = 0; i < 42; i++) {
        const rx = Math.floor(rnd() * 64);
        const ry = Math.floor(rnd() * 120);
        const len = 4 + Math.floor(rnd() * 11);
        g.fillStyle = 'rgba(155, 195, 210, 0.24)';
        g.fillRect(rx, ry, 1, len);
        g.fillStyle = 'rgba(210, 235, 245, 0.38)';
        g.fillRect(rx, ry + len, 1, 2);
      }
    }, 3, 2);

    // 20. Stenciled Concrete Floor Lane Markers ("01", "02", "03")
    this.tex.laneStencils = ['01', '02', '03'].map((num, idx) => makePixelTex(40, 32, (g) => {
      g.clearRect(0, 0, 40, 32);
      g.strokeStyle = 'rgba(168, 130, 54, 0.65)';
      g.lineWidth = 2;
      g.strokeRect(2, 2, 36, 28);
      g.fillStyle = 'rgba(194, 152, 68, 0.78)';
      g.font = 'bold 17px monospace';
      g.textAlign = 'center';
      g.fillText(num, 20, 22);
      addGrit(g, 40, 32, 1800 + idx, 0.16, 2);
    }));

    // 21. Vertical Gritty Cyberpunk Tower Sign (Kanji / Sector-09 Megacity!)
    this.tex.citySign3 = makePixelTex(44, 96, (g) => {
      g.fillStyle = '#182429';
      g.fillRect(0, 0, 44, 96);
      g.strokeStyle = '#5ca388';
      g.lineWidth = 3;
      g.strokeRect(2, 2, 40, 92);
      g.fillStyle = '#75c4a6';
      g.font = 'bold 15px monospace';
      g.textAlign = 'center';
      g.fillText('09', 22, 24);
      g.fillStyle = '#d4a14c';
      g.font = 'bold 11px monospace';
      g.fillText('CORP', 22, 46);
      g.fillStyle = '#c4545c';
      g.fillText('IND.', 22, 66);
      g.fillStyle = '#62a88c';
      g.font = 'bold 9px monospace';
      g.fillText('SEC-9', 22, 85);
      addGrit(g, 44, 96, 1901, 0.18, 4);
    });

    // 22. Soft Atmospheric Radial Light Halos & Dark Contact AO Shadow Blob
    this.tex.haloWarm = makeRadialTex('rgba(255, 218, 145, 0.62)', 'rgba(218, 152, 68, 0.20)');
    this.tex.haloRed  = makeRadialTex('rgba(255, 110, 110, 0.62)', 'rgba(205, 50, 58, 0.20)');
    this.tex.haloGold = makeRadialTex('rgba(255, 232, 130, 0.72)', 'rgba(225, 175, 55, 0.24)');
    this.tex.aoShadow = makeRadialTex('rgba(6, 9, 11, 0.64)', 'rgba(6, 9, 11, 0.28)');
  }

  makeHaloSprite(tex, scale = 1.0, opacity = 0.50) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    sp.scale.set(scale, scale, 1);
    return sp;
  }

  makeContactAO(w, d, opacity = 0.56) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: this.tex.aoShadow, transparent: true, opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.011;
    return m;
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x12181d);
    this.scene.fog = new THREE.FogExp2(0x141b20, 0.022);

    // ---- ELEVATED CONTROL TOWER CAMERA (Looking DOWN at the whole factory floor!) ----
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 90);
    this.camera.position.set(0, 6.45, 9.2);
    this.camera.lookAt(0, 1.35, -0.8);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // ---- GRITTY, SHADOWED INDUSTRIAL LIGHTING ----
    this.scene.add(new THREE.HemisphereLight(0xcab798, 0x243038, 1.22));
    this.scene.add(new THREE.AmbientLight(0x6b7982, 0.78));

    // Main Warm Overhead Hangar Key Light WITH crisp 3D shadows on the factory floor!
    const keyLight = new THREE.DirectionalLight(0xe8c288, 1.95);
    keyLight.position.set(-3.5, 11.5, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.bias = -0.0006;
    this.scene.add(keyLight);

    // Cool rainy megacity skylight pouring in through the giant far hangar windows
    const cityRim = new THREE.DirectionalLight(0x7394a8, 0.92);
    cityRim.position.set(2.5, 7.5, -10);
    this.scene.add(cityRim);

    // Warm control-tower booth desk lamp illuminating the big Lever & Upgrade Block!
    this.towerLamp = new THREE.PointLight(0xe3ae62, 3.0, 6.5, 1.3);
    this.towerLamp.position.set(0, 5.55, 7.35);
    this.scene.add(this.towerLamp);

    // Factory floor sodium work-lamp (warms deeper amber when pulling the Overclock lever)
    this.overclockLight = new THREE.PointLight(0xd99e4e, 3.0, 15, 1.25);
    this.overclockLight.position.set(-0.8, 4.6, -1.0);
    this.scene.add(this.overclockLight);

    // Truck Docks warm floodlight so all 3 bays & box-trucks read crisply from above
    this.dockLight = new THREE.PointLight(0xdcb982, 3.6, 12, 1.25);
    this.dockLight.position.set(1.85, 3.8, -1.0);
    this.scene.add(this.dockLight);
  }

  // ---- FACTORY WAREHOUSE FLOOR & FAR HANGAR WINDOWS ----
  buildWarehouseFloorAndWalls() {
    // Main gritty warehouse concrete/grate floor (left & center)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 15),
      new THREE.MeshStandardMaterial({ map: this.tex.floor, roughness: 0.88, metalness: 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-5.6, 0, -0.5);
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Wet Asphalt Freight Yard Tarmac (right side for all 3 Truck Docks!)
    const tarmac = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 15),
      new THREE.MeshStandardMaterial({ map: this.tex.asphalt, roughness: 0.78, metalness: 0.12 })
    );
    tarmac.rotation.x = -Math.PI / 2;
    tarmac.position.set(7.9, 0.005, -0.5);
    tarmac.receiveShadow = true;
    this.scene.add(tarmac);

    // Far Back Hangar Wall (low bulkhead base + HUGE panoramic industrial factory windows to the cyberpunk city!)
    const wallMat = new THREE.MeshStandardMaterial({ map: this.tex.wall, roughness: 0.88, metalness: 0.14 });
    const backLow = new THREE.Mesh(new THREE.BoxGeometry(20, 1.8, 0.45), wallMat);
    backLow.position.set(0, 0.9, -5.2);
    backLow.receiveShadow = true;
    this.scene.add(backLow);

    // Tall steel hangar window mullions framing the panoramic view of the cyberpunk city!
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x2d3538, roughness: 0.78, metalness: 0.28 });
    for (const wx of [-6.4, -4.0, -1.6, 0.8, 3.2, 5.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.30, 8.6, 0.48), steelMat);
      col.position.set(wx, 4.3, -5.15);
      col.castShadow = true;
      this.scene.add(col);
    }
    // Horizontal steel hangar window transoms
    for (const wy of [1.85, 4.35, 6.85]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(20, 0.22, 0.44), steelMat);
      bar.position.set(0, wy, -5.15);
      this.scene.add(bar);
    }

    // Hanging industrial hangar ceiling floodlamps over the 3 conveyor lanes
    this.lampBulbs = [];
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x161a1c });
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x2d363a, roughness: 0.75, metalness: 0.3 });
    for (const [lx, lz] of [[-1.5, -0.4], [0.2, -2.2], [1.9, -1.2]]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), cordMat);
      cord.position.set(lx, 6.3, lz);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.24, 8), shadeMat);
      shade.position.set(lx, 5.15, lz);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xe8c488, emissive: 0xc98b36, emissiveIntensity: 1.15
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMat);
      bulb.position.set(lx, 5.04, lz);
      const halo = this.makeHaloSprite(this.tex.haloWarm, 1.35, 0.38);
      halo.position.set(lx, 4.98, lz);
      this.scene.add(cord, shade, bulb, halo);
      this.lampBulbs.push(bulbMat);
    }

    // Exposed overhead factory gantry pipe running across the back wall
    const copperMat = new THREE.MeshStandardMaterial({ color: 0x7a4a32, roughness: 0.62, metalness: 0.42 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 16, 8), copperMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, 2.15, -4.85);
    this.scene.add(pipe);
  }

  // ---- RAINY GRITTY CYBERPUNK MEGACITY OUTSIDE THE HANGAR WINDOWS ----
  buildCyberpunkCitySkyline() {
    const towerPalette = [0x171f24, 0x1c252b, 0x212a30, 0x192126];
    const winColors = [0xc49143, 0x528f7e, 0x994a4f, 0x5d8294];
    this.roofBeacons = [];

    for (let i = 0; i < 24; i++) {
      const bx = -13 + i * 1.18 + (i % 2) * 0.25;
      const bw = 0.85 + (i % 3) * 0.45;
      const bh = 6.5 + ((i * 23) % 9) * 1.25;
      const bz = -9.5 - (i % 4) * 3.2;

      const b = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bw * 0.85),
        new THREE.MeshStandardMaterial({ color: towerPalette[i % towerPalette.length], roughness: 0.92 })
      );
      b.position.set(bx, bh * 0.5 - 0.5, bz);
      this.scene.add(b);

      // Subtle gritty apartment & factory window rows
      const wMat = new THREE.MeshBasicMaterial({ color: winColors[i % winColors.length] });
      for (let r = 0; r < 5; r++) {
        if ((i + r) % 3 === 0) continue;
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.60, 0.11, 0.05), wMat);
        strip.position.set(bx, 2.6 + r * 1.15 + (i % 2) * 0.3, bz + bw * 0.44);
        this.scene.add(strip);
      }

      // Red aviation warning beacons on tallest megatowers
      if (i % 4 === 1) {
        const bMat = new THREE.MeshBasicMaterial({ color: 0xc93a3e });
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.2, 6), new THREE.MeshBasicMaterial({ color: 0x262e33 }));
        spire.position.set(bx, bh + 0.1, bz);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), bMat);
        dot.position.set(bx, bh + 0.72, bz);
        this.scene.add(spire, dot);
        this.roofBeacons.push({ mat: bMat, phase: i * 1.3 });
      }
    }

    // Weathered cyberpunk megacity billboards framed cleanly in the middle of the hangar windows!
    const sign1 = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 1.25),
      new THREE.MeshBasicMaterial({ map: this.tex.citySign1 })
    );
    sign1.position.set(-2.1, 4.45, -9.2);
    this.scene.add(sign1);

    const sign2 = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.85),
      new THREE.MeshBasicMaterial({ map: this.tex.citySign2 })
    );
    sign2.position.set(1.85, 4.35, -9.8);
    this.scene.add(sign2);

    const sign3 = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 2.55),
      new THREE.MeshBasicMaterial({ map: this.tex.citySign3 })
    );
    sign3.position.set(-4.6, 4.8, -10.4);
    this.scene.add(sign3);

    // Sweeping Cyberpunk City Searchlights crisscrossing the hazy rainy skyline!
    this.searchlights = [];
    const beamGeo = new THREE.ConeGeometry(1.2, 13.5, 10, 1, true);
    beamGeo.translate(0, 6.75, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x9bb5c4, transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false
    });
    for (const [sx, phase] of [[-4.5, 0], [3.8, 2.2]]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx, 0.5, -13.5);
      pivot.add(new THREE.Mesh(beamGeo, beamMat));
      this.scene.add(pivot);
      this.searchlights.push({ pivot, phase });
    }

    // Elevated Distant Cyberpunk Monorail Viaduct + Gliding Maglev Train!
    const railTrack = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.24, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x262e33, roughness: 0.85 })
    );
    railTrack.position.set(0, 2.95, -8.2);
    this.scene.add(railTrack);

    this.maglevTrain = new THREE.Group();
    this.maglevTrain.position.set(-12, 3.22, -8.2);
    const carMat = new THREE.MeshStandardMaterial({ color: 0x38434a, roughness: 0.65 });
    const carWinMat = new THREE.MeshBasicMaterial({ color: 0xd9a84e });
    for (let c = 0; c < 4; c++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.34), carMat);
      car.position.x = c * 1.24;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.36), carWinMat);
      win.position.set(c * 1.24, 0.04, 0);
      this.maglevTrain.add(car, win);
    }
    this.scene.add(this.maglevTrain);

    // Drifting cyberpunk sky-barges & traffic lanes outside the windows
    this.skyCars = [];
    for (let i = 0; i < 8; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.10, 0.14),
        new THREE.MeshBasicMaterial({ color: dir > 0 ? 0xd49b46 : 0x62a390 })
      );
      car.position.set(-10 + i * 2.9, 3.8 + (i % 4) * 1.15, -7.0 - (i % 3) * 1.8);
      this.scene.add(car);
      this.skyCars.push({ mesh: car, dir, speed: 1.2 + (i % 3) * 0.55 });
    }

    // Rain streaks drifting outside the hangar windows
    const rainCount = 135;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 19;
      rainPos[i * 3 + 1] = 2.0 + Math.random() * 8.0;
      rainPos[i * 3 + 2] = -5.8 - Math.random() * 6.0;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x829ea6, size: 0.085, transparent: true, opacity: 0.45 })
    );
    this.scene.add(this.rainPoints);
  }

  // ---- 3 LONG (7.2-UNIT!) PARALLEL CONVEYOR LINES + SCANNER ARCHES + INTAKE TUNNELS ----
  buildParallelConveyors() {
    this.laneZs = [0.60, -1.20, -3.00]; // Lane 0 (front), Lane 1 (mid), Lane 2 (back)
    this.rollers = [];
    this.scannerBeams = [];
    this.tex.belt.repeat.set(8, 1);

    this.railMat = new THREE.MeshStandardMaterial({ color: 0x455054, roughness: 0.72, metalness: 0.28 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x333c40, roughness: 0.84, metalness: 0.24 });
    const beltMat = new THREE.MeshStandardMaterial({ map: this.tex.belt, roughness: 0.88, metalness: 0.08 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.85, metalness: 0.1 });
    const rollerGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.92, 8);
    rollerGeo.rotateX(Math.PI / 2);
    const rollerMat = new THREE.MeshStandardMaterial({ color: 0x5c686e, roughness: 0.65, metalness: 0.35 });
    const cableTrayMat = new THREE.MeshStandardMaterial({ color: 0x242a2d, roughness: 0.88 });
    const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0x8f712f, transparent: true, opacity: 0.65 });

    // Left Warehouse Intake Bulkhead Wall (where the 3 long conveyors emerge from raw ore/scrap tunnels!)
    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 5.2, 11.5),
      new THREE.MeshStandardMaterial({ map: this.tex.wall, roughness: 0.88, metalness: 0.14 })
    );
    leftWall.position.set(-6.35, 2.6, -1.0);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    this.laneZs.forEach((lz, laneIdx) => {
      const g = new THREE.Group();
      // Runs from x = -6.20 all the way to x = +0.96 (7.16 units long!)
      g.position.set(-2.62, 0, lz);

      // Steel support legs along full length
      for (const lx of [-3.3, -2.2, -1.1, 0.0, 1.1, 2.2, 3.3]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.86), legMat);
        leg.position.set(lx, 0.31, 0);
        leg.castShadow = true;
        leg.receiveShadow = true;
        g.add(leg);
      }

      // Side rails
      for (const rz of [-0.40, 0.40]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(7.20, 0.16, 0.09), this.railMat);
        rail.position.set(0, 0.66, rz);
        rail.castShadow = true;
        g.add(rail);
      }

      // Scrolling dark ribbed rubber conveyor belt
      const belt = new THREE.Mesh(new THREE.BoxGeometry(7.16, 0.09, 0.72), beltMat);
      belt.position.set(0, 0.66, 0);
      belt.receiveShadow = true;
      g.add(belt);

      // 16 spinning steel rollers down the long belt
      for (let i = 0; i < 16; i++) {
        const r = new THREE.Mesh(rollerGeo, rollerMat);
        r.position.set(-3.35 + i * 0.445, 0.58, 0);
        g.add(r);
        this.rollers.push(r);
      }

      // Heavy Steel Left-Wall Intake Tunnel + Dark Rubber Strip Curtain!
      const tunnel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.32, 1.18), legMat);
      tunnel.position.set(-3.45, 0.66, 0);
      tunnel.castShadow = true;
      g.add(tunnel);
      const tunnelTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 1.22), hazardMat);
      tunnelTrim.position.set(-3.10, 1.24, 0);
      g.add(tunnelTrim);
      const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.78), new THREE.MeshBasicMaterial({ color: 0x0d1012 }));
      curtain.position.set(-3.11, 0.96, 0);
      g.add(curtain);

      // Overhead Industrial Quality-Scanner / Welder Arch at world x = +0.28 (local x = +2.90)
      const arch = new THREE.Group();
      arch.position.set(2.90, 0, 0);
      for (const az of [-0.48, 0.48]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.48, 0.14), legMat);
        post.position.set(0, 0.74, az);
        post.castShadow = true;
        arch.add(post);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.16), hazardMat);
      cap.position.set(0, 1.44, 0);
      cap.castShadow = true;
      arch.add(cap);
      // Translucent amber/mint laser scanner curtain that flashes when cargo passes underneath!
      const scanMat = new THREE.MeshBasicMaterial({
        color: laneIdx === 0 ? 0xd9a14a : laneIdx === 1 ? 0x5bb890 : 0x9e7bb8,
        transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false
      });
      const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.62), scanMat);
      scanPlane.rotation.y = Math.PI / 2;
      scanPlane.position.set(0, 1.02, 0);
      arch.add(scanPlane);
      this.scannerBeams.push({ mat: scanMat, flash: 0, worldX: 0.28 });
      g.add(arch);

      this.scene.add(g);

      // Stenciled concrete floor lane number ("01", "02", "03") right beside the conveyor!
      const stencil = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.44),
        new THREE.MeshBasicMaterial({ map: this.tex.laneStencils[laneIdx], transparent: true })
      );
      stencil.rotation.x = -Math.PI / 2;
      stencil.position.set(0.45, 0.015, lz + 0.66);
      this.scene.add(stencil);

      // Faded yellow floor caution border + recessed floor cable tray between lanes
      const walkLine = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.05), yellowLineMat);
      walkLine.rotation.x = -Math.PI / 2;
      walkLine.position.set(-2.5, 0.014, lz + 0.54);
      this.scene.add(walkLine);

      const tray = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 0.20), cableTrayMat);
      tray.position.set(-2.5, 0.025, lz + 0.85);
      this.scene.add(tray);
    });

    // Gritty matte 3D cargo meshes & materials (expanded variety including hazmat oil barrels!)
    this.itemGeos = {
      scrap_bot: new THREE.BoxGeometry(0.26, 0.18, 0.24),
      wafer_etcher: new THREE.BoxGeometry(0.28, 0.10, 0.26),
      optic_spinner: new THREE.CylinderGeometry(0.12, 0.12, 0.24, 10),
      deck_stamper: new THREE.BoxGeometry(0.32, 0.13, 0.22),
      synapse_loom: new THREE.CylinderGeometry(0.13, 0.13, 0.28, 10),
      drone_foundry: new THREE.BoxGeometry(0.28, 0.22, 0.28),
      quantum_forge: new THREE.BoxGeometry(0.26, 0.24, 0.26),
      singularity_core: new THREE.BoxGeometry(0.28, 0.26, 0.28)
    };
    this.itemMats = {
      scrap_bot: new THREE.MeshStandardMaterial({ map: this.tex.scrapItem, roughness: 0.85, metalness: 0.22 }),
      wafer_etcher: new THREE.MeshStandardMaterial({ map: this.tex.pcbItem, roughness: 0.72, metalness: 0.18 }),
      optic_spinner: new THREE.MeshStandardMaterial({ map: this.tex.barrel, roughness: 0.76, metalness: 0.28 }),
      deck_stamper: new THREE.MeshStandardMaterial({ map: this.tex.caseItem, roughness: 0.80, metalness: 0.20 }),
      synapse_loom: new THREE.MeshStandardMaterial({ map: this.tex.barrel, color: 0x7a8f85, roughness: 0.68, metalness: 0.25 }),
      drone_foundry: new THREE.MeshStandardMaterial({ map: this.tex.crate, roughness: 0.84, metalness: 0.12 }),
      quantum_forge: new THREE.MeshStandardMaterial({ map: this.tex.crate, color: 0xc2b08a, roughness: 0.78, metalness: 0.2 }),
      singularity_core: new THREE.MeshStandardMaterial({ map: this.tex.crate, color: 0xd4b26a, roughness: 0.72, metalness: 0.28 })
    };
  }

  // ---- ALL 8 GRITTY 3D MACHINES DISTRIBUTED CLEANLY ALONG THE 3 CONVEYOR LANES ----
  buildMachineBays() {
    const specs = [
      // Lane 0 (z = +0.60, machines tucked cleanly just behind belt at z = -0.15)
      { id: 'scrap_bot',        lane: 0, x: -2.35, z: -0.15, col: 0x4c6e5f, accent: 0xc48b3b, kind: 'welder',  label: 'SCRAP BOT' },
      { id: 'wafer_etcher',     lane: 0, x: -1.25, z: -0.15, col: 0x455f6e, accent: 0x54a886, kind: 'laser',   label: 'WAFER ETCH' },
      { id: 'optic_spinner',    lane: 0, x: -0.15, z: -0.15, col: 0x7a5c38, accent: 0xb56145, kind: 'spinner', label: 'OPTIC SPIN' },
      // Lane 1 (z = -1.20, machines at z = -1.95)
      { id: 'deck_stamper',     lane: 1, x: -2.35, z: -1.95, col: 0x6e4346, accent: 0xc99642, kind: 'press',   label: 'DECK STAMP' },
      { id: 'synapse_loom',     lane: 1, x: -1.25, z: -1.95, col: 0x594a66, accent: 0x5cb38c, kind: 'vat',     label: 'SYNAPSE' },
      { id: 'drone_foundry',    lane: 1, x: -0.15, z: -1.95, col: 0x49616b, accent: 0xc48b3b, kind: 'welder',  label: 'DRONE BAY' },
      // Lane 2 (z = -3.00, machines at z = -3.78)
      { id: 'quantum_forge',    lane: 2, x: -1.85, z: -3.78, col: 0x7d6a36, accent: 0x62a0b5, kind: 'reactor', label: 'QUANTUM' },
      { id: 'singularity_core', lane: 2, x: -0.45, z: -3.78, col: 0x6e3a4a, accent: 0xd4a14c, kind: 'reactor', label: 'SINGULARITY' }
    ];

    this.bays = [];
    this.bayHitboxes = [];
    this.machineLaneMap = {};

    specs.forEach((sp, idx) => {
      this.machineLaneMap[sp.id] = { lane: sp.lane, x: sp.x };
      const g = new THREE.Group();
      g.position.set(sp.x, 0, sp.z);

      const padAO = this.makeContactAO(1.12, 1.08, 0.56);
      g.add(padAO);

      const padBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.10, 0.72),
        new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.86, metalness: 0.12 })
      );
      padBase.position.y = 0.05;
      padBase.receiveShadow = true;
      g.add(padBase);

      const bodyGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        map: this.tex.machinePanel, color: 0x9aa6ab, roughness: 0.80, metalness: 0.22
      });
      const paintMat = new THREE.MeshStandardMaterial({ color: sp.col, roughness: 0.72, metalness: 0.25 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xb89044, roughness: 0.45, metalness: 0.48 });
      const ledMat = new THREE.MeshStandardMaterial({ color: sp.accent, emissive: sp.accent, emissiveIntensity: 0.55 });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.60), bodyMat);
      chassis.position.y = 0.46;
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      bodyGroup.add(chassis);

      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.09, 0.66), paintMat);
      roofTrim.position.y = 0.86;
      roofTrim.castShadow = true;
      bodyGroup.add(roofTrim);

      let animPart = null;
      let animPart2 = null;

      if (sp.kind === 'welder') {
        const arm = new THREE.Group();
        arm.position.set(0, 0.90, 0.08);
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.11), paintMat);
        mast.position.y = 0.18;
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.34), brassMat);
        tip.position.set(0, 0.34, 0.18);
        arm.add(mast, tip);
        bodyGroup.add(arm);
        animPart = arm;
      } else if (sp.kind === 'laser') {
        const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.10, 0.22), paintMat);
        gantry.position.set(0, 1.20, 0.08);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.36, 8), brassMat);
        head.position.set(0, 1.00, 0.10);
        bodyGroup.add(gantry, head);
        animPart = head;
      } else if (sp.kind === 'spinner') {
        const spool = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.065, 8, 12), brassMat);
        spool.position.y = 1.15;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 8), paintMat);
        core.rotation.x = Math.PI / 2;
        core.position.y = 1.15;
        bodyGroup.add(spool, core);
        animPart = spool;
      } else if (sp.kind === 'press') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.12), bodyMat);
        frame.position.set(0, 1.15, -0.18);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.20, 0.38), paintMat);
        head.position.set(0, 1.24, 0.05);
        bodyGroup.add(frame, head);
        animPart = head;
      } else if (sp.kind === 'vat') {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.50, 10),
          new THREE.MeshStandardMaterial({ color: 0x5c7a6b, roughness: 0.35, metalness: 0.15, transparent: true, opacity: 0.85 })
        );
        tube.position.y = 1.16;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), bodyMat);
        cap.position.y = 1.43;
        bodyGroup.add(tube, cap);
        animPart = tube;
      } else {
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 8, 16), brassMat);
        r1.position.y = 1.24;
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.038, 8, 14), paintMat);
        r2.position.y = 1.24;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), ledMat);
        orb.position.y = 1.24;
        bodyGroup.add(r1, r2, orb);
        animPart = r1;
        animPart2 = r2;
      }

      bodyGroup.scale.set(0.001, 0.001, 0.001);
      g.add(bodyGroup);

      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 1.35, 0.78),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.68;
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

  // ---- 3-BAY CONCRETE TRUCK LOADING DOCKS ALIGNED DIRECTLY WITH THE 3 CONVEYORS! ----
  buildTruckLoadingDocks() {
    const dockGroup = new THREE.Group();

    const concMat = new THREE.MeshStandardMaterial({ map: this.tex.floor, color: 0x9aa19e, roughness: 0.90, metalness: 0.08 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x384145, roughness: 0.78, metalness: 0.25 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.95 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.85, metalness: 0.1 });
    const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0x8f712f });

    // Raised concrete Loading Dock apron spanning all 3 conveyor lanes (z = -3.8 to +1.3)
    const platform = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.50, 5.25), concMat);
    platform.position.set(1.00, 0.25, -1.20);
    platform.castShadow = true;
    platform.receiveShadow = true;
    dockGroup.add(platform);

    const dockLip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 5.25), hazardMat);
    dockLip.position.set(1.28, 0.44, -1.20);
    dockGroup.add(dockLip);

    // Overhead Dock Signboard mounted cleanly above the far back dock canopy edge (doesn't obscure trucks from above!)
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.50),
      new THREE.MeshBasicMaterial({ map: this.tex.signDock })
    );
    sign.position.set(1.85, 2.55, -4.25);
    dockGroup.add(sign);

    // Light steel open-truss overhead frame over the docks (open top so the Control Tower sees right into the trucks!)
    for (const pz of [-3.95, -2.10, -0.30, 1.45]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.4, 0.11), steelMat);
      col.position.set(1.25, 1.2, pz);
      col.castShadow = true;
      dockGroup.add(col);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 5.5), hazardMat);
    beam.position.set(1.25, 2.38, -1.20);
    dockGroup.add(beam);

    // 3 Grounded 6-Wheeled Cyberpunk Box-Trucks directly fed by Lanes 0, 1, 2!
    const baySpecs = [
      { z:  0.60, cabCol: 0x945b2c, unlockMachines: 0 },  // Dock 1 (Front)
      { z: -1.20, cabCol: 0x455f54, unlockMachines: 5 },  // Dock 2 (Middle)
      { z: -3.00, cabCol: 0x733c3a, unlockMachines: 15 }  // Dock 3 (Back)
    ];

    this.truckBays = [];
    const crateMat = new THREE.MeshStandardMaterial({ map: this.tex.crate, roughness: 0.85, metalness: 0.1 });

    baySpecs.forEach((bs, bIdx) => {
      // Painted parking bay stripes on wet asphalt
      for (const lz of [-0.52, 0.52]) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.06), yellowPaintMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(2.35, 0.014, bs.z + lz);
        dockGroup.add(line);
      }

      // Rubber dock bumpers
      for (const bz of [-0.30, 0.30]) {
        const bump = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.12), rubberMat);
        bump.position.set(1.30, 0.35, bs.z + bz);
        dockGroup.add(bump);
      }

      // Steel ramp chute bridging conveyor end straight into truck bed!
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.64), steelMat);
      ramp.position.set(1.06, 0.58, bs.z);
      ramp.rotation.z = -0.14;
      dockGroup.add(ramp);

      // Corrugated bay door
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.90, 0.78),
        new THREE.MeshStandardMaterial({ map: this.tex.shutter, roughness: 0.82, metalness: 0.25 })
      );
      door.position.set(1.25, 0.95, bs.z);
      dockGroup.add(door);

      // ---- GROUNDED 6-WHEELED BOX-TRUCK ----
      const truck = new THREE.Group();
      truck.position.set(1.34, 0, bs.z);

      const trailerMat = new THREE.MeshStandardMaterial({ map: this.tex.trailerSide, roughness: 0.82, metalness: 0.22 });
      const trailerDark = new THREE.MeshStandardMaterial({ color: 0x262c2e, roughness: 0.88, metalness: 0.2 });
      const cabMat = new THREE.MeshStandardMaterial({ color: bs.cabCol, roughness: 0.74, metalness: 0.22 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x2a4542, roughness: 0.28, metalness: 0.35 });
      const headMat = new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xd9a84e, emissiveIntensity: 1.1 });
      const brakeMat = new THREE.MeshStandardMaterial({ color: 0xaa2828, emissive: 0x991f1f, emissiveIntensity: 0.9 });

      // Open-top / high-visibility box-truck cargo bed so looking down from the Control Tower you see crates stack inside!
      const tFloor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.72), trailerDark);
      tFloor.position.set(0.48, 0.34, 0);
      tFloor.castShadow = true;
      tFloor.receiveShadow = true;
      truck.add(tFloor);

      for (const sz of [-0.35, 0.35]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.05), trailerMat);
        wall.position.set(0.48, 0.56, sz);
        wall.castShadow = true;
        truck.add(wall);
      }
      const cabDivider = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.72), trailerDark);
      cabDivider.position.set(0.94, 0.64, 0);
      truck.add(cabDivider);

      // Rear tailgate door
      const rearDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.44, 0.68),
        new THREE.MeshStandardMaterial({ map: this.tex.shutter, roughness: 0.8 })
      );
      rearDoor.position.set(0.03, 0.56, 0);
      rearDoor.scale.y = 0.15;
      truck.add(rearDoor);

      // Armored matte truck cab
      const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.70), cabMat);
      cabBody.position.set(1.18, 0.59, 0);
      cabBody.castShadow = true;
      truck.add(cabBody);

      const cabHood = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, 0.64), cabMat);
      cabHood.position.set(1.48, 0.45, 0);
      cabHood.castShadow = true;
      truck.add(cabHood);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.58), glassMat);
      windshield.position.set(1.40, 0.74, 0);
      windshield.rotation.z = 0.16;
      truck.add(windshield);

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.72), steelMat);
      bumper.position.set(1.58, 0.28, 0);
      truck.add(bumper);

      for (const hz of [-0.22, 0.22]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.12), headMat);
        hl.position.set(1.57, 0.44, hz);
        const hlHalo = this.makeHaloSprite(this.tex.haloWarm, 0.42, 0.45);
        hlHalo.position.set(1.62, 0.44, hz);
        truck.add(hl, hlHalo);
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.10), brakeMat);
        bl.position.set(0.01, 0.36, hz);
        const blHalo = this.makeHaloSprite(this.tex.haloRed, 0.28, 0.34);
        blHalo.position.set(-0.02, 0.36, hz);
        truck.add(bl, blHalo);
      }

      // Grounded dark ambient-occlusion contact shadow underneath truck chassis!
      const truckAO = this.makeContactAO(1.95, 1.08, 0.65);
      truckAO.position.set(0.80, 0.014, 0);
      truck.add(truckAO);

      // Upgradeable Heavy-Freight Fleet Lightbar + Exhaust Stacks (reveals at belt tier 1/2!)
      const fleetRack = new THREE.Group();
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.56), new THREE.MeshBasicMaterial({ color: 0xe8b548 }));
      lightBar.position.set(1.18, 0.91, 0);
      const rackHalo = this.makeHaloSprite(this.tex.haloGold, 0.55, 0.38);
      rackHalo.position.set(1.18, 0.94, 0);
      for (const ez of [-0.36, 0.36]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.52, 6), steelMat);
        stack.position.set(0.95, 0.88, ez);
        fleetRack.add(stack);
      }
      fleetRack.add(lightBar, rackHalo);
      fleetRack.visible = false;
      truck.add(fleetRack);

      // 6 Grounded Rubber Tires spinning on the wet tarmac!
      const wheels = [];
      const tireGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10);
      tireGeo.rotateX(Math.PI / 2);
      const hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.135, 8);
      hubGeo.rotateX(Math.PI / 2);
      const hubMat = new THREE.MeshStandardMaterial({ color: 0x626b70, roughness: 0.6, metalness: 0.35 });
      for (const [wx, wz] of [[0.24, -0.36], [0.24, 0.36], [0.62, -0.36], [0.62, 0.36], [1.30, -0.36], [1.30, 0.36]]) {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.16, wz);
        wg.add(new THREE.Mesh(tireGeo, rubberMat), new THREE.Mesh(hubGeo, hubMat));
        truck.add(wg);
        wheels.push(wg);
      }

      // 4 Gritty Wooden/Steel Crates stacking visibly inside the open truck bed!
      const crates = [];
      const slots = [[0.24, 0.52, -0.16], [0.24, 0.52, 0.16], [0.62, 0.52, -0.16], [0.62, 0.52, 0.16]];
      slots.forEach(([cx, cy, cz]) => {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.28, 0.28), crateMat);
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
        fleetRack,
        wheels,
        crates,
        crateCount: 0,
        state: 'docked',
        timer: 0,
        speed: 0
      });
    });

    this.scene.add(dockGroup);
    this.dockGroup = dockGroup;
  }

  // ---- CREATIVE LIVING FACTORY FLOOR DETAILS (CRANE, FORKLIFT, STEAM, SWEEPER BOT, CLUTTER!) ----
  buildFactoryLifeAndClutter() {
    const rustYellow = new THREE.MeshStandardMaterial({ color: 0xa3782c, roughness: 0.78, metalness: 0.28 });
    const darkIron = new THREE.MeshStandardMaterial({ color: 0x2a3135, roughness: 0.80, metalness: 0.32 });
    const barrelMat = new THREE.MeshStandardMaterial({ map: this.tex.barrel, roughness: 0.82, metalness: 0.25 });
    const palletMat = new THREE.MeshStandardMaterial({ map: this.tex.pallet, roughness: 0.90 });
    const crateMat = new THREE.MeshStandardMaterial({ map: this.tex.crate, roughness: 0.85, metalness: 0.1 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.85 });

    // 1. OVERHEAD SLIDING INDUSTRIAL BRIDGE CRANE (glides across ceiling carrying steel hook!)
    for (const rz of [-4.6, 1.8]) {
      const runway = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.16, 0.18), darkIron);
      runway.position.set(-1.5, 4.15, rz);
      this.scene.add(runway);
    }
    this.gantryCrane = new THREE.Group();
    this.gantryCrane.position.set(-1.6, 4.25, -1.4);
    for (const gx of [-0.18, 0.18]) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 6.6), rustYellow);
      girder.position.x = gx;
      girder.castShadow = true;
      this.gantryCrane.add(girder);
    }
    this.craneTrolley = new THREE.Group();
    this.craneTrolley.position.set(0, -0.06, 0);
    const trollBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.62), darkIron);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6), darkIron);
    cable.position.y = -0.75;
    const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.16), hazardMat);
    hookBlock.position.y = -1.45;
    this.craneTrolley.add(trollBox, cable, hookBlock);
    this.gantryCrane.add(this.craneTrolley);
    this.scene.add(this.gantryCrane);

    // 2. BATTERED 3D INDUSTRIAL FORKLIFT parked at the loading dock staging apron!
    const fork = new THREE.Group();
    fork.position.set(0.35, 0, 1.78);
    fork.rotation.y = 0.35;
    const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.42), rustYellow);
    fBody.position.set(0, 0.26, 0);
    fBody.castShadow = true;
    const fCage = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.38), new THREE.MeshStandardMaterial({ color: 0x22272a, wireframe: true }));
    fCage.position.set(-0.04, 0.62, 0);
    const fMast = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.34), darkIron);
    fMast.position.set(0.32, 0.48, 0);
    for (const fz of [-0.11, 0.11]) {
      const tine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.07), darkIron);
      tine.position.set(0.56, 0.14, fz);
      fork.add(tine);
    }
    const fPallet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), palletMat);
    fPallet.position.set(0.58, 0.19, 0);
    const fCrate = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.28, 0.30), crateMat);
    fCrate.position.set(0.58, 0.36, 0);
    fCrate.castShadow = true;
    this.forkStrobeMat = new THREE.MeshBasicMaterial({ color: 0xd99b38 });
    const fStrobe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8), this.forkStrobeMat);
    fStrobe.position.set(-0.04, 0.88, 0);
    this.forkStrobeHalo = this.makeHaloSprite(this.tex.haloGold, 0.45, 0.45);
    this.forkStrobeHalo.position.set(-0.04, 0.90, 0);
    const forkAO = this.makeContactAO(1.15, 0.78, 0.58);
    forkAO.position.set(0.18, 0.012, 0);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x16191b, roughness: 0.95 });
    const fwGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8);
    fwGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [[-0.18, -0.22], [-0.18, 0.22], [0.20, -0.22], [0.20, 0.22]]) {
      const w = new THREE.Mesh(fwGeo, wheelMat);
      w.position.set(wx, 0.11, wz);
      fork.add(w);
    }
    fork.add(fBody, fCage, fMast, fPallet, fCrate, fStrobe, this.forkStrobeHalo, forkAO);
    this.scene.add(fork);

    // 3. ROAMING FACTORY MAINTENANCE SWEEPER BOT scooting along the front service aisle!
    this.sweeperBot = new THREE.Group();
    this.sweeperBot.position.set(-2.2, 0, 1.85);
    const sbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.18, 12), rustYellow);
    sbBody.position.y = 0.12;
    sbBody.castShadow = true;
    const sbCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), darkIron);
    sbCap.position.y = 0.24;
    this.sweeperBeaconMat = new THREE.MeshBasicMaterial({ color: 0x5cb38c });
    const sbLight = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), this.sweeperBeaconMat);
    sbLight.position.y = 0.30;
    const sbAO = this.makeContactAO(0.68, 0.68, 0.52);
    this.sweeperBot.add(sbBody, sbCap, sbLight, sbAO);
    this.sweeperDir = 1;
    this.scene.add(this.sweeperBot);

    // 4. STACKED SHIPPING PALLETS, RUSTED OIL BARRELS & WET ASPHALT PUDDLES!
    const barrelGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.46, 10);
    for (const [bx, bz] of [[-3.3, 1.7], [-3.65, 1.95], [-3.25, -4.45], [-3.65, -4.35], [-0.65, -4.55], [0.78, 1.62]]) {
      const brl = new THREE.Mesh(barrelGeo, barrelMat);
      brl.position.set(bx, 0.23, bz);
      brl.castShadow = true;
      brl.receiveShadow = true;
      const bAO = this.makeContactAO(0.54, 0.54, 0.52);
      bAO.position.set(bx, 0.012, bz);
      this.scene.add(brl, bAO);
    }
    // Stacked crate pallets tucked near back wall & left aisle
    for (const [px, pz, stack] of [[-2.5, -4.55, 2], [-4.5, 1.75, 2], [0.05, -4.55, 1]]) {
      const pal = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), palletMat);
      pal.position.set(px, 0.04, pz);
      const pAO = this.makeContactAO(0.95, 0.95, 0.52);
      pAO.position.set(px, 0.012, pz);
      this.scene.add(pal, pAO);
      for (let s = 0; s < stack; s++) {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.46), crateMat);
        cr.position.set(px + (s * 0.04), 0.26 + s * 0.36, pz);
        cr.rotation.y = s * 0.15;
        cr.castShadow = true;
        this.scene.add(cr);
      }
    }
    // Dark glossy rainwater puddles on the wet Truck Dock freight yard tarmac!
    const puddleMat = new THREE.MeshStandardMaterial({ color: 0x141d22, roughness: 0.12, metalness: 0.65, transparent: true, opacity: 0.72 });
    for (const [px, pz, rx, rz] of [[2.2, 1.45, 0.7, 0.42], [2.9, -0.35, 0.55, 0.38], [2.1, -2.15, 0.65, 0.45]]) {
      const pud = new THREE.Mesh(new THREE.CircleGeometry(1, 12), puddleMat);
      pud.rotation.x = -Math.PI / 2;
      pud.scale.set(rx, rz, 1);
      pud.position.set(px, 0.012, pz);
      this.scene.add(pud);
    }

    // 5. SUBTLE VOLUMETRIC SODIUM DUST LIGHT CONES under the hanging hangar lamps!
    const coneGeo = new THREE.ConeGeometry(1.6, 4.2, 12, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xd9a85c, transparent: true, opacity: 0.032, side: THREE.DoubleSide, depthWrite: false
    });
    for (const [lx, lz] of [[-1.5, -0.4], [0.2, -2.2], [1.9, -1.2]]) {
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(lx, 2.95, lz);
      this.scene.add(cone);
    }

    // 6. HISSING BOILER STEAM VENTS & RISING SMOKE PLUMES along the back wall!
    this.steamPuffs = [];
    const puffGeo = new THREE.BoxGeometry(0.28, 0.24, 0.28);
    const origins = [[-3.1, 2.2, -4.8], [0.1, 2.2, -4.8], [-4.8, 1.4, -2.2]];
    for (let i = 0; i < 18; i++) {
      const org = origins[i % origins.length];
      const mat = new THREE.MeshBasicMaterial({ color: 0x8ea0a6, transparent: true, opacity: 0.16, depthWrite: false });
      const m = new THREE.Mesh(puffGeo, mat);
      const age = (i / 18) * 3.0;
      m.position.set(org[0], org[1] + age * 0.8, org[2]);
      this.scene.add(m);
      this.steamPuffs.push({ mesh: m, mat, org, age, speed: 0.55 + (i % 3) * 0.18 });
    }
  }

  // ---- ELEVATED CONTROL TOWER BOOTH + BIG 3D CONTROL PANEL (LEVER + PSI DIAL + UPGRADE BLOCK!) ----
  buildControlTowerBoothAndPanel() {
    this.towerGroup = new THREE.Group();
    this.towerGroup.position.set(0, 0, 0);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x232a2e, roughness: 0.78, metalness: 0.32 });
    const consoleMat = new THREE.MeshStandardMaterial({ map: this.tex.console, roughness: 0.76, metalness: 0.28 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3438, roughness: 0.68, metalness: 0.38 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0x9e783d, roughness: 0.42, metalness: 0.52 });

    // 1. Control Tower Observation Window Frame (angled steel struts, sticky note, dispatch mic, rain glass!)
    for (const sx of [-1.72, 1.72]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.16), frameMat);
      mullion.position.set(sx, 5.75, 6.45);
      mullion.rotation.x = 0.16;
      this.towerGroup.add(mullion);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 0.24), frameMat);
    topBeam.position.set(0, 7.22, 6.68);
    this.towerGroup.add(topBeam);

    // Subtle raindrop-streaked angled observation window glass!
    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.7),
      new THREE.MeshBasicMaterial({ map: this.tex.glassRain, transparent: true, opacity: 0.28, depthWrite: false })
    );
    glassPane.position.set(0, 5.75, 6.42);
    glassPane.rotation.x = 0.16;
    this.towerGroup.add(glassPane);

    // Interactive Dangling Overhead Dispatch Intercom Mic on upper-left tower frame!
    this.micGroup = new THREE.Group();
    this.micGroup.position.set(-1.18, 7.12, 6.66);
    const micCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0x15181a }));
    micCord.position.set(0, -0.24, 0);
    const micHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.09), ironMat);
    micHead.position.set(0, -0.56, 0);
    this.micLedMat = new THREE.MeshBasicMaterial({ color: 0x26332f });
    const micLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), this.micLedMat);
    micLed.position.set(0, -0.53, 0.045);
    this.micHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.42, 0.24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.micHitbox.position.set(0, -0.52, 0);
    this.micGroup.add(micCord, micHead, micLed, this.micHitbox);
    this.towerGroup.add(this.micGroup);

    // Taped Yellowed Sticky Note stuck on lower-left window sill corner!
    const sticky = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.18),
      new THREE.MeshBasicMaterial({ map: this.tex.stickyNote, transparent: true })
    );
    sticky.position.set(-0.74, 4.54, 6.60);
    sticky.rotation.z = 0.12;
    this.towerGroup.add(sticky);

    const sillBar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.22), ironMat);
    sillBar.position.set(0, 4.46, 6.46);
    this.towerGroup.add(sillBar);

    // 2. BIG ANGLED 3D STEEL CONTROL PANEL CONSOLE DESK (framed cleanly above the 1-Tap Quick-Upgrade Bar!)
    const panelGroup = new THREE.Group();
    panelGroup.position.set(0, 4.35, 7.03);
    panelGroup.rotation.x = 0.34;

    const mainDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 1.55), consoleMat);
    mainDesk.receiveShadow = true;
    panelGroup.add(mainDesk);

    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.07, 0.08), brassMat);
    frontTrim.position.set(0, 0.14, 0.76);
    panelGroup.add(frontTrim);

    // Row of 4 Tiny Brass Industrial Toggle Switches along the top-center console lip!
    for (let i = 0; i < 4; i++) {
      const swBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.03, 8), brassMat);
      swBase.position.set(-0.08 + i * 0.055, 0.155, -0.48);
      const swPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0xbac4c9, metalness: 0.6 }));
      swPin.position.set(-0.08 + i * 0.055, 0.185, -0.48);
      swPin.rotation.x = i % 2 === 0 ? 0.35 : -0.35;
      panelGroup.add(swBase, swPin);
    }

    // ---- RIGHT HALF OF CONTROL PANEL: BIG 3D MECHANICAL OVERCLOCK LEVER + ANALOG PSI DIAL + 8-BAR METER ----
    const leverUnit = new THREE.Group();
    leverUnit.position.set(0.37, 0.14, -0.02);
    leverUnit.scale.set(0.94, 0.94, 0.94);

    const leverHousing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.82), ironMat);
    leverHousing.position.y = 0.07;
    leverUnit.add(leverHousing);

    for (const [bx, bz] of [[-0.26, -0.35], [0.26, -0.35], [-0.26, 0.35], [0.26, 0.35]]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), brassMat);
      bolt.position.set(bx, 0.15, bz);
      leverUnit.add(bolt);
    }

    // Real Working 3D Analog Brass Pressure Gauge Dial right above the LED bar!
    const dialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.10, 0.035, 14), brassMat);
    dialRim.position.set(-0.17, 0.15, -0.26);
    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.085, 14),
      new THREE.MeshBasicMaterial({ map: this.tex.pressureDial })
    );
    dialFace.rotation.x = -Math.PI / 2;
    dialFace.position.set(-0.17, 0.170, -0.26);
    this.dialNeedlePivot = new THREE.Group();
    this.dialNeedlePivot.position.set(-0.17, 0.174, -0.26);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.068), new THREE.MeshBasicMaterial({ color: 0xd9424b }));
    needle.position.z = -0.028;
    this.dialNeedlePivot.add(needle);
    leverUnit.add(dialRim, dialFace, this.dialNeedlePivot);

    // Machined brass slot track + recessed dark channel
    const slotRim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.56), brassMat);
    slotRim.position.set(0.08, 0.15, -0.02);
    leverUnit.add(slotRim);
    const slotCut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.50), new THREE.MeshBasicMaterial({ color: 0x07090b }));
    slotCut.position.set(0.08, 0.155, -0.02);
    leverUnit.add(slotCut);

    const leverPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54, 0.15),
      new THREE.MeshBasicMaterial({ map: this.tex.leverLabel })
    );
    leverPlate.rotation.x = -Math.PI / 2;
    leverPlate.position.set(0, 0.145, 0.33);
    leverUnit.add(leverPlate);

    // 8 Subtle Glowing Vacuum-Tube Indicator Segments beside the lever slot
    this.leverLeds = [];
    for (let i = 0; i < 8; i++) {
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x1c2326, emissive: 0x52b086, emissiveIntensity: 0.04, roughness: 0.38
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.038), ledMat);
      led.position.set(-0.17, 0.155, 0.21 - i * 0.048);
      leverUnit.add(led);
      this.leverLeds.push(ledMat);
    }

    // Articulated Heavy 3D Lever Shaft & Crimson-Brass T-Bar Handle!
    this.leverPivot = new THREE.Group();
    this.leverPivot.position.set(0.08, 0.10, -0.02);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 12), brassMat);
    drum.rotation.z = Math.PI / 2;
    this.leverPivot.add(drum);

    const shaftMat = new THREE.MeshStandardMaterial({ color: 0x9aa7ad, roughness: 0.34, metalness: 0.62 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.56, 10), shaftMat);
    shaft.position.y = 0.28;
    this.leverPivot.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.06, 10), brassMat);
    collar.position.y = 0.50;
    this.leverPivot.add(collar);

    this.leverGripMat = new THREE.MeshStandardMaterial({
      color: 0xb02835, emissive: 0x470b10, emissiveIntensity: 0.30, roughness: 0.48, metalness: 0.18
    });
    const gripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.44, 14), this.leverGripMat);
    gripBar.rotation.z = Math.PI / 2;
    gripBar.position.y = 0.57;
    this.leverPivot.add(gripBar);

    for (const gx of [-0.23, 0.23]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.055, 12), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(gx, 0.57, 0);
      this.leverPivot.add(cap);
    }

    this.leverPivot.rotation.x = this.leverAngle;
    leverUnit.add(this.leverPivot);

    // Generous 3D thumb hitbox for the Overclock Lever
    this.leverHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.95, 0.92),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.leverHitbox.position.set(0.02, 0.42, 0.06);
    leverUnit.add(this.leverHitbox);
    panelGroup.add(leverUnit);

    // ---- LEFT HALF OF CONTROL PANEL: THE 3D UPGRADE BLOCK OF CONTROLS! ----
    const blockUnit = new THREE.Group();
    blockUnit.position.set(-0.28, 0.14, -0.02);
    blockUnit.scale.set(0.87, 0.87, 0.87);

    const blockBox = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.88), ironMat);
    blockBox.position.y = 0.08;
    blockUnit.add(blockBox);

    // Header plate: "UPGRADE CONTROLS"
    const hdrMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.12),
      new THREE.MeshBasicMaterial({ map: this.tex.blockHeader })
    );
    hdrMesh.rotation.x = -Math.PI / 2;
    hdrMesh.position.set(0, 0.165, -0.35);
    blockUnit.add(hdrMesh);

    // Upper Half of Upgrade Block: Embedded Live Green-Phosphor 3D CRT Monitor!
    const crtFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.36), new THREE.MeshStandardMaterial({ color: 0x1a1f22, roughness: 0.85 }));
    crtFrame.position.set(0, 0.16, -0.09);
    blockUnit.add(crtFrame);

    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.60, 0.30),
      new THREE.MeshBasicMaterial({ map: this.tex.crtScreen })
    );
    crtScreen.rotation.x = -Math.PI / 2;
    crtScreen.position.set(0, 0.19, -0.09);
    blockUnit.add(crtScreen);

    // Lower Half of Upgrade Block: 3 Big Tactile Illuminated 3D Physical Push-Buttons (BUILD / TECH / REBOOT)!
    this.panelButtons = [];
    this.panelBtnHitboxes = [];
    const btnDefs = [
      { tab: 'build',    x: -0.22, tex: this.tex.btnBuild,  ledCol: 0xd4a14c },
      { tab: 'upgrades', x:  0.00, tex: this.tex.btnTech,   ledCol: 0x67b896 },
      { tab: 'reboot',   x:  0.22, tex: this.tex.btnReboot, ledCol: 0xd96868 }
    ];

    btnDefs.forEach(bd => {
      const bg = new THREE.Group();
      bg.position.set(bd.x, 0.16, 0.24);

      // Recessed dark steel button bezel
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0x171b1e, roughness: 0.8 }));
      bezel.position.y = 0.01;
      bg.add(bezel);

      // Physical moving 3D keycap button that depresses when tapped!
      const capSideMat = new THREE.MeshStandardMaterial({ color: 0x3b444a, roughness: 0.65, metalness: 0.25 });
      const capTopMat = new THREE.MeshStandardMaterial({
        map: bd.tex, emissive: bd.ledCol, emissiveIntensity: 0.18, roughness: 0.45
      });
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.175, 0.07, 0.16),
        [capSideMat, capSideMat, capTopMat, capSideMat, capSideMat, capSideMat]
      );
      cap.position.set(0, 0.045, 0.015);
      bg.add(cap);

      // Indicator Status LED right above each button (glows when affordable!)
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x1e2528, emissive: bd.ledCol, emissiveIntensity: 0.05
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.03), ledMat);
      led.position.set(0, 0.035, -0.105);
      bg.add(led);

      // Generous invisible hitbox for easy thumb tapping on 3D buttons
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.28),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(0, 0.06, 0);
      hit.userData = { panelTab: bd.tab };
      bg.add(hit);
      this.panelBtnHitboxes.push(hit);

      blockUnit.add(bg);
      this.panelButtons.push({ tab: bd.tab, cap, capTopMat, ledMat, ledCol: bd.ledCol, pressTimer: 0 });
    });

    panelGroup.add(blockUnit);

    // Cozy ceramic mug & mini cassette deck on far-left console wing (visible on wider screens)
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.06, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0x8f4e2b, roughness: 0.68 })
    );
    mug.position.set(-0.82, 0.21, 0.15);
    panelGroup.add(mug);

    this.panelGroup = panelGroup;
    this.towerGroup.add(panelGroup);
    this.scene.add(this.towerGroup);
  }

  buildUpgradeVisuals() {
    this.loaderArms = new THREE.Group();
    this.loaderArmNodes = [];
    const armMat = new THREE.MeshStandardMaterial({ color: 0x525e64, roughness: 0.65, metalness: 0.35 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x9e783d, roughness: 0.55, metalness: 0.35 });
    for (const [ax, az] of [[-1.7, 0.55], [-0.4, -1.25], [-1.3, -3.05]]) {
      const pivot = new THREE.Group();
      pivot.position.set(ax, 3.6, az);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.35, 0.09), armMat);
      shaft.position.y = -0.68;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.18), gripMat);
      grip.position.y = -1.36;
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
      dg.position.set(i === 0 ? -1.8 : 0.8, 2.75 + i * 0.45, -1.2 + i * 1.4);
      dg.visible = false;
      this.scene.add(dg);
      this.bayDrones.push({ group: dg, dir: i === 0 ? 1 : -1, spd: 1.5 + i * 0.45 });
    }
  }

  buildGoldenDrone() {
    this.goldenGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4a437, emissive: 0x735212, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.55
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xd94854 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.50), goldMat);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), coreMat);
    core.position.z = 0.22;
    this.goldenGroup.add(body, core);

    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.goldenGroup.add(hitbox);
    this.goldenHitbox = hitbox;

    const rGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10);
    const rMat = new THREE.MeshBasicMaterial({ color: 0x99b3bd });
    for (const [rx, rz] of [[-0.44, -0.26], [0.44, -0.26], [-0.44, 0.26], [0.44, 0.26]]) {
      const r = new THREE.Mesh(rGeo, rMat);
      r.position.set(rx, 0.15, rz);
      this.goldenGroup.add(r);
    }
    this.goldenGroup.visible = false;
    this.scene.add(this.goldenGroup);
  }

  // ---- DIRECT 3D INTERACTION: LEVER, 3D UPGRADE BLOCK BUTTONS, MACHINES, DRONES, PAN ----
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

      // 1. Golden Glitch Drone outside hangar windows
      if (this.engine.goldenDrone && this.goldenGroup.visible) {
        if (this.raycaster.intersectObject(this.goldenHitbox, true).length > 0) {
          this.blastGoldenDrone();
          return;
        }
      }

      // 1b. Dangling 3D Dispatch Intercom Mic on upper-left tower frame!
      if (this.micHitbox && this.raycaster.intersectObject(this.micHitbox, true).length > 0) {
        if (window.SFX) window.SFX.play('switch');
        if (this.onOpenRadio) this.onOpenRadio();
        return;
      }

      // 2. BIG 3D Mechanical Overclock Lever on right of Control Panel!
      if (this.raycaster.intersectObject(this.leverHitbox, true).length > 0) {
        this.setLeverHeld(true);
        return;
      }

      // 3. 3D Upgrade Block Push-Buttons (BUILD / TECH / REBOOT) on left of Control Panel!
      const btnHits = this.raycaster.intersectObjects(this.panelBtnHitboxes, false);
      if (btnHits.length > 0) {
        const tab = btnHits[0].object.userData.panelTab;
        const pBtn = this.panelButtons.find(b => b.tab === tab);
        if (pBtn) pBtn.pressTimer = 0.22;
        if (window.SFX) window.SFX.play('switch');
        if (this.onOpenTab) this.onOpenTab(tab);
        return;
      }

      // 4. Pan or tap a 3D machine on the factory floor below!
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
        this.panTarget = Math.max(-3.4, Math.min(2.0, this.dragStartPan - dx * 0.009));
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
                const pos = bay.group.position.clone().add(new THREE.Vector3(0, 0.9, 0));
                this.spawn3DSparks(pos, 0xd49a45, 9);
                const sp = this.projectToScreen(pos);
                this.spawnPopup(sp.x, sp.y - 10, `${bay.spec.label} +1`, '#7bc2a4');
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
      if (this.engine.overheatTimer > 0) {
        if (window.SFX) window.SFX.play('overheat');
        this.leverShake = 0.12;
        return;
      }
      this.holdingLever = true;
      this.leverTarget = 0.56;
      this.leverShake = 0.14;
      this.holdAccum = 0;
      if (window.SFX) window.SFX.play('lever_pull');
      const sp = this.projectToScreen(new THREE.Vector3(this.towerGroup.position.x + 0.40, 4.75, 7.18));
      this.doPulse(sp.x, sp.y - 16);
    } else if (!isHeld && this.holdingLever) {
      this.holdingLever = false;
      this.leverTarget = -0.42;
      const vent = this.engine.releaseLeverSteamVent();
      if (vent && vent.vented) {
        this.leverShake = 0.30;
        this.triggerSteamVentCloud();
        const sp = this.projectToScreen(new THREE.Vector3(this.towerGroup.position.x + 0.36, 4.92, 7.18));
        this.spawnPopup(sp.x, Math.max(85, sp.y - 24), `💨 STEAM SURGE +₡${fmt(vent.bonus)}!`, '#facc15');
        for (let i = 0; i < 4; i++) this.spawnBeltItem(null, true);
        if (this.onInteract) this.onInteract(true);
      } else if (window.SFX) {
        window.SFX.play('lever_release');
      }
    }
  }

  triggerSteamVentCloud() {
    if (this.steamBursts.length > 48) return;
    const geo = new THREE.BoxGeometry(0.36, 0.32, 0.36);
    const vents = [[-2.6, 1.3, -1.2], [-0.4, 1.3, -1.2], [0.8, 1.3, 0.4], [-1.5, 2.2, -4.4]];
    for (let i = 0; i < 20; i++) {
      const v = vents[i % vents.length];
      const mat = new THREE.MeshBasicMaterial({ color: 0xcfe0e6, transparent: true, opacity: 0.48, depthWrite: false });
      const m = new THREE.Mesh(geo, mat);
      m.position.set(v[0] + (Math.random() - 0.5) * 0.5, v[1], v[2] + (Math.random() - 0.5) * 0.5);
      this.scene.add(m);
      this.steamBursts.push({
        mesh: m,
        mat,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.6 + Math.random() * 2.0,
        vz: (Math.random() - 0.5) * 1.8,
        life: 0.95 + Math.random() * 0.45,
        maxLife: 1.4
      });
    }
    this.spawn3DSparks(new THREE.Vector3(-0.6, 1.2, -0.4), 0xfacc15, 16);
  }

  blastGoldenDrone() {
    const worldPos = this.goldenGroup.position.clone();
    const res = this.engine.hitGoldenDrone();
    if (!res) return;

    if (this.laserMesh) this.scene.remove(this.laserMesh);
    const start = new THREE.Vector3(0, 5.5, 5.5);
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
    this.spawn3DSparks(new THREE.Vector3(-1.5 + Math.random() * 2.0, 0.9, 0.60), 0xd49a45, res.crit ? 7 : 3);
    if (this.onInteract) this.onInteract(false);
  }

  spawnBeltItem(machineId = null, isCrit = false) {
    if (this.beltItems.length >= 34) return;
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

    const info = this.machineLaneMap[id] || { lane: 0, x: -2.35 };
    const activeLanes = this.truckBays.filter(b => b.active).map(b => b.idx);
    const laneIdx = activeLanes.includes(info.lane)
      ? info.lane
      : activeLanes[Math.floor(Math.random() * activeLanes.length)] ?? 0;

    const laneZ = this.laneZs[laneIdx];
    // Half of items emerge from the far-left wall intake tunnel so the full 7.2-unit conveyor streams end-to-end!
    const fromTunnel = !machineId && Math.random() < 0.52;
    const startX = fromTunnel ? (-5.55 + Math.random() * 0.6) : (info.x + (Math.random() - 0.5) * 0.24);
    mesh.position.set(startX, fromTunnel ? 0.80 : 1.15, laneZ + (Math.random() - 0.5) * 0.14);
    this.scene.add(mesh);
    this.beltItems.push({ mesh, id, laneIdx, crit, scanned: false, vy: 0, spin: (Math.random() - 0.5) * 1.4 });
  }

  spawn3DSparks(origin, colorHex, count = 6) {
    if (this.sparks.length > 75) return;
    const geo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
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
    g.fillStyle = '#0b1613';
    g.fillRect(0, 0, 96, 56);
    g.fillStyle = '#12241f';
    for (let y = 0; y < 56; y += 8) g.fillRect(0, y, 96, 1);
    for (let x = 0; x < 96; x += 12) g.fillRect(x, 0, 1, 56);

    g.fillStyle = '#5bb890';
    g.font = 'bold 8px monospace';
    g.fillText('TOWER-09 LIVE', 5, 11);

    g.fillStyle = '#d4a14c';
    g.font = 'bold 11px monospace';
    g.fillText(`+${fmt(eng.getTotalCps())}/s`, 5, 25);

    // Live factory output waveform
    g.fillStyle = '#5bb890';
    const amp = 4 + (eng.combo - 1) * 3.5;
    for (let x = 4; x < 92; x += 3) {
      const y = 39 + Math.round(Math.sin(x * 0.16 + this.clock * 6) * Math.min(9, amp));
      g.fillRect(x, y, 2, 2);
    }

    g.fillStyle = '#82a898';
    g.font = 'bold 7px monospace';
    g.fillText(`COMBO ${eng.combo.toFixed(1)}x`, 5, 53);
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
      this.camera.fov = aspect < 0.7 ? 58 : aspect < 1.1 ? 50 : 44;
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

    // Smooth horizontal pan inside Control Tower + subtle lever slam micro-shake
    this.panX += (this.panTarget - this.panX) * Math.min(1, dt * 8);
    if (this.leverShake > 0) this.leverShake = Math.max(0, this.leverShake - dt);
    const sx = this.leverShake > 0 ? (Math.random() - 0.5) * 0.05 : 0;
    const sy = this.leverShake > 0 ? (Math.random() - 0.5) * 0.04 : 0;

    this.camera.position.set(this.panX * 0.45 + sx, 6.45 + sy, 9.2);
    this.camera.lookAt(this.panX, 1.35, -0.8);

    // Keep Control Tower window & big angled Control Panel aligned with the overseer's seat!
    this.towerGroup.position.x = this.panX * 0.45;

    // 1. Step Boiler PSI & Animate BIG 3D Overclock Lever on right of Control Panel
    eng.stepBoiler(dt, this.holdingLever);
    if (eng.overheatTimer > 0 && this.holdingLever) {
      this.holdingLever = false;
      this.leverTarget = -0.42;
      this.triggerSteamVentCloud();
    }
    this.leverAngle += (this.leverTarget - this.leverAngle) * Math.min(1, dt * 18);
    this.leverPivot.rotation.x = this.leverAngle;
    const pullAmt = Math.max(0, (this.leverAngle + 0.42) / 0.98);
    const inSweetSpot = eng.overheatTimer <= 0 && eng.boilerPsi >= 62 && eng.boilerPsi <= 96;
    this.leverGripMat.emissive.setHex(
      eng.overheatTimer > 0 ? 0xa31616 : inSweetSpot ? 0xb5881b : this.holdingLever ? 0x8f1a24 : 0x470b10
    );
    this.leverGripMat.emissiveIntensity = eng.overheatTimer > 0 ? (0.8 + Math.sin(t * 22) * 0.4) : inSweetSpot ? 1.15 : this.holdingLever ? 0.9 : 0.28;

    if (this.holdingLever) {
      this.holdAccum += dt;
      if (this.holdAccum >= 0.16) {
        this.holdAccum -= 0.16;
        const sp = this.projectToScreen(new THREE.Vector3(this.towerGroup.position.x + 0.40, 4.7, 7.18));
        this.doPulse(sp.x + (Math.random() - 0.5) * 32, sp.y - 18);
      }
    }

    if (eng.didAutoPulseVisual) {
      eng.didAutoPulseVisual = false;
      this.spawnBeltItem();
    }

    const comboRatio = Math.min(1, (eng.combo - 1) / Math.max(0.1, eng.getMaxCombo() - 1));
    const psiRatio = Math.min(1, (eng.boilerPsi || 0) / 100);
    const litCount = Math.round(psiRatio * 8);
    for (let i = 0; i < this.leverLeds.length; i++) {
      const m = this.leverLeds[i];
      const on = i < litCount || (this.holdingLever && i === 0);
      // 0..4 sage green, 5..6 bright GOLD sweet-spot (62-92% PSI!), 7 crimson overheat warning
      const col = i === 7 ? 0xd93842 : (i === 5 || i === 6) ? 0xfacc15 : 0x52b086;
      m.color.setHex(on ? col : 0x1c2326);
      m.emissive.setHex(col);
      m.emissiveIntensity = on ? (inSweetSpot && (i === 5 || i === 6) ? 1.65 : 1.15) : 0.03;
    }

    // Sweep the Brass Analog PSI Pressure Dial needle directly from Boiler PSI!
    if (this.dialNeedlePivot) {
      const jitter = (psiRatio > 0.60 ? 0.08 : 0.025) + (eng.overheatTimer > 0 ? 0.16 : 0);
      const targetRot = 2.15 - psiRatio * 4.35 + Math.sin(t * 28) * jitter;
      this.dialNeedlePivot.rotation.y += (targetRot - this.dialNeedlePivot.rotation.y) * Math.min(1, dt * 14);
    }

    // Animate Dangling 3D Dispatch Intercom Mic (blinks bright amber & sways on incoming Radio Call!)
    if (this.micGroup && this.micLedMat) {
      const ringing = !!eng.activeRadio;
      this.micGroup.rotation.z = Math.sin(t * (ringing ? 6.5 : 1.3)) * (ringing ? 0.08 : 0.02);
      this.micLedMat.color.setHex(
        ringing ? (Math.sin(t * 10) > 0 ? 0xfacc15 : 0xd97706) : 0x26332f
      );
    }

    // Trickling raindrops sliding slowly down the Control Tower glass!
    this.tex.glassRain.offset.y += dt * 0.16;

    // 2. Animate 3D Upgrade Block Push-Buttons (physical press depression + live status LEDs!)
    const canBuild = MACHINES.some((m, i) => eng.isMachineRevealed(m, i) && eng.credits >= eng.getBulkCost(m.id, 1));
    const canTech = UPGRADE_TREE.some(u => eng.canBuyUpgrade(u.id));
    const canReboot = eng.getPendingShards() > 0;
    const btnReadyMap = { build: canBuild, upgrades: canTech, reboot: canReboot };

    for (const pb of this.panelButtons) {
      if (pb.pressTimer > 0) pb.pressTimer = Math.max(0, pb.pressTimer - dt);
      const depressed = pb.pressTimer > 0 ? 0.025 : 0;
      pb.cap.position.y = 0.045 - depressed;
      const ready = !!btnReadyMap[pb.tab];
      const blink = ready ? (0.75 + Math.sin(t * 5.5) * 0.35) : 0.04;
      pb.ledMat.color.setHex(ready ? pb.ledCol : 0x1e2528);
      pb.ledMat.emissiveIntensity = blink;
      pb.capTopMat.emissiveIntensity = ready ? 0.34 : 0.10;
    }

    // Lighting warmth response
    this.overclockLight.intensity = frenzy ? 4.4 : 2.8 + comboRatio * 1.6 + pullAmt * 1.0;
    this.towerLamp.intensity = 2.8 + pullAmt * 1.1;

    this.crtAccum += dt;
    if (this.crtAccum >= 0.14) {
      this.crtAccum = 0;
      this.updateDeskCRT();
    }

    // 3. Scroll all 3 long parallel conveyor belts & spin rollers!
    const beltTier = eng.hasUpgrade('u_belt_2') ? 2 : eng.hasUpgrade('u_belt_1') ? 1 : 0;
    this.railMat.color.setHex(beltTier === 2 ? 0x9c7b38 : beltTier === 1 ? 0x4a6b60 : 0x455054);

    const statBeltMult = eng.getBeltSpeedMult ? eng.getBeltSpeedMult() : 1;
    const beltSpeed = (1.35 + beltTier * 0.48) * statBeltMult * (1 + (eng.combo - 1) * 0.32) * (frenzy ? 1.7 : 1);
    this.tex.belt.offset.x -= beltSpeed * 0.42 * dt;
    for (const r of this.rollers) r.rotation.z -= beltSpeed * 2.3 * dt;

    // 4. Unlock Truck Dock Bays 2 & 3 + Visual Fleet Upgrades as factory expands!
    const totalOwned = eng.getTotalMachines();
    const upgradedFleet = beltTier >= 1 || (eng.shiftIndex || 0) >= 1 || eng.statLvl('s_fleet') >= 2;
    for (const bay of this.truckBays) {
      const shouldBeActive = totalOwned >= bay.unlockMachines;
      if (shouldBeActive && !bay.active) {
        bay.active = true;
        bay.truck.visible = true;
        bay.truck.position.x = 5.2;
        bay.state = 'arriving';
      }
      if (bay.fleetRack) bay.fleetRack.visible = upgradedFleet;
      const targetDoorY = bay.active ? 1.78 : 0.95;
      bay.door.position.y += (targetDoorY - bay.door.position.y) * Math.min(1, dt * 6);
    }

    // Spawn passive cargo across active long conveyor lanes
    if (totalOwned > 0) {
      const rate = Math.min(7.5, (1.1 + Math.log2(totalOwned + 1) * 0.95) * Math.min(1.8, statBeltMult)) * (frenzy ? 1.45 : 1);
      this.itemSpawnAccum += rate * dt;
      if (this.itemSpawnAccum >= 1) {
        this.itemSpawnAccum -= 1;
        this.spawnBeltItem();
      }
    }

    // Decay quality-scanner arch flashes
    for (const sb of this.scannerBeams) {
      if (sb.flash > 0) sb.flash = Math.max(0, sb.flash - dt * 3.5);
      sb.mat.opacity = 0.12 + sb.flash * 0.45;
    }

    // Move gritty 3D items straight down their 7.2-unit conveyor lane, through scanner arch, into Docked Truck!
    for (let i = this.beltItems.length - 1; i >= 0; i--) {
      const it = this.beltItems[i];
      if (it.mesh.position.x > 0.72) {
        it.mesh.position.y = Math.max(0.55, it.mesh.position.y - 1.1 * dt);
      } else if (it.mesh.position.y > 0.80) {
        it.vy -= 9.0 * dt;
        it.mesh.position.y = Math.max(0.80, it.mesh.position.y + it.vy * dt);
      }
      it.mesh.position.x += beltSpeed * 0.98 * dt;
      it.mesh.rotation.y += it.spin * dt;

      // Trigger Quality-Scanner Laser Arch flash + live crate-value +₡ popup!
      if (!it.scanned && it.mesh.position.x >= 0.25) {
        it.scanned = true;
        const sb = this.scannerBeams[it.laneIdx];
        if (sb) sb.flash = 1.0;
        if (Math.random() < 0.45) {
          this.spawn3DSparks(new THREE.Vector3(0.28, 0.95, this.laneZs[it.laneIdx]), 0xd9a14a, 2);
        }
        if (!this._lastScanPop || (t - this._lastScanPop) >= 0.55) {
          this._lastScanPop = t;
          const sp = this.projectToScreen(new THREE.Vector3(0.28, 1.48, this.laneZs[it.laneIdx]));
          const cVal = eng.getCrateValue ? eng.getCrateValue() : Math.max(1, eng.getTotalCps());
          this.spawnPopup(sp.x, sp.y, `${it.crit ? '★' : '+'}₡${fmt(cVal)}`, it.crit ? '#facc15' : '#9ee6c4');
        }
      }

      if (it.mesh.position.x >= 1.38) {
        this.scene.remove(it.mesh);
        this.beltItems.splice(i, 1);
        const bay = this.truckBays[it.laneIdx] || this.truckBays[0];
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

    // 5. Animate all 3 Grounded 6-Wheeled Box-Trucks driving in & out of the Truck Docks (+ REAL Freight Payouts!)
    for (const bay of this.truckBays) {
      if (!bay.active) continue;

      if (bay.state === 'docked') {
        bay.truck.position.x = 1.34;
        bay.rearDoor.scale.y += (0.12 - bay.rearDoor.scale.y) * Math.min(1, dt * 10);
        bay.rearDoor.position.y = 0.78 - bay.rearDoor.scale.y * 0.22;
        bay.brakeMat.emissiveIntensity = 0.9;
      } else if (bay.state === 'closing') {
        bay.timer += dt;
        bay.rearDoor.scale.y = Math.min(1, 0.12 + bay.timer * 3.0);
        bay.rearDoor.position.y = 0.78 - bay.rearDoor.scale.y * 0.22;
        if (bay.timer >= 0.34) {
          bay.state = 'departing';
          bay.timer = 0;
          bay.speed = 0;
          bay.brakeMat.emissiveIntensity = 0.1;
          const pay = eng.claimTruckDispatch(bay.idx);
          if (window.SFX) window.SFX.play('truck_pay');
          const tp = this.projectToScreen(new THREE.Vector3(2.05, 1.35, bay.z));
          this.spawnPopup(tp.x, tp.y, `DOCK 0${bay.idx + 1} +₡${fmt(pay.bonus)}`, '#5cf2b0');
          if (this.onInteract) this.onInteract(false);
        }
      } else if (bay.state === 'departing') {
        bay.speed = Math.min(3.6, bay.speed + dt * 3.8);
        const dx = bay.speed * dt;
        bay.truck.position.x += dx;
        for (const w of bay.wheels) w.rotation.z -= dx / 0.16;
        if (bay.truck.position.x > 6.2) {
          bay.state = 'arriving';
          bay.crateCount = 0;
          for (const cr of bay.crates) cr.visible = false;
          bay.truck.position.x = 5.6;
          bay.rearDoor.scale.y = 1.0;
          bay.rearDoor.position.y = 0.56;
        }
      } else if (bay.state === 'arriving') {
        const dist = bay.truck.position.x - 1.34;
        const step = Math.min(dist, Math.max(0.65, dist * 1.9) * dt);
        bay.truck.position.x -= step;
        for (const w of bay.wheels) w.rotation.z += step / 0.16;
        bay.brakeMat.emissiveIntensity = Math.sin(t * 14) > 0 ? 1.1 : 0.15;
        if (dist <= 0.04) {
          bay.truck.position.x = 1.34;
          bay.state = 'docked';
        }
      }
    }

    // 6. Animate all 8 Factory Floor Machines
    for (const bay of this.bays) {
      const count = eng.machines[bay.spec.id] || 0;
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
          bay.animPart.position.y = 1.12 + Math.abs(Math.sin(t * 4.0 * spd)) * 0.22;
        } else if (bay.spec.kind === 'vat') {
          bay.animPart.scale.y = 0.95 + Math.sin(t * 3.2) * 0.06;
        } else {
          bay.animPart.rotation.y += dt * 2.4 * spd;
          bay.animPart.rotation.x += dt * 1.2 * spd;
          bay.animPart2.rotation.z -= dt * 3.0 * spd;
        }
      }
    }

    // 7. Animate Living Factory Floor Details (Gantry Crane, Forklift Strobe, Sweeper Bot, Boiler Steam!)
    if (this.gantryCrane) {
      this.gantryCrane.position.x = -1.8 + Math.sin(t * 0.28) * 2.1;
      this.craneTrolley.position.z = Math.sin(t * 0.45) * 1.7;
    }
    if (this.forkStrobeMat) {
      const lit = Math.sin(t * 8) > 0;
      this.forkStrobeMat.color.setHex(lit ? 0xe8ab48 : 0x453112);
      if (this.forkStrobeHalo) this.forkStrobeHalo.material.opacity = lit ? 0.55 : 0.08;
    }
    if (this.sweeperBot) {
      this.sweeperBot.position.x += this.sweeperDir * 0.55 * dt;
      if (this.sweeperBot.position.x > -0.45) this.sweeperDir = -1;
      if (this.sweeperBot.position.x < -4.2) this.sweeperDir = 1;
      this.sweeperBeaconMat.color.setHex(Math.sin(t * 6) > 0 ? 0x67b896 : 0x264538);
    }
    if (this.steamPuffs) {
      for (const sp of this.steamPuffs) {
        sp.age += dt * sp.speed;
        if (sp.age > 3.0) sp.age -= 3.0;
        const p = sp.age / 3.0;
        sp.mesh.position.set(
          sp.org[0] + Math.sin(t + sp.org[0]) * 0.25 * p,
          sp.org[1] + p * 2.4,
          sp.org[2] + p * 0.3
        );
        const sc = 0.65 + p * 1.6;
        sp.mesh.scale.set(sc, sc, sc);
        sp.mat.opacity = Math.sin(p * Math.PI) * 0.16;
      }
    }

    // Billowing 3D Steam-Vent Surge Clouds
    for (let i = this.steamBursts.length - 1; i >= 0; i--) {
      const sb = this.steamBursts[i];
      sb.life -= dt;
      sb.mesh.position.x += sb.vx * dt;
      sb.mesh.position.y += sb.vy * dt;
      sb.mesh.position.z += sb.vz * dt;
      const p = 1 - Math.max(0, sb.life / sb.maxLife);
      const sc = 0.8 + p * 3.1;
      sb.mesh.scale.set(sc, sc, sc);
      sb.mat.opacity = Math.max(0, (1 - p) * 0.45);
      if (sb.life <= 0) {
        this.scene.remove(sb.mesh);
        sb.mat.dispose();
        this.steamBursts.splice(i, 1);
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
        bd.group.position.y = 2.75 + i * 0.45 + Math.sin(t * 4.5 + i) * 0.08;
        if (bd.group.position.x > 2.2) bd.dir = -1;
        if (bd.group.position.x < -2.4) bd.dir = 1;
      }
    });

    // City searchlights, elevated maglev train, sky-barges, tower beacons & rain outside hangar windows!
    if (this.searchlights) {
      for (const sl of this.searchlights) {
        sl.pivot.rotation.z = Math.sin(t * 0.42 + sl.phase) * 0.48;
      }
    }
    if (this.maglevTrain) {
      this.maglevTrain.position.x += dt * 2.4;
      if (this.maglevTrain.position.x > 13.5) this.maglevTrain.position.x = -16.5;
    }
    for (const rb of this.roofBeacons) {
      rb.mat.color.setHex(Math.sin(t * 2.5 + rb.phase) > 0 ? 0xd93a3e : 0x3b1214);
    }
    for (const car of this.skyCars) {
      car.mesh.position.x += car.dir * car.speed * dt;
      if (car.mesh.position.x > 11) car.mesh.position.x = -11;
      if (car.mesh.position.x < -11) car.mesh.position.x = 11;
    }
    const rp = this.rainPoints.geometry.attributes.position.array;
    for (let i = 0; i < rp.length; i += 3) {
      rp[i + 1] -= dt * 6.0;
      rp[i] -= dt * 0.40;
      if (rp[i + 1] < 1.8) {
        rp[i + 1] = 9.5;
        rp[i] = (Math.random() - 0.5) * 19;
      }
    }
    this.rainPoints.geometry.attributes.position.needsUpdate = true;

    // Golden Glitch Drone soaring visibly across panoramic hangar windows (gd.x ranges -8..272)
    if (eng.goldenDrone) {
      const gd = eng.goldenDrone;
      this.goldenGroup.visible = true;
      const gx = -2.8 + (gd.x / 264) * 5.6;
      this.goldenGroup.position.set(gx, 3.6 + Math.sin(t * 5.0) * 0.25, -3.5);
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

    // Live Boiler PSI Sweet-Spot & Overheat Lever Prompt!
    if (eng.tutorialStep === 0 || this.holdingLever || eng.overheatTimer > 0) {
      const leverPos = this.projectToScreen(new THREE.Vector3(this.towerGroup.position.x + 0.40, 4.92, 7.22));
      if (leverPos.y > 140 && leverPos.y < h - 75) {
        const psi = Math.round(eng.boilerPsi || 0);
        const sweet = eng.overheatTimer <= 0 && psi >= 62 && psi <= 96;
        let txt = '▼ HOLD & RELEASE AT GOLD PSI ▼';
        let bg = 'rgba(18, 22, 25, 0.90)';
        let border = '#d9b56c';
        let fg = '#e8c474';

        if (eng.overheatTimer > 0) {
          txt = `⚠ OVERHEAT · VENTING ${eng.overheatTimer.toFixed(1)}s`;
          bg = 'rgba(92, 18, 22, 0.94)';
          border = '#ef4444';
          fg = '#fecaca';
        } else if (this.holdingLever && sweet) {
          txt = `★ RELEASE: STEAM SURGE! (${psi}%) ★`;
          bg = 'rgba(72, 54, 12, 0.95)';
          border = '#facc15';
          fg = '#fef08a';
        } else if (this.holdingLever) {
          txt = `PSI ${psi}% · COMBO ${eng.combo.toFixed(1)}×`;
          bg = 'rgba(84, 22, 26, 0.92)';
          border = '#c9424b';
          fg = '#f2d394';
        }

        ctx.font = 'bold 10px monospace';
        const tw = Math.max(126, ctx.measureText(txt).width + 14);
        const bx = Math.min(w - tw / 2 - 8, Math.max(tw / 2 + 8, leverPos.x));
        const by = leverPos.y - 16;

        ctx.fillStyle = bg;
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.6;
        ctx.fillRect(bx - tw / 2, by - 10, tw, 20);
        ctx.strokeRect(bx - tw / 2, by - 10, tw, 20);
        ctx.fillStyle = fg;
        ctx.fillText(txt, bx, by + 3);
      }
    }

    // Golden Glitch Drone reticle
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

    // Floating +₡ popups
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
