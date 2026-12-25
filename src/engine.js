// ============================================================================
// NEONFORGE // SECTOR-09 — Incremental Factory Simulation Engine
// Clean, fast, balanced for hours of play across 8 machines, 33-node tree,
// milestones, Golden Glitch Drones, Auto-Buyers, and Neural Reboot Prestige.
// ============================================================================

const SAVE_KEY = 'neonforge_v2_save';

function fmt(n) {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs < 1000) {
    if (abs < 10 && abs !== Math.floor(abs)) return sign + abs.toFixed(1);
    return sign + Math.floor(abs).toString();
  }
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier < suffixes.length) {
    const v = abs / Math.pow(10, tier * 3);
    return sign + (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + suffixes[tier];
  }
  return sign + abs.toExponential(2);
}

class GameEngine {
  constructor() {
    this.toasts = [];
    this.offlineReport = null;
    this.goldenDrone = null; // { x, y, vx, life }
    this.goldenCooldown = 28; // First golden drone arrives fairly quickly (~28s) for fun!
    this.frenzyTimer = 0;
    this.frenzyMult = 1;
    this.combo = 1.0;
    this.autoPulseAccum = 0;
    this.autoBuyAccum = 0;
    this.didAutoPulseVisual = false;
    this.saveTimer = 0;
    this.achTimer = 0;
    this.initFreshState();
  }

  initFreshState() {
    this.credits = 0;
    this.shards = 0; // Ψ Neural Shards (unspent also give passive bonus!)
    this.totalShardsEarned = 0;
    this.reboots = 0;

    this.machines = { scrap_bot: 1 }; // Start with 1 active Scrap Bot running immediately!
    this.upgrades = {};
    this.rebootUpgrades = {};
    this.achievements = {};
    this.autoBuyEnabled = true;

    this.stats = {
      runCredits: 0,
      lifetimeCredits: 0,
      taps: 0,
      goldenHits: 0,
      maxComboReached: 1,
      playTimeSec: 0
    };

    this.combo = 1.0;
    this.frenzyTimer = 0;
    this.frenzyMult = 1;
    this.goldenDrone = null;
    this.goldenCooldown = 26;
  }

  // ---- HELPERS ----
  hasUpgrade(id) { return !!this.upgrades[id]; }
  rebLvl(id) { return this.rebootUpgrades[id] || 0; }
  getUpgradeCount() { return Object.values(this.upgrades).filter(Boolean).length; }
  getTotalMachines() {
    return Object.values(this.machines).reduce((s, n) => s + (n || 0), 0);
  }

  // ---- MULTIPLIER CALCULATIONS ----
  getMilestoneBaseMult() {
    if (this.hasUpgrade('u_mile_2')) return 3.2;
    if (this.hasUpgrade('u_mile_1')) return 2.5;
    return 2.0;
  }

  getMachineMilestoneInfo(id) {
    const owned = this.machines[id] || 0;
    let reached = 0;
    let prev = 0;
    let next = null;
    for (const m of MILESTONES) {
      if (owned >= m) {
        reached++;
        prev = m;
      } else {
        next = m;
        break;
      }
    }
    const mult = Math.pow(this.getMilestoneBaseMult(), reached);
    return { owned, reached, prev, next, mult };
  }

  getAchievementMult() {
    const count = Object.values(this.achievements).filter(Boolean).length;
    const per = this.hasUpgrade('u_omega_3') ? 1.10 : 1.05;
    return Math.pow(per, count);
  }

  getShardPassiveMult() {
    if (this.shards <= 0) return 1;
    const perShard = 0.10 + 0.10 * this.rebLvl('r_shard_power');
    return 1 + this.shards * perShard;
  }

  getGlobalMult() {
    let m = 1;
    // Tree global upgrades
    for (const u of UPGRADE_TREE) {
      if (!this.hasUpgrade(u.id)) continue;
      if (u.type === 'global_mult') m *= u.value;
      else if (u.type === 'machine_and_global') m *= u.gmult;
    }
    // Factory Mesh Network: +0.8% per total machine owned
    if (this.hasUpgrade('u_syn_all')) {
      m *= (1 + this.getTotalMachines() * 0.008);
    }
    // Darknet Vault: unspent credits log10 interest
    if (this.hasUpgrade('u_interest') && this.credits > 10) {
      m *= (1 + 0.12 * Math.log10(this.credits));
    }
    // Reboot Tree permanent bonuses
    m *= (1 + 0.40 * this.rebLvl('r_speed'));
    if (this.rebLvl('r_megaproject') > 0 && this.reboots > 0) {
      m *= Math.pow(1 + 0.50 * this.rebLvl('r_megaproject'), Math.min(20, this.reboots));
    }
    // Unspent Ψ Shards passive bonus + Achievements
    m *= this.getShardPassiveMult();
    m *= this.getAchievementMult();
    // Active Hold/Tap Overclock Combo & Golden Frenzy
    m *= this.combo;
    if (this.frenzyTimer > 0) m *= this.frenzyMult;
    return m;
  }

  getMachineUnitCps(id) {
    const def = MACHINE_MAP[id];
    if (!def) return 0;
    let unit = def.baseCps;

    // Specific machine upgrades
    for (const u of UPGRADE_TREE) {
      if (!this.hasUpgrade(u.id)) continue;
      if (u.type === 'machine_mult' && u.target === id) unit *= u.value;
      else if (u.type === 'machine_and_syn' && u.target === id) unit *= u.mult;
      else if (u.type === 'machine_and_global' && u.target === id) unit *= u.mult;
      else if (u.type === 'drone_synergy' && id === 'drone_foundry') unit *= u.mult;
      else if (u.type === 'singularity_boost' && id === 'singularity_core') unit *= u.mult;
    }

    // Cross-machine synergies
    if (this.hasUpgrade('u_syn_1') && id === 'scrap_bot') {
      unit *= (1 + (this.machines.wafer_etcher || 0) * 0.08);
    }
    if (this.hasUpgrade('u_deck_1') && id === 'wafer_etcher') {
      unit *= (1 + (this.machines.deck_stamper || 0) * 0.06);
    }
    if (this.hasUpgrade('u_foundry_1') && id !== 'drone_foundry' && id !== 'quantum_forge' && id !== 'singularity_core') {
      unit *= (1 + (this.machines.drone_foundry || 0) * 0.10);
    }

    // Machine milestone multiplier
    unit *= this.getMachineMilestoneInfo(id).mult;

    return unit * this.getGlobalMult();
  }

  getMachineTotalCps(id) {
    return (this.machines[id] || 0) * this.getMachineUnitCps(id);
  }

  getTotalCps() {
    let sum = 0;
    for (const m of MACHINES) sum += this.getMachineTotalCps(m.id);
    return sum;
  }

  // ---- TAP / HOLD OVERCLOCK ----
  getMaxCombo() {
    let cap = 2.5;
    if (this.hasUpgrade('u_omega_2')) cap = 15.0;
    else if (this.hasUpgrade('u_combo_3')) cap = 10.0;
    else if (this.hasUpgrade('u_combo_2')) cap = 6.5;
    else if (this.hasUpgrade('u_combo_1')) cap = 4.0;
    cap += this.rebLvl('r_tap') * 1.0;
    return cap;
  }

  getCritChance() {
    let c = 0.03;
    if (this.hasUpgrade('u_crit_1')) c += 0.12;
    if (this.hasUpgrade('u_crit_2')) c += 0.15;
    c += this.rebLvl('r_crit') * 0.08;
    return Math.min(0.75, c);
  }

  getCritMult() {
    let m = this.hasUpgrade('u_crit_2') ? 20 : this.hasUpgrade('u_crit_1') ? 5 : 3;
    m *= (1 + 0.5 * this.rebLvl('r_crit'));
    return m;
  }

  getTapValue() {
    const cps = this.getTotalCps();
    let base = 2 * (this.hasUpgrade('u_tap_1') ? 2 : 1) * (1 + this.rebLvl('r_tap'));
    let cpsPct = 0.015;
    if (this.hasUpgrade('u_tap_1')) cpsPct += 0.01;
    if (this.hasUpgrade('u_combo_2')) cpsPct += 0.03;
    return Math.max(1, (base + cps * cpsPct) * this.getGlobalMult() / Math.max(1, this.combo) * this.combo);
  }

  tapFactory(isAuto = false) {
    const maxC = this.getMaxCombo();
    const boost = isAuto ? (this.hasUpgrade('u_combo_3') ? 0.12 : 0.04) : 0.22;
    this.combo = Math.min(maxC, this.combo + boost);
    if (this.combo > this.stats.maxComboReached) this.stats.maxComboReached = this.combo;

    const crit = Math.random() < this.getCritChance();
    const amount = Math.max(1, Math.round(this.getTapValue() * (crit ? this.getCritMult() : 1)));
    this.addCredits(amount);
    if (!isAuto) {
      this.stats.taps++;
      if (typeof SFX !== 'undefined') SFX.play('tap');
    }
    return { amount, crit };
  }

  // ---- BULK BUY MACHINES ----
  getMachineCostDiscount() {
    return Math.pow(0.88, this.rebLvl('r_discount'));
  }

  getBulkCost(id, qty) {
    const def = MACHINE_MAP[id];
    const owned = this.machines[id] || 0;
    const r = def.costScale;
    const first = def.baseCost * Math.pow(r, owned) * this.getMachineCostDiscount();
    if (qty <= 1) return Math.max(1, Math.floor(first));
    return Math.max(1, Math.floor(first * (Math.pow(r, qty) - 1) / (r - 1)));
  }

  getMaxAffordable(id) {
    const def = MACHINE_MAP[id];
    const owned = this.machines[id] || 0;
    const r = def.costScale;
    const first = def.baseCost * Math.pow(r, owned) * this.getMachineCostDiscount();
    if (this.credits < Math.floor(first)) return 0;
    const max = Math.floor(Math.log(1 + (this.credits * (r - 1)) / first) / Math.log(r));
    return Math.max(1, Math.min(500, max));
  }

  buyMachine(id, mode = 1, silent = false) {
    const qty = mode === 'max' ? this.getMaxAffordable(id) : mode;
    if (qty <= 0) return false;
    const cost = this.getBulkCost(id, qty);
    if (this.credits < cost) return false;

    const prevMile = this.getMachineMilestoneInfo(id).reached;
    this.credits -= cost;
    this.machines[id] = (this.machines[id] || 0) + qty;
    const newInfo = this.getMachineMilestoneInfo(id);

    if (newInfo.reached > prevMile) {
      this.notify(`★ MILESTONE! ${MACHINE_MAP[id].name} ×${newInfo.prev} → ${this.getMilestoneBaseMult()}× OUTPUT!`, 'milestone');
      if (!silent && typeof SFX !== 'undefined') SFX.play('milestone');
    } else if (!silent && typeof SFX !== 'undefined') {
      SFX.play('buy');
    }
    return true;
  }

  isMachineRevealed(m, idx) {
    if (idx === 0 || (this.machines[m.id] || 0) > 0) return true;
    const prev = MACHINES[idx - 1];
    if (prev && (this.machines[prev.id] || 0) >= 1) return true;
    return this.stats.runCredits >= m.unlockAt;
  }

  // ---- VERTICAL UPGRADE TREE ----
  isUpgradeReqMet(id) {
    const u = UPGRADE_MAP[id];
    if (!u || !u.req || u.req.length === 0) return true;
    return u.req.every(r => this.hasUpgrade(r));
  }

  canBuyUpgrade(id) {
    const u = UPGRADE_MAP[id];
    if (!u || this.hasUpgrade(id)) return false;
    if (!this.isUpgradeReqMet(id)) return false;
    return this.credits >= u.cost;
  }

  buyUpgrade(id) {
    if (!this.canBuyUpgrade(id)) return false;
    const u = UPGRADE_MAP[id];
    this.credits -= u.cost;
    this.upgrades[id] = true;
    this.notify(`UPGRADE INSTALLED: ${u.name}!`, 'tech');
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
    return true;
  }

  // ---- GOLDEN GLITCH DRONES ----
  hitGoldenDrone() {
    if (!this.goldenDrone) return null;
    this.goldenDrone = null;
    this.stats.goldenHits++;
    const boost = (this.hasUpgrade('u_golden_2') ? 3 : 1) * (this.hasUpgrade('u_drone_luck') ? 2 : 1) * Math.pow(1.6, this.rebLvl('r_golden'));
    const roll = Math.random();
    let shortLabel = '';

    if (roll < 0.45) {
      // Frenzy!
      const mult = Math.round(5 * Math.min(6, 1 + (boost - 1) * 0.4));
      this.frenzyMult = mult;
      this.frenzyTimer = 25;
      shortLabel = `🔥 ${mult}× FRENZY!`;
      this.notify(`GLITCH DRONE INTERCEPTED: ${mult}× PRODUCTION FRENZY for 25s!`, 'golden');
    } else if (roll < 0.80) {
      // Massive instant cash drop!
      const cash = Math.max(50, Math.round(this.getTotalCps() * 25 * boost));
      this.addCredits(cash);
      shortLabel = `+₡${fmt(cash)}!`;
      this.notify(`GLITCH DRONE LOOT: +₡${fmt(cash)} instant Credits!`, 'golden');
    } else {
      // Max Combo + Turbo Frenzy!
      this.combo = this.getMaxCombo();
      this.frenzyMult = Math.round(4 * Math.min(5, 1 + (boost - 1) * 0.35));
      this.frenzyTimer = 18;
      shortLabel = `⚡ MAX COMBO + ${this.frenzyMult}×!`;
      this.notify(`OVERCLOCK STORM: MAX COMBO + ${this.frenzyMult}× FRENZY!`, 'golden');
    }

    if (typeof SFX !== 'undefined') SFX.play('golden');
    return { shortLabel };
  }

  // ---- NEURAL REBOOT PRESTIGE ----
  getRebootThreshold() {
    return 100000; // ₡100K run credits to start earning Ψ Shards!
  }

  getPendingShards() {
    if (this.stats.runCredits < this.getRebootThreshold()) return 0;
    let raw = Math.pow(this.stats.runCredits / 50000, 0.48);
    if (this.hasUpgrade('u_shard_amp1')) raw *= 1.4;
    if (this.hasUpgrade('u_singularity_1')) raw *= 1.6;
    if (this.hasUpgrade('u_omega_3')) raw *= 2.0;
    raw *= (1 + 0.45 * this.rebLvl('r_shard_gain'));
    return Math.max(1, Math.floor(raw));
  }

  getRebootUpgradeCost(id) {
    const u = REBOOT_UPGRADES.find(x => x.id === id);
    return Math.floor(u.baseCost * Math.pow(u.costScale, this.rebLvl(id)));
  }

  buyRebootUpgrade(id) {
    const u = REBOOT_UPGRADES.find(x => x.id === id);
    if (!u || this.rebLvl(id) >= u.maxLevel) return false;
    const cost = this.getRebootUpgradeCost(id);
    if (this.shards < cost) return false;
    this.shards -= cost;
    this.rebootUpgrades[id] = (this.rebootUpgrades[id] || 0) + 1;
    this.notify(`REBOOT PERK: ${u.name} Lv.${this.rebootUpgrades[id]}!`, 'tech');
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
    return true;
  }

  performReboot() {
    const gain = this.getPendingShards();
    if (gain <= 0) return false;

    this.shards += gain;
    this.totalShardsEarned += gain;
    this.reboots++;

    const seedLvl = this.rebLvl('r_seed');
    this.credits = seedLvl > 0 ? Math.floor(250 * Math.pow(6, seedLvl - 1)) : 0;
    this.stats.runCredits = 0;
    this.machines = { scrap_bot: 1 };
    this.upgrades = {};

    if (this.rebLvl('r_keep_t1') > 0) {
      ['u_belt_1', 'u_tap_1', 'u_scrap_1', 'u_wafer_1', 'u_combo_1', 'u_syn_1'].forEach(id => {
        this.upgrades[id] = true;
      });
    }
    if (this.rebLvl('r_keep_auto') > 0) {
      this.upgrades.u_autobuy_1 = true;
    }

    this.combo = 1.0;
    this.frenzyTimer = 0;
    this.frenzyMult = 1;
    this.goldenDrone = null;
    this.saveGame();
    this.notify(`NEURAL REBOOT COMPLETE! Claimed +${fmt(gain)} Ψ Neural Shards!`, 'golden');
    if (typeof SFX !== 'undefined') SFX.play('reboot');
    return true;
  }

  getOfflineEfficiency() {
    return Math.min(1.0, 0.50 + 0.10 * this.rebLvl('r_offline'));
  }

  // ---- MAIN SIMULATION STEP ----
  addCredits(amount) {
    if (amount <= 0) return;
    this.credits += amount;
    this.stats.runCredits += amount;
    this.stats.lifetimeCredits += amount;
  }

  step(dt) {
    dt = Math.min(dt, 0.1);
    this.stats.playTimeSec += dt;

    // Passive production
    const cps = this.getTotalCps();
    this.addCredits(cps * dt);

    // Overclock Combo smooth decay
    if (this.combo > 1.0) {
      const decay = this.hasUpgrade('u_combo_1') ? 0.24 : 0.42;
      this.combo = Math.max(1.0, this.combo - decay * dt);
    }

    // Frenzy countdown
    if (this.frenzyTimer > 0) {
      this.frenzyTimer = Math.max(0, this.frenzyTimer - dt);
      if (this.frenzyTimer <= 0) this.frenzyMult = 1;
    }

    // Auto-Pulse Daemon
    if (this.hasUpgrade('u_auto_tap')) {
      const rate = this.hasUpgrade('u_omega_2') ? 12 : 4;
      this.autoPulseAccum += rate * dt;
      while (this.autoPulseAccum >= 1) {
        this.autoPulseAccum -= 1;
        this.tapFactory(true);
        this.didAutoPulseVisual = true;
      }
    }

    // Auto-Buyers
    const hasAuto1 = this.hasUpgrade('u_autobuy_1') || this.rebLvl('r_keep_auto') > 0;
    const hasAuto2 = this.hasUpgrade('u_autobuy_2');
    if (this.autoBuyEnabled && (hasAuto1 || hasAuto2)) {
      this.autoBuyAccum += dt;
      if (this.autoBuyAccum >= 0.45) {
        this.autoBuyAccum = 0;
        const limit = hasAuto2 ? 8 : 4;
        for (let i = 0; i < limit; i++) {
          const m = MACHINES[i];
          if (this.credits >= this.getBulkCost(m.id, 1)) {
            this.buyMachine(m.id, 1, true);
          }
        }
      }
    }

    // Golden Glitch Drone spawner & flight
    if (this.goldenDrone) {
      this.goldenDrone.x += this.goldenDrone.vx * dt;
      this.goldenDrone.life -= dt;
      if (this.goldenDrone.life <= 0 || this.goldenDrone.x < -16 || this.goldenDrone.x > 280) {
        this.goldenDrone = null;
      }
    } else {
      this.goldenCooldown -= dt;
      if (this.goldenCooldown <= 0) {
        const fromLeft = Math.random() < 0.5;
        this.goldenDrone = {
          x: fromLeft ? -8 : 272,
          y: 20 + Math.random() * 20,
          vx: fromLeft ? 20 : -20,
          life: 16
        };
        const freqMult = (this.hasUpgrade('u_drone_luck') ? 0.65 : 1) * Math.pow(0.88, this.rebLvl('r_golden'));
        this.goldenCooldown = (38 + Math.random() * 26) * freqMult;
      }
    }

    // Achievements & Auto-save
    this.achTimer += dt;
    if (this.achTimer >= 1.0) {
      this.achTimer = 0;
      for (const a of ACHIEVEMENTS) {
        if (!this.achievements[a.id] && a.check(this)) {
          this.achievements[a.id] = true;
          this.notify(`★ MEDAL: ${a.name} (+5% Output!)`, 'milestone');
          if (typeof SFX !== 'undefined') SFX.play('milestone');
        }
      }
    }

    this.saveTimer += dt;
    if (this.saveTimer >= 10) {
      this.saveTimer = 0;
      this.saveGame();
    }
  }

  notify(text, kind = 'info') {
    this.toasts.push({ id: Date.now() + Math.random(), text, kind, time: Date.now() });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  // ---- SAVE / LOAD / OFFLINE ----
  serialize() {
    return {
      v: 2,
      savedAt: Date.now(),
      credits: this.credits,
      shards: this.shards,
      totalShardsEarned: this.totalShardsEarned,
      reboots: this.reboots,
      machines: this.machines,
      upgrades: this.upgrades,
      rebootUpgrades: this.rebootUpgrades,
      achievements: this.achievements,
      autoBuyEnabled: this.autoBuyEnabled,
      stats: this.stats,
      lastCps: this.getTotalCps() / Math.max(1, this.combo) / (this.frenzyTimer > 0 ? this.frenzyMult : 1)
    };
  }

  loadData(obj) {
    if (!obj || typeof obj !== 'object' || obj.v !== 2) return false;
    try {
      this.credits = Number(obj.credits) || 0;
      this.shards = Number(obj.shards) || 0;
      this.totalShardsEarned = Number(obj.totalShardsEarned) || 0;
      this.reboots = Number(obj.reboots) || 0;
      this.machines = Object.assign({ scrap_bot: 1 }, obj.machines || {});
      this.upgrades = obj.upgrades || {};
      this.rebootUpgrades = obj.rebootUpgrades || {};
      this.achievements = obj.achievements || {};
      this.autoBuyEnabled = obj.autoBuyEnabled !== undefined ? !!obj.autoBuyEnabled : true;
      this.stats = Object.assign({
        runCredits: 0, lifetimeCredits: 0, taps: 0, goldenHits: 0, maxComboReached: 1, playTimeSec: 0
      }, obj.stats || {});

      if (obj.savedAt) {
        const elapsed = Math.min(86400, (Date.now() - obj.savedAt) / 1000);
        if (elapsed >= 25) {
          const eff = this.getOfflineEfficiency();
          const earned = Math.floor((obj.lastCps || this.getTotalCps()) * elapsed * eff);
          if (earned > 0) {
            this.addCredits(earned);
            this.offlineReport = { elapsed, eff, earned };
          }
        }
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  saveGame() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.serialize()));
      }
    } catch (_) {}
  }

  loadGame() {
    try {
      if (typeof localStorage === 'undefined') return false;
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      return this.loadData(JSON.parse(raw));
    } catch (_) {
      return false;
    }
  }

  exportSaveString() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.serialize()))));
  }

  importSaveString(str) {
    try {
      const ok = this.loadData(JSON.parse(decodeURIComponent(escape(atob(str.trim())))));
      if (ok) this.saveGame();
      return ok;
    } catch (_) {
      return false;
    }
  }

  hardReset() {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(SAVE_KEY);
    this.initFreshState();
    this.saveGame();
  }
}
