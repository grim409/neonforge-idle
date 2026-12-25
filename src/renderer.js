// ============================================================================
// NEONFORGE // SECTOR-09 — Pixel-Art Canvas Renderer & WebAudio Cyberpunk SFX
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

  function tone(freq, dur, type = 'square', vol = 0.05, slideTo = null) {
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
        case 'place':
          tone(280, 0.06, 'square', 0.045, 520);
          break;
        case 'remove':
          tone(340, 0.08, 'sawtooth', 0.04, 140);
          break;
        case 'click':
          tone(640, 0.035, 'square', 0.03, 760);
          break;
        case 'crank':
          tone(420, 0.05, 'triangle', 0.05, 880);
          break;
        case 'upgrade':
          tone(440, 0.08, 'square', 0.045);
          setTimeout(() => tone(660, 0.09, 'square', 0.045), 65);
          setTimeout(() => tone(880, 0.14, 'triangle', 0.05), 130);
          break;
        case 'contract':
          tone(523, 0.08, 'triangle', 0.05);
          setTimeout(() => tone(659, 0.08, 'triangle', 0.05), 75);
          setTimeout(() => tone(784, 0.10, 'triangle', 0.05), 150);
          setTimeout(() => tone(1046, 0.18, 'square', 0.04), 225);
          break;
        case 'overdrive':
          tone(120, 0.35, 'sawtooth', 0.06, 480);
          setTimeout(() => tone(240, 0.25, 'square', 0.04, 720), 100);
          break;
      }
    }
  };
})();

class FactoryRenderer {
  constructor(canvas, engine, hooks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.hooks = hooks || {}; // { getTool, getDir, onInspect, onHover, onBuildChange }
    this.tileSize = 56;
    this.offsetX = 16;
    this.offsetY = 16;
    this.hoverTile = null;
    this.selectedTile = null;
    this.dragging = false;
    this.dragButton = 0;
    this.lastDragTile = null;
    this.animClock = 0;
    this.bindInput();
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
    }
    this.viewW = w;
    this.viewH = h;
    this.dpr = dpr;

    // Fit grid cleanly with tighter margin on mobile screens
    const padX = w < 520 ? 10 : 28;
    const padY = h < 360 ? 18 : 26;
    const maxTileW = (w - padX * 2) / this.engine.gridW;
    const maxTileH = (h - padY * 2) / this.engine.gridH;
    const raw = Math.max(24, Math.min(72, Math.floor(Math.min(maxTileW, maxTileH))));
    this.tileSize = raw;
    this.offsetX = Math.floor((w - this.tileSize * this.engine.gridW) / 2);
    this.offsetY = Math.floor((h - this.tileSize * this.engine.gridH) / 2) + 4;
  }

  screenToTile(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const tx = Math.floor((px - this.offsetX) / this.tileSize);
    const ty = Math.floor((py - this.offsetY) / this.tileSize);
    if (!this.engine.inBounds(tx, ty)) return null;
    return { x: tx, y: ty };
  }

  bindInput() {
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());

    this.canvas.addEventListener('pointerdown', e => {
      const tile = this.screenToTile(e.clientX, e.clientY);
      if (!tile) return;
      this.dragging = true;
      this.dragButton = e.button;
      this.lastDragTile = tile;

      if (e.button === 2) {
        this.engine.removeBuilding(tile.x, tile.y);
        if (this.hooks.onBuildChange) this.hooks.onBuildChange();
        return;
      }

      const tool = this.hooks.getTool ? this.hooks.getTool() : 'inspect';
      if (tool === 'demolish') {
        this.engine.removeBuilding(tile.x, tile.y);
        if (this.hooks.onBuildChange) this.hooks.onBuildChange();
        return;
      }

      const existing = this.engine.grid[tile.y][tile.x].building;
      if (tool === 'inspect' || (this.engine.tutorialStep === 0 && existing)) {
        this.selectedTile = tile;
        this.engine.manualBoostTile(tile.x, tile.y);
        if (this.hooks.onInspect) this.hooks.onInspect(tile);
        return;
      }

      // Placing a building
      const dir = this.hooks.getDir ? this.hooks.getDir() : 0;
      const res = this.engine.placeBuilding(tile.x, tile.y, tool, dir);
      if (!res.ok) {
        this.selectedTile = tile;
        if (existing) this.engine.manualBoostTile(tile.x, tile.y);
        if (res.reason) this.engine.spawnPopup(tile.x + 0.5, tile.y + 0.3, res.reason, '#ff2a6d');
        if (this.hooks.onInspect) this.hooks.onInspect(tile);
      } else {
        this.selectedTile = tile;
        if (this.hooks.onBuildChange) this.hooks.onBuildChange();
        if (this.hooks.onInspect) this.hooks.onInspect(tile);
      }
    });

    this.canvas.addEventListener('pointermove', e => {
      const tile = this.screenToTile(e.clientX, e.clientY);
      this.hoverTile = tile;
      if (this.hooks.onHover) this.hooks.onHover(tile, e.clientX, e.clientY);

      if (!this.dragging || !tile) return;
      if (this.lastDragTile && this.lastDragTile.x === tile.x && this.lastDragTile.y === tile.y) return;

      const prev = this.lastDragTile;
      this.lastDragTile = tile;

      if (this.dragButton === 2) {
        this.engine.removeBuilding(tile.x, tile.y);
        if (this.hooks.onBuildChange) this.hooks.onBuildChange();
        return;
      }

      const tool = this.hooks.getTool ? this.hooks.getTool() : 'inspect';
      if (tool === 'demolish') {
        this.engine.removeBuilding(tile.x, tile.y);
        if (this.hooks.onBuildChange) this.hooks.onBuildChange();
      } else if (tool === 'belt' && prev) {
        // Smart drag-to-route belts!
        const dx = tile.x - prev.x;
        const dy = tile.y - prev.y;
        let dragDir = this.hooks.getDir ? this.hooks.getDir() : 0;
        if (Math.abs(dx) >= Math.abs(dy)) dragDir = dx > 0 ? 0 : 2;
        else dragDir = dy > 0 ? 1 : 3;

        // Re-orient previous belt toward current dragged tile
        const pb = this.engine.grid[prev.y][prev.x].building;
        if (pb && pb.type === 'belt') pb.dir = dragDir;

        // Place current belt facing dragDir
        this.engine.placeBuilding(tile.x, tile.y, 'belt', dragDir);
        if (this.hooks.setDir) this.hooks.setDir(dragDir);
        if (this.hooks.onBuildChange) this.hooks.onBuildChange();
      }
    });

    window.addEventListener('pointerup', () => {
      this.dragging = false;
      this.lastDragTile = null;
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoverTile = null;
      if (this.hooks.onHover) this.hooks.onHover(null, 0, 0);
    });
  }

  render(dt) {
    this.resize();
    this.animClock += dt;
    const ctx = this.ctx;
    const eng = this.engine;
    const ts = this.tileSize;
    const ox = this.offsetX;
    const oy = this.offsetY;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    // 1. Deep cyberpunk industrial backdrop
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle sub-deck circuit traces outside the floor frame
    const gwPx = eng.gridW * ts;
    const ghPx = eng.gridH * ts;
    ctx.strokeStyle = eng.overdriveActive > 0 ? 'rgba(255,42,109,0.22)' : 'rgba(0,240,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = ox % 24; x < this.viewW; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.viewH); ctx.stroke();
    }
    for (let y = oy % 24; y < this.viewH; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.viewW, y); ctx.stroke();
    }

    // Outer armored factory bay frame
    const frameGlow = eng.overdriveActive > 0 ? '#ff2a6d' : eng.powerEff < 0.99 ? '#ffb000' : '#00f0ff';
    ctx.fillStyle = '#0c111b';
    ctx.fillRect(ox - 8, oy - 8, gwPx + 16, ghPx + 16);
    ctx.strokeStyle = frameGlow;
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 7, oy - 7, gwPx + 14, ghPx + 14);

    // Corner telemetry labels
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(`SECTOR-09 // BAY ${eng.gridW}×${eng.gridH}`, ox - 4, oy - 12);
    if (eng.overdriveActive > 0) {
      ctx.fillStyle = '#ff2a6d';
      ctx.fillText(`⚡ OVERDRIVE ${eng.getOverdriveMult().toFixed(1)}× (${eng.overdriveActive.toFixed(1)}s)`, ox + gwPx - 165, oy - 12);
    } else if (eng.powerEff < 0.99) {
      ctx.fillStyle = '#ffb000';
      ctx.fillText(`⚠ BROWNOUT ${Math.round(eng.powerEff * 100)}% SPEED`, ox + gwPx - 140, oy - 12);
    }

    // Animation frame indices
    const beltTier = eng.getBeltTierVisual();
    const beltFrame = Math.floor(this.animClock * eng.getBeltSpeed() * 6) & 3;
    const machFrame = Math.floor(this.animClock * 6 * Math.min(3, eng.getGlobalSpeedMult())) & 3;
    const droneFrame = Math.floor(this.animClock * 18) & 1;

    // 2. Render Floor Tiles & Veins
    for (let y = 0; y < eng.gridH; y++) {
      for (let x = 0; x < eng.gridW; x++) {
        const tile = eng.grid[y][x];
        const spr = SpriteAtlas.getFloor(tile.variant, tile.vein);
        ctx.drawImage(spr, ox + x * ts, oy + y * ts, ts, ts);
      }
    }

    // 3. Render Overclock Beacon Aura Zones (underneath buildings)
    for (let y = 0; y < eng.gridH; y++) {
      for (let x = 0; x < eng.gridW; x++) {
        const b = eng.grid[y][x].building;
        if (!b || b.type !== 'beacon') continue;
        const pulse = 0.08 + 0.05 * Math.sin(this.animClock * 5);
        ctx.fillStyle = `rgba(255, 42, 109, ${pulse})`;
        const ax = Math.max(0, x - 1), ay = Math.max(0, y - 1);
        const ax2 = Math.min(eng.gridW - 1, x + 1), ay2 = Math.min(eng.gridH - 1, y + 1);
        ctx.fillRect(ox + ax * ts, oy + ay * ts, (ax2 - ax + 1) * ts, (ay2 - ay + 1) * ts);
      }
    }

    // 4. Render Buildings (belts first, then structures)
    for (let y = 0; y < eng.gridH; y++) {
      for (let x = 0; x < eng.gridW; x++) {
        const tile = eng.grid[y][x];
        const b = tile.building;
        if (!b) continue;

        const px = ox + x * ts;
        const py = oy + y * ts;
        const def = BUILDINGS[b.type];
        const spr = b.type === 'belt'
          ? SpriteAtlas.getBelt(beltTier, beltFrame)
          : SpriteAtlas.getBuilding(b.type, machFrame);

        ctx.save();
        ctx.translate(px + ts / 2, py + ts / 2);
        if (def.rotatable && b.dir !== 0) {
          ctx.rotate(b.dir * (Math.PI / 2));
        }
        ctx.drawImage(spr, -ts / 2, -ts / 2, ts, ts);
        ctx.restore();

        // Pulse flash overlay when exporting/crafting/clicking
        if (b.pulseFlash > 0) {
          ctx.fillStyle = b.type === 'lab'
            ? `rgba(0, 240, 255, ${b.pulseFlash * 0.35})`
            : b.type === 'export'
              ? `rgba(5, 255, 161, ${b.pulseFlash * 0.4})`
              : `rgba(250, 204, 21, ${b.pulseFlash * 0.28})`;
          ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        }

        // Vein boost indicator corner badge
        if (def.veinType && tile.vein === def.veinType) {
          ctx.fillStyle = '#05ffa1';
          ctx.fillRect(px + 3, py + 3, 5, 5);
        }

        // Beacon buffed shimmer dot
        if (b.beaconBonus > 1.01 && def.cycleTime) {
          ctx.fillStyle = '#ff2a6d';
          ctx.fillRect(px + ts - 8, py + 3, 5, 5);
        }

        // Crisp progress bar & buffer pips for working machines
        if (def.cycleTime) {
          const barW = ts - 10;
          const barH = 4;
          const bx = px + 5;
          const by = py + ts - 7;
          ctx.fillStyle = 'rgba(6, 9, 16, 0.85)';
          ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
          ctx.fillStyle = b.outBuf.length >= 4 ? '#ff2a6d' : ITEMS[def.output].color;
          ctx.fillRect(bx, by, Math.floor(barW * Math.min(1, b.progress)), barH);

          // Tiny output buffer pips (top-right)
          for (let k = 0; k < b.outBuf.length; k++) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px + ts - 6 - k * 4, py + 10, 3, 3);
          }

          // Input ingredient indicator dots (top-left)
          const reqKeys = Object.keys(def.inputs || {});
          reqKeys.forEach((ingId, idx) => {
            const count = (b.inBuf[ingId] || []).length;
            ctx.fillStyle = count > 0 ? ITEMS[ingId].color : '#334155';
            ctx.fillRect(px + 4, py + 11 + idx * 6, 4, 4);
          });
        }
      }
    }

    // 5. Render Items riding on Conveyor Belts
    const itemPx = Math.max(12, Math.floor(ts * 0.42));
    for (let y = 0; y < eng.gridH; y++) {
      for (let x = 0; x < eng.gridW; x++) {
        const b = eng.grid[y][x].building;
        if (!b || b.type !== 'belt' || b.items.length === 0) continue;

        const outD = DIRS[b.dir];
        const cx = ox + (x + 0.5) * ts;
        const cy = oy + (y + 0.5) * ts;

        for (const it of b.items) {
          // Smooth curve from entry edge to center to exit edge
          const inD = DIRS[it.fromDir !== undefined ? it.fromDir : b.dir];
          let ix, iy;
          if (it.progress < 0.5) {
            const t = it.progress * 2;
            const sx = cx - inD.dx * (ts * 0.5);
            const sy = cy - inD.dy * (ts * 0.5);
            ix = sx + (cx - sx) * t;
            iy = sy + (cy - sy) * t;
          } else {
            const t = (it.progress - 0.5) * 2;
            const ex = cx + outD.dx * (ts * 0.5);
            const ey = cy + outD.dy * (ts * 0.5);
            ix = cx + (ex - cx) * t;
            iy = cy + (ey - cy) * t;
          }

          // Quality aura glow
          if (it.quality > 0) {
            const qc = QUALITIES[it.quality].color;
            ctx.fillStyle = qc;
            ctx.globalAlpha = 0.45 + 0.25 * Math.sin(this.animClock * 10);
            ctx.fillRect(ix - itemPx / 2 - 2, iy - itemPx / 2 - 2, itemPx + 4, itemPx + 4);
            ctx.globalAlpha = 1;
          }

          const ispr = SpriteAtlas.getItem(it.id);
          ctx.drawImage(ispr, Math.round(ix - itemPx / 2), Math.round(iy - itemPx / 2), itemPx, itemPx);
        }
      }
    }

    // 6. Render Autonomous Logistics Drones
    const dronePx = Math.max(16, Math.floor(ts * 0.52));
    for (const dr of eng.drones) {
      const dx = ox + dr.x * ts;
      const dy = oy + dr.y * ts;
      // Subtle flight path laser
      if (dr.state === 'to_dst' && dr.dst) {
        ctx.strokeStyle = 'rgba(5, 255, 161, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(ox + (dr.dst.x + 0.5) * ts, oy + (dr.dst.y + 0.5) * ts);
        ctx.stroke();
      }
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(dx - dronePx / 3, dy + 6, dronePx * 0.65, dronePx * 0.35);
      // Cargo underneath
      if (dr.cargo) {
        const cspr = SpriteAtlas.getItem(dr.cargo.id);
        ctx.drawImage(cspr, Math.round(dx - itemPx / 2), Math.round(dy - itemPx / 2 + 4), itemPx, itemPx);
      }
      // Drone sprite hovering slightly above
      const dspr = SpriteAtlas.getDrone(droneFrame);
      ctx.drawImage(dspr, Math.round(dx - dronePx / 2), Math.round(dy - dronePx / 2 - 5), dronePx, dronePx);
    }

    // 6.5 Crisp On-Canvas World Labels (makes every building & vein instantly readable!)
    if (eng.showLabels && ts >= 32) {
      const shortLabels = {
        miner_si: ['MINER', '#00f0ff'],
        miner_fe: ['SCRAP', '#ff8c42'],
        tap_cy: ['CRYO', '#38bdf8'],
        smelter: ['SMELT', '#ff8c42'],
        wafer_fab: ['WAFER', '#2dd4bf'],
        refinery: ['OPTIC', '#f472b6'],
        circuit_press: ['DECK', '#ffb000'],
        bio_loom: ['LOOM', '#05ffa1'],
        qcore_fab: ['Q-CORE', '#ff2a6d'],
        singularity_loom: ['AI', '#facc15'],
        export: ['SELL ₡', '#05ffa1'],
        lab: ['DATA Δ', '#00f0ff'],
        generator: ['PWR ⚡', '#ffb000'],
        plasma_gen: ['PLASMA', '#00f0ff'],
        beacon: ['BOOST', '#ff2a6d'],
        cooler: ['COOL', '#38bdf8'],
        drone_hub: ['DRONE', '#05ffa1'],
        splitter: ['SPLIT', '#05ffa1']
      };
      const fontSize = ts < 44 ? 8 : 9;
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let y = 0; y < eng.gridH; y++) {
        for (let x = 0; x < eng.gridW; x++) {
          const tile = eng.grid[y][x];
          const px = ox + x * ts;
          const py = oy + y * ts;
          let tag = null, col = '#cbd5e1';
          if (tile.building && shortLabels[tile.building.type]) {
            [tag, col] = shortLabels[tile.building.type];
          } else if (!tile.building && tile.vein) {
            tag = tile.vein === 'silicon' ? 'Si 2.5×' : tile.vein === 'alloy' ? 'Fe 2.5×' : 'Cy 2.5×';
            col = ITEMS[tile.vein].color;
          }
          if (!tag) continue;
          const tw = Math.min(ts - 2, ctx.measureText(tag).width + 6);
          const tx = Math.round(px + (ts - tw) / 2);
          const ty = Math.round(py + 1);
          ctx.fillStyle = 'rgba(5, 8, 15, 0.84)';
          ctx.fillRect(tx, ty, tw, fontSize + 3);
          ctx.fillStyle = col;
          ctx.fillText(tag, px + ts / 2, ty + 1.5);
        }
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    // 6.8 Pulsing Tutorial Target Spotlight on Canvas
    if (eng.tutorialStep === 0 || eng.tutorialStep === 2) {
      let target = null;
      let callout = '';
      if (eng.tutorialStep === 0) {
        // Highlight starter Silicon Miner
        target = eng.grid[1]?.[0]?.building ? { x: 0, y: 1 } : null;
        callout = 'TAP TO BOOST!';
      } else if (eng.tutorialStep === 2) {
        // Highlight empty silicon vein at (2,5) or any open tile next to belt
        target = (!eng.grid[5]?.[2]?.building) ? { x: 2, y: 5 } : (!eng.grid[2]?.[1]?.building ? { x: 1, y: 2 } : null);
        callout = 'PLACE HERE!';
      }
      if (target) {
        const pulse = 0.55 + 0.45 * Math.sin(this.animClock * 7);
        const rx = ox + target.x * ts;
        const ry = oy + target.y * ts;
        ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(rx - 2, ry - 2, ts + 4, ts + 4);
        ctx.font = 'bold 10px monospace';
        const cw = ctx.measureText(callout).width + 10;
        const cx = Math.max(4, Math.min(this.viewW - cw - 4, rx + ts / 2 - cw / 2));
        const cy = Math.max(4, ry - 18);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx, cy, cw, 15);
        ctx.fillStyle = '#090d14';
        ctx.textAlign = 'center';
        ctx.fillText(callout, cx + cw / 2, cy + 11);
        ctx.textAlign = 'left';
      }
    }

    // 7. Render Hover Ghost Preview & Selected Tile Frame
    if (this.selectedTile && eng.inBounds(this.selectedTile.x, this.selectedTile.y)) {
      const sx = ox + this.selectedTile.x * ts;
      const sy = oy + this.selectedTile.y * ts;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx + 1, sy + 1, ts - 2, ts - 2);
    }

    if (this.hoverTile && eng.inBounds(this.hoverTile.x, this.hoverTile.y)) {
      const hx = this.hoverTile.x;
      const hy = this.hoverTile.y;
      const px = ox + hx * ts;
      const py = oy + hy * ts;
      const tool = this.hooks.getTool ? this.hooks.getTool() : 'inspect';
      const dir = this.hooks.getDir ? this.hooks.getDir() : 0;

      if (tool !== 'inspect' && tool !== 'demolish' && BUILDINGS[tool]) {
        const check = eng.canPlaceBuilding(hx, hy, tool);
        // Beacon range preview
        if (tool === 'beacon') {
          ctx.fillStyle = 'rgba(255, 42, 109, 0.18)';
          const ax = Math.max(0, hx - 1), ay = Math.max(0, hy - 1);
          const ax2 = Math.min(eng.gridW - 1, hx + 1), ay2 = Math.min(eng.gridH - 1, hy + 1);
          ctx.fillRect(ox + ax * ts, oy + ay * ts, (ax2 - ax + 1) * ts, (ay2 - ay + 1) * ts);
        }
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.translate(px + ts / 2, py + ts / 2);
        if (BUILDINGS[tool].rotatable && dir !== 0) ctx.rotate(dir * (Math.PI / 2));
        const gspr = tool === 'belt' ? SpriteAtlas.getBelt(beltTier, beltFrame) : SpriteAtlas.getBuilding(tool, 0);
        ctx.drawImage(gspr, -ts / 2, -ts / 2, ts, ts);
        ctx.restore();

        ctx.strokeStyle = check.ok ? '#05ffa1' : '#ff2a6d';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);

        // Bold directional arrow indicator
        if (BUILDINGS[tool].rotatable) {
          ctx.fillStyle = check.ok ? '#05ffa1' : '#ff2a6d';
          ctx.font = `bold ${Math.max(12, Math.floor(ts * 0.34))}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(DIRS[dir].arrow, px + ts / 2, py + ts / 2);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
        }
      } else {
        ctx.strokeStyle = tool === 'demolish' ? '#ff2a6d' : '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
      }
    }

    // 8. Render Particles
    for (const p of eng.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(ox + p.x * ts) - 2, Math.round(oy + p.y * ts) - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // 9. Render Floating Pixel Popups (+₡120, +15Δ)
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (const pop of eng.popups) {
      const alpha = Math.min(1, pop.life / (pop.maxLife * 0.5));
      const px = Math.round(ox + pop.x * ts);
      const py = Math.round(oy + pop.y * ts);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#05080f';
      ctx.fillText(pop.text, px + 1, py + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, py);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    ctx.restore();
  }
}
