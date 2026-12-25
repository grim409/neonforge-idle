// ============================================================================
// NEONFORGE // SECTOR-09 — Game engine (pure logic, no DOM, no rendering)
//
// Egg, Inc. half : assembly lines, milestones, hold-to-overclock, reboot -> Ψ.
// The Tower half : endless raid waves, a sentry with Attack/Defense/Utility
//                  stats, real-time labs, harder districts with better payouts.
//
// Runs headless, so tools/balance.js can play it for hundreds of hours.
// ============================================================================

const SAVE_KEY = 'neonforge_v4_save';
const LEGACY_SAVE_KEY = 'neonforge_v3_save';

const FMT_SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
function fmt(n) {
  if (n === Infinity) return '∞';
  if (!Number.isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  let abs = Math.abs(n);
  if (abs < 1000) {
    if (abs < 10 && Math.abs(abs - Math.round(abs)) > 0.04) return sign + abs.toFixed(1);
    return sign + Math.round(abs).toString();
  }
  let tier = Math.floor(Math.log10(abs) / 3);
  let v = abs / Math.pow(10, tier * 3);
  if (v >= 999.5) { v /= 1000; tier++; }
  let suffix = FMT_SUFFIX[tier];
  if (suffix === undefined) {
    // aa, ab, ac ... once named suffixes run out
    const k = tier - FMT_SUFFIX.length;
    suffix = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + (k % 26));
  }
  return sign + (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + suffix;
}

function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  if (sec < 60) return sec + 's';
  const m = Math.floor(sec / 60);
  if (m < 60) return m + 'm ' + String(sec % 60).padStart(2, '0') + 's';
  const h = Math.floor(m / 60);
  if (h < 48) return h + 'h ' + String(m % 60).padStart(2, '0') + 'm';
  return Math.floor(h / 24) + 'd ' + (h % 24) + 'h';
}

// ---- Tuning knobs ----
const BAL = {
  // Prestige
  rebootMinRun: 1e6,       // run credits before the first Ψ
  shardScale: 10,            // Ψ at exactly rebootMinRun
  shardExp: 0.115,           // Ψ ~ runCredits ^ exp (small = long, smooth curve)
  shardBonus: 0.05,          // +5% income per Ψ ever earned (never spent)
  // Raids
  waveIncome: 1.03,          // +3% income per wave reached this run, compounding
  hpBase: 7, hpGrowth: 1.38,
  atkBase: 0.8, atkGrowth: 1.28,       // slower than hp: a losing fight wears you down, it doesn't snap
  breachFallback: 3, rampWaves: 30,
  holdGrowth: 1.6, holdSecs: 240, // after a breach, hold until the roof is this much stronger, or this long
  digLow: 0.6, digGrowth: 1.5, digSecs: 150, // same, but for a wave that was only just survived
  bountySecs: 1.5,             // a whole wave pays ~3s of income (before bounty upgrades)
  // Active play
  tapFlat: 1, tapShare: 0.012,
  ventSecs: 4, ventCooldown: 14,
  freightBase: 0.10,
  offlineBase: 0.50, offlineCapSec: 86400
};

const JOB_SLOTS = 3;

const ENEMY_TYPES = {
  drone: { hp: 1,    spd: 1.0,  dmg: 1,   weight: 1 },
  fast:  { hp: 0.55, spd: 1.7,  dmg: 0.7, weight: 1 },
  tank:  { hp: 3.2,  spd: 0.62, dmg: 2,   weight: 2 },
  boss:  { hp: 14,   spd: 0.5,  dmg: 5,   weight: 6 }
};

class GameEngine {
  constructor() {
    this.toasts = [];
    this.fx = [];            // short-lived visual events the renderer drains
    this.offlineReport = null;
    this.shakeRequest = 0;
    this.saveTimer = 0;
    this.slowTimer = 0;
    this.autoBuyAccum = 0;
    this.lastRadioId = null;
    this.leverHeld = false;
    this.saveDisabled = false;
    this.initFreshState();
  }

  initFreshState() {
    // Permanent
    this.shards = 0;
    this.chips = 0;
    this.reboots = 0;
    this.district = 0;
    this.bestWave = [1];               // best wave reached per district, ever
    this.labs = { levels: {}, active: [], slots: 1 };
    this.achievements = {};
    this.missionIndex = 0;             // next job to hand out
    this.jobs = [];                    // up to 3 open jobs {k, base, target}
    this.repStreet = 0;
    this.repCorpo = 0;
    this.steamVentCount = 0;
    this.tutorialStep = 0;             // 0 lever, 1 machines, 2 sentry, 3 tech, 4 done
    this.autoBuyEnabled = true;
    this.stats = {
      runCredits: 0, lifetimeCredits: 0, taps: 0, goldenHits: 0, maxComboReached: 1,
      playTimeSec: 0, runTimeSec: 0, kills: 0, wavesCleared: 0, machinesBought: 0, breaches: 0, jobs: 0
    };
    this.resetRun();
  }

  resetRun() {
    this.credits = 10;
    this.machines = { scrap_bot: 1 };
    this.coreStats = {};
    this.upgrades = {};
    this.stats.runCredits = 0;
    this.stats.runTimeSec = 0;

    this.combo = 1;
    this.boilerPsi = 0;
    this.ventTimer = 0;                // cooldown until the next steam vent pays
    this.overheatTimer = 0;
    this.pulseAccum = 0;
    this.frenzyTimer = 0;
    this.frenzyMult = 1;
    this.freightPool = [0, 0, 0];
    this.freightAge = [0, 0, 0];
    this.goldenDrone = null;
    this.goldenCooldown = 60;
    this.activeRadio = null;
    this.radioCooldown = 75;

    this.runBestWave = 1;
    this.dirty = true;
    this.wave = 1;
    this.enemies = [];
    this.nextEnemyId = 1;
    this.fireAccum = 0;
    this.lockdown = 0;
    this.hold = null;                  // {power, need, t, total}: regrouping after a breach
    this.startWave(1);
    this.shield = this.getShieldMax();
  }

  // ==========================================================================
  // Lookups
  // ==========================================================================
  hasUpgrade(id) { return !!this.upgrades[id]; }
  statLvl(id) { return this.coreStats[id] || 0; }
  labLvl(id) { return this.labs.levels[id] || 0; }
  getLabLevels() { let n = 0; for (const k in this.labs.levels) n += this.labs.levels[k]; return n; }
  getUpgradeCount() { let n = 0; for (const k in this.upgrades) if (this.upgrades[k]) n++; return n; }
  getTotalMachines() { let n = 0; for (const k in this.machines) n += this.machines[k] || 0; return n; }
  getMedalCount() { let n = 0; for (const k in this.achievements) if (this.achievements[k]) n++; return n; }
  getBestWaveEver() { return Math.max(1, ...this.bestWave.map(w => w || 1)); }
  getDistrict() { return DISTRICTS[this.district] || DISTRICTS[0]; }
  isDistrictUnlocked(id) {
    if (id <= 0) return true;
    const d = DISTRICTS[id];
    return !!d && (this.bestWave[id - 1] || 1) > d.unlockWave;
  }

  // Aggregates TECH effects once per purchase instead of every frame.
  recalc() {
    const m = {
      global: 1, tap: 1, tapCrit: 0.03, combo: 0, decay: 1, idleCombo: 1, milestone: 2, machine: {},
      golden: 1, goldenFreq: 1, interest: 0, perMachine: 0, shards: 1,
      dmg: 1, crit: 0, multi: 0, shield: 1, regen: 1, slow: 0, bounty: 1
    };
    const add = new Set(['tapCrit', 'combo', 'milestone', 'interest', 'perMachine', 'crit', 'multi', 'slow']);
    for (const u of UPGRADE_TREE) {
      if (!this.upgrades[u.id]) continue;
      for (const k in u.fx) {
        if (k === 'machine') { for (const id in u.fx.machine) m.machine[id] = (m.machine[id] || 1) * u.fx.machine[id]; }
        else if (k === 'idleCombo') m.idleCombo = Math.max(m.idleCombo, u.fx[k]);
        else if (add.has(k)) m[k] += u.fx[k];
        else m[k] *= u.fx[k];
      }
    }
    this.mods = m;
    this.discount = Math.pow(0.97, this.labLvl('l_discount'));

    let raw = 0;
    this.lineCps = {};
    for (const def of MACHINES) {
      const n = this.machines[def.id] || 0;
      const unit = def.baseCps * (m.machine[def.id] || 1) * this.getMachineMilestoneInfo(def.id).mult;
      this.lineCps[def.id] = { unit, total: unit * n };
      raw += unit * n;
    }
    this.rawCps = raw;

    this.staticMult = m.global
      * (1 + 0.05 * this.statLvl('s_value'))
      * (1 + 0.03 * this.statLvl('s_belt'))
      * (1 + 0.10 * this.labLvl('l_value'))
      * (1 + m.perMachine * this.getTotalMachines())
      * this.getShardMult()
      * this.getMedalMult()
      * this.getWaveMult()
      * this.getRepCorpoMult()
      * this.getDistrict().value;
    this.dirty = false;
  }
  ensure() { if (this.dirty) this.recalc(); }

  // ==========================================================================
  // Income
  // ==========================================================================
  getMilestoneBaseMult() { return this.mods ? this.mods.milestone : 2; }
  getMachineMilestoneInfo(id) {
    const owned = this.machines[id] || 0;
    let reached = 0, prev = 0, next = null;
    for (const m of MILESTONES) {
      if (owned >= m) { reached++; prev = m; } else { next = m; break; }
    }
    return { owned, reached, prev, next, mult: Math.pow(this.getMilestoneBaseMult(), reached) };
  }
  getMedalMult() { return 1 + MEDAL_BONUS * this.getMedalCount(); }
  getShardMult(n = this.shards) { return 1 + BAL.shardBonus * n; }
  getWaveMult(w = this.runBestWave) { return Math.pow(BAL.waveIncome, Math.max(0, w - 1)); }
  getRepCorpoMult() { return 1 + Math.min(REP_CAP, this.repCorpo) * 0.01; }
  getBeltSpeedMult() { return 1 + Math.min(1.6, this.statLvl('s_belt') * 0.04); }

  // Everything except overclock and frenzy: what an idle factory makes.
  getBaseCps() {
    this.ensure();
    const interest = this.mods.interest > 0 && this.credits > 10 ? 1 + this.mods.interest * Math.log10(this.credits) : 1;
    return this.rawCps * this.staticMult * interest;
  }
  getGlobalMult() {
    this.ensure();
    return this.staticMult * this.combo * (this.frenzyTimer > 0 ? this.frenzyMult : 1);
  }
  getTotalCps() { return this.getBaseCps() * this.combo * (this.frenzyTimer > 0 ? this.frenzyMult : 1); }
  getMachineUnitCps(id) { this.ensure(); return this.lineCps[id].unit * this.staticMult; }
  getMachineTotalCps(id) { this.ensure(); return this.lineCps[id].total * this.staticMult; }

  addCredits(amount) {
    if (!(amount > 0)) return;
    this.credits += amount;
    this.stats.runCredits += amount;
    this.stats.lifetimeCredits += amount;
  }
  addChips(n) { if (n > 0) this.chips += n; }

  // ==========================================================================
  // Overclock lever + steam vent (active play, bounded on purpose)
  // ==========================================================================
  getMaxCombo() {
    this.ensure();
    return 2 + this.mods.combo + 0.02 * this.statLvl('s_lever') + 0.1 * this.labLvl('l_combo');
  }
  getTapValue() {
    this.ensure();
    return (BAL.tapFlat * this.staticMult + this.getBaseCps() * BAL.tapShare) * this.mods.tap;
  }
  tapFactory() {
    this.combo = Math.min(this.getMaxCombo(), this.combo + 0.06);
    if (this.combo > this.stats.maxComboReached) this.stats.maxComboReached = this.combo;
    const crit = Math.random() < this.mods.tapCrit + Math.min(REP_CAP, this.repStreet) * 0.002;
    const amount = this.getTapValue() * (crit ? 5 : 1);
    this.addCredits(amount);
    this.stats.taps++;
    return { amount, crit };
  }
  isSweetSpot() { return this.overheatTimer <= 0 && this.ventTimer <= 0 && this.boilerPsi >= 62 && this.boilerPsi <= 95; }

  stepBoiler(dt) {
    if (this.ventTimer > 0) this.ventTimer = Math.max(0, this.ventTimer - dt);
    if (this.overheatTimer > 0) {
      this.overheatTimer = Math.max(0, this.overheatTimer - dt);
      this.boilerPsi = Math.max(0, this.boilerPsi - 60 * dt);
      return;
    }
    if (this.leverHeld) {
      // While the boiler refills, pressure idles below the gold zone: hold as long as you like.
      const cap = this.ventTimer > 0 ? 55 : 100;
      if (this.boilerPsi < cap) this.boilerPsi = Math.min(cap, this.boilerPsi + 25 * dt);
      if (this.boilerPsi >= 100) {
        this.overheatTimer = 2;
        this.leverHeld = false;
        this.shakeRequest = 0.2;
        this.fx.push({ t: 'overheat' });
        this.sfx('overheat');
      }
      this.pulseAccum += dt;
      while (this.pulseAccum >= 0.2) {
        this.pulseAccum -= 0.2;
        const r = this.tapFactory();
        this.fx.push({ t: 'pulse', amount: r.amount, crit: r.crit });
      }
    } else if (this.boilerPsi > 0) {
      this.boilerPsi = Math.max(0, this.boilerPsi - 30 * dt);
    }
  }
  setLever(held) {
    if (held) {
      if (this.overheatTimer > 0) return { blocked: true };
      if (!this.leverHeld) { this.leverHeld = true; this.pulseAccum = 0.2; }
      return { held: true };
    }
    if (!this.leverHeld) return {};
    this.leverHeld = false;
    if (!this.isSweetSpot()) return { vented: false };
    const bonus = Math.max(15, this.getBaseCps() * BAL.ventSecs);
    this.addCredits(bonus);
    this.combo = this.getMaxCombo();
    this.boilerPsi = 0;
    this.ventTimer = BAL.ventCooldown;
    this.steamVentCount++;
    this.shakeRequest = 0.25;
    this.sfx('steam_vent');
    return { vented: true, bonus };
  }

  // ==========================================================================
  // Trucks: pay a SHARE of what the belts made since the last pickup, so more
  // trucks per minute looks busier but never breaks the economy.
  // ==========================================================================
  getFreightShare() { return BAL.freightBase + 0.01 * this.statLvl('s_fleet'); }
  claimTruckDispatch(dockIdx = 0) {
    const bonus = this.freightPool[dockIdx] || 0;
    this.freightPool[dockIdx] = 0;
    this.freightAge[dockIdx] = 0;
    this.addCredits(bonus);
    return { bonus, dockIdx };
  }

  // ==========================================================================
  // Raids + sentry
  // ==========================================================================
  getSentryDamage() { this.ensure(); return 4 * Math.pow(1.10, this.statLvl('t_dmg')) * this.mods.dmg * (1 + 0.12 * this.labLvl('l_dmg')); }
  getSentryRate() { return 1.2 * (1 + 0.04 * this.statLvl('t_rate')); }
  getSentryCrit() { this.ensure(); return Math.min(0.75, 0.05 + 0.01 * this.statLvl('t_crit') + this.mods.crit); }
  getSentryCritMult() { return 2 + 0.10 * this.statLvl('t_critx'); }
  getSentryMulti() { this.ensure(); return Math.min(0.9, 0.01 * this.statLvl('t_multi') + this.mods.multi); }
  getSentryDps() {
    return this.getSentryDamage() * this.getSentryRate() * (1 + this.getSentryCrit() * (this.getSentryCritMult() - 1)) * (1 + this.getSentryMulti());
  }
  // Time to reboot: a big jump is waiting, or a fair one is and the run has
  // stalled, with nothing on the quick-buy bar within three minutes' income.
  shouldReboot() {
    if (this.getPendingShards() <= 0) return false;
    const boost = this.getRebootBoost(); if (boost >= 1.5) return true; if (boost < 1.2) return false;
    const s = this.getQuickBuySuggestions(), reach = this.credits + this.getTotalCps() * 180;
    return [s.line, s.stat, s.tech].every(x => !x || x.cost > reach);
  }
  // Which model parts the sentry has earned, and the closest one still to come.
  getSentryLook() {
    const tiers = {}; let mark = 1, next = null;
    for (const p of SENTRY_PARTS) {
      const v = p.at(this); let n = 0;
      while (n < p.steps.length && v >= p.steps[n][0]) n++;
      tiers[p.id] = n; mark += n;
      if (n === p.steps.length) continue;
      const [need, hint] = p.steps[n], tech = UPGRADE_MAP[hint], near = tech ? (this.isUpgradeReqMet(hint) ? this.credits / this.getUpgradeCost(hint) : 0) : v / need;
      if (!next || near > next.near) next = { part: p.id, name: p.name, hint: tech ? tech.name : hint, near };
    }
    return { mark, next, tiers, sig: Object.values(tiers).join('') };
  }
  getShieldMax() { this.ensure(); return 40 * Math.pow(1.10, this.statLvl('t_shield')) * this.mods.shield * (1 + 0.12 * this.labLvl('l_shield')); }
  getShieldRegen() { this.ensure(); return 0.8 * Math.pow(1.10, this.statLvl('t_regen')) * this.mods.regen * (1 + 0.12 * this.labLvl('l_shield')); }
  getSlow() { this.ensure(); return Math.min(0.6, 0.01 * this.statLvl('t_slow') + this.mods.slow); }
  getBountyMult() { this.ensure(); return (1 + 0.05 * this.statLvl('s_bounty')) * this.mods.bounty; }
  // A district's toughness fades in over the first waves: every run opens with
  // raids a fresh roof can win, and reaches full strength at BAL.rampWaves.
  getDistrictThreat(w) { return Math.pow(this.getDistrict().hp, Math.min(1, (w - 1) / BAL.rampWaves)); }
  getEnemyHp(w = this.wave) { return BAL.hpBase * this.getDistrictThreat(w) * Math.pow(BAL.hpGrowth, w - 1); }
  getEnemyAtk(w = this.wave) { return BAL.atkBase * Math.pow(this.getDistrictThreat(w), 0.9) * Math.pow(BAL.atkGrowth, w - 1); }

  startWave(w) {
    this.wave = Math.max(1, w);
    this.enemies = [];
    this.waveBreak = 1.0;
    this.spawnTimer = 0;
    const q = [];
    if (this.wave % 10 === 0) {
      q.push('drone', 'drone', 'boss');
    } else {
      const n = 5 + Math.min(7, Math.floor(this.wave / 5));
      for (let i = 0; i < n; i++) {
        const roll = (i * 7 + this.wave * 3) % 10;
        q.push(this.wave >= 8 && roll < 2 ? 'tank' : this.wave >= 4 && roll < 5 ? 'fast' : 'drone');
      }
    }
    this.spawnQueue = q;
    this.waveTotal = q.reduce((s, t) => s + ENEMY_TYPES[t].weight, 0);
    this.waveKilled = 0;
    this.shieldLow = 1;                // lowest the shield got this wave, 0..1
  }

  spawnEnemy(type) {
    const def = ENEMY_TYPES[type];
    const hp = this.getEnemyHp() * def.hp;
    this.enemies.push({
      id: this.nextEnemyId++, type, hp, max: hp,
      d: 1,                                   // 1 = window, 0 = touching the sentry
      lane: Math.random() * 2 - 1,            // sideways spread for the renderer
      phase: Math.random() * 6.28, latched: false, hit: 0
    });
  }

  damageEnemy(e, amount) {
    e.hp -= amount;
    e.hit = 0.12;
    if (e.hp > 0) return;
    const def = ENEMY_TYPES[e.type];
    this.stats.kills++;
    this.waveKilled += def.weight;
    const pay = this.getBaseCps() * BAL.bountySecs * (def.weight / this.waveTotal) * this.getBountyMult();
    this.addCredits(pay);
    if (e.type === 'boss') { this.addChips(1); this.sfx('boss_down'); this.shakeRequest = 0.25; }
    this.fx.push({ t: 'kill', id: e.id, type: e.type, pay });
    this.enemies.splice(this.enemies.indexOf(e), 1);
  }

  stepRaid(dt) {
    if (this.lockdown > 0) {
      this.lockdown = Math.max(0, this.lockdown - dt);
      this.shield = Math.min(this.getShieldMax(), this.shield + this.getShieldMax() * dt / 3);
      return;
    }
    if (this.waveBreak > 0) {
      this.waveBreak -= dt;
      return;
    }

    if (this.hold) this.hold.t -= dt;

    // Spawn
    if (this.spawnQueue.length) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnEnemy(this.spawnQueue.shift());
        this.spawnTimer = 0.75;
      }
    }

    // Approach and attack
    const slow = 1 - this.getSlow();
    const thorn = this.statLvl('t_thorn') * 0.01;
    let incoming = 0;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const def = ENEMY_TYPES[e.type];
      if (e.hit > 0) e.hit -= dt;
      if (!e.latched) {
        e.d -= dt * def.spd * slow / 9;
        if (e.d <= 0.12) { e.d = 0.12; e.latched = true; }
      } else {
        incoming += this.getEnemyAtk() * def.dmg * dt;
        if (thorn > 0) this.damageEnemy(e, e.max * thorn * dt * (e.type === 'boss' ? 0.4 : 1));
      }
    }

    // Fire. Overclocking the lever also overclocks the sentry a little.
    this.fireAccum += dt * this.getSentryRate() * (1 + (this.combo - 1) * 0.25);
    while (this.fireAccum >= 1) {
      this.fireAccum -= 1;
      if (!this.enemies.length) { this.fireAccum = Math.min(this.fireAccum, 0.99); break; }
      const shots = Math.random() < this.getSentryMulti() ? 2 : 1;
      const targets = this.enemies.filter(e => e.d < 0.92).sort((a, b) => a.d - b.d);
      for (let s = 0; s < shots && targets.length; s++) {
        const target = targets[Math.min(s, targets.length - 1)];
        if (target.hp <= 0) break;
        const crit = Math.random() < this.getSentryCrit();
        this.fx.push({ t: 'shot', id: target.id, crit });
        this.damageEnemy(target, this.getSentryDamage() * (crit ? this.getSentryCritMult() : 1));
      }
    }

    // Shield
    const max = this.getShieldMax();
    if (incoming > 0) this.shield -= incoming;
    this.shield = Math.min(max, this.shield + this.getShieldRegen() * dt);
    this.shieldLow = Math.min(this.shieldLow, this.shield / max);
    if (this.shield <= 0) { this.breach(); return; }

    if (!this.spawnQueue.length && !this.enemies.length) this.clearWave();
  }

  clearWave() {
    this.stats.wavesCleared++;
    const next = this.wave + 1;
    if (next > this.runBestWave) { this.runBestWave = next; this.dirty = true; }
    const best = this.bestWave[this.district] || 1;
    if (next > best) {
      this.bestWave[this.district] = next;
      if (this.wave % 5 === 0) {
        const chips = 2 + Math.floor(this.wave / 10) + this.district * 2;
        this.addChips(chips);
        this.banner(`WAVE ${this.wave} CLEARED`, `NEW BEST  +${chips} ◆`);
      }
      const nd = DISTRICTS[this.district + 1];
      if (nd && this.wave === nd.unlockWave) {
        this.banner('NEW DISTRICT OPEN', `${nd.name}: goods worth ×${fmt(nd.value)}`);
        this.sfx('shift_clear');
      }
    }
    if (this.wave % 10 === 0) this.sfx('shift_clear');
    this.fx.push({ t: 'wave', wave: this.wave });
    if (this.hold) { if (this.isHoldOver()) this.pushOn(); }
    else if (this.shieldLow < BAL.digLow) this.setHold(BAL.digGrowth, BAL.digSecs);
    this.startWave(this.hold ? this.wave : next);
  }

  // Losing is a pause, not a punishment: drop a few waves and hold there, on
  // ground the roof can win, until the sentry is clearly stronger. Without the
  // hold, a run at its wall would lose the shield over and over.
  breach() {
    this.stats.breaches++;
    this.fx.push({ t: 'breach' });
    this.shakeRequest = 0.5;
    this.sfx('breach');
    let back = Math.max(1, this.wave - BAL.breachFallback);
    if (back % 10 === 0) back = Math.max(1, back - 1);   // never regroup on a boss
    this.setHold(BAL.holdGrowth, BAL.holdSecs, true);
    this.startWave(back);
    this.shield = 0.01;
    this.lockdown = 4;
  }
  setHold(growth, secs, broke = false) { const power = this.getRaidPower(); this.hold = { power, need: power * growth, t: secs, total: secs, broke }; }
  // One number for "how strong is the roof": damage out against damage soaked.
  getRaidPower() { return Math.sqrt(this.getSentryDps() * (this.getShieldMax() + 15 * this.getShieldRegen())); }
  isHoldOver() { return this.hold.t <= 0 || this.getRaidPower() >= this.hold.need; }
  getHoldProgress() {
    const h = this.hold; if (!h) return 1;
    return Math.min(1, Math.max(1 - h.t / h.total, Math.log(this.getRaidPower() / h.power) / Math.log(h.need / h.power), 0));
  }
  pushOn() { if (!this.hold) return false; this.hold = null; this.fx.push({ t: 'push' }); return true; }

  // ==========================================================================
  // Buying
  // ==========================================================================
  getBulkCost(id, qty) {
    this.ensure();
    const def = MACHINE_MAP[id];
    const r = def.costScale;
    const first = def.baseCost * Math.pow(r, this.machines[id] || 0) * this.discount;
    return Math.ceil(qty <= 1 ? first : first * (Math.pow(r, qty) - 1) / (r - 1));
  }
  getMaxAffordable(id) {
    this.ensure();
    const def = MACHINE_MAP[id];
    const r = def.costScale;
    const first = def.baseCost * Math.pow(r, this.machines[id] || 0) * this.discount;
    if (this.credits < first) return 0;
    let n = Math.floor(Math.log(1 + this.credits * (r - 1) / first) / Math.log(r));
    while (n > 0 && this.getBulkCost(id, n) > this.credits) n--;
    return n;
  }
  // 'next' buys exactly up to the next milestone
  resolveQty(id, mode) {
    if (mode === 'max') return Math.max(1, this.getMaxAffordable(id));
    if (mode === 'next') {
      const mi = this.getMachineMilestoneInfo(id);
      return mi.next ? mi.next - mi.owned : 1;
    }
    return mode;
  }
  buyMachine(id, mode = 1, silent = false) {
    const qty = this.resolveQty(id, mode);
    const cost = this.getBulkCost(id, qty);
    if (qty <= 0 || this.credits < cost) return false;
    const before = this.getMachineMilestoneInfo(id).reached;
    const first = !this.machines[id];
    this.credits -= cost;
    this.machines[id] = (this.machines[id] || 0) + qty;
    this.stats.machinesBought += qty;
    this.dirty = true;
    this.ensure();
    const info = this.getMachineMilestoneInfo(id);
    if (info.reached > before) {
      this.fx.push({ t: 'milestone', machine: id });
      if (!silent) {
        this.notify(`${MACHINE_MAP[id].name} Lv.${info.prev}: output ×${this.getMilestoneBaseMult().toFixed(1).replace('.0', '')}`, 'gold');
        this.sfx('milestone');
      }
    } else if (!silent) this.sfx('buy');
    if (first) this.fx.push({ t: 'built', machine: id });
    return true;
  }
  isMachineRevealed(m, idx) {
    if (idx === 0 || (this.machines[m.id] || 0) > 0) return true;
    return (this.machines[MACHINES[idx - 1].id] || 0) >= 1;
  }

  getCoreStatCost(id, qty = 1) {
    this.ensure();
    const s = CORE_STAT_MAP[id];
    const first = s.baseCost * Math.pow(s.costScale, this.statLvl(id)) * this.discount;
    return Math.ceil(qty <= 1 ? first : first * (Math.pow(s.costScale, qty) - 1) / (s.costScale - 1));
  }
  getStatQty(id, mode) {
    const s = CORE_STAT_MAP[id];
    const room = s.maxLevel - this.statLvl(id);
    if (room <= 0) return 0;
    if (mode !== 'max' && mode !== 'next') return Math.min(room, mode);
    if (mode === 'next') return Math.min(room, 5);
    const first = this.getCoreStatCost(id);
    if (this.credits < first) return 1;
    let n = Math.floor(Math.log(1 + this.credits * (s.costScale - 1) / first) / Math.log(s.costScale));
    while (n > 1 && this.getCoreStatCost(id, n) > this.credits) n--;
    return Math.max(1, Math.min(room, n));
  }
  buyCoreStat(id, mode = 1, silent = false) {
    const qty = this.getStatQty(id, mode);
    if (qty <= 0) return false;
    const cost = this.getCoreStatCost(id, qty);
    if (this.credits < cost) return false;
    const oldMax = this.getShieldMax();
    this.credits -= cost;
    this.coreStats[id] = this.statLvl(id) + qty;
    this.dirty = true;
    if (id === 't_shield' && this.lockdown <= 0) this.shield += this.getShieldMax() - oldMax;
    if (!silent) this.sfx('buy');
    return true;
  }

  getUpgradeCost(id) { this.ensure(); return Math.ceil(UPGRADE_MAP[id].cost * this.discount); }
  isUpgradeReqMet(id) { return UPGRADE_MAP[id].req.every(r => this.upgrades[r]); }
  canBuyUpgrade(id) { return !this.upgrades[id] && this.isUpgradeReqMet(id) && this.credits >= this.getUpgradeCost(id); }
  buyUpgrade(id) {
    if (!this.canBuyUpgrade(id)) return false;
    this.credits -= this.getUpgradeCost(id);
    this.upgrades[id] = true;
    this.dirty = true;
    this.fx.push({ t: 'upgrade', id });
    this.notify(`Installed: ${UPGRADE_MAP[id].name}`, 'tech');
    this.sfx('upgrade');
    return true;
  }

  // Best next buys for the one-tap bar: factory by payback time, sentry by need.
  getQuickBuySuggestions() {
    this.ensure();
    let line = null, bestPay = Infinity;
    MACHINES.forEach((m, i) => {
      if (!this.isMachineRevealed(m, i)) return;
      const cost = this.getBulkCost(m.id, 1);
      const pay = cost / Math.max(1e-9, this.getMachineGain(m.id));
      if (pay < bestPay) { bestPay = pay; line = { id: m.id, cost }; }
    });
    const pick = (ids) => {
      let best = null;
      for (const id of ids) {
        if (this.statLvl(id) >= CORE_STAT_MAP[id].maxLevel) continue;
        const cost = this.getCoreStatCost(id);
        if (!best || cost < best.cost) best = { id, cost };
      }
      return best;
    };
    const hurt = !!this.hold || (this.stats.breaches > 0 && this.shield < this.getShieldMax() * 0.6);
    const stat = pick(hurt ? ['t_shield', 't_regen', 't_dmg'] : ['t_dmg', 't_shield', 's_value', 't_rate', 's_belt', 't_regen', 't_crit', 't_critx', 's_bounty', 's_fleet', 's_lever', 't_multi', 't_slow']);
    let tech = null;
    for (const u of UPGRADE_TREE) {
      if (this.upgrades[u.id] || !this.isUpgradeReqMet(u.id)) continue;
      const cost = this.getUpgradeCost(u.id);
      if (!tech || cost < tech.cost) tech = { id: u.id, cost };
    }
    return { line, stat, tech };
  }
  // Extra income per second from one more level of a line, spreading the next
  // milestone's jump over the levels that lead to it.
  getMachineGain(id) {
    this.ensure();
    const mi = this.getMachineMilestoneInfo(id);
    const unit = this.lineCps[id].unit * this.staticMult;
    if (!mi.next) return unit;
    const jump = unit * mi.next * (this.getMilestoneBaseMult() - 1);
    return unit + jump / Math.max(1, mi.next - mi.owned) * 0.5;
  }

  stepAutoBuy(dt) {
    const lines = this.labLvl('l_auto') * 2;
    const tabs = ['attack', 'defense', 'utility'].slice(0, this.labLvl('l_autostat'));
    if (!this.autoBuyEnabled || (!lines && !tabs.length)) return;
    this.autoBuyAccum += dt;
    if (this.autoBuyAccum < 0.4) return;
    this.autoBuyAccum = 0;
    for (let i = 0; i < Math.min(lines, MACHINES.length); i++) {
      if (this.isMachineRevealed(MACHINES[i], i)) this.buyMachine(MACHINES[i].id, 1, true);
    }
    for (const s of CORE_STATS) {
      // Only spends pocket change on stats, so it never starves the factory.
      if (tabs.includes(s.tab) && this.getCoreStatCost(s.id) < this.credits * 0.25) this.buyCoreStat(s.id, 1, true);
    }
  }

  // ==========================================================================
  // Labs (real time, survive reboots, run while the game is closed)
  // ==========================================================================
  getLabCost(id) { const l = LAB_MAP[id]; return Math.ceil(l.cost * Math.pow(l.cs, this.labLvl(id))); }
  getLabTime(id) {
    const l = LAB_MAP[id];
    return Math.min(172800, l.time * Math.pow(l.ts, this.labLvl(id))) / (1 + 0.05 * this.labLvl('l_speed'));
  }
  isLabActive(id) { return this.labs.active.some(a => a.id === id); }
  canStartLab(id) {
    return this.labLvl(id) < LAB_MAP[id].max && !this.isLabActive(id)
      && this.labs.active.length < this.labs.slots && this.chips >= this.getLabCost(id);
  }
  startLab(id) {
    if (!this.canStartLab(id)) return false;
    this.chips -= this.getLabCost(id);
    const now = this.now();
    this.labs.active.push({ id, start: now, end: now + this.getLabTime(id) * 1000 });
    this.sfx('upgrade');
    this.saveGame();
    return true;
  }
  getRushCost(a) { return Math.max(1, Math.ceil((a.end - this.now()) / 1000 / 240)); } // 1 chip per 4 min
  rushLab(id) {
    const a = this.labs.active.find(x => x.id === id);
    if (!a) return false;
    const cost = this.getRushCost(a);
    if (this.chips < cost) return false;
    this.chips -= cost;
    a.end = this.now();
    this.stepLabs();
    return true;
  }
  buyLabSlot() {
    const cost = LAB_SLOT_COSTS[this.labs.slots];
    if (cost === undefined || this.chips < cost) return false;
    this.chips -= cost;
    this.labs.slots++;
    this.sfx('upgrade');
    this.saveGame();
    return true;
  }
  stepLabs() {
    const now = this.now();
    for (let i = this.labs.active.length - 1; i >= 0; i--) {
      const a = this.labs.active[i];
      if (a.end > now) continue;
      this.labs.active.splice(i, 1);
      this.labs.levels[a.id] = this.labLvl(a.id) + 1;
      this.dirty = true;
      this.notify(`LAB DONE: ${LAB_MAP[a.id].name} Lv.${this.labLvl(a.id)}`, 'tech');
      this.sfx('milestone');
    }
  }
  now() { return Date.now(); }

  // ==========================================================================
  // Neural Reboot
  // ==========================================================================
  getPendingShards() {
    const c = this.stats.runCredits;
    if (c < BAL.rebootMinRun) return 0;
    this.ensure();
    const raw = BAL.shardScale * Math.pow(c / BAL.rebootMinRun, BAL.shardExp);
    return Math.floor(raw * this.mods.shards * (1 + 0.05 * this.labLvl('l_shards')));
  }
  // How much faster everything is after rebooting right now.
  getRebootBoost() { return this.getShardMult(this.shards + this.getPendingShards()) / this.getShardMult(); }

  performReboot(district = this.district) {
    const gain = this.getPendingShards();
    if (gain <= 0 || !this.isDistrictUnlocked(district)) return false;
    this.shards += gain;
    this.reboots++;
    this.district = district;
    this.resetRun();
    this.leverHeld = false;

    const seed = this.labLvl('l_seed');
    if (seed > 0) this.credits = 60 * Math.pow(8, seed) * this.getDistrict().value;
    const rows = this.labLvl('l_memory');
    for (const u of UPGRADE_TREE) if (u.row < rows) this.upgrades[u.id] = true;
    this.dirty = true;
    const start = Math.min(this.labLvl('l_start') * 4, Math.floor((this.bestWave[district] || 1) * 0.6));
    if (start > 1) { this.runBestWave = start; this.startWave(start); this.dirty = true; }
    this.shield = this.getShieldMax();
    this.fx.push({ t: 'reboot' });
    this.banner('NEURAL REBOOT', `+${fmt(gain)} Ψ  ·  income ×${this.getShardMult().toFixed(2)}`);
    this.sfx('reboot');
    this.saveGame();
    return true;
  }

  // ==========================================================================
  // Jobs: three open at once, so one you can't or won't do never blocks the rest
  // ==========================================================================
  jobKind(k) { return k < MISSIONS.length ? 'm' + k : 'e' + (k - MISSIONS.length) % ENDLESS_JOBS.length; }
  fillJobs() {
    while (this.jobs.length < JOB_SLOTS) {
      let k = this.missionIndex++;
      const open = this.jobs.map(j => this.jobKind(j.k));
      while (open.includes(this.jobKind(k))) k = this.missionIndex++;
      const job = { k };
      if (k >= MISSIONS.length) {
        const n = k - MISSIONS.length, def = ENDLESS_JOBS[n % ENDLESS_JOBS.length];
        job.base = def.read(this); job.target = def.target(n);
      }
      this.jobs.push(job);
    }
  }
  getJobs() {
    this.fillJobs();
    return this.jobs.map((j, slot) => {
      let desc, chips, cur, target;
      if (j.k < MISSIONS.length) { const m = MISSIONS[j.k]; [cur, target] = m.prog(this); desc = m.desc; chips = m.chips; }
      else {
        const n = j.k - MISSIONS.length, def = ENDLESS_JOBS[n % ENDLESS_JOBS.length];
        target = j.target; cur = def.read(this) - j.base; desc = def.desc(target); chips = 6 + Math.min(14, Math.floor(n / 2));
      }
      return { slot, k: j.k, desc, chips, cur: Math.max(0, Math.min(cur, target)), target, ready: cur >= target };
    });
  }
  // The one worth showing first: anything ready, else the closest to done.
  getLeadJob() { return this.getJobs().sort((a, b) => b.ready - a.ready || b.cur / b.target - a.cur / a.target || a.slot - b.slot)[0]; }
  claimJob(slot) {
    const m = this.getJobs()[slot];
    if (!m || !m.ready) return false;
    this.addChips(m.chips);
    const cash = Math.max(25, this.getBaseCps() * 8);
    this.addCredits(cash);
    this.stats.jobs++;
    this.jobs.splice(slot, 1);
    this.fillJobs();
    this.notify(`Job done: +${m.chips} ◆  +₡${fmt(cash)}`, 'gold');
    this.sfx('milestone');
    this.saveGame();
    return { chips: m.chips, cash };
  }

  // ==========================================================================
  // Courier drones and radio
  // ==========================================================================
  spawnGoldenDroneNow() {
    const fromLeft = Math.random() < 0.5;
    this.goldenDrone = { x: fromLeft ? 0 : 1, dir: fromLeft ? 1 : -1, life: 15, age: 0 };
  }
  hitGoldenDrone() {
    if (!this.goldenDrone) return null;
    this.goldenDrone = null;
    this.stats.goldenHits++;
    this.shakeRequest = 0.25;
    this.ensure();
    const boost = this.mods.golden * (1 + 0.15 * this.labLvl('l_golden'));
    const roll = Math.random();
    let label;
    if (roll < 0.4) {
      const mult = Math.min(5, 2 + 0.4 * boost);
      this.startFrenzy(mult, 25);
      label = `×${mult.toFixed(1)} for 25s`;
    } else if (roll < 0.75) {
      const cash = Math.max(40, this.getBaseCps() * 45 * boost);
      this.addCredits(cash);
      label = `+₡${fmt(cash)}`;
    } else {
      const chips = Math.max(1, Math.round((1 + Math.random() * 2) * Math.min(3, boost)));
      this.addChips(chips);
      label = `+${chips} ◆`;
    }
    this.notify(`Courier drone: ${label}`, 'gold');
    this.sfx('golden');
    return { shortLabel: label };
  }
  startFrenzy(mult, dur) {
    this.frenzyMult = this.frenzyTimer > 0 ? Math.max(this.frenzyMult, mult) : mult;
    this.frenzyTimer = Math.max(this.frenzyTimer, dur);
  }

  spawnRadioCall() {
    const pool = RADIO_EVENTS.filter(ev => ev.id !== this.lastRadioId);
    const ev = pool[Math.floor(Math.random() * pool.length)];
    this.lastRadioId = ev.id;
    this.activeRadio = { ...ev, life: 45 };
    this.sfx('radio_call');
  }
  resolveRadioChoice(key) {
    const opt = this.activeRadio && this.activeRadio[key];
    if (!opt) return null;
    const eff = opt.effect, parts = [];
    if (eff.repStreet) this.repStreet += eff.repStreet;
    if (eff.repCorpo) { this.repCorpo += eff.repCorpo; this.dirty = true; }
    if (eff.secs) { const c = Math.max(35, this.getBaseCps() * eff.secs); this.addCredits(c); parts.push(`+₡${fmt(c)}`); }
    if (eff.frenzy) { this.startFrenzy(eff.frenzy, eff.dur); parts.push(`×${eff.frenzy} for ${eff.dur}s`); }
    if (eff.chips) { this.addChips(eff.chips); parts.push(`+${eff.chips} ◆`); }
    if (eff.spawnDrone) { this.spawnGoldenDroneNow(); parts.push('drone inbound'); }
    const text = `${this.activeRadio.caller}: ${parts.join(' · ')}`;
    this.dismissRadio();
    this.notify(text, 'gold');
    this.sfx('upgrade');
    return text;
  }
  dismissRadio() { this.activeRadio = null; this.radioCooldown = 120 + Math.random() * 60; }

  // ==========================================================================
  // Main step
  // ==========================================================================
  step(dt) {
    dt = Math.min(dt, 0.1);
    this.stats.playTimeSec += dt;
    this.stats.runTimeSec += dt;
    this.ensure();

    const income = this.getTotalCps() * dt;
    this.addCredits(income);
    const share = this.getFreightShare() / 3;
    for (let i = 0; i < 3; i++) {
      this.freightAge[i] += dt;
      if (this.freightAge[i] < 90) this.freightPool[i] += income * share;
    }

    this.stepBoiler(dt);
    if (!this.leverHeld && this.combo > this.mods.idleCombo) {
      this.combo = Math.max(this.mods.idleCombo, this.combo - 0.12 * this.mods.decay * dt);
    } else if (this.combo < this.mods.idleCombo) {
      this.combo = Math.min(this.mods.idleCombo, this.combo + 0.2 * dt);
    }
    if (this.frenzyTimer > 0) {
      this.frenzyTimer = Math.max(0, this.frenzyTimer - dt);
      if (this.frenzyTimer <= 0) this.frenzyMult = 1;
    }

    this.stepRaid(dt);
    this.stepAutoBuy(dt);
    this.stepTutorial();

    if (this.tutorialStep >= 4) {
      if (this.activeRadio) {
        this.activeRadio.life -= dt;
        if (this.activeRadio.life <= 0) this.dismissRadio();
      } else if ((this.radioCooldown -= dt) <= 0) this.spawnRadioCall();

      if (this.goldenDrone) {
        const g = this.goldenDrone;
        g.age += dt; g.life -= dt;
        g.x += g.dir * dt / 14;
        if (g.life <= 0) this.goldenDrone = null;
      } else if ((this.goldenCooldown -= dt) <= 0) {
        this.spawnGoldenDroneNow();
        this.goldenCooldown = (85 + Math.random() * 50) * this.mods.goldenFreq * Math.pow(0.96, this.labLvl('l_golden'));
      }
    }

    this.slowTimer += dt;
    if (this.slowTimer >= 1) {
      this.slowTimer = 0;
      this.stepLabs();
      for (const a of ACHIEVEMENTS) {
        if (this.achievements[a.id] || !a.check(this)) continue;
        this.achievements[a.id] = true;
        this.dirty = true;
        this.notify(`MEDAL: ${a.name}  +2% income`, 'gold');
        this.sfx('milestone');
      }
    }
    if (this.fx.length > 60) this.fx.splice(0, this.fx.length - 60);

    this.saveTimer += dt;
    if (this.saveTimer >= 10) { this.saveTimer = 0; this.saveGame(); }
  }

  stepTutorial() {
    if (this.tutorialStep >= 4) return;
    if (this.tutorialStep === 0 && this.stats.taps >= 8) this.tutorialStep = 1;
    if (this.tutorialStep === 1 && this.getTotalMachines() >= 5) this.tutorialStep = 2;
    if (this.tutorialStep === 2 && this.statLvl('t_dmg') + this.statLvl('t_shield') >= 2) this.tutorialStep = 3;
    if (this.tutorialStep === 3 && this.getUpgradeCount() >= 1) this.completeTutorial();
  }
  completeTutorial() {
    this.tutorialStep = 4;
    this.goldenCooldown = Math.min(this.goldenCooldown, 12);
    this.saveGame();
  }

  // ---- hooks the UI listens to ----
  sfx(kind) { if (typeof SFX !== 'undefined') SFX.play(kind); }
  notify(text, kind = 'info') {
    this.toasts.push({ id: this.now() + Math.random(), text, kind, time: this.now() });
    if (this.toasts.length > 3) this.toasts.shift();
  }
  banner(title, sub) { this.pendingBanner = { title, sub, time: this.now() }; }

  // ==========================================================================
  // Offline + saves
  // ==========================================================================
  getOfflineEfficiency() { return Math.min(1, BAL.offlineBase + 0.05 * this.labLvl('l_offline')); }

  // Called on load AND when a phone wakes the tab back up.
  applyAway(elapsed) {
    if (!(elapsed > 1)) return null;
    this.stepLabs();
    const base = this.getBaseCps();
    if (elapsed < 60) { this.addCredits(base * elapsed); return null; }
    const secs = Math.min(BAL.offlineCapSec, elapsed);
    const eff = this.getOfflineEfficiency();
    const earned = base * secs * eff;
    this.addCredits(earned);
    this.offlineReport = { elapsed, eff, earned, capped: elapsed > BAL.offlineCapSec };
    return this.offlineReport;
  }

  serialize() {
    return {
      v: 4, savedAt: this.now(),
      credits: this.credits, shards: this.shards, chips: this.chips, reboots: this.reboots,
      district: this.district, bestWave: this.bestWave, runBestWave: this.runBestWave, wave: this.wave,
      machines: this.machines, coreStats: this.coreStats, upgrades: this.upgrades,
      labs: this.labs, achievements: this.achievements,
      missionIndex: this.missionIndex, jobs: this.jobs,
      repStreet: this.repStreet, repCorpo: this.repCorpo, steamVentCount: this.steamVentCount,
      tutorialStep: this.tutorialStep, autoBuyEnabled: this.autoBuyEnabled, stats: this.stats
    };
  }

  loadData(o) {
    if (!o || typeof o !== 'object' || o.v !== 4) return false;
    const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
    const counts = (src, map) => {
      const out = {};
      for (const id in map) { const n = Math.floor(num(src && src[id])); if (n > 0) out[id] = n; }
      return out;
    };
    this.initFreshState();
    this.credits = num(o.credits);
    this.shards = num(o.shards);
    this.chips = num(o.chips);
    this.reboots = num(o.reboots);
    this.district = DISTRICTS[num(o.district)] ? num(o.district) : 0;
    this.bestWave = Array.isArray(o.bestWave) ? DISTRICTS.map((d, i) => num(o.bestWave[i], 1) || 1) : [1];
    this.machines = Object.assign({ scrap_bot: 1 }, counts(o.machines, MACHINE_MAP));
    this.coreStats = counts(o.coreStats, CORE_STAT_MAP);
    for (const u of UPGRADE_TREE) if (o.upgrades && o.upgrades[u.id]) this.upgrades[u.id] = true;
    const labs = o.labs || {};
    this.labs = {
      levels: counts(labs.levels, LAB_MAP),
      active: (Array.isArray(labs.active) ? labs.active : []).filter(a => a && LAB_MAP[a.id] && Number.isFinite(a.end)),
      slots: Math.max(1, Math.min(LAB_SLOT_COSTS.length, num(labs.slots, 1)))
    };
    for (const a of ACHIEVEMENTS) if (o.achievements && o.achievements[a.id]) this.achievements[a.id] = true;
    this.missionIndex = Math.max(0, Math.floor(num(o.missionIndex)));
    // Saves from before three-at-once kept only the index: jobs then refill from it.
    this.jobs = (Array.isArray(o.jobs) ? o.jobs : []).filter(j => j && Number.isInteger(j.k) && j.k >= 0 &&
      (j.k < MISSIONS.length || (Number.isFinite(j.base) && Number.isFinite(j.target)))).slice(0, JOB_SLOTS);
    this.repStreet = num(o.repStreet);
    this.repCorpo = num(o.repCorpo);
    this.steamVentCount = num(o.steamVentCount);
    this.tutorialStep = num(o.tutorialStep, 4);
    this.autoBuyEnabled = o.autoBuyEnabled !== false;
    for (const k in this.stats) this.stats[k] = num(o.stats && o.stats[k], this.stats[k]);
    this.runBestWave = Math.max(1, num(o.runBestWave, 1));
    this.dirty = true;
    this.startWave(Math.min(this.runBestWave, Math.max(1, num(o.wave, 1))));
    this.shield = this.getShieldMax();
    if (o.savedAt) this.applyAway((this.now() - o.savedAt) / 1000);
    return true;
  }

  saveGame() {
    if (this.saveDisabled || typeof localStorage === 'undefined') return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.serialize())); } catch (_) {}
  }
  loadGame() {
    if (typeof localStorage === 'undefined') return false;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return this.loadData(JSON.parse(raw));
      // Old v3 saves used a different economy and can't be converted fairly.
      // They are left untouched in storage; veterans start with a chip stash.
      const old = JSON.parse(localStorage.getItem(LEGACY_SAVE_KEY) || 'null');
      if (old && old.v === 3) {
        this.addChips(Math.min(60, 25 + 5 * (Number(old.reboots) || 0)));
        this.notify(`Welcome back. New economy, fresh start: +${this.chips} ◆ on the house.`, 'gold');
        this.saveGame();
      }
    } catch (_) {}
    return false;
  }
  exportSaveString() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.serialize())))); }
  importSaveString(str) {
    try {
      const ok = this.loadData(JSON.parse(decodeURIComponent(escape(atob(str.trim())))));
      if (ok) this.saveGame();
      return ok;
    } catch (_) { return false; }
  }
  hardReset() {
    this.initFreshState();
    this.saveGame();
  }
}
