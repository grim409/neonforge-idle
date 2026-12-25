// ============================================================================
// NEONFORGE // SECTOR-09 — Hi-Bit 480x250 Cyberpunk Pixel-Art Factory Diorama
// Features: 3-layer rainy Neo-Tokyo skyline, elevated mag-lev bullet train,
// volumetric neon bloom lighting, wet reflective floor, live CRT monitors,
// steam wisps, 6 deeply detailed animated machine bays, bespoke 14x14 items,
// laser shockwaves, and tactile hold-to-overclock combo feedback.
// ============================================================================

const SFX = (() => {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'square', vol = 0.04, slideTo = null) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
    play(kind) {
      if (!enabled) return;
      switch (kind) {
        case 'tap':
          tone(360 + Math.random() * 90, 0.045, 'triangle', 0.045, 620);
          break;
        case 'buy':
          tone(440, 0.06, 'square', 0.04, 660);
          break;
        case 'upgrade':
          tone(523, 0.07, 'square', 0.04);
          setTimeout(() => tone(659, 0.08, 'square', 0.04), 60);
          setTimeout(() => tone(880, 0.13, 'triangle', 0.05), 120);
          break;
        case 'milestone':
          tone(587, 0.08, 'triangle', 0.05);
          setTimeout(() => tone(880, 0.08, 'triangle', 0.05), 75);
          setTimeout(() => tone(1174, 0.16, 'square', 0.04), 150);
          break;
        case 'golden':
          tone(220, 0.12, 'sawtooth', 0.05, 880);
          setTimeout(() => tone(660, 0.10, 'triangle', 0.05, 1320), 90);
          setTimeout(() => tone(1046, 0.22, 'square', 0.045), 180);
          break;
        case 'reboot':
          tone(140, 0.4, 'sawtooth', 0.055, 560);
          setTimeout(() => tone(560, 0.3, 'triangle', 0.05, 1120), 160);
          break;
      }
    }
  };
})();

class DioramaRenderer {
  constructor(canvas, engine, onInteract) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.onInteract = onInteract;

    // Hi-bit pixel-art logical resolution (crisp detailed pixel art + smooth lighting)
    this.LW = 480;
    this.LH = 250;
    this.buf = document.createElement('canvas');
    this.buf.width = this.LW;
    this.buf.height = this.LH;
    this.bctx = this.buf.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    this.clock = 0;
    this.beltScroll = 0;
    this.holding = false;
    this.holdAccum = 0;
    this.lastTapPos = { x: 240, y: 185 };
    this.laserBeam = null; // { x1, y1, x2, y2, life }
    this.shockwaves = []; // [{ x, y, r, maxR, col, life }]

    // Seeded RNG for crisp deterministic cyberpunk skyline
    let seed = 1337;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    // Layer 1: Far distant megastructures & arcologies
    this.farTowers = [];
    let fx = -10;
    while (fx < this.LW + 20) {
      const w = 26 + Math.floor(rand() * 34);
      const h = 48 + Math.floor(rand() * 54);
      this.farTowers.push({
        x: fx, w, h,
        spire: rand() < 0.5,
        stepped: rand() < 0.45
      });
      fx += w - 6;
    }

    // Layer 2: Midground detailed Neo-Tokyo skyscrapers with windows & roof props
    this.skyline = [];
    let bx = 0;
    while (bx < this.LW + 24) {
      const w = 24 + Math.floor(rand() * 30);
      const h = 36 + Math.floor(rand() * 58);
      const wins = [];
      for (let wy = 7; wy < h - 8; wy += 6) {
        for (let wx = 4; wx < w - 5; wx += 5) {
          if (rand() < 0.52) {
            const r = rand();
            const c = r < 0.52 ? '#00f0ff' : r < 0.78 ? '#ffb000' : r < 0.92 ? '#ff2a6d' : '#e0f2fe';
            wins.push({ wx, wy, c, w: rand() < 0.35 ? 3 : 2, blink: rand() < 0.08 });
          }
        }
      }
      this.skyline.push({
        x: bx, w, h, wins,
        antenna: rand() < 0.55,
        neonStrip: rand() < 0.38 ? (rand() < 0.5 ? '#00f0ff' : '#ff2a6d') : null,
        shade: rand() < 0.5 ? '#0b1222' : '#0f182c',
        edge: rand() < 0.5 ? '#1b2b4a' : '#213357'
      });
      bx += w - 3;
    }

    // Elevated Mag-Lev Bullet Train
    this.train = { x: -160, vx: 195, cooldown: 2.5 };

    // Rain streaks (2 depth layers)
    this.rain = Array.from({ length: 68 }, (_, i) => ({
      x: Math.random() * (this.LW + 40),
      y: Math.random() * 112,
      spd: i < 34 ? (65 + Math.random() * 35) : (105 + Math.random() * 45),
      bright: i >= 34
    }));

    // Flying sky-cars with neon trails
    this.cars = [
      { x: 40, y: 36, vx: 42, c: '#00f0ff' },
      { x: 340, y: 54, vx: -34, c: '#ff2a6d' },
      { x: 180, y: 24, vx: 28, c: '#ffb000' },
      { x: 410, y: 74, vx: -50, c: '#38bdf8' }
    ];

    // Steam wisps inside factory bay
    this.steam = Array.from({ length: 14 }, () => ({
      x: 40 + Math.random() * 360,
      y: 130 + Math.random() * 45,
      vy: 10 + Math.random() * 12,
      size: 4 + Math.random() * 6,
      alpha: Math.random()
    }));

    // Conveyor belt items
    this.beltItems = [];
    this.itemSpawnAccum = 0;
    this.portalFlash = 0;

    // Autonomous cargo drones inside bay
    this.factoryDrones = [
      { x: 75, y: 128, dir: 1, spd: 58 },
      { x: 320, y: 136, dir: -1, spd: 46 }
    ];

    this.particles = [];
    this.popups = [];

    this.bindInput();
  }

  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * this.LW,
      y: ((clientY - rect.top) / rect.height) * this.LH
    };
  }

  getDroneLogicalPos() {
    const gd = this.engine.goldenDrone;
    if (!gd) return null;
    return {
      x: gd.x * (this.LW / 264),
      y: gd.y * (this.LH / 136)
    };
  }

  bindInput() {
    this.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      const pos = this.screenToLogical(e.clientX, e.clientY);
      this.lastTapPos = pos;

      // Check Golden Glitch Drone tap (generous 44px logical hit radius for thumbs!)
      const dPos = this.getDroneLogicalPos();
      if (dPos && Math.hypot(pos.x - dPos.x, pos.y - dPos.y) <= 44) {
        const res = this.engine.hitGoldenDrone();
        if (res) {
          this.laserBeam = { x1: 240, y1: 112, x2: dPos.x, y2: dPos.y, life: 0.38 };
          this.shockwaves.push({ x: dPos.x, y: dPos.y, r: 4, maxR: 48, col: '#facc15', life: 0.42, maxLife: 0.42 });
          this.spawnSparks(dPos.x, dPos.y, '#facc15', 22);
          this.spawnSparks(dPos.x, dPos.y, '#ff2a6d', 14);
          this.spawnSparks(dPos.x, dPos.y, '#00f0ff', 10);
          this.spawnPopup(dPos.x, Math.max(26, dPos.y - 10), res.shortLabel, '#facc15');
          if (this.onInteract) this.onInteract();
          return;
        }
      }

      this.holding = true;
      this.holdAccum = 0;
      this.doTapAction(pos.x, pos.y);
    });

    this.canvas.addEventListener('pointermove', e => {
      if (this.holding) this.lastTapPos = this.screenToLogical(e.clientX, e.clientY);
    });

    const stopHold = () => { this.holding = false; };
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('pointercancel', stopHold);
  }

  setLeverHeld(isHeld) {
    if (isHeld && !this.holding) {
      this.holding = true;
      this.holdAccum = 0;
      this.lastTapPos = { x: 140 + Math.random() * 200, y: 170 + Math.random() * 20 };
      this.doTapAction(this.lastTapPos.x, this.lastTapPos.y);
    } else if (!isHeld) {
      this.holding = false;
    }
  }

  doTapAction(lx, ly) {
    const res = this.engine.tapFactory();
    const color = res.crit ? '#facc15' : '#00f0ff';
    this.spawnSparks(lx, ly, color, res.crit ? 14 : 7);
    if (res.crit) {
      this.shockwaves.push({ x: lx, y: ly, r: 3, maxR: 28, col: '#facc15', life: 0.28, maxLife: 0.28 });
    }
    this.spawnPopup(lx, Math.max(28, ly - 10), `${res.crit ? '★' : '+'}₡${fmt(res.amount)}`, color);
    this.spawnBeltItem(null, res.crit);
    if (this.onInteract) this.onInteract();
  }

  spawnBeltItem(machineId = null, isCrit = false) {
    if (this.beltItems.length > 26) return;
    let id = machineId;
    if (!id) {
      const owned = MACHINES.filter(m => (this.engine.machines[m.id] || 0) > 0);
      const pick = owned.length > 0 ? owned[Math.floor(Math.random() * owned.length)] : MACHINES[0];
      id = pick.id;
    }
    // Drop under matching bay if visible, else left chute
    const bayIdx = { scrap_bot: 0, wafer_etcher: 1, optic_spinner: 2, deck_stamper: 3, synapse_loom: 4, drone_foundry: 5, quantum_forge: 5, singularity_core: 5 }[id] || 0;
    const startX = 36 + bayIdx * 64 + (Math.random() * 14 - 7);
    this.beltItems.push({
      id,
      x: Math.min(350, Math.max(22, startX)),
      y: 185 + (Math.random() < 0.5 ? 0 : 2),
      dropY: -12, // tiny drop bounce onto the belt!
      crit: isCrit || (Math.random() < this.engine.getCritChance())
    });
  }

  spawnSparks(x, y, color, count = 8) {
    if (this.particles.length > 140) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 88;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 28,
        color,
        size: Math.random() < 0.4 ? 3 : 2,
        life: 0.32 + Math.random() * 0.28,
        maxLife: 0.6
      });
    }
  }

  spawnPopup(x, y, text, color) {
    if (this.popups.length > 16) this.popups.shift();
    this.popups.push({
      x: Math.max(40, Math.min(this.LW - 46, x)),
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(150, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
  }

  px(x, y, col, w = 1, h = 1) {
    this.bctx.fillStyle = col;
    this.bctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  bloom(x, y, r, rgba) {
    const bctx = this.bctx;
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    const g = bctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = g;
    bctx.fillRect(Math.floor(x - r), Math.floor(y - r), Math.ceil(r * 2), Math.ceil(r * 2));
    bctx.restore();
  }

  updateVisuals(dt) {
    const eng = this.engine;
    this.clock += dt;

    if (this.holding) {
      this.holdAccum += dt;
      if (this.holdAccum >= 0.16) {
        this.holdAccum -= 0.16;
        this.doTapAction(this.lastTapPos.x, this.lastTapPos.y);
      }
    }

    if (eng.didAutoPulseVisual) {
      eng.didAutoPulseVisual = false;
      this.spawnBeltItem();
    }

    const beltTier = eng.hasUpgrade('u_belt_2') ? 2 : eng.hasUpgrade('u_belt_1') ? 1 : 0;
    const speedMult = (1 + beltTier * 0.35) * (1 + (eng.combo - 1) * 0.3) * (eng.frenzyTimer > 0 ? 1.75 : 1);
    const beltPxPerSec = 68 * speedMult;
    this.beltScroll = (this.beltScroll + beltPxPerSec * dt) % 20;

    // Spawn conveyor items
    const totalOwned = eng.getTotalMachines();
    if (totalOwned > 0) {
      const rate = Math.min(6.0, 0.75 + Math.log2(totalOwned + 1) * 0.85) * (eng.frenzyTimer > 0 ? 1.5 : 1);
      this.itemSpawnAccum += rate * dt;
      if (this.itemSpawnAccum >= 1) {
        this.itemSpawnAccum -= 1;
        this.spawnBeltItem();
      }
    }

    // Move belt items
    for (let i = this.beltItems.length - 1; i >= 0; i--) {
      const it = this.beltItems[i];
      if (it.dropY < 0) it.dropY = Math.min(0, it.dropY + 65 * dt);
      it.x += beltPxPerSec * dt;
      if (it.x >= 412) {
        this.portalFlash = 1.0;
        const m = MACHINE_MAP[it.id];
        this.spawnSparks(422, 192, it.crit ? '#facc15' : (m ? m.color : '#05ffa1'), it.crit ? 10 : 5);
        this.beltItems.splice(i, 1);
      }
    }

    if (this.portalFlash > 0) this.portalFlash = Math.max(0, this.portalFlash - dt * 3.8);
    if (this.laserBeam) {
      this.laserBeam.life -= dt;
      if (this.laserBeam.life <= 0) this.laserBeam = null;
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    // Bullet train
    if (this.train.cooldown > 0) {
      this.train.cooldown -= dt;
    } else {
      this.train.x += this.train.vx * dt;
      if (this.train.x > this.LW + 120) {
        this.train.x = -170;
        this.train.cooldown = 4 + Math.random() * 5;
      }
    }

    // Rain, sky-cars & steam
    for (const r of this.rain) {
      r.y += r.spd * dt;
      r.x -= r.spd * 0.25 * dt;
      if (r.y > 112) { r.y = -8; r.x = Math.random() * (this.LW + 40); }
    }
    for (const car of this.cars) {
      car.x += car.vx * dt;
      if (car.vx > 0 && car.x > this.LW + 30) car.x = -30;
      if (car.vx < 0 && car.x < -30) car.x = this.LW + 30;
    }
    for (const st of this.steam) {
      st.y -= st.vy * dt;
      st.alpha -= 0.32 * dt;
      if (st.alpha <= 0) {
        st.x = 30 + Math.random() * 365;
        st.y = 172 + Math.random() * 8;
        st.alpha = 0.28 + Math.random() * 0.22;
      }
    }

    if (eng.hasUpgrade('u_sky_drones') || (eng.machines.drone_foundry || 0) > 0) {
      for (const dr of this.factoryDrones) {
        dr.x += dr.dir * dr.spd * dt;
        if (dr.x > 395) dr.dir = -1;
        if (dr.x < 35) dr.dir = 1;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 140 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 28 * dt;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  render(dt) {
    this.resize();
    this.updateVisuals(dt);

    const eng = this.engine;
    const bctx = this.bctx;
    const t = this.clock;
    const frenzy = eng.frenzyTimer > 0;

    // =========================================================================
    // 1. MULTI-STOP CYBERPUNK NIGHT SKY & ATMOSPHERIC GLOW (y = 0..112)
    // =========================================================================
    const skyGrad = bctx.createLinearGradient(0, 0, 0, 114);
    if (frenzy) {
      skyGrad.addColorStop(0, '#0c0514');
      skyGrad.addColorStop(0.55, '#240b24');
      skyGrad.addColorStop(1, '#4a1230');
    } else {
      skyGrad.addColorStop(0, '#040711');
      skyGrad.addColorStop(0.55, '#0a1428');
      skyGrad.addColorStop(1, '#142644');
    }
    bctx.fillStyle = skyGrad;
    bctx.fillRect(0, 0, this.LW, 114);

    // Subtle cyberpunk glowing moon & horizon haze
    this.bloom(392, 34, 48, frenzy ? 'rgba(255,42,109,0.28)' : 'rgba(0,240,255,0.2)');
    this.px(380, 22, frenzy ? '#be123c' : '#0e4c66', 24, 24);
    this.px(382, 24, frenzy ? '#fb7185' : '#22d3ee', 20, 20);
    this.px(384, 26, frenzy ? '#ffe4e6' : '#cffafe', 14, 7);
    this.px(382, 36, frenzy ? '#881337' : '#083344', 20, 2); // retro synthwave moon scanline
    this.px(382, 40, frenzy ? '#881337' : '#083344', 20, 2);

    // Layer 1: Far Arcology Megatowers
    for (const ft of this.farTowers) {
      const top = 112 - ft.h;
      this.px(ft.x, top, '#081020', ft.w, ft.h);
      if (ft.stepped) this.px(ft.x + 5, top - 10, '#081020', ft.w - 10, 10);
      if (ft.spire) {
        this.px(ft.x + (ft.w >> 1), top - 22, '#13213b', 2, 22);
        if (Math.sin(t * 3 + ft.x) > 0.2) this.px(ft.x + (ft.w >> 1), top - 23, '#ff2a6d', 2, 2);
      }
    }

    // Horizon neon smog bloom
    this.bloom(120, 102, 110, 'rgba(0,240,255,0.14)');
    this.bloom(340, 102, 110, frenzy ? 'rgba(255,42,109,0.25)' : 'rgba(255,42,109,0.12)');

    // Layer 2: Midground Detailed Neo-Tokyo Skyscrapers
    for (const b of this.skyline) {
      const top = 112 - b.h;
      this.px(b.x, top, b.shade, b.w, b.h);
      this.px(b.x, top, b.edge, b.w, 2);
      this.px(b.x, top, b.edge, 1, b.h);
      if (b.neonStrip) {
        this.px(b.x + b.w - 2, top + 4, b.neonStrip, 2, b.h - 14);
      }
      if (b.antenna) {
        this.px(b.x + 5, top - 9, '#334155', 1, 9);
        if (Math.sin(t * 4.5 + b.x) > 0) this.px(b.x + 5, top - 10, '#ff2a6d', 2, 2);
      }
      for (const w of b.wins) {
        if (w.blink && Math.sin(t * 5 + w.wx) < -0.25) continue;
        this.px(b.x + w.wx, top + w.wy, w.c, w.w, 3);
      }
    }

    // Glowing Holographic Billboards
    const signOn = Math.sin(t * 3.5) > -0.78;
    // Billboard 1: NEON-09
    this.px(36, 36, '#050811', 74, 21);
    this.px(37, 37, signOn ? '#00f0ff' : '#0e7490', 72, 2);
    this.px(37, 54, signOn ? '#ff2a6d' : '#881337', 72, 2);
    if (signOn) this.bloom(73, 46, 36, 'rgba(0,240,255,0.22)');
    bctx.fillStyle = signOn ? '#e0f2fe' : '#64748b';
    bctx.font = 'bold 11px monospace';
    bctx.fillText('NEON-09', 48, 50);

    // Billboard 2: SYNTH CORP
    this.px(254, 44, '#09070d', 56, 16);
    this.px(255, 45, '#ffb000', 54, 1);
    this.px(255, 58, '#ffb000', 54, 1);
    this.bloom(282, 52, 26, 'rgba(255,176,0,0.16)');
    bctx.fillStyle = '#fde68a';
    bctx.font = 'bold 8px monospace';
    bctx.fillText('SYNTH//CO', 260, 54);

    // Elevated Mag-Lev Monorail Bridge & Animated Bullet Train (y = 92..106)
    this.px(0, 97, '#080e1a', this.LW, 8);
    this.px(0, 96, '#1f304d', this.LW, 2);
    this.px(0, 100, '#00f0ff', this.LW, 1);
    for (let px = 18; px < this.LW; px += 64) {
      this.px(px, 104, '#0c1526', 8, 10);
      this.px(px + 1, 104, '#1b2b47', 2, 10);
    }
    if (this.train.cooldown <= 0) {
      const tx = Math.round(this.train.x);
      this.px(tx, 90, '#1e293b', 110, 7);
      this.px(tx + 2, 89, '#475569', 106, 2);
      this.px(tx + 106, 91, '#00f0ff', 5, 4);
      this.bloom(tx + 108, 93, 18, 'rgba(0,240,255,0.45)');
      for (let wx = tx + 6; wx < tx + 100; wx += 9) {
        this.px(wx, 92, '#38bdf8', 5, 3);
      }
      this.px(tx - 18, 94, 'rgba(0,240,255,0.35)', 18, 2);
    }

    // Flying Sky-Spinners with neon ribbon trails
    for (const car of this.cars) {
      const cx = Math.round(car.x), cy = Math.round(car.y);
      const trailX = car.vx > 0 ? cx - 18 : cx + 9;
      this.px(trailX, cy + 1, car.vx > 0 ? 'rgba(255,42,109,0.45)' : 'rgba(0,240,255,0.45)', 18, 2);
      this.px(cx, cy, '#1e293b', 9, 4);
      this.px(cx + 2, cy - 1, '#475569', 5, 2);
      this.px(car.vx > 0 ? cx + 7 : cx, cy + 1, car.c, 3, 2);
    }

    // Multi-depth Diagonal Neon Rain
    for (const r of this.rain) {
      this.px(r.x, r.y, r.bright ? 'rgba(153,250,255,0.32)' : 'rgba(0,240,255,0.16)', 1, r.bright ? 7 : 4);
    }

    // =========================================================================
    // 2. INTERACTIVE GOLDEN GLITCH DRONE IN THE SKY
    // =========================================================================
    const dPos = this.getDroneLogicalPos();
    if (dPos) {
      const bob = Math.round(Math.sin(t * 7.5) * 4);
      const gx = Math.round(dPos.x), gy = Math.round(dPos.y + bob);
      this.bloom(gx, gy, 32, 'rgba(250,204,21,0.48)');
      // Scanning spotlight cone below drone
      bctx.fillStyle = 'rgba(250,204,21,0.14)';
      bctx.beginPath();
      bctx.moveTo(gx - 3, gy + 5);
      bctx.lineTo(gx + 3, gy + 5);
      bctx.lineTo(gx + 20, gy + 44);
      bctx.lineTo(gx - 20, gy + 44);
      bctx.closePath();
      bctx.fill();
      // Spinning twin rotors
      const rc = (Math.floor(t * 24) % 2 === 0) ? '#ffffff' : '#00f0ff';
      this.px(gx - 15, gy - 7, rc, 10, 2);
      this.px(gx + 5, gy - 7, rc, 10, 2);
      this.px(gx - 11, gy - 5, '#64748b', 2, 3);
      this.px(gx + 9, gy - 5, '#64748b', 2, 3);
      // Detailed armored golden chassis
      this.px(gx - 11, gy - 3, '#422006', 22, 10);
      this.px(gx - 10, gy - 2, '#eab308', 20, 8);
      this.px(gx - 9, gy - 2, '#fef08a', 18, 2);
      this.px(gx - 4, gy, '#ff2a6d', 8, 4);
      this.px(gx - 2, gy + 1, '#ffffff', 4, 2);
      // Crisp TAP! badge
      this.px(gx - 14, gy - 19, '#090d16', 28, 10);
      this.px(gx - 13, gy - 18, '#facc15', 26, 8);
      bctx.fillStyle = '#090d16';
      bctx.font = 'bold 7px monospace';
      bctx.fillText('TAP!', gx - 9, gy - 12);
    }

    // =========================================================================
    // 3. CUTAWAY HI-BIT CYBERPUNK FACTORY INTERIOR (y = 108..250)
    // =========================================================================
    // Ceiling structural I-beam + riveted steel plate + hazard trim
    this.px(0, 108, '#060a12', this.LW, 142);
    this.px(0, 108, '#23324b', this.LW, 8);
    this.px(0, 109, '#46618a', this.LW, 2);
    this.px(0, 114, '#111a2b', this.LW, 2);
    for (let x = 0; x < this.LW; x += 14) {
      this.px(x, 116, '#eab308', 7, 3);
      this.px(x + 7, 116, '#141418', 7, 3);
    }

    // Back wall recessed bulkhead panels + vertical support columns
    this.px(0, 119, '#0c1322', this.LW, 94);
    for (let x = 10; x < 410; x += 64) {
      this.px(x, 119, '#152136', 7, 94);
      this.px(x + 1, 119, '#253859', 2, 94);
      this.px(x + 5, 119, '#090f1c', 2, 94);
      // Overhead industrial light fixture + soft light cone
      const lampCol = frenzy ? '#ff2a6d' : (eng.combo > 2 ? '#facc15' : '#00f0ff');
      this.px(x + 22, 119, '#334155', 24, 3);
      this.px(x + 25, 121, lampCol, 18, 2);
      this.bloom(x + 34, 124, 28, frenzy ? 'rgba(255,42,109,0.22)' : 'rgba(0,240,255,0.14)');
    }

    // Live animated CRT Telemetry Monitors on the back wall
    for (const mx of [78, 206, 334]) {
      this.px(mx, 127, '#060a12', 22, 14);
      this.px(mx + 1, 128, '#0b1e28', 20, 12);
      for (let i = 0; i < 6; i++) {
        const bh = 2 + Math.floor((Math.sin(t * 5 + i + mx) + 1) * 4);
        this.px(mx + 3 + i * 3, 138 - bh, i % 2 === 0 ? '#00f0ff' : '#05ffa1', 2, bh);
      }
    }

    // Subtle rising steam/coolant wisps
    for (const st of this.steam) {
      this.px(st.x, st.y, `rgba(148, 210, 235, ${st.alpha * 0.25})`, st.size, st.size);
    }

    // =========================================================================
    // 4. 6 DEEPLY DETAILED ANIMATED MACHINE BAYS (52x48 each!)
    // =========================================================================
    const bob1 = Math.floor(t * 7) % 2;
    const bob2 = Math.floor(t * 9 + 1) % 2;
    const baySpecs = [
      { id: 'scrap_bot', x: 20, col: '#00f0ff', label: '01' },
      { id: 'wafer_etcher', x: 84, col: '#2dd4bf', label: '02' },
      { id: 'optic_spinner', x: 148, col: '#f472b6', label: '03' },
      { id: 'deck_stamper', x: 212, col: '#ffb000', label: '04' },
      { id: 'synapse_loom', x: 276, col: '#05ffa1', label: '05' },
      { id: 'quantum_forge', x: 340, col: '#ff2a6d', altId: 'singularity_core', label: '06' }
    ];

    for (let idx = 0; idx < baySpecs.length; idx++) {
      const bay = baySpecs[idx];
      const owned = (eng.machines[bay.id] || 0) + (bay.altId ? (eng.machines[bay.altId] || 0) : 0);
      const sx = bay.x;
      const sy = 132;

      if (owned <= 0) {
        // Sleek unbuilt holographic docking bay
        this.px(sx, sy + 6, '#101a2c', 50, 38);
        this.px(sx + 1, sy + 7, '#0a111e', 48, 36);
        this.px(sx + 4, sy + 10, '#162540', 42, 1);
        this.px(sx + 4, sy + 39, '#162540', 42, 1);
        bctx.fillStyle = '#243a5e';
        bctx.font = 'bold 7px monospace';
        bctx.fillText(`BAY ${bay.label}`, sx + 12, sy + 28);
        continue;
      }

      const isSing = bay.altId && (eng.machines[bay.altId] || 0) > 0;
      const actCol = isSing ? '#facc15' : bay.col;
      const isMk2 = owned >= 25; // Visual gold upgrade trim once machine hits Lv.25 Milestone!

      // Heavy support pillars & hydraulic struts
      this.px(sx + 4, sy + 36, '#1e293b', 7, 15);
      this.px(sx + 39, sy + 36, '#1e293b', 7, 15);
      this.px(sx + 6, sy + 36, '#475569', 2, 15);
      this.px(sx + 41, sy + 36, '#475569', 2, 15);

      // Beveled armored chassis
      this.px(sx, sy + 2, '#05080f', 50, 39);
      this.px(sx + 1, sy + 3, '#1c283d', 48, 37);
      this.px(sx + 1, sy + 3, isMk2 ? '#facc15' : '#40587d', 48, 2);
      this.px(sx + 1, sy + 38, '#0c121e', 48, 2);
      // Corner rivets
      this.px(sx + 3, sy + 6, '#64748b', 2, 2);
      this.px(sx + 45, sy + 6, '#64748b', 2, 2);

      // Internal illuminated chamber
      this.px(sx + 6, sy + 9, '#050912', 38, 25);
      this.bloom(sx + 25, sy + 22, 24, actCol + '40');

      const anim = (idx % 2 === 0 ? bob1 : bob2);
      if (idx === 0) {
        // Scrap Bot: articulated twin-claw crane + optic visor + weld sparks
        this.px(sx + 8, sy + 11, '#091524', 34, 21);
        this.px(sx + 12, sy + 13 + anim * 2, '#64748b', 6, 12);
        this.px(sx + 32, sy + 13 + anim * 2, '#64748b', 6, 12);
        this.px(sx + 14, sy + 24 + anim * 2, actCol, 6, 4);
        this.px(sx + 30, sy + 24 + anim * 2, actCol, 6, 4);
        this.px(sx + 20, sy + 13, '#00f0ff', 10, 6);
        this.px(sx + 22, sy + 14, '#ffffff', 4, 2);
        if (anim) { this.px(sx + 23, sy + 26, '#facc15', 2, 2); this.px(sx + 27, sy + 28, '#ffffff', 2, 2); }
      } else if (idx === 1) {
        // Wafer Etcher: cleanroom disc + precision scanning UV laser
        this.px(sx + 8, sy + 11, '#071d29', 34, 21);
        this.px(sx + 12, sy + 26, '#0f766e', 26, 4);
        this.px(sx + 15, sy + 25, '#2dd4bf', 20, 4);
        const lx = sx + 12 + Math.floor((Math.sin(t * 4.5) + 1) * 12);
        this.px(sx + 8, sy + 12, '#475569', 34, 2);
        this.px(lx - 2, sy + 11, '#94a3b8', 6, 5);
        this.px(lx, sy + 16, '#00f0ff', 2, 11);
        this.px(lx, sy + 16, '#ffffff', 1, 11);
        this.bloom(lx + 1, sy + 26, 10, 'rgba(0,240,255,0.6)');
      } else if (idx === 2) {
        // Optic Spinner: cryo tank + rotating glowing magenta fiber drum
        this.px(sx + 8, sy + 11, '#0c2742', 9, 21);
        this.px(sx + 10, sy + 13, '#38bdf8', 5, 17);
        this.px(sx + 11, sy + 14, '#e0f2fe', 2, 7);
        this.px(sx + 20, sy + 11, '#260824', 22, 21);
        for (let yy = 12 + anim * 2; yy < 31; yy += 4) {
          this.px(sx + 22, sy + yy, '#f472b6', 18, 2);
          this.px(sx + 26, sy + yy, '#fbcfe8', 8, 1);
        }
        this.px(sx + 30, sy + 12, '#ffffff', 2, 19);
      } else if (idx === 3) {
        // Deck Stamper: heavy hydraulic press stamping glowing gold Cyber-Decks
        const press = anim * 5;
        this.px(sx + 8, sy + 11, '#14100d', 34, 21);
        this.px(sx + 11, sy + 12 + press, '#78716c', 28, 6);
        this.px(sx + 11, sy + 12 + press, '#cbd5e1', 28, 2);
        this.px(sx + 14, sy + 24, '#b45309', 22, 6);
        this.px(sx + 16, sy + 25, '#ffb000', 18, 4);
        this.px(sx + 18, sy + 26, '#00f0ff', 7, 2);
        if (press > 0) this.bloom(sx + 25, sy + 24, 14, 'rgba(255,176,0,0.6)');
      } else if (idx === 4) {
        // Synapse Loom: glowing emerald tank + animated double helix
        this.px(sx + 9, sy + 10, '#04261c', 32, 23);
        this.px(sx + 11, sy + 11, '#064e3b', 28, 21);
        for (let i = 0; i < 18; i += 2) {
          const w = Math.round(Math.sin(t * 5 + i * 0.45) * 8);
          this.px(sx + 24 + w, sy + 12 + i, '#05ffa1', 4, 2);
          this.px(sx + 24 - w, sy + 12 + i, '#34d399', 3, 2);
        }
        this.px(sx + 13, sy + 12, 'rgba(255,255,255,0.22)', 2, 18);
      } else {
        // Quantum Forge / Singularity Core: spinning rings + levitating orb
        this.px(sx + 8, sy + 10, '#09040e', 34, 23);
        const oy = sy + 15 + anim * 2;
        this.px(sx + 17, oy, actCol, 16, 13);
        this.px(sx + 19, oy + 2, isSing ? '#fef08a' : '#00f0ff', 12, 9);
        this.px(sx + 22, oy + 4, isSing ? '#000000' : '#ffffff', 6, 5);
        // Orbiting energy sparks
        const ox = Math.round(Math.cos(t * 5) * 12);
        const oz = Math.round(Math.sin(t * 5) * 7);
        this.px(sx + 24 + ox, sy + 20 + oz, '#00f0ff', 3, 3);
        this.px(sx + 24 - ox, sy + 20 - oz, '#facc15', 3, 3);
      }

      // Status LEDs + output drop chute
      this.px(sx + 40, sy + 5, anim ? actCol : '#334155', 4, 2);
      this.px(sx + 18, sy + 40, '#334155', 14, 7);
      this.px(sx + 21, sy + 41, actCol, 8, 5);
    }

    // Robotic Loader Arms Upgrade Visual
    if (eng.hasUpgrade('u_arms')) {
      for (const ax of [74, 202, 330]) {
        const swing = Math.round(Math.sin(t * 4.8 + ax) * 7);
        this.px(ax - 2, 119, '#475569', 6, 14);
        this.px(ax + swing - 2, 133, '#94a3b8', 5, 28);
        this.px(ax + swing - 5, 161, '#ffb000', 11, 5);
        this.px(ax + swing - 3, 166, '#00f0ff', 7, 2);
      }
    }

    // Autonomous Sky-Drones inside Factory Bay
    if (eng.hasUpgrade('u_sky_drones') || (eng.machines.drone_foundry || 0) > 0) {
      for (const dr of this.factoryDrones) {
        const dx = Math.round(dr.x), dy = Math.round(dr.y + Math.sin(t * 7 + dr.x) * 4);
        this.bloom(dx, dy, 12, 'rgba(0,240,255,0.28)');
        this.px(dx - 8, dy - 4, '#00f0ff', 6, 2);
        this.px(dx + 2, dy - 4, '#00f0ff', 6, 2);
        this.px(dx - 5, dy - 2, '#1e293b', 10, 5);
        this.px(dx - 3, dy - 1, '#05ffa1', 6, 2);
        this.px(dx - 3, dy + 3, '#ffb000', 6, 4);
      }
    }

    // =========================================================================
    // 5. HIGH-DETAIL CONVEYOR BELT & BESPOKE 14x14 ITEMS (y = 182..210)
    // =========================================================================
    const beltTier = eng.hasUpgrade('u_belt_2') ? 2 : eng.hasUpgrade('u_belt_1') ? 1 : 0;
    const beltRailCol = beltTier === 2 ? '#facc15' : beltTier === 1 ? '#00f0ff' : '#64748b';

    // Support stanchions
    for (let x = 22; x < 412; x += 64) {
      this.px(x, 209, '#172236', 8, 22);
      this.px(x + 2, 209, '#334155', 3, 22);
    }

    // Conveyor frame & double beveled neon rails
    this.px(8, 181, '#05080f', 410, 29);
    this.px(8, 182, '#334155', 410, 4);
    this.px(8, 184, beltRailCol, 410, 2);
    this.px(8, 205, '#334155', 410, 4);
    this.px(8, 205, beltRailCol, 410, 2);
    this.px(8, 186, '#0d1320', 410, 19);

    // Animated ribbed treads + neon chevrons
    const shift = Math.floor(this.beltScroll);
    for (let x = 8 + shift; x < 414; x += 20) {
      this.px(x, 187, '#182338', 5, 17);
      this.px(x + 5, 187, '#090e18', 2, 17);
      // Glowing chevron arrow
      this.px(x + 10, 192, beltRailCol, 2, 2);
      this.px(x + 12, 194, beltRailCol, 2, 3);
      this.px(x + 10, 197, beltRailCol, 2, 2);
    }

    // Bespoke 14x14 rolling items with drop shadows & crit halos
    for (const it of this.beltItems) {
      const ix = Math.round(it.x);
      const iy = Math.round(it.y + it.dropY);
      // Drop shadow on belt
      this.px(ix + 1, Math.round(it.y) + 12, 'rgba(0,0,0,0.55)', 12, 3);
      if (it.crit) {
        this.bloom(ix + 7, iy + 7, 13, 'rgba(250,204,21,0.65)');
      }
      const spr = SpriteAtlas.getItemSprite(it.id);
      bctx.drawImage(spr, ix, iy, 14, 14);
    }

    // =========================================================================
    // 6. ARMORED ORBITAL LASER EXPORT PORTAL (x = 414..474)
    // =========================================================================
    const portalCol = eng.hasUpgrade('u_belt_3') ? '#facc15' : '#05ffa1';
    this.px(414, 138, '#05080f', 58, 76);
    this.px(416, 140, '#1e2c42', 54, 72);
    this.px(416, 140, '#445e85', 54, 2);
    // Emitter pylons
    this.px(420, 145, '#071416', 46, 62);
    this.bloom(443, 176, 38, eng.hasUpgrade('u_belt_3') ? 'rgba(250,204,21,0.42)' : 'rgba(5,255,161,0.36)');
    // Animated vertical warp energy curtain
    this.px(424, 148, portalCol, 38, 56);
    this.px(429, 150, this.portalFlash > 0.25 ? '#ffffff' : '#062620', 28, 52);
    for (let yy = 152 + (Math.floor(t * 28) % 6); yy < 200; yy += 6) {
      this.px(430, yy, portalCol, 26, 2);
    }
    if (this.portalFlash > 0.08) {
      this.px(426, 118, `rgba(5, 255, 161, ${this.portalFlash * 0.42})`, 34, 92);
    }
    // Portal header nameplate
    this.px(419, 127, '#060a12', 48, 12);
    this.px(420, 128, portalCol, 46, 1);
    bctx.fillStyle = portalCol;
    bctx.font = 'bold 9px monospace';
    bctx.fillText('SELL ₡', 425, 136);

    // =========================================================================
    // 7. WET REFLECTIVE INDUSTRIAL FLOOR (y = 211..232)
    // =========================================================================
    this.px(0, 211, '#080d17', this.LW, 39);
    this.px(0, 211, '#1d2c45', this.LW, 2);
    // Shimmering neon floor reflections mirroring machines & portal!
    for (let idx = 0; idx < baySpecs.length; idx++) {
      const bay = baySpecs[idx];
      const owned = (eng.machines[bay.id] || 0) + (bay.altId ? (eng.machines[bay.altId] || 0) : 0);
      if (owned <= 0) continue;
      const rc = (bay.altId && (eng.machines[bay.altId] || 0) > 0) ? '#facc15' : bay.col;
      this.bloom(bay.x + 25, 220, 24, rc + '2b');
    }
    this.bloom(443, 222, 32, eng.hasUpgrade('u_belt_3') ? 'rgba(250,204,21,0.28)' : 'rgba(5,255,161,0.28)');

    // =========================================================================
    // 8. HIGH-CONTRAST OVERCLOCK COMBO BAR (y = 231..246)
    // =========================================================================
    const maxC = eng.getMaxCombo();
    const comboRatio = Math.min(1, (eng.combo - 1) / Math.max(0.1, maxC - 1));
    this.px(10, 231, '#050810', this.LW - 20, 15);
    this.px(11, 232, '#121d30', this.LW - 22, 13);
    if (comboRatio > 0.01) {
      const barCol = frenzy ? '#be123c' : comboRatio > 0.65 ? '#b45309' : '#0369a1';
      const hiCol = frenzy ? '#ff2a6d' : comboRatio > 0.65 ? '#facc15' : '#00f0ff';
      const fillW = Math.floor((this.LW - 22) * comboRatio);
      this.px(11, 232, barCol, fillW, 13);
      this.px(11, 232, hiCol, fillW, 2);
    }
    bctx.font = 'bold 9px monospace';
    const barLabel = frenzy
      ? `FRENZY ${eng.frenzyMult}x (${Math.ceil(eng.frenzyTimer)}s)  |  COMBO ${eng.combo.toFixed(1)}x`
      : eng.combo > 1.05
        ? `OVERCLOCK ${eng.combo.toFixed(1)}x / ${maxC.toFixed(1)}x  (HOLD LEVER)`
        : `SECTOR-09 BAY  |  COMBO 1.0x / ${maxC.toFixed(1)}x`;
    // Crisp dark outline behind text
    bctx.fillStyle = '#04070d';
    bctx.fillText(barLabel, 17, 241);
    bctx.fillText(barLabel, 19, 241);
    bctx.fillText(barLabel, 18, 240);
    bctx.fillText(barLabel, 18, 242);
    bctx.fillStyle = '#f8fafc';
    bctx.fillText(barLabel, 18, 241);

    // =========================================================================
    // 9. LASER BEAMS, SHOCKWAVES, SPARKS & FLOATING POPUPS
    // =========================================================================
    if (this.laserBeam) {
      bctx.save();
      bctx.strokeStyle = 'rgba(0,240,255,0.45)';
      bctx.lineWidth = 6;
      bctx.beginPath();
      bctx.moveTo(this.laserBeam.x1, this.laserBeam.y1);
      bctx.lineTo(this.laserBeam.x2, this.laserBeam.y2);
      bctx.stroke();
      bctx.strokeStyle = '#ffffff';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(this.laserBeam.x1, this.laserBeam.y1);
      bctx.lineTo(this.laserBeam.x2, this.laserBeam.y2);
      bctx.stroke();
      bctx.restore();
    }

    for (const sw of this.shockwaves) {
      bctx.save();
      bctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      bctx.strokeStyle = sw.col;
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      bctx.stroke();
      bctx.restore();
    }

    for (const p of this.particles) {
      bctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      this.px(p.x, p.y, p.color, p.size, p.size);
    }
    bctx.globalAlpha = 1;

    bctx.font = 'bold 12px monospace';
    bctx.textAlign = 'center';
    for (const pop of this.popups) {
      bctx.globalAlpha = Math.min(1, pop.life / (pop.maxLife * 0.45));
      bctx.fillStyle = '#04070d';
      bctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      bctx.fillText(pop.text, pop.x - 1, pop.y + 1);
      bctx.fillStyle = pop.color;
      bctx.fillText(pop.text, pop.x, pop.y);
    }
    bctx.globalAlpha = 1;
    bctx.textAlign = 'left';

    // Blit crisp hi-bit pixel buffer onto display canvas with micro-shake!
    let sx = 0, sy = 0;
    if (eng.shakeRequest > 0) {
      eng.shakeRequest = Math.max(0, eng.shakeRequest - dt);
      const amp = Math.ceil(eng.shakeRequest * 16);
      sx = Math.round((Math.random() - 0.5) * amp);
      sy = Math.round((Math.random() - 0.5) * amp);
    }
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.buf, sx, sy, this.canvas.width, this.canvas.height);
  }
}
