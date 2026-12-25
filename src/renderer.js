// ============================================================================
// NEONFORGE // SECTOR-09 — Live Animated Cyberpunk Pixel-Art Factory Diorama
// Renders a crisp low-res logical pixel scene (260x136) scaled nearest-neighbor:
//  - Parallax Neo-Tokyo rainy skyline, neon signs, flying sky-cars
//  - Interactive Golden Glitch Drone (tap in sky to laser-blast for frenzy!)
//  - Cutaway factory bay with machines physically appearing as you unlock them
//  - Animated conveyor belt, robotic loader arms, cargo drones, laser portal
//  - Hold-or-Tap Overclock Turbo right on the factory canvas!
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

    // Low-res pixel art offscreen buffer for razor-sharp retro-cyberpunk aesthetic
    this.LW = 264;
    this.LH = 136;
    this.buf = document.createElement('canvas');
    this.buf.width = this.LW;
    this.buf.height = this.LH;
    this.bctx = this.buf.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    this.clock = 0;
    this.beltScroll = 0;
    this.holding = false;
    this.holdAccum = 0;
    this.lastTapPos = { x: 132, y: 102 };
    this.laserBeam = null; // { x1, y1, x2, y2, life }

    // Procedural city skyline buildings
    this.skyline = [];
    let bx = 0;
    let seed = 42;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    while (bx < this.LW + 20) {
      const w = 14 + Math.floor(rand() * 20);
      const h = 24 + Math.floor(rand() * 38);
      const wins = [];
      for (let wy = 4; wy < h - 4; wy += 4) {
        for (let wx = 2; wx < w - 3; wx += 4) {
          if (rand() < 0.48) {
            const c = rand() < 0.55 ? '#00f0ff' : rand() < 0.8 ? '#ffb000' : '#ff2a6d';
            wins.push({ wx, wy, c, blink: rand() < 0.12 });
          }
        }
      }
      this.skyline.push({ x: bx, w, h, wins, antenna: rand() < 0.45, shade: rand() < 0.5 ? '#0c1322' : '#10192b' });
      bx += w - 2;
    }

    // Raindrops
    this.rain = Array.from({ length: 34 }, () => ({
      x: Math.random() * this.LW,
      y: Math.random() * 70,
      spd: 45 + Math.random() * 35
    }));

    // Distant flying sky-cars
    this.cars = [
      { x: 20, y: 22, vx: 22, c: '#00f0ff' },
      { x: 180, y: 34, vx: -18, c: '#ff2a6d' },
      { x: 90, y: 15, vx: 14, c: '#ffb000' }
    ];

    // Conveyor belt items
    this.beltItems = [];
    this.itemSpawnAccum = 0;
    this.portalFlash = 0;

    // Sky cargo drones (unlocked via Upgrade Tree)
    this.factoryDrones = [
      { x: 40, y: 74, dir: 1, spd: 32 },
      { x: 180, y: 80, dir: -1, spd: 26 }
    ];

    // Particles & floating numbers in logical coordinates
    this.particles = [];
    this.popups = [];

    this.bindInput();
  }

  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * this.LW;
    const y = ((clientY - rect.top) / rect.height) * this.LH;
    return { x, y };
  }

  bindInput() {
    this.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      const pos = this.screenToLogical(e.clientX, e.clientY);
      this.lastTapPos = pos;

      // Check if player tapped the Golden Glitch Drone!
      const gd = this.engine.goldenDrone;
      if (gd && Math.hypot(pos.x - gd.x, pos.y - gd.y) <= 26) {
        const res = this.engine.hitGoldenDrone();
        if (res) {
          this.laserBeam = { x1: 132, y1: 62, x2: gd.x, y2: gd.y, life: 0.35 };
          this.spawnSparks(gd.x, gd.y, '#facc15', 16);
          this.spawnSparks(gd.x, gd.y, '#ff2a6d', 10);
          this.spawnPopup(gd.x, gd.y - 4, res.shortLabel, '#facc15');
          if (this.onInteract) this.onInteract();
          return;
        }
      }

      this.holding = true;
      this.holdAccum = 0;
      this.doTapAction(pos.x, pos.y);
    });

    this.canvas.addEventListener('pointermove', e => {
      if (this.holding) {
        this.lastTapPos = this.screenToLogical(e.clientX, e.clientY);
      }
    });

    const stopHold = () => { this.holding = false; };
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('pointercancel', stopHold);
  }

  doTapAction(lx, ly) {
    const res = this.engine.tapFactory();
    const color = res.crit ? '#facc15' : '#00f0ff';
    this.spawnSparks(lx, ly, color, res.crit ? 10 : 5);
    this.spawnPopup(lx, Math.max(20, ly - 6), `${res.crit ? '★' : '+'}₡${fmt(res.amount)}`, color);
    this.spawnBeltItem(null, res.crit);
    if (this.onInteract) this.onInteract();
  }

  spawnBeltItem(machineId = null, isCrit = false) {
    if (this.beltItems.length > 22) return;
    let id = machineId;
    if (!id) {
      const owned = MACHINES.filter(m => (this.engine.machines[m.id] || 0) > 0);
      const pick = owned.length > 0 ? owned[Math.floor(Math.random() * owned.length)] : MACHINES[0];
      id = pick.id;
    }
    this.beltItems.push({
      id,
      x: 16 + Math.random() * 16,
      y: 100 + (Math.random() < 0.5 ? 0 : 1),
      crit: isCrit || (Math.random() < this.engine.getCritChance())
    });
  }

  spawnSparks(x, y, color, count = 6) {
    if (this.particles.length > 90) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 18 + Math.random() * 48;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 15,
        color,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55
      });
    }
  }

  spawnPopup(x, y, text, color) {
    if (this.popups.length > 14) this.popups.shift();
    this.popups.push({
      x: Math.max(22, Math.min(this.LW - 26, x)),
      y,
      text,
      color,
      life: 0.85,
      maxLife: 0.85
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(260, Math.floor(rect.width));
    const h = Math.max(130, Math.floor(rect.height));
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

  updateVisuals(dt) {
    const eng = this.engine;
    this.clock += dt;

    // Hold-to-overclock continuous pulse (like Egg, Inc.!)
    if (this.holding) {
      this.holdAccum += dt;
      if (this.holdAccum >= 0.16) {
        this.holdAccum -= 0.16;
        this.doTapAction(this.lastTapPos.x, this.lastTapPos.y);
      }
    }

    // Auto-pulse visual feedback
    if (eng.didAutoPulseVisual) {
      eng.didAutoPulseVisual = false;
      this.spawnBeltItem();
    }

    // Belt speed responds dynamically to Combo + Frenzy + Upgrades
    const beltTier = eng.hasUpgrade('u_belt_2') ? 2 : eng.hasUpgrade('u_belt_1') ? 1 : 0;
    const speedMult = (1 + beltTier * 0.35) * (1 + (eng.combo - 1) * 0.25) * (eng.frenzyTimer > 0 ? 1.8 : 1);
    const beltPxPerSec = 36 * speedMult;
    this.beltScroll = (this.beltScroll + beltPxPerSec * dt) % 12;

    // Spawn conveyor items proportional to owned machines
    const totalOwned = eng.getTotalMachines();
    if (totalOwned > 0) {
      const rate = Math.min(5.5, 0.7 + Math.log2(totalOwned + 1) * 0.85) * (eng.frenzyTimer > 0 ? 1.6 : 1);
      this.itemSpawnAccum += rate * dt;
      if (this.itemSpawnAccum >= 1) {
        this.itemSpawnAccum -= 1;
        this.spawnBeltItem();
      }
    }

    // Move belt items into right-side Laser Export Portal
    for (let i = this.beltItems.length - 1; i >= 0; i--) {
      const it = this.beltItems[i];
      it.x += beltPxPerSec * dt;
      if (it.x >= 224) {
        this.portalFlash = 1.0;
        const m = MACHINE_MAP[it.id];
        this.spawnSparks(228, 105, it.crit ? '#facc15' : (m ? m.color : '#05ffa1'), it.crit ? 7 : 3);
        this.beltItems.splice(i, 1);
      }
    }

    if (this.portalFlash > 0) this.portalFlash = Math.max(0, this.portalFlash - dt * 4);
    if (this.laserBeam) {
      this.laserBeam.life -= dt;
      if (this.laserBeam.life <= 0) this.laserBeam = null;
    }

    // Rain & sky-cars
    for (const r of this.rain) {
      r.y += r.spd * dt;
      r.x -= r.spd * 0.22 * dt;
      if (r.y > 62) { r.y = -4; r.x = Math.random() * (this.LW + 20); }
    }
    for (const car of this.cars) {
      car.x += car.vx * dt;
      if (car.vx > 0 && car.x > this.LW + 12) car.x = -12;
      if (car.vx < 0 && car.x < -12) car.x = this.LW + 12;
    }

    // Factory cargo drones
    if (eng.hasUpgrade('u_sky_drones') || (eng.machines.drone_foundry || 0) > 0) {
      for (const dr of this.factoryDrones) {
        dr.x += dr.dir * dr.spd * dt;
        if (dr.x > 218) dr.dir = -1;
        if (dr.x < 24) dr.dir = 1;
      }
    }

    // Particles & popups
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 80 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 18 * dt;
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

    // 1. Sky backdrop (subtle frenzy crimson/gold glow when Frenzy active!)
    this.px(0, 0, '#050811', this.LW, 64);
    this.px(0, 26, '#091020', this.LW, 38);
    this.px(0, 44, frenzy ? '#211124' : '#0f1b30', this.LW, 20);

    // Subtle cyberpunk moon/holo-orb
    this.px(214, 10, frenzy ? '#591632' : '#0b2538', 18, 18);
    this.px(216, 12, frenzy ? '#ff2a6d' : '#0e4c66', 14, 14);
    this.px(218, 14, frenzy ? '#fda4af' : '#187594', 10, 4);

    // 2. Parallax Skyline Buildings & Glowing Windows
    for (const b of this.skyline) {
      const top = 62 - b.h;
      this.px(b.x, top, b.shade, b.w, b.h);
      this.px(b.x, top, '#1c2a44', b.w, 1);
      if (b.antenna) {
        this.px(b.x + (b.w >> 1), top - 6, '#334155', 1, 6);
        if (Math.sin(t * 4 + b.x) > 0) this.px(b.x + (b.w >> 1), top - 7, '#ff2a6d', 1, 1);
      }
      for (const w of b.wins) {
        if (w.blink && Math.sin(t * 5 + w.wx) < -0.3) continue;
        this.px(b.x + w.wx, top + w.wy, w.c, 2, 2);
      }
    }

    // Iconic Neon Billboard in the skyline
    const signPulse = Math.sin(t * 3) > -0.7;
    this.px(26, 20, '#090d16', 38, 11);
    this.px(27, 21, signPulse ? '#00f0ff' : '#0e7490', 36, 1);
    this.px(27, 29, signPulse ? '#ff2a6d' : '#881337', 36, 1);
    bctx.fillStyle = signPulse ? '#e0f2fe' : '#64748b';
    bctx.font = 'bold 6px monospace';
    bctx.fillText('NEON-09', 31, 27);

    // 3. Flying Sky-Cars
    for (const car of this.cars) {
      this.px(car.x, car.y, '#1e293b', 5, 2);
      this.px(car.vx > 0 ? car.x + 4 : car.x, car.y, car.c, 2, 1);
      this.px(car.vx > 0 ? car.x - 3 : car.x + 5, car.y + 1, 'rgba(255,42,109,0.55)', 3, 1);
    }

    // 4. Soft Neon Rain Streaks
    for (const r of this.rain) {
      this.px(r.x, r.y, 'rgba(0, 240, 255, 0.22)', 1, 4);
    }

    // 5. INTERACTIVE GOLDEN GLITCH DRONE IN THE SKY
    if (eng.goldenDrone) {
      const gd = eng.goldenDrone;
      const bob = Math.round(Math.sin(t * 8) * 2);
      const gx = Math.round(gd.x), gy = Math.round(gd.y + bob);
      // Shimmering aura
      this.px(gx - 9, gy - 6, 'rgba(250, 204, 21, 0.28)', 18, 13);
      // Spinning rotors
      const rc = (Math.floor(t * 20) % 2 === 0) ? '#ffffff' : '#00f0ff';
      this.px(gx - 8, gy - 4, rc, 5, 1);
      this.px(gx + 3, gy - 4, rc, 5, 1);
      // Gold chassis
      this.px(gx - 5, gy - 2, '#713f12', 10, 6);
      this.px(gx - 4, gy - 1, '#facc15', 8, 4);
      this.px(gx - 2, gy, '#ff2a6d', 4, 2);
      this.px(gx - 1, gy, '#ffffff', 2, 1);
      // Crisp TAP! callout above drone
      bctx.fillStyle = '#facc15';
      bctx.font = 'bold 6px monospace';
      bctx.fillText('TAP!', gx - 8, gy - 7);
    }

    // 6. CUTAWAY CYBERPUNK FACTORY INTERIOR (y = 58..136)
    // Heavy roof girder + ceiling neon lamps
    this.px(0, 58, '#090d14', this.LW, 78);
    this.px(0, 58, '#293852', this.LW, 4);
    this.px(0, 59, '#465e85', this.LW, 1);
    // Hazard stripes along ceiling beam
    for (let x = 0; x < this.LW; x += 8) {
      this.px(x, 62, '#eab308', 4, 2);
      this.px(x + 4, 62, '#18181b', 4, 2);
    }

    // Factory back wall + recessed steel panels
    this.px(0, 64, '#0f1624', this.LW, 58);
    for (let x = 12; x < this.LW; x += 42) {
      this.px(x, 64, '#182338', 3, 56);
      this.px(x + 1, 64, '#243452', 1, 56);
      // Hanging ceiling light
      this.px(x + 14, 64, frenzy ? '#ff2a6d' : (eng.combo > 2 ? '#facc15' : '#00f0ff'), 12, 2);
    }

    // 7. DYNAMIC PIXEL MACHINES (Physically appear & animate as you buy them!)
    const bob1 = Math.floor(t * 7) % 2;
    const bob2 = Math.floor(t * 9 + 1) % 2;
    const baySpecs = [
      { id: 'scrap_bot', x: 16, col: '#00f0ff' },
      { id: 'wafer_etcher', x: 50, col: '#2dd4bf' },
      { id: 'optic_spinner', x: 84, col: '#f472b6' },
      { id: 'deck_stamper', x: 118, col: '#ffb000' },
      { id: 'synapse_loom', x: 152, col: '#05ffa1' },
      { id: 'quantum_forge', x: 186, col: '#ff2a6d', altId: 'singularity_core' }
    ];

    for (let idx = 0; idx < baySpecs.length; idx++) {
      const bay = baySpecs[idx];
      const owned = (eng.machines[bay.id] || 0) + (bay.altId ? (eng.machines[bay.altId] || 0) : 0);
      const sx = bay.x;
      const sy = 71;

      if (owned <= 0) {
        // Empty blueprint outline dock waiting to be built
        this.px(sx, sy + 6, '#131d2e', 26, 20);
        this.px(sx + 1, sy + 7, '#0d1421', 24, 18);
        this.px(sx + 10, sy + 14, '#1e2f4a', 6, 4);
        continue;
      }

      // Draw active detailed cyberpunk machine bay!
      const actCol = (bay.altId && (eng.machines[bay.altId] || 0) > 0) ? '#facc15' : bay.col;
      // Support legs
      this.px(sx + 2, sy + 20, '#334155', 4, 8);
      this.px(sx + 20, sy + 20, '#334155', 4, 8);
      // Armored chassis
      this.px(sx, sy + 2, '#070a12', 26, 22);
      this.px(sx + 1, sy + 3, '#1e293b', 24, 20);
      this.px(sx + 1, sy + 3, '#3b4e6b', 24, 1);
      // Glowing core viewport
      this.px(sx + 4, sy + 6, '#070c16', 18, 12);
      const anim = (idx % 2 === 0 ? bob1 : bob2);
      if (idx === 0) {
        // Scrap Bot reciprocating claw
        this.px(sx + 7, sy + 8 + anim, actCol, 4, 6);
        this.px(sx + 15, sy + 8 + anim, actCol, 4, 6);
        this.px(sx + 11, sy + 7, '#ffffff', 4, 3);
      } else if (idx === 1) {
        // Wafer Etcher scanning UV laser
        const lx = sx + 6 + (Math.floor(t * 14) % 13);
        this.px(sx + 7, sy + 14, '#0f766e', 12, 3);
        this.px(lx, sy + 6, actCol, 2, 10);
        this.px(lx, sy + 13, '#ffffff', 2, 2);
      } else if (idx === 2) {
        // Optic Spinner glowing coils
        for (let yy = 7 + anim; yy < 17; yy += 3) this.px(sx + 6, sy + yy, actCol, 14, 2);
        this.px(sx + 12, sy + 8, '#ffffff', 2, 8);
      } else if (idx === 3) {
        // Deck Stamper hydraulic piston
        const press = anim * 3;
        this.px(sx + 6, sy + 7 + press, '#94a3b8', 14, 3);
        this.px(sx + 8, sy + 14, actCol, 10, 3);
        if (press > 0) this.px(sx + 10, sy + 12, '#ffffff', 6, 2);
      } else if (idx === 4) {
        // Synapse Loom glowing helix
        this.px(sx + 6, sy + 7, '#064e3b', 14, 10);
        for (let k = 0; k < 5; k++) {
          const ox = Math.round(Math.sin(t * 6 + k) * 4);
          this.px(sx + 12 + ox, sy + 8 + k * 2, actCol, 3, 1);
        }
      } else {
        // Quantum / Singularity floating orb
        this.px(sx + 9, sy + 8 + anim, actCol, 8, 8);
        this.px(sx + 11, sy + 10 + anim, '#ffffff', 4, 4);
        this.px(sx + 5, sy + 11 - anim, '#00f0ff', 2, 2);
        this.px(sx + 19, sy + 11 + anim, '#facc15', 2, 2);
      }
      // Status LED on top
      this.px(sx + 21, sy + 4, anim ? actCol : '#334155', 2, 2);
      // Drop chute onto belt
      this.px(sx + 10, sy + 23, '#334155', 6, 4);
      this.px(sx + 12, sy + 24, actCol, 2, 3);
    }

    // Robotic Loader Arms Upgrade Visual
    if (eng.hasUpgrade('u_arms')) {
      for (const ax of [42, 110, 178]) {
        const swing = Math.round(Math.sin(t * 5 + ax) * 3);
        this.px(ax, 64, '#64748b', 3, 9);
        this.px(ax + swing, 73, '#94a3b8', 3, 14);
        this.px(ax + swing - 1, 87, '#ffb000', 5, 3);
      }
    }

    // Autonomous Sky-Drones Upgrade Visual
    if (eng.hasUpgrade('u_sky_drones') || (eng.machines.drone_foundry || 0) > 0) {
      for (const dr of this.factoryDrones) {
        const dx = Math.round(dr.x), dy = Math.round(dr.y + Math.sin(t * 7 + dr.x) * 2);
        this.px(dx - 4, dy - 2, '#00f0ff', 3, 1);
        this.px(dx + 1, dy - 2, '#00f0ff', 3, 1);
        this.px(dx - 2, dy - 1, '#334155', 4, 3);
        this.px(dx - 1, dy, '#05ffa1', 2, 1);
        this.px(dx - 1, dy + 2, '#ffb000', 2, 2);
      }
    }

    // 8. THE ICONIC MAIN CONVEYOR BELT (y = 100..115)
    const beltRailCol = eng.hasUpgrade('u_belt_2') ? '#facc15' : eng.hasUpgrade('u_belt_1') ? '#00f0ff' : '#475569';
    // Belt legs
    for (let x = 14; x < 226; x += 34) {
      this.px(x, 115, '#1e293b', 4, 16);
      this.px(x + 1, 115, '#334155', 2, 16);
    }
    // Belt rails & scrolling tread
    this.px(6, 99, '#070a12', 222, 17);
    this.px(6, 100, '#334155', 222, 2);
    this.px(6, 101, beltRailCol, 222, 1);
    this.px(6, 113, '#334155', 222, 2);
    this.px(6, 113, beltRailCol, 222, 1);
    this.px(6, 102, '#111827', 222, 11);

    const shift = Math.floor(this.beltScroll);
    for (let x = 6 + shift; x < 224; x += 12) {
      this.px(x, 103, '#1e293b', 3, 9);
      this.px(x + 5, 106, beltRailCol, 2, 3);
    }

    // 9. ITEMS ROLLING DOWN THE CONVEYOR BELT
    for (const it of this.beltItems) {
      const ix = Math.round(it.x), iy = Math.round(it.y);
      if (it.crit) {
        this.px(ix - 1, iy - 1, 'rgba(250, 204, 21, 0.7)', 12, 12);
      }
      const spr = SpriteAtlas.getItemSprite(it.id);
      bctx.drawImage(spr, ix, iy, 10, 10);
    }

    // 10. RIGHT-SIDE LASER EXPORT PORTAL (x = 224..258)
    const portalCol = eng.hasUpgrade('u_belt_3') ? '#facc15' : '#05ffa1';
    this.px(226, 74, '#090d16', 30, 44);
    this.px(227, 75, '#1e293b', 28, 42);
    this.px(230, 78, '#051412', 22, 36);
    // Glowing warp energy field
    this.px(232, 80, portalCol, 18, 32);
    this.px(235, 82, this.portalFlash > 0.2 ? '#ffffff' : '#0b2922', 12, 28);
    if (this.portalFlash > 0.1) {
      this.px(234, 64, `rgba(5, 255, 161, ${this.portalFlash * 0.45})`, 14, 52);
    }
    // Portal roof sign
    bctx.fillStyle = portalCol;
    bctx.font = 'bold 6px monospace';
    bctx.fillText('SELL ₡', 229, 72);

    // Industrial floor base (y = 122..136)
    this.px(0, 122, '#0a0f18', this.LW, 14);
    this.px(0, 122, '#1e2c42', this.LW, 1);

    // 11. OVERCLOCK COMBO BAR INSIDE BOTTOM EDGE OF DIORAMA
    const maxC = eng.getMaxCombo();
    const comboRatio = Math.min(1, (eng.combo - 1) / Math.max(0.1, maxC - 1));
    this.px(8, 125, '#070a10', this.LW - 16, 8);
    this.px(9, 126, '#131d30', this.LW - 18, 6);
    if (comboRatio > 0.01) {
      const barCol = frenzy ? '#be123c' : comboRatio > 0.65 ? '#b45309' : '#0369a1';
      const hiCol = frenzy ? '#ff2a6d' : comboRatio > 0.65 ? '#facc15' : '#00f0ff';
      const fillW = Math.floor((this.LW - 18) * comboRatio);
      this.px(9, 126, barCol, fillW, 6);
      this.px(9, 126, hiCol, fillW, 1);
    }
    bctx.font = 'bold 6px monospace';
    const barLabel = frenzy
      ? `FRENZY ${eng.frenzyMult}x (${Math.ceil(eng.frenzyTimer)}s) | COMBO ${eng.combo.toFixed(1)}x`
      : eng.combo > 1.05
        ? `OVERCLOCK ${eng.combo.toFixed(1)}x / ${maxC.toFixed(1)}x (HOLD TO CHARGE)`
        : (eng.stats.taps < 3 ? 'TAP OR HOLD FACTORY TO BOOST & BUILD COMBO!' : `TAP OR HOLD FACTORY | COMBO 1.0x / ${maxC.toFixed(1)}x`);
    // Crisp dark outline behind text so it reads cleanly over any fill color
    bctx.fillStyle = '#04070d';
    bctx.fillText(barLabel, 12, 131);
    bctx.fillText(barLabel, 14, 131);
    bctx.fillText(barLabel, 13, 130);
    bctx.fillText(barLabel, 13, 132);
    bctx.fillStyle = '#f8fafc';
    bctx.fillText(barLabel, 13, 131);

    // 12. Laser beam when blasting a Golden Glitch Drone
    if (this.laserBeam) {
      bctx.strokeStyle = '#00f0ff';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(this.laserBeam.x1, this.laserBeam.y1);
      bctx.lineTo(this.laserBeam.x2, this.laserBeam.y2);
      bctx.stroke();
      bctx.strokeStyle = '#ffffff';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(this.laserBeam.x1, this.laserBeam.y1);
      bctx.lineTo(this.laserBeam.x2, this.laserBeam.y2);
      bctx.stroke();
    }

    // 13. Sparks & Floating Popups
    for (const p of this.particles) {
      bctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      this.px(p.x, p.y, p.color, 2, 2);
    }
    bctx.globalAlpha = 1;

    bctx.font = 'bold 7px monospace';
    bctx.textAlign = 'center';
    for (const pop of this.popups) {
      bctx.globalAlpha = Math.min(1, pop.life / (pop.maxLife * 0.45));
      bctx.fillStyle = '#05080f';
      bctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      bctx.fillStyle = pop.color;
      bctx.fillText(pop.text, pop.x, pop.y);
    }
    bctx.globalAlpha = 1;
    bctx.textAlign = 'left';

    // Pulsing "TAP / HOLD HERE!" tutorial indicator during Step 0
    if (eng.tutorialStep === 0) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 7);
      const bx = 88, by = 78;
      this.px(bx, by, `rgba(250, 204, 21, ${pulse})`, 88, 13);
      this.px(bx + 1, by + 1, '#090d16', 86, 11);
      bctx.fillStyle = '#facc15';
      bctx.font = 'bold 6px monospace';
      bctx.textAlign = 'center';
      bctx.fillText('TAP OR HOLD HERE!', bx + 44, by + 9);
      bctx.textAlign = 'left';
    }

    // Blit crisp nearest-neighbor pixel buffer onto display canvas (with celebration micro-shake!)
    let sx = 0, sy = 0;
    if (eng.shakeRequest > 0) {
      eng.shakeRequest = Math.max(0, eng.shakeRequest - dt);
      const amp = Math.ceil(eng.shakeRequest * 14);
      sx = Math.round((Math.random() - 0.5) * amp);
      sy = Math.round((Math.random() - 0.5) * amp);
    }
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.buf, sx, sy, this.canvas.width, this.canvas.height);
  }
}
