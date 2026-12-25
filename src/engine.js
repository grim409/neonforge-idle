// ============================================================================
// NEONFORGE // SECTOR-09 — Balanced Incremental Factory Simulation Engine
// Fixes tap double-dipping bug and tunes combo, milestones, golden drones,
// and Neural Reboot scaling for satisfying hours-long progression.
// ============================================================================

const SAVE_KEY = 'neonforge_v3_save';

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
    this.goldenDrone = null;
    this.goldenCooldown = 55;
    this.frenzyTimer = 0;
    this.frenzyMult = 1;
    this.combo = 1.0;
    this.autoPulseAccum = 0;
    this.autoBuyAccum = 0;
    this.didAutoPulseVisual = false;
    this.shakeRequest = 0;
    this.saveTimer = 0;
    this.achTimer = 0;
    this.lastRadioId = null;
    this.pendingShiftBanner = null;
    this.initFreshState();
  }

  initFreshState() {
    this.credits = 0;
    this.shards = 0;
    this.totalShardsEarned = 0;
    this.reboots = 0;

    this.machines = { scrap_bot: 1 };
    this.upgrades = {};
    this.rebootUpgrades = {};
    this.achievements = {};
    this.autoBuyEnabled = true;
    this.tutorialStep = 0; // 0: Tap/Hold 5x, 1: Buy 2 Scrap Bots, 2: Install 1 Upgrade, 3: Final tip, 4: Done
    this.missionIndex = 0;
    this.shiftIndex = 0;
    this.repStreet = 0;
    this.repCorpo = 0;
    this.steamVentCount = 0;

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
    this.goldenCooldown = 48;
    this.boilerPsi = 0;
    this.overheatTimer = 0;
    this.activeRadio = null;
    this.radioCooldown = 26;
    this.pendingShiftBanner = null;
  }

  hasUpgrade(id) { return !!this.upgrades[id]; }
  rebLvl(id) { return this.rebootUpgrades[id] || 0; }
  getUpgradeCount() { return Object.values(this.upgrades).filter(Boolean).length; }
  getTotalMachines() {
    return Object.values(this.machines).reduce((s, n) => s + (n || 0), 0);
  }

  // ---- GUIDED TUTORIAL & 15 ESCALATING MISSIONS ----
  advanceTutorialIfReady() {
    if (this.tutorialStep === 0 && (this.stats.taps >= 5 || this.combo >= 1.5)) {
      this.tutorialStep = 1;
    }
    if (this.tutorialStep === 1 && this.getTotalMachines() >= 3) {
      this.tutorialStep = 2;
    }
    if (this.tutorialStep === 2 && this.getUpgradeCount() >= 1) {
      this.tutorialStep = 3;
    }
  }

  completeTutorial() {
    this.tutorialStep = 4;
    // Launch a celebratory Golden Glitch Drone 2 seconds later so new players experience it!
    if (!this.goldenDrone) this.goldenCooldown = Math.min(this.goldenCooldown, 2.5);
    this.saveGame();
  }

  getCurrentMission() {
    if (typeof MISSIONS === 'undefined' || this.missionIndex >= MISSIONS.length) return null;
    const m = MISSIONS[this.missionIndex];
    const [cur, target] = m.prog(this);
    return { ...m, cur, target, ready: cur >= target };
  }

  claimMission() {
    const m = this.getCurrentMission();
    if (!m || !m.ready) return false;
    if (m.reward.credits) this.addCredits(m.reward.credits);
    if (m.reward.shards) {
      this.shards += m.reward.shards;
      this.totalShardsEarned += m.reward.shards;
    }
    if (m.reward.frenzy) {
      this.frenzyMult = Math.max(this.frenzyMult, m.reward.frenzy);
      this.frenzyTimer = Math.max(this.frenzyTimer, m.reward.dur || 20);
    }
    this.missionIndex++;
    this.shakeRequest = 0.22;
    this.notify(`★ MISSION COMPLETE: ${m.title} (${m.rewardLabel})`, 'golden');
    if (typeof SFX !== 'undefined') SFX.play('milestone');
    this.saveGame();
    return true;
  }

  // ---- MULTIPLIER CALCULATIONS ----
  getMilestoneBaseMult() {
    if (this.hasUpgrade('u_mile_2')) return 2.5;
    if (this.hasUpgrade('u_mile_1')) return 2.25;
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
    const per = this.hasUpgrade('u_omega_3') ? 1.05 : 1.03;
    return Math.pow(per, count);
  }

  getShardPassiveMult() {
    if (this.shards <= 0) return 1;
    const perShard = 0.10 + 0.05 * this.rebLvl('r_shard_power');
    return 1 + this.shards * perShard;
  }

  getSectorShiftMult() {
    return Math.pow(1.20, this.shiftIndex || 0);
  }

  getRepCorpoMult() {
    return 1 + (this.repCorpo || 0) * 0.01;
  }

  // Permanent/upgrade global multiplier (excluding temporary combo & frenzy)
  getBaseGlobalMult() {
    let m = 1;
    for (const u of UPGRADE_TREE) {
      if (!this.hasUpgrade(u.id)) continue;
      if (u.type === 'global_mult') m *= u.value;
      else if (u.type === 'machine_and_global') m *= u.gmult;
    }
    if (this.hasUpgrade('u_syn_all')) {
      m *= (1 + this.getTotalMachines() * 0.003);
    }
    if (this.hasUpgrade('u_interest') && this.credits > 10) {
      m *= (1 + 0.04 * Math.log10(this.credits));
    }
    m *= (1 + 0.25 * this.rebLvl('r_speed'));
    if (this.rebLvl('r_megaproject') > 0 && this.reboots > 0) {
      m *= (1 + 0.15 * this.rebLvl('r_megaproject') * Math.min(25, this.reboots));
    }
    m *= this.getShardPassiveMult();
    m *= this.getAchievementMult();
    m *= this.getSectorShiftMult();
    m *= this.getRepCorpoMult();
    return m;
  }

  getGlobalMult() {
    let m = this.getBaseGlobalMult();
    m *= this.combo;
    if (this.frenzyTimer > 0) m *= this.frenzyMult;
    return m;
  }

  getMachineUnitCps(id) {
    const def = MACHINE_MAP[id];
    if (!def) return 0;
    let unit = def.baseCps;

    for (const u of UPGRADE_TREE) {
      if (!this.hasUpgrade(u.id)) continue;
      if (u.type === 'machine_mult' && u.target === id) unit *= u.value;
      else if (u.type === 'machine_and_syn' && u.target === id) unit *= u.mult;
      else if (u.type === 'machine_and_global' && u.target === id) unit *= u.mult;
      else if (u.type === 'drone_synergy' && id === 'drone_foundry') unit *= u.mult;
      else if (u.type === 'singularity_boost' && id === 'singularity_core') unit *= u.mult;
    }

    if (this.hasUpgrade('u_syn_1') && id === 'scrap_bot') {
      unit *= (1 + (this.machines.wafer_etcher || 0) * 0.04);
    }
    if (this.hasUpgrade('u_deck_1') && id === 'wafer_etcher') {
      unit *= (1 + (this.machines.deck_stamper || 0) * 0.03);
    }
    if (this.hasUpgrade('u_foundry_1') && id !== 'drone_foundry' && id !== 'quantum_forge' && id !== 'singularity_core') {
      unit *= (1 + (this.machines.drone_foundry || 0) * 0.04);
    }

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

  // ---- TAP / HOLD OVERCLOCK + BOILER PSI SWEET-SPOT STEAM VENT ----
  getMaxCombo() {
    let cap = 2.0;
    if (this.hasUpgrade('u_omega_2')) cap = 7.5;
    else if (this.hasUpgrade('u_combo_3')) cap = 5.0;
    else if (this.hasUpgrade('u_combo_2')) cap = 3.5;
    else if (this.hasUpgrade('u_combo_1')) cap = 2.5;
    cap += this.rebLvl('r_tap') * 0.5;
    return cap;
  }

  getCritChance() {
    let c = 0.03 + (this.repStreet || 0) * 0.01;
    if (this.hasUpgrade('u_crit_1')) c += 0.08;
    if (this.hasUpgrade('u_crit_2')) c += 0.10;
    c += this.rebLvl('r_crit') * 0.05;
    return Math.min(0.60, c);
  }

  getCritMult() {
    let m = this.hasUpgrade('u_crit_2') ? 8 : this.hasUpgrade('u_crit_1') ? 4 : 2.5;
    m *= (1 + 0.25 * this.rebLvl('r_crit'));
    return m;
  }

  stepBoiler(dt, isHoldingLever) {
    if (this.overheatTimer > 0) {
      this.overheatTimer = Math.max(0, this.overheatTimer - dt);
      this.boilerPsi = Math.max(0, this.boilerPsi - 55 * dt);
      return;
    }
    if (isHoldingLever) {
      this.boilerPsi = Math.min(100, this.boilerPsi + 34 * dt);
      if (this.boilerPsi >= 100) {
        this.overheatTimer = 2.2;
        this.boilerPsi = 100;
        this.shakeRequest = 0.24;
        this.notify('⚠ BOILER OVERHEAT! Venting pressure (2.2s)...', 'info');
        if (typeof SFX !== 'undefined') SFX.play('overheat');
      }
    } else if (this.boilerPsi > 0) {
      this.boilerPsi = Math.max(0, this.boilerPsi - 26 * dt);
    }
  }

  releaseLeverSteamVent() {
    if (this.overheatTimer <= 0 && this.boilerPsi >= 62 && this.boilerPsi <= 96) {
      const streetMult = 1 + (this.repStreet || 0) * 0.02;
      const bonus = Math.max(15, Math.round(this.getTotalCps() * 5 * streetMult));
      this.addCredits(bonus);
      this.combo = Math.min(this.getMaxCombo(), this.combo + 0.65);
      if (this.combo > this.stats.maxComboReached) this.stats.maxComboReached = this.combo;
      this.boilerPsi = 0;
      this.steamVentCount = (this.steamVentCount || 0) + 1;
      this.shakeRequest = 0.28;
      this.notify(`💨 STEAM VENT SURGE! +₡${fmt(bonus)}`, 'golden');
      if (typeof SFX !== 'undefined') SFX.play('steam_vent');
      return { vented: true, bonus };
    }
    return { vented: false, bonus: 0 };
  }

  claimTruckDispatch(dockIdx = 0) {
    const bonus = Math.max(4, Math.round(this.getTotalCps() * 1.45));
    this.addCredits(bonus);
    return { bonus, dockIdx };
  }

  getCurrentShift() {
    if (typeof SECTOR_SHIFTS === 'undefined' || this.shiftIndex >= SECTOR_SHIFTS.length) return null;
    return SECTOR_SHIFTS[this.shiftIndex];
  }

  checkSectorShift() {
    if (typeof SECTOR_SHIFTS === 'undefined') return;
    while (this.shiftIndex < SECTOR_SHIFTS.length) {
      const sh = SECTOR_SHIFTS[this.shiftIndex];
      if (this.stats.runCredits < sh.target) break;
      this.shiftIndex++;
      this.addCredits(sh.cashDrop);
      this.pendingShiftBanner = { ...sh, clearedAt: Date.now() };
      this.shakeRequest = 0.34;
      this.notify(`★ ${sh.name} CLEARED! +20% Pay & +₡${fmt(sh.cashDrop)}!`, 'golden');
      if (typeof SFX !== 'undefined') SFX.play('shift_clear');
      this.saveGame();
    }
  }

  spawnGoldenDroneNow() {
    const fromLeft = Math.random() < 0.5;
    this.goldenDrone = {
      x: fromLeft ? -8 : 272,
      y: 20 + Math.random() * 20,
      vx: fromLeft ? 19 : -19,
      life: 16
    };
  }

  spawnRadioCall() {
    if (typeof RADIO_EVENTS === 'undefined' || RADIO_EVENTS.length === 0) return;
    const pool = RADIO_EVENTS.filter(ev => ev.id !== this.lastRadioId);
    const ev = pool[Math.floor(Math.random() * pool.length)] || RADIO_EVENTS[0];
    this.lastRadioId = ev.id;
    this.activeRadio = { ...ev, receivedAt: Date.now() };
    this.radioCooldown = 55 + Math.random() * 25;
    this.notify(`📻 INCOMING CALL: ${ev.caller}`, 'tech');
    if (typeof SFX !== 'undefined') SFX.play('radio_call');
  }

  resolveRadioChoice(choiceKey) {
    if (!this.activeRadio) return null;
    const opt = this.activeRadio[choiceKey];
    if (!opt || !opt.effect) return null;
    const eff = opt.effect;
    const parts = [];

    if (eff.repStreet) this.repStreet = (this.repStreet || 0) + eff.repStreet;
    if (eff.repCorpo) this.repCorpo = (this.repCorpo || 0) + eff.repCorpo;

    if (eff.secs) {
      const baseCps = Math.max(1, this.getTotalCps() / Math.max(1, this.combo) / (this.frenzyTimer > 0 ? this.frenzyMult : 1));
      const cash = Math.max(35, Math.round(baseCps * eff.secs));
      this.addCredits(cash);
      parts.push(`+₡${fmt(cash)}`);
    }
    if (eff.frenzy) {
      this.frenzyMult = Math.max(this.frenzyMult, eff.frenzy);
      this.frenzyTimer = Math.max(this.frenzyTimer, eff.dur || 20);
      parts.push(`${eff.frenzy}× SURGE (${eff.dur || 20}s)`);
    }
    if (eff.spawnDrone) {
      this.spawnGoldenDroneNow();
      parts.push('GOLDEN DRONE INBOUND!');
    }

    const caller = this.activeRadio.caller;
    this.activeRadio = null;
    this.shakeRequest = 0.22;
    const summary = `${caller}: ${parts.join(' · ')}`;
    this.notify(`📻 ${summary}`, 'golden');
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
    this.saveGame();
    return summary;
  }

  dismissRadio() {
    this.activeRadio = null;
  }

  getTapValue() {
    // Clean single-application scaling:
    // Flat click scales with globalMult, CPS contribution is ALREADY scaled by globalMult!
    const currentCps = this.getTotalCps();
    const tapPerkMult = (this.hasUpgrade('u_tap_1') ? 2 : 1) * (1 + 0.5 * this.rebLvl('r_tap'));
    const flatTap = 1.0 * tapPerkMult * this.getGlobalMult();
    let cpsShare = 0.005; // 0.5% of current CPS per tap base
    if (this.hasUpgrade('u_tap_1')) cpsShare += 0.008;
    if (this.hasUpgrade('u_combo_2')) cpsShare += 0.015;
    const cpsTap = currentCps * cpsShare * (1 + 0.25 * this.rebLvl('r_tap'));
    return Math.max(1, flatTap + cpsTap);
  }

  tapFactory(isAuto = false) {
    const maxC = this.getMaxCombo();
    const boost = isAuto ? (this.hasUpgrade('u_combo_3') ? 0.08 : 0.025) : 0.12;
    this.combo = Math.min(maxC, this.combo + boost);
    if (this.combo > this.stats.maxComboReached) this.stats.maxComboReached = this.combo;

    const crit = Math.random() < this.getCritChance();
    const amount = Math.max(1, Math.round(this.getTapValue() * (crit ? this.getCritMult() : 1)));
    this.addCredits(amount);
    if (!isAuto) {
      this.stats.taps++;
      this.advanceTutorialIfReady();
      if (typeof SFX !== 'undefined') SFX.play('tap');
    }
    return { amount, crit };
  }

  // ---- BULK BUY MACHINES ----
  getMachineCostDiscount() {
    return Math.pow(0.92, this.rebLvl('r_discount'));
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
    this.advanceTutorialIfReady();
    const newInfo = this.getMachineMilestoneInfo(id);

    if (newInfo.reached > prevMile) {
      this.shakeRequest = 0.28;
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
    this.advanceTutorialIfReady();
    this.notify(`UPGRADE INSTALLED: ${u.name}!`, 'tech');
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
    return true;
  }

  // ---- GOLDEN GLITCH DRONES (Exciting bursts without breaking pacing) ----
  hitGoldenDrone() {
    if (!this.goldenDrone) return null;
    this.goldenDrone = null;
    this.stats.goldenHits++;
    this.shakeRequest = 0.32;
    const boost = (this.hasUpgrade('u_golden_2') ? 1.75 : 1) * (this.hasUpgrade('u_drone_luck') ? 1.5 : 1) * (1 + 0.35 * this.rebLvl('r_golden'));
    const baseCps = this.getTotalCps() / Math.max(1, this.combo) / (this.frenzyTimer > 0 ? this.frenzyMult : 1);
    const roll = Math.random();
    let shortLabel = '';

    if (roll < 0.45) {
      const mult = Math.round(3 * Math.min(3.5, 1 + (boost - 1) * 0.45) * 10) / 10;
      this.frenzyMult = mult;
      this.frenzyTimer = 20;
      shortLabel = `🔥 ${mult}× FRENZY!`;
      this.notify(`GLITCH DRONE: ${mult}× PRODUCTION FRENZY for 20s!`, 'golden');
    } else if (roll < 0.80) {
      const cash = Math.max(25, Math.round(baseCps * 14 * boost));
      this.addCredits(cash);
      shortLabel = `+₡${fmt(cash)}!`;
      this.notify(`GLITCH DRONE LOOT: +₡${fmt(cash)} Credits!`, 'golden');
    } else {
      this.combo = this.getMaxCombo();
      const mult = Math.round(2.5 * Math.min(3, 1 + (boost - 1) * 0.35) * 10) / 10;
      this.frenzyMult = mult;
      this.frenzyTimer = 15;
      shortLabel = `⚡ MAX COMBO + ${mult}×!`;
      this.notify(`OVERCLOCK STORM: MAX COMBO + ${mult}× FRENZY!`, 'golden');
    }

    if (typeof SFX !== 'undefined') SFX.play('golden');
    return { shortLabel };
  }

  // ---- NEURAL REBOOT PRESTIGE ----
  getRebootThreshold() {
    return 5000000; // ₡5M run credits — ~25-45 min active play for first Reboot!
  }

  getPendingShards() {
    if (this.stats.runCredits < this.getRebootThreshold()) return 0;
    let raw = Math.pow(this.stats.runCredits / 2500000, 0.42);
    if (this.hasUpgrade('u_shard_amp1')) raw *= 1.3;
    if (this.hasUpgrade('u_singularity_1')) raw *= 1.4;
    if (this.hasUpgrade('u_omega_3')) raw *= 1.5;
    raw *= (1 + 0.25 * this.rebLvl('r_shard_gain'));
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
    this.credits = seedLvl > 0 ? Math.floor(250 * Math.pow(5, seedLvl - 1)) : 0;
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
    this.shiftIndex = 0;
    this.boilerPsi = 0;
    this.overheatTimer = 0;
    this.activeRadio = null;
    this.pendingShiftBanner = null;
    this.saveGame();
    this.notify(`NEURAL REBOOT COMPLETE! Claimed +${fmt(gain)} Ψ Shards!`, 'golden');
    if (typeof SFX !== 'undefined') SFX.play('reboot');
    return true;
  }

  getOfflineEfficiency() {
    return Math.min(1.0, 0.50 + 0.10 * this.rebLvl('r_offline'));
  }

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

    // Sector Shift Contract check
    this.checkSectorShift();

    // Overclock Combo decay
    if (this.combo > 1.0) {
      const decay = this.hasUpgrade('u_combo_1') ? 0.22 : 0.36;
      this.combo = Math.max(1.0, this.combo - decay * dt);
    }

    // Frenzy timer
    if (this.frenzyTimer > 0) {
      this.frenzyTimer = Math.max(0, this.frenzyTimer - dt);
      if (this.frenzyTimer <= 0) this.frenzyMult = 1;
    }

    // Auto-Pulse Daemon
    if (this.hasUpgrade('u_auto_tap')) {
      const rate = this.hasUpgrade('u_omega_2') ? 5 : 2;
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
      if (this.autoBuyAccum >= 0.5) {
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

    // Live Dispatch Radio Calls (arrive once briefing is done)
    if (this.tutorialStep >= 4 && !this.activeRadio) {
      this.radioCooldown -= dt;
      if (this.radioCooldown <= 0) {
        this.spawnRadioCall();
      }
    }

    // Golden Glitch Drone spawner
    if (this.goldenDrone) {
      this.goldenDrone.x += this.goldenDrone.vx * dt;
      this.goldenDrone.life -= dt;
      if (this.goldenDrone.life <= 0 || this.goldenDrone.x < -16 || this.goldenDrone.x > 280) {
        this.goldenDrone = null;
      }
    } else {
      this.goldenCooldown -= dt;
      if (this.goldenCooldown <= 0) {
        this.spawnGoldenDroneNow();
        const freqMult = (this.hasUpgrade('u_drone_luck') ? 0.72 : 1) * Math.pow(0.90, this.rebLvl('r_golden'));
        this.goldenCooldown = (55 + Math.random() * 30) * freqMult;
      }
    }

    // Achievements
    this.achTimer += dt;
    if (this.achTimer >= 1.0) {
      this.achTimer = 0;
      for (const a of ACHIEVEMENTS) {
        if (!this.achievements[a.id] && a.check(this)) {
          this.achievements[a.id] = true;
          this.notify(`★ MEDAL: ${a.name} (+3% Output!)`, 'milestone');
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

  serialize() {
    return {
      v: 3,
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
      tutorialStep: this.tutorialStep,
      missionIndex: this.missionIndex,
      shiftIndex: this.shiftIndex,
      repStreet: this.repStreet,
      repCorpo: this.repCorpo,
      steamVentCount: this.steamVentCount,
      stats: this.stats,
      lastCps: this.getTotalCps() / Math.max(1, this.combo) / (this.frenzyTimer > 0 ? this.frenzyMult : 1)
    };
  }

  loadData(obj) {
    if (!obj || typeof obj !== 'object' || obj.v !== 3) return false;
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
      this.tutorialStep = typeof obj.tutorialStep === 'number' ? obj.tutorialStep : 4;
      this.missionIndex = Number(obj.missionIndex) || 0;
      this.shiftIndex = Number(obj.shiftIndex) || 0;
      this.repStreet = Number(obj.repStreet) || 0;
      this.repCorpo = Number(obj.repCorpo) || 0;
      this.steamVentCount = Number(obj.steamVentCount) || 0;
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
