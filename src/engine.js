// ============================================================================
// NEONFORGE // SECTOR-09 — Core Simulation Engine, Drones, Contracts, Save/Load
// ============================================================================

const SAVE_KEY = 'neonforge_sector09_save_v1';

function fmt(n) {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs < 1000) return sign + (abs < 10 && abs !== Math.floor(abs) ? abs.toFixed(1) : Math.floor(abs).toString());
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  const tier = Math.floor(Math.log10(abs) / 3);
  if (tier < suffixes.length) {
    const scaled = abs / Math.pow(10, tier * 3);
    return sign + (scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2)) + suffixes[tier];
  }
  return sign + abs.toExponential(2);
}

// Deterministic vein map so every expansion reveals balanced resource clusters
const VEIN_LAYOUT = [
  // Initial 8x6
  { x: 0, y: 1, type: 'silicon' },
  { x: 0, y: 4, type: 'silicon' },
  { x: 3, y: 0, type: 'alloy' },
  { x: 7, y: 3, type: 'alloy' },
  { x: 6, y: 5, type: 'cryo' },
  { x: 2, y: 5, type: 'silicon' },
  // Expansion I (10x7)
  { x: 8, y: 1, type: 'silicon' },
  { x: 9, y: 5, type: 'alloy' },
  { x: 4, y: 6, type: 'cryo' },
  { x: 9, y: 2, type: 'cryo' },
  // Expansion II (12x8)
  { x: 11, y: 0, type: 'silicon' },
  { x: 10, y: 4, type: 'alloy' },
  { x: 11, y: 7, type: 'cryo' },
  { x: 1, y: 7, type: 'alloy' },
  // Expansion III (14x10)
  { x: 13, y: 2, type: 'silicon' },
  { x: 12, y: 6, type: 'alloy' },
  { x: 13, y: 9, type: 'cryo' },
  { x: 6, y: 9, type: 'silicon' },
  { x: 2, y: 9, type: 'cryo' },
  { x: 10, y: 9, type: 'alloy' }
];

class GameEngine {
  constructor() {
    this.listeners = [];
    this.particles = [];
    this.popups = [];
    this.drones = [];
    this.toasts = [];
    this.offlineReport = null;
    this.rateWindowCredits = [];
    this.rateWindowData = [];
    this.creditsPerSec = 0;
    this.dataPerSec = 0;
    this.simTime = 0;
    this.saveTimer = 0;
    this.achTimer = 0;
    this.surgeTimer = 0;
    this.activeSurge = null; // { itemId, mult, remaining, total }
    this.blueprint = null;
    this.initFreshState();
  }

  initFreshState() {
    this.credits = 120;
    this.data = 15;
    this.cores = 0; // Ascension Ω Cores
    this.totalCoresEarned = 0;
    this.ascensions = 0;
    this.activeChallenge = null;
    this.completedChallenges = {};

    this.tech = { tech_root: 1 };
    this.ascUpgrades = {};
    this.achievements = {};

    this.tutorialStep = 0; // 0: Crank Miner, 1: Overdrive, 2: Place Building, 3: Buy Upgrade, 4: Done
    this.showLabels = true;
    this.showAllTabs = false;

    this.stats = {
      runCredits: 0,
      lifetimeCredits: 0,
      runData: 0,
      totalShipped: 0,
      produced: {},
      exportedTypes: {},
      overdrives: 0,
      qualityCrafted: 0,
      mythicCrafted: 0,
      contractsDone: 0,
      runContractsDone: 0,
      playTimeSec: 0,
      buildingsPlaced: 0,
      manualCranks: 0
    };

    this.overdriveCharge = 60; // 0..100
    this.overdriveActive = 0;  // remaining seconds
    this.overdriveMaxDur = 10;

    this.powerUsed = 0;
    this.powerGen = 16;
    this.powerEff = 1;
    this.netHeat = 0;
    this.buildingCount = 0;

    this.gridW = 8;
    this.gridH = 6;
    this.grid = [];
    this.drones = [];
    this.contracts = [];

    this.buildEmptyGrid(8, 6);
    this.placeStarterFactory();
    this.recalcGridStats();
    this.generateInitialContracts();
  }

  buildEmptyGrid(w, h) {
    const oldGrid = this.grid;
    const oldH = oldGrid.length;
    const oldW = oldH > 0 ? oldGrid[0].length : 0;

    const veinMap = {};
    for (const v of VEIN_LAYOUT) veinMap[`${v.x},${v.y}`] = v.type;

    const newGrid = [];
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) {
        if (y < oldH && x < oldW && oldGrid[y][x]) {
          row.push(oldGrid[y][x]);
        } else {
          const variant = ((x * 7 + y * 13) % 4);
          row.push({
            x, y,
            variant,
            vein: veinMap[`${x},${y}`] || null,
            building: null
          });
        }
      }
      newGrid.push(row);
    }
    this.gridW = w;
    this.gridH = h;
    this.grid = newGrid;
  }

  placeStarterFactory() {
    // Working silicon -> export line AND silicon -> lab line so action starts on frame 1
    this.forcePlace(0, 1, 'miner_si', 0);
    this.forcePlace(1, 1, 'belt', 0);
    this.forcePlace(2, 1, 'belt', 0);
    this.forcePlace(3, 1, 'belt', 0);
    this.forcePlace(4, 1, 'export', 0);

    this.forcePlace(0, 4, 'miner_si', 0);
    this.forcePlace(1, 4, 'belt', 0);
    this.forcePlace(2, 4, 'lab', 0);

    this.forcePlace(6, 0, 'generator', 0);
  }

  forcePlace(x, y, type, dir = 0) {
    if (!this.inBounds(x, y)) return false;
    this.grid[y][x].building = this.createBuildingInstance(type, dir);
    return true;
  }

  createBuildingInstance(type, dir = 0) {
    return {
      type,
      dir: dir & 3,
      progress: 0,
      items: [],        // for belts & splitters: [{ id, quality, progress, fromDir }]
      inBuf: {},        // for processors: { itemId: [{ quality }, ...] }
      outBuf: [],       // for extractors & processors: [{ id, quality }, ...]
      splitIdx: 0,      // round-robin index for splitters
      pulseFlash: 0,    // visual flash on export/craft/click
      beaconBonus: 1
    };
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.gridW && y < this.gridH;
  }

  // ---- TECH & ASCENSION HELPERS ----
  techLvl(id) { return this.tech[id] || 0; }
  ascLvl(id) { return this.ascUpgrades[id] || 0; }
  hasChallengeReward(id) { return !!this.completedChallenges[id]; }

  isBuildingUnlocked(id) {
    const def = BUILDINGS[id];
    if (!def) return false;
    if (id === 'drone_hub' && this.activeChallenge === 'ch_nodrone') return false;
    if (id === 'drone_hub' && this.ascLvl('asc_drones') > 0) return true;
    if (!def.unlockedBy) return true;
    return this.techLvl(def.unlockedBy) > 0;
  }

  countBuilding(type) {
    let n = 0;
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (b && b.type === type) n++;
      }
    }
    return n;
  }

  getBuildingCost(type, countOverride = null) {
    const def = BUILDINGS[type];
    const count = countOverride !== null ? countOverride : this.countBuilding(type);
    let scale = def.costScale;
    if (this.activeChallenge === 'ch_inflation') {
      scale = 1 + (scale - 1) * 2.1;
    } else if (this.hasChallengeReward('ch_inflation')) {
      scale = 1 + (scale - 1) * 0.75;
    }
    const discount = Math.pow(0.88, this.ascLvl('asc_cost'));
    return Math.max(1, Math.floor(def.baseCost * Math.pow(scale, count) * discount));
  }

  canPlaceBuilding(x, y, type) {
    if (!this.inBounds(x, y)) return { ok: false, reason: 'Out of bounds' };
    if (!this.isBuildingUnlocked(type)) return { ok: false, reason: 'Locked in Tech Tree' };
    const tile = this.grid[y][x];
    if (tile.building) {
      if (tile.building.type === type) return { ok: true, rotateOnly: true };
      return { ok: false, reason: 'Tile occupied (Right-click to clear)' };
    }
    if (this.activeChallenge === 'ch_minimal' && this.buildingCount >= 24) {
      return { ok: false, reason: 'MICRO-CELL Challenge: Max 24 buildings!' };
    }
    const cost = this.getBuildingCost(type);
    if (this.credits < cost) return { ok: false, reason: `Need ₡${fmt(cost)}` };
    return { ok: true, cost };
  }

  placeBuilding(x, y, type, dir = 0) {
    const check = this.canPlaceBuilding(x, y, type);
    if (!check.ok) return check;
    const tile = this.grid[y][x];
    if (check.rotateOnly) {
      if (BUILDINGS[type].rotatable) {
        tile.building.dir = dir & 3;
      }
      return { ok: true, rotated: true };
    }
    this.credits -= check.cost;
    tile.building = this.createBuildingInstance(type, dir);
    this.stats.buildingsPlaced = (this.stats.buildingsPlaced || 0) + 1;
    this.recalcGridStats();
    this.advanceTutorialIfReady();
    this.spawnParticles(x + 0.5, y + 0.5, '#00f0ff', 7);
    if (typeof SFX !== 'undefined') SFX.play('place');
    return { ok: true };
  }

  removeBuilding(x, y) {
    if (!this.inBounds(x, y)) return false;
    const tile = this.grid[y][x];
    if (!tile.building) return false;
    const type = tile.building.type;
    const count = this.countBuilding(type);
    const refund = this.getBuildingCost(type, Math.max(0, count - 1));
    tile.building = null;
    this.credits += refund;
    this.recalcGridStats();
    this.spawnParticles(x + 0.5, y + 0.5, '#ff2a6d', 6);
    if (typeof SFX !== 'undefined') SFX.play('remove');
    return true;
  }

  rotateBuilding(x, y) {
    if (!this.inBounds(x, y)) return false;
    const b = this.grid[y][x].building;
    if (!b || !BUILDINGS[b.type].rotatable) return false;
    b.dir = (b.dir + 1) & 3;
    if (typeof SFX !== 'undefined') SFX.play('click');
    return true;
  }

  clearAllBuildings() {
    let totalRefund = 0;
    // Remove one by one to compute accurate descending refunds
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        if (this.grid[y][x].building) {
          const type = this.grid[y][x].building.type;
          const c = this.countBuilding(type);
          totalRefund += this.getBuildingCost(type, Math.max(0, c - 1));
          this.grid[y][x].building = null;
        }
      }
    }
    this.credits += totalRefund;
    this.drones = [];
    this.recalcGridStats();
    this.notify(`Factory cleared! Refunded ₡${fmt(totalRefund)}`, 'info');
  }

  manualBoostTile(x, y) {
    if (!this.inBounds(x, y)) return false;
    const b = this.grid[y][x].building;
    if (!b) return false;
    const def = BUILDINGS[b.type];
    if (def.cycleTime) {
      b.progress = Math.min(1.0, b.progress + 0.38);
      b.pulseFlash = 1.0;
      this.overdriveCharge = Math.min(100, this.overdriveCharge + 5);
      this.stats.manualCranks = (this.stats.manualCranks || 0) + 1;
      this.advanceTutorialIfReady();
      this.spawnParticles(x + 0.5, y + 0.5, '#facc15', 5);
      if (typeof SFX !== 'undefined') SFX.play('crank');
      return true;
    }
    if (b.type === 'lab') {
      const gain = Math.max(1, Math.floor(2 * this.getDataMult()));
      this.addData(gain);
      b.pulseFlash = 1.0;
      this.stats.manualCranks = (this.stats.manualCranks || 0) + 1;
      this.advanceTutorialIfReady();
      this.spawnPopup(x + 0.5, y + 0.2, `+${fmt(gain)}Δ`, '#00f0ff');
      this.spawnParticles(x + 0.5, y + 0.5, '#00f0ff', 4);
      if (typeof SFX !== 'undefined') SFX.play('crank');
      return true;
    }
    return false;
  }

  // ---- PROGRESSIVE DISCLOSURE & GUIDED TUTORIAL ----
  getUnlockedTechCount() {
    return Object.entries(this.tech).filter(([k, v]) => k !== 'tech_root' && v > 0).length;
  }

  isTabVisible(tab) {
    if (this.showAllTabs) return true;
    if (tab === 'factory' || tab === 'tech') return true;
    if (tab === 'contracts') {
      return this.stats.totalShipped >= 18 || this.getUnlockedTechCount() >= 1 || this.ascensions > 0;
    }
    if (tab === 'ascension') {
      return this.stats.runCredits >= 25000 || this.ascensions > 0 || this.cores > 0;
    }
    if (tab === 'archive') {
      return this.getUnlockedTechCount() >= 1 || Object.values(this.achievements).filter(Boolean).length >= 2 || this.ascensions > 0;
    }
    return true;
  }

  isThermalsVisible() {
    return this.showAllTabs || this.techLvl('tech_thermal') > 0 || this.netHeat >= 22 || this.netHeat < 0;
  }

  advanceTutorialIfReady() {
    if (this.tutorialStep === 0 && (this.stats.manualCranks || 0) >= 1) {
      this.tutorialStep = 1;
    }
    if (this.tutorialStep === 1 && (this.stats.overdrives || 0) >= 1) {
      this.tutorialStep = 2;
    }
    if (this.tutorialStep === 2 && (this.stats.buildingsPlaced || 0) >= 1) {
      this.tutorialStep = 3;
    }
    if (this.tutorialStep === 3 && this.getUnlockedTechCount() >= 1) {
      this.tutorialStep = 4;
      this.notify('TUTORIAL COMPLETE! Contracts & Stats unlocked — build your cyber-empire!', 'contract');
    }
  }

  // ---- GLOBAL MULTIPLIERS ----
  getAchievementMult() {
    const unlocked = Object.values(this.achievements).filter(Boolean).length;
    return Math.pow(1.06, unlocked);
  }

  getGlobalSpeedMult() {
    let m = 1;
    m *= (1 + 0.35 * this.ascLvl('asc_speed'));
    m *= (1 + 0.20 * this.techLvl('tech_zero_point'));
    if (this.hasChallengeReward('ch_brownout')) m *= 1.35;
    if (this.netHeat <= 0 && this.techLvl('tech_thermal_turbo') > 0) {
      m *= (1 + 0.25 * this.techLvl('tech_thermal_turbo'));
    } else if (this.netHeat > 35) {
      // Slight thermal throttle only at extreme heat
      m *= Math.max(0.65, 1 - (this.netHeat - 35) * 0.005);
    }
    if (this.overdriveActive > 0) {
      m *= this.getOverdriveMult();
    }
    m *= this.powerEff;
    return m;
  }

  getOverdriveMult() {
    return 2.5 + 0.5 * this.techLvl('tech_overdrive') + 1.0 * this.ascLvl('asc_overdrive');
  }

  getOverdriveDuration() {
    return 10 + 3 * this.techLvl('tech_overdrive');
  }

  triggerOverdrive() {
    if (this.overdriveActive > 0 || this.overdriveCharge < 25) return false;
    const ratio = this.overdriveCharge / 100;
    this.overdriveMaxDur = this.getOverdriveDuration() * (0.4 + 0.6 * ratio);
    this.overdriveActive = this.overdriveMaxDur;
    this.overdriveCharge = 0;
    this.stats.overdrives++;
    this.advanceTutorialIfReady();
    this.notify(`OVERDRIVE SURGE ENGAGED (${this.getOverdriveMult().toFixed(1)}× SPEED)!`, 'surge');
    if (typeof SFX !== 'undefined') SFX.play('overdrive');
    return true;
  }

  getBeltSpeed() {
    let s = 1.25;
    s *= (1 + 0.45 * this.techLvl('tech_belt2'));
    if (this.techLvl('tech_belt3') > 0) s *= (1 + 0.85 * this.techLvl('tech_belt3'));
    s *= (1 + 0.35 * this.ascLvl('asc_speed'));
    if (this.hasChallengeReward('ch_nodrone')) s *= 2.0;
    if (this.overdriveActive > 0) s *= Math.min(3.5, 1 + (this.getOverdriveMult() - 1) * 0.6);
    s *= Math.max(0.4, this.powerEff);
    return s;
  }

  getBeltTierVisual() {
    if (this.techLvl('tech_belt3') > 0) return 3;
    if (this.techLvl('tech_belt2') >= 2) return 2;
    if (this.techLvl('tech_belt2') >= 1) return 1;
    return 0;
  }

  getVeinMult() {
    return 2.5 + 0.5 * this.techLvl('tech_vein_boost');
  }

  getCreditMult(itemId, viaBelt = true) {
    let m = 1;
    m *= (1 + 0.25 * this.techLvl('tech_pricing'));
    m *= (1 + 0.50 * this.ascLvl('asc_value'));
    m *= this.getAchievementMult();
    // Corp contract reputation bonus
    m *= (1 + 0.05 * this.stats.runContractsDone + 0.01 * this.stats.contractsDone);
    if (this.hasChallengeReward('ch_minimal')) m *= 2.0;
    if (viaBelt && this.hasChallengeReward('ch_nodrone')) m *= 1.6;
    // Synergy matrix: unique item types exported
    if (this.techLvl('tech_synergy') > 0) {
      const uniqueTypes = Object.keys(this.stats.exportedTypes).length;
      m *= Math.pow(1 + 0.12 * this.techLvl('tech_synergy'), uniqueTypes);
    }
    // Compound interest vault
    if (this.techLvl('tech_interest') > 0 && this.credits > 10) {
      const orders = Math.log10(this.credits);
      m *= (1 + 0.12 * this.techLvl('tech_interest') * orders);
    }
    // Live Market Surge
    if (this.activeSurge && this.activeSurge.itemId === itemId) {
      m *= this.activeSurge.mult;
    }
    return m;
  }

  getDataMult() {
    let m = 1;
    m *= (1 + 0.35 * this.techLvl('tech_lab_boost'));
    m *= (1 + 0.60 * this.ascLvl('asc_data'));
    m *= this.getAchievementMult();
    return m;
  }

  getOfflineEfficiency() {
    return Math.min(1.0, 0.40 + 0.15 * this.techLvl('tech_offline'));
  }

  // ---- POWER, HEAT & BEACON RECALCULATION ----
  recalcGridStats() {
    let used = 0;
    let gen = 120 * this.techLvl('tech_zero_point');
    let heat = 0;
    let count = 0;

    const genMult = (1 + 0.25 * this.techLvl('tech_grid_eff'))
      * (this.activeChallenge === 'ch_brownout' ? 0.5 : 1)
      * (this.hasChallengeReward('ch_brownout') ? 2.0 : 1);
    const drawMult = Math.pow(0.90, this.techLvl('tech_grid_eff'));

    const beacons = [];
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (!b) continue;
        count++;
        b.beaconBonus = 1;
        const def = BUILDINGS[b.type];
        if (def.power < 0) gen += (-def.power) * genMult;
        else used += def.power * drawMult;
        heat += def.heat;
        if (b.type === 'beacon') beacons.push({ x, y });
      }
    }

    // Apply beacon auras (3x3 around each beacon, multiplicative stacking)
    const perBeacon = 1.40 + 0.20 * this.techLvl('tech_beacon_amp') + (this.hasChallengeReward('ch_minimal') ? 0.25 : 0);
    for (const bc of beacons) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = bc.x + dx, ny = bc.y + dy;
          if (this.inBounds(nx, ny) && this.grid[ny][nx].building) {
            this.grid[ny][nx].building.beaconBonus *= perBeacon;
          }
        }
      }
    }

    this.buildingCount = count;
    this.powerGen = Math.round(gen);
    this.powerUsed = Math.round(used);
    this.netHeat = Math.round(heat);
    if (used <= 0 || gen >= used) {
      this.powerEff = 1.0;
    } else {
      this.powerEff = Math.max(0.20, gen / used);
    }

    this.syncDrones();
  }

  syncDrones() {
    const hubs = [];
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (b && b.type === 'drone_hub') hubs.push({ x, y });
      }
    }
    const perHub = 2 + this.techLvl('tech_drone_speed');
    const desired = hubs.length * perHub;
    if (desired === 0) {
      this.drones = [];
      return;
    }
    while (this.drones.length < desired) {
      const hub = hubs[this.drones.length % hubs.length];
      this.drones.push({
        x: hub.x + 0.5,
        y: hub.y + 0.5,
        homeX: hub.x + 0.5,
        homeY: hub.y + 0.5,
        state: 'idle', // idle | to_src | to_dst
        src: null,
        dst: null,
        cargo: null
      });
    }
    if (this.drones.length > desired) {
      this.drones.length = desired;
    }
  }

  // ---- TECH TREE PURCHASE ----
  getTechCost(id) {
    const t = TECH_MAP[id];
    const lvl = this.techLvl(id);
    const scale = t.costScale || 1;
    return {
      credits: Math.floor(t.costCredits * Math.pow(scale, lvl)),
      data: Math.floor(t.costData * Math.pow(scale, lvl))
    };
  }

  isTechReqMet(id) {
    const t = TECH_MAP[id];
    if (!t || !t.req || t.req.length === 0) return true;
    return t.req.every(r => this.techLvl(r) > 0);
  }

  canBuyTech(id) {
    const t = TECH_MAP[id];
    if (!t) return false;
    if (this.techLvl(id) >= t.maxLevel) return false;
    if (!this.isTechReqMet(id)) return false;
    const c = this.getTechCost(id);
    return this.credits >= c.credits && this.data >= c.data;
  }

  buyTech(id) {
    if (!this.canBuyTech(id)) return false;
    const t = TECH_MAP[id];
    const c = this.getTechCost(id);
    this.credits -= c.credits;
    this.data -= c.data;
    this.tech[id] = (this.tech[id] || 0) + 1;

    // Handle grid expansions immediately
    if (id === 'tech_grid1' && this.gridW < 10) this.buildEmptyGrid(10, 7);
    if (id === 'tech_grid2' && this.gridW < 12) this.buildEmptyGrid(12, 8);
    if (id === 'tech_grid3' && this.gridW < 14) this.buildEmptyGrid(14, 10);

    this.recalcGridStats();
    this.advanceTutorialIfReady();
    this.notify(`UNLOCKED: ${t.name}${t.maxLevel > 1 ? ` Lv.${this.tech[id]}` : ''}`, 'tech');
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
    return true;
  }

  // ---- CONTRACTS & MARKET SURGES ----
  getUnlockedItemPool() {
    const pool = ['silicon'];
    if (this.isBuildingUnlocked('miner_fe')) pool.push('alloy');
    if (this.isBuildingUnlocked('smelter')) pool.push('steel');
    if (this.isBuildingUnlocked('wafer_fab')) pool.push('wafer');
    if (this.isBuildingUnlocked('tap_cy')) pool.push('cryo');
    if (this.isBuildingUnlocked('refinery')) pool.push('optic');
    if (this.isBuildingUnlocked('circuit_press')) pool.push('deck');
    if (this.isBuildingUnlocked('bio_loom')) pool.push('neural');
    if (this.isBuildingUnlocked('qcore_fab')) pool.push('qcore');
    if (this.isBuildingUnlocked('singularity_loom')) pool.push('aishard');
    return pool;
  }

  generateContract(slotIdx) {
    const pool = this.getUnlockedItemPool();
    // Pick varied items across slots when multiple items are unlocked
    const idxFromEnd = slotIdx % Math.min(3, pool.length);
    const itemId = pool[Math.max(0, pool.length - 1 - idxFromEnd)];
    const item = ITEMS[itemId];
    const slotTierMult = [0.85, 1.65, 2.8][slotIdx % 3];
    const corp = CORPORATIONS[slotIdx % CORPORATIONS.length];
    const scale = (1 + this.stats.runContractsDone * 0.35) * slotTierMult;
    const baseQty = item.tier === 1 ? 30 : item.tier === 2 ? 20 : item.tier === 3 ? 12 : item.tier === 4 ? 6 : 3;
    const target = Math.max(3, Math.round(baseQty * scale));
    const payoutBonus = [1.6, 2.0, 2.5][slotIdx % 3];
    const rewardCredits = Math.round(item.value * target * payoutBonus * this.getCreditMult(itemId, false));
    const rewardData = Math.round(item.dataValue * target * (1.2 + slotIdx * 0.3) * this.getDataMult());
    return {
      id: `ct_${Date.now()}_${slotIdx}_${Math.random().toString(36).slice(2, 6)}`,
      corpId: corp.id,
      corpName: corp.name,
      corpColor: corp.color,
      itemId,
      target,
      progress: 0,
      rewardCredits,
      rewardData
    };
  }

  generateInitialContracts() {
    this.contracts = [
      this.generateContract(0),
      this.generateContract(1),
      this.generateContract(2)
    ];
  }

  claimContract(idx) {
    const ct = this.contracts[idx];
    if (!ct || ct.progress < ct.target) return false;
    this.addCredits(ct.rewardCredits);
    this.addData(ct.rewardData);
    this.stats.contractsDone++;
    this.stats.runContractsDone++;
    this.notify(`CONTRACT COMPLETE (${ct.corpName}): +₡${fmt(ct.rewardCredits)} & +${fmt(ct.rewardData)}Δ`, 'contract');
    if (typeof SFX !== 'undefined') SFX.play('contract');
    this.contracts[idx] = this.generateContract(idx);
    return true;
  }

  triggerMarketSurge() {
    const pool = this.getUnlockedItemPool();
    const itemId = pool[Math.floor(Math.random() * pool.length)];
    const mult = 2.0 + 0.5 * this.techLvl('tech_surge_boost');
    const dur = 60 + 30 * this.techLvl('tech_surge_boost');
    this.activeSurge = { itemId, mult, remaining: dur, total: dur };
    this.notify(`MARKET SURGE: ${ITEMS[itemId].name} selling for ${mult.toFixed(1)}× for ${dur}s!`, 'surge');
  }

  // ---- ASCENSION & CHALLENGES ----
  getAscensionThreshold() {
    return 150000; // ₡150K run earnings unlocks first Neural Ascension
  }

  getPendingCores() {
    if (this.stats.runCredits < this.getAscensionThreshold()) return 0;
    let raw = Math.pow(this.stats.runCredits / 80000, 0.48);
    raw *= (1 + 0.25 * this.techLvl('tech_ascension_amp'));
    raw *= (1 + 0.40 * this.ascLvl('asc_cores'));
    if (this.hasChallengeReward('ch_inflation')) raw *= 2.0;
    if (this.ascLvl('asc_ach_synergy') > 0) raw *= this.getAchievementMult();
    return Math.max(1, Math.floor(raw));
  }

  getAscUpgradeCost(id) {
    const u = ASCENSION_UPGRADES.find(x => x.id === id);
    const lvl = this.ascLvl(id);
    return Math.floor(u.baseCost * Math.pow(u.costScale, lvl));
  }

  buyAscUpgrade(id) {
    const u = ASCENSION_UPGRADES.find(x => x.id === id);
    if (!u) return false;
    if (this.ascLvl(id) >= u.maxLevel) return false;
    const cost = this.getAscUpgradeCost(id);
    if (this.cores < cost) return false;
    this.cores -= cost;
    this.ascUpgrades[id] = (this.ascUpgrades[id] || 0) + 1;
    this.recalcGridStats();
    this.notify(`ASCENSION MATRIX: ${u.name} Lv.${this.ascUpgrades[id]}`, 'tech');
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
    return true;
  }

  performAscension(nextChallengeId = null) {
    const gained = this.getPendingCores();
    if (gained <= 0 && !nextChallengeId) return false;

    // Check active challenge completion before reset
    if (this.activeChallenge) {
      const ch = CHALLENGES.find(c => c.id === this.activeChallenge);
      if (ch && this.stats.runCredits >= ch.goalCredits) {
        this.completedChallenges[ch.id] = true;
        this.notify(`CHALLENGE COMPLETED: ${ch.name}! Permanent reward active!`, 'contract');
      }
    }

    this.cores += gained;
    this.totalCoresEarned += gained;
    if (gained > 0) this.ascensions++;
    this.activeChallenge = nextChallengeId;

    // Reset run state while keeping meta progression
    const seedLvl = this.ascLvl('asc_capital');
    this.credits = seedLvl > 0 ? Math.floor(500 * Math.pow(4, seedLvl - 1)) : 120;
    this.data = seedLvl > 0 ? Math.floor(50 * Math.pow(3, seedLvl - 1)) : 15;
    this.stats.runCredits = 0;
    this.stats.runData = 0;
    this.stats.runContractsDone = 0;
    this.stats.exportedTypes = {};

    this.tech = { tech_root: 1 };
    if (this.ascLvl('asc_keep_t1') > 0) {
      this.tech.tech_alloy = 1;
      this.tech.tech_smelter = 1;
      this.tech.tech_wafer = 1;
      this.tech.tech_belt2 = 1;
      this.tech.tech_splitter = 1;
    }
    let startW = 8, startH = 6;
    if (this.ascLvl('asc_keep_grid') >= 1) {
      this.tech.tech_grid1 = 1;
      startW = 10; startH = 7;
    }
    if (this.ascLvl('asc_keep_grid') >= 2) {
      this.tech.tech_grid2 = 1;
      startW = 12; startH = 8;
    }
    if (this.ascLvl('asc_drones') > 0 && nextChallengeId !== 'ch_nodrone') {
      this.tech.tech_drones = 1;
    }

    this.grid = [];
    this.drones = [];
    this.activeSurge = null;
    this.overdriveCharge = 60;
    this.overdriveActive = 0;
    this.buildEmptyGrid(startW, startH);
    this.placeStarterFactory();
    this.recalcGridStats();
    this.generateInitialContracts();
    this.saveGame();
    this.notify(
      nextChallengeId
        ? `ENTERED ${CHALLENGES.find(c => c.id === nextChallengeId).name}!`
        : `NEURAL ASCENSION COMPLETE! Earned +${fmt(gained)} Ω Cores!`,
      'surge'
    );
    if (typeof SFX !== 'undefined') SFX.play('overdrive');
    return true;
  }

  // ---- BLUEPRINT SAVE / LOAD ----
  saveBlueprint() {
    const entries = [];
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (b) entries.push({ x, y, type: b.type, dir: b.dir });
      }
    }
    this.blueprint = entries;
    this.notify(`Saved Blueprint (${entries.length} tiles).`, 'info');
    this.saveGame();
  }

  applyBlueprint() {
    if (!this.blueprint || this.blueprint.length === 0) {
      this.notify('No saved Blueprint yet!', 'warn');
      return;
    }
    let placed = 0;
    let skipped = 0;
    for (const e of this.blueprint) {
      if (!this.inBounds(e.x, e.y)) { skipped++; continue; }
      if (this.grid[e.y][e.x].building) continue;
      const res = this.placeBuilding(e.x, e.y, e.type, e.dir);
      if (res.ok) placed++;
      else skipped++;
    }
    this.notify(`Blueprint applied: ${placed} placed${skipped > 0 ? `, ${skipped} skipped (cost/locked)` : ''}.`, 'info');
  }

  // ---- RESOURCE ADDITION & RATES ----
  addCredits(amount) {
    this.credits += amount;
    this.stats.runCredits += amount;
    this.stats.lifetimeCredits += amount;
    this.rateWindowCredits.push({ t: this.simTime, v: amount });
  }

  addData(amount) {
    this.data += amount;
    this.stats.runData += amount;
    this.rateWindowData.push({ t: this.simTime, v: amount });
  }

  // ---- ITEM DELIVERY HANDLERS ----
  deliverToExport(x, y, item, viaBelt = true) {
    const def = ITEMS[item.id];
    const qObj = QUALITIES[item.quality || 0];
    let qMult = qObj.mult;
    if (item.quality === 3 && this.ascLvl('asc_quality') > 0) {
      qMult *= (1 + 0.5 * this.ascLvl('asc_quality'));
    }
    const earn = Math.max(1, Math.round(def.value * qMult * this.getCreditMult(item.id, viaBelt)));
    this.addCredits(earn);
    this.stats.totalShipped++;
    this.stats.exportedTypes[item.id] = true;

    // Update matching contracts
    for (const ct of this.contracts) {
      if (ct.itemId === item.id && ct.progress < ct.target) {
        ct.progress++;
      }
    }

    const tile = this.grid[y][x];
    if (tile.building) tile.building.pulseFlash = 1.0;

    const popupColor = item.quality >= 3 ? '#facc15' : item.quality === 2 ? '#00f0ff' : item.quality === 1 ? '#e2e8f0' : '#05ffa1';
    this.spawnPopup(x + 0.5, y + 0.02, `+₡${fmt(earn)}`, popupColor);
    this.spawnParticles(x + 0.5, y + 0.5, def.color, item.quality > 0 ? 7 : 3);
  }

  deliverToLab(x, y, item) {
    const def = ITEMS[item.id];
    const qObj = QUALITIES[item.quality || 0];
    const earn = Math.max(1, Math.round(def.dataValue * qObj.mult * this.getDataMult()));
    this.addData(earn);
    const tile = this.grid[y][x];
    if (tile.building) tile.building.pulseFlash = 1.0;
    this.spawnPopup(x + 0.5, y + 0.02, `+${fmt(earn)}Δ`, '#00f0ff');
    this.spawnParticles(x + 0.5, y + 0.5, '#00f0ff', 3);
  }

  canTileAcceptItem(tx, ty, item, fromDir) {
    if (!this.inBounds(tx, ty)) return false;
    const b = this.grid[ty][tx].building;
    if (!b) return false;
    if (b.type === 'export' || b.type === 'lab') return true;
    if (b.type === 'splitter') return b.items.length < 4;
    if (b.type === 'belt') {
      const cap = this.techLvl('tech_belt3') > 0 ? 3 : 2;
      if (b.items.length >= cap) return false;
      const minSpacing = 1 / cap;
      return b.items.every(it => it.progress >= minSpacing * 0.78);
    }
    const def = BUILDINGS[b.type];
    if (def.inputs && def.inputs[item.id]) {
      const buf = b.inBuf[item.id] || [];
      return buf.length < 6;
    }
    return false;
  }

  pushItemToTile(tx, ty, item, fromDir) {
    if (!this.canTileAcceptItem(tx, ty, item, fromDir)) return false;
    const b = this.grid[ty][tx].building;
    if (b.type === 'export') {
      this.deliverToExport(tx, ty, item, true);
      return true;
    }
    if (b.type === 'lab') {
      this.deliverToLab(tx, ty, item);
      return true;
    }
    if (b.type === 'belt') {
      b.items.push({ id: item.id, quality: item.quality || 0, progress: 0, fromDir });
      return true;
    }
    if (b.type === 'splitter') {
      b.items.push({ id: item.id, quality: item.quality || 0, progress: 0, fromDir });
      return true;
    }
    // Processor input buffer
    if (!b.inBuf[item.id]) b.inBuf[item.id] = [];
    b.inBuf[item.id].push({ quality: item.quality || 0 });
    return true;
  }

  rollQuality() {
    const baseChance = 0.08 * this.techLvl('tech_quality') + 0.06 * this.ascLvl('asc_quality');
    if (baseChance <= 0 || Math.random() > baseChance) return 0;
    const r = Math.random();
    if (r < 0.08) {
      this.stats.qualityCrafted++;
      this.stats.mythicCrafted++;
      return 3; // Mythic 20x
    }
    if (r < 0.30) {
      this.stats.qualityCrafted++;
      return 2; // Neon 6x
    }
    this.stats.qualityCrafted++;
    return 1; // Chrome 2.5x
  }

  // ---- MAIN SIMULATION STEP (dt in seconds, capped for stability) ----
  step(dt) {
    dt = Math.min(dt, 0.1);
    this.simTime += dt;
    this.stats.playTimeSec += dt;

    // Overdrive timer & recharge
    if (this.overdriveActive > 0) {
      this.overdriveActive = Math.max(0, this.overdriveActive - dt);
    } else {
      const coolBonus = this.netHeat < 0 ? Math.min(4, (-this.netHeat) * 0.15) : 0;
      const ascCharge = 1 + this.ascLvl('asc_overdrive');
      this.overdriveCharge = Math.min(100, this.overdriveCharge + (2.5 + coolBonus) * ascCharge * dt);
      if (this.overdriveCharge >= 100 && this.techLvl('tech_auto_surge') > 0) {
        this.triggerOverdrive();
      }
    }

    // Passive tiny data trickle so player is never soft-locked even if they demolish labs
    const passiveData = (0.35 + 0.25 * this.techLvl('tech_lab_boost')) * this.getDataMult() * dt;
    this.data += passiveData;
    this.stats.runData += passiveData;

    // Market Surge timer
    if (this.activeSurge) {
      this.activeSurge.remaining -= dt;
      if (this.activeSurge.remaining <= 0) this.activeSurge = null;
    } else if (this.techLvl('tech_contracts') > 0) {
      this.surgeTimer += dt;
      if (this.surgeTimer >= 65) {
        this.surgeTimer = 0;
        this.triggerMarketSurge();
      }
    }

    const globalSpeed = this.getGlobalSpeedMult();
    const beltSpeed = this.getBeltSpeed();
    const beltCap = this.techLvl('tech_belt3') > 0 ? 3 : 2;
    const minSpacing = 1 / beltCap;
    const veinMult = this.getVeinMult();
    const extractorTechBonus = 1 + 0.20 * this.techLvl('tech_vein_boost');
    const doubleChance = 0.15 * this.techLvl('tech_double_out');
    const smartPorts = this.techLvl('tech_smart_ports') > 0;

    // 1. Update Extractors & Processors
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const tile = this.grid[y][x];
        const b = tile.building;
        if (!b) continue;
        if (b.pulseFlash > 0) b.pulseFlash = Math.max(0, b.pulseFlash - dt * 3.5);

        const def = BUILDINGS[b.type];
        if (!def.cycleTime) continue;

        // Check inputs if processor
        const reqEntries = Object.entries(def.inputs || {});
        let canCraft = b.outBuf.length < 4;
        if (canCraft && reqEntries.length > 0) {
          for (const [ingId, qty] of reqEntries) {
            if (!b.inBuf[ingId] || b.inBuf[ingId].length < qty) {
              canCraft = false;
              break;
            }
          }
        }

        if (canCraft) {
          let speed = (1 / def.cycleTime) * globalSpeed * b.beaconBonus;
          if (def.veinType) {
            speed *= extractorTechBonus;
            if (tile.vein === def.veinType) speed *= veinMult;
          }
          b.progress += speed * dt;
          if (b.progress >= 1.0) {
            b.progress -= 1.0;
            // Consume ingredients & inherit max input quality as slight boost
            let maxInQ = 0;
            for (const [ingId, qty] of reqEntries) {
              for (let k = 0; k < qty; k++) {
                const usedItem = b.inBuf[ingId].shift();
                if (usedItem && usedItem.quality > maxInQ) maxInQ = usedItem.quality;
              }
            }
            const rolledQ = Math.max(maxInQ, this.rollQuality());
            const outCount = (reqEntries.length > 0 && Math.random() < doubleChance) ? 2 : 1;
            for (let k = 0; k < outCount; k++) {
              if (b.outBuf.length < 4) {
                b.outBuf.push({ id: def.output, quality: rolledQ });
                this.stats.produced[def.output] = (this.stats.produced[def.output] || 0) + 1;
              }
            }
            b.pulseFlash = 0.65;
          }
        }

        // Push from outBuf onto forward tile (or any valid adjacent tile if Smart Ports)
        if (b.outBuf.length > 0) {
          const item = b.outBuf[0];
          const d = DIRS[b.dir];
          if (this.pushItemToTile(x + d.dx, y + d.dy, item, b.dir)) {
            b.outBuf.shift();
          } else if (smartPorts) {
            for (let alt = 1; alt <= 3; alt++) {
              const nd = (b.dir + alt) & 3;
              const dd = DIRS[nd];
              if (this.pushItemToTile(x + dd.dx, y + dd.dy, item, nd)) {
                b.outBuf.shift();
                break;
              }
            }
          }
        }
      }
    }

    // 2. Update Splitters
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (!b || b.type !== 'splitter' || b.items.length === 0) continue;
        const item = b.items[0];
        const cameFromOpposite = (item.fromDir + 2) & 3;
        let pushed = false;
        for (let attempt = 0; attempt < 4; attempt++) {
          const outDir = (b.splitIdx + attempt) & 3;
          if (outDir === cameFromOpposite) continue;
          const d = DIRS[outDir];
          if (this.pushItemToTile(x + d.dx, y + d.dy, item, outDir)) {
            b.items.shift();
            b.splitIdx = (outDir + 1) & 3;
            pushed = true;
            break;
          }
        }
        // Fallback if only reverse side works
        if (!pushed) {
          const d = DIRS[cameFromOpposite];
          if (this.pushItemToTile(x + d.dx, y + d.dy, item, cameFromOpposite)) {
            b.items.shift();
          }
        }
      }
    }

    // 3. Update Conveyor Belts
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (!b || b.type !== 'belt' || b.items.length === 0) continue;
        // Sort front-most first
        b.items.sort((a, c) => c.progress - a.progress);
        const d = DIRS[b.dir];
        for (let i = 0; i < b.items.length; i++) {
          const it = b.items[i];
          const limit = (i === 0) ? 1.0 : Math.max(0, b.items[i - 1].progress - minSpacing);
          it.progress = Math.min(limit, it.progress + beltSpeed * dt);
        }
        // Try transferring front item
        if (b.items[0] && b.items[0].progress >= 0.999) {
          if (this.pushItemToTile(x + d.dx, y + d.dy, b.items[0], b.dir)) {
            b.items.shift();
          }
        }
      }
    }

    // 4. Update Autonomous Drones
    this.updateDrones(dt);

    // 5. Update visual particles & floating popups
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 0.7 * dt;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }

    // 6. Rolling 5-second Credits/s & Data/s rate telemetry
    const cutoff = this.simTime - 5;
    while (this.rateWindowCredits.length && this.rateWindowCredits[0].t < cutoff) this.rateWindowCredits.shift();
    while (this.rateWindowData.length && this.rateWindowData[0].t < cutoff) this.rateWindowData.shift();
    const span = Math.max(1, Math.min(5, this.simTime));
    this.creditsPerSec = this.rateWindowCredits.reduce((s, e) => s + e.v, 0) / span;
    this.dataPerSec = this.rateWindowData.reduce((s, e) => s + e.v, 0) / span + (0.35 + 0.25 * this.techLvl('tech_lab_boost')) * this.getDataMult();

    // 7. Periodic Achievement check & Auto-save
    this.achTimer += dt;
    if (this.achTimer >= 1.2) {
      this.achTimer = 0;
      this.checkAchievements();
    }
    this.saveTimer += dt;
    if (this.saveTimer >= 10) {
      this.saveTimer = 0;
      this.saveGame();
    }
  }

  updateDrones(dt) {
    if (this.drones.length === 0) return;
    const droneSpeed = (3.4 + 1.35 * this.techLvl('tech_drone_speed')) * (1 + 0.25 * this.ascLvl('asc_speed')) * Math.max(0.4, this.powerEff);

    for (const dr of this.drones) {
      if (dr.state === 'idle') {
        const job = this.findDroneJob();
        if (job) {
          dr.src = job.src;
          dr.dst = job.dst;
          dr.state = 'to_src';
        } else {
          // Drift gently back near hub
          const dx = dr.homeX - dr.x, dy = dr.homeY - dr.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.15) {
            dr.x += (dx / dist) * droneSpeed * 0.5 * dt;
            dr.y += (dy / dist) * droneSpeed * 0.5 * dt;
          }
        }
      } else if (dr.state === 'to_src') {
        const tx = dr.src.x + 0.5, ty = dr.src.y + 0.5;
        const dx = tx - dr.x, dy = ty - dr.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= droneSpeed * dt + 0.08) {
          dr.x = tx; dr.y = ty;
          const sb = this.inBounds(dr.src.x, dr.src.y) ? this.grid[dr.src.y][dr.src.x].building : null;
          if (sb && sb.outBuf.length > 0) {
            dr.cargo = sb.outBuf.shift();
            dr.state = 'to_dst';
          } else {
            dr.state = 'idle';
          }
        } else {
          dr.x += (dx / dist) * droneSpeed * dt;
          dr.y += (dy / dist) * droneSpeed * dt;
        }
      } else if (dr.state === 'to_dst') {
        const tx = dr.dst.x + 0.5, ty = dr.dst.y + 0.5;
        const dx = tx - dr.x, dy = ty - dr.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= droneSpeed * dt + 0.08) {
          dr.x = tx; dr.y = ty;
          const db = this.inBounds(dr.dst.x, dr.dst.y) ? this.grid[dr.dst.y][dr.dst.x].building : null;
          if (db && dr.cargo) {
            if (db.type === 'export') {
              this.deliverToExport(dr.dst.x, dr.dst.y, dr.cargo, false);
            } else if (db.type === 'lab') {
              this.deliverToLab(dr.dst.x, dr.dst.y, dr.cargo);
            } else {
              const def = BUILDINGS[db.type];
              if (def.inputs && def.inputs[dr.cargo.id]) {
                if (!db.inBuf[dr.cargo.id]) db.inBuf[dr.cargo.id] = [];
                db.inBuf[dr.cargo.id].push({ quality: dr.cargo.quality || 0 });
              }
            }
          }
          dr.cargo = null;
          dr.state = 'idle';
        } else {
          dr.x += (dx / dist) * droneSpeed * dt;
          dr.y += (dy / dist) * droneSpeed * dt;
        }
      }
    }
  }

  findDroneJob() {
    // Collect sources with items waiting in outBuf
    const sources = [];
    const consumers = [];
    const exports = [];
    const labs = [];

    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (!b) continue;
        if (b.outBuf && b.outBuf.length > 0) sources.push({ x, y, b });
        if (b.type === 'export') exports.push({ x, y });
        else if (b.type === 'lab') labs.push({ x, y });
        else {
          const def = BUILDINGS[b.type];
          if (def.inputs && Object.keys(def.inputs).length > 0) consumers.push({ x, y, b, def });
        }
      }
    }
    if (sources.length === 0) return null;
    // Prioritize fullest output buffers
    sources.sort((a, c) => c.b.outBuf.length - a.b.outBuf.length);

    for (const src of sources) {
      const item = src.b.outBuf[0];
      // 1. Prefer a processor that needs this item
      let bestConsumer = null;
      let lowestBuf = 999;
      for (const c of consumers) {
        if (c.def.inputs[item.id]) {
          const len = (c.b.inBuf[item.id] || []).length;
          if (len < 5 && len < lowestBuf) {
            lowestBuf = len;
            bestConsumer = c;
          }
        }
      }
      if (bestConsumer) return { src: { x: src.x, y: src.y }, dst: { x: bestConsumer.x, y: bestConsumer.y } };

      // 2. Otherwise deliver to export (or occasionally lab)
      if (exports.length > 0 && (labs.length === 0 || Math.random() < 0.78)) {
        const dst = exports[Math.floor(Math.random() * exports.length)];
        return { src: { x: src.x, y: src.y }, dst };
      }
      if (labs.length > 0) {
        const dst = labs[Math.floor(Math.random() * labs.length)];
        return { src: { x: src.x, y: src.y }, dst };
      }
    }
    return null;
  }

  checkAchievements() {
    for (const ach of ACHIEVEMENTS) {
      if (!this.achievements[ach.id] && ach.check(this)) {
        this.achievements[ach.id] = true;
        this.notify(`ACHIEVEMENT: ${ach.name} (+6% Output!)`, 'ach');
        if (typeof SFX !== 'undefined') SFX.play('contract');
      }
    }
  }

  // ---- VISUAL FX HELPERS ----
  spawnParticles(x, y, color, count = 5) {
    if (this.particles.length > 140) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.6;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65
      });
    }
  }

  spawnPopup(x, y, text, color) {
    if (this.popups.length > 36) this.popups.shift();
    this.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  notify(text, kind = 'info') {
    this.toasts.push({ id: Date.now() + Math.random(), text, kind, time: Date.now() });
    if (this.toasts.length > 5) this.toasts.shift();
  }

  // ---- SERIALIZATION / SAVE / LOAD / OFFLINE PROGRESS ----
  serialize() {
    const buildings = [];
    for (let y = 0; y < this.gridH; y++) {
      for (let x = 0; x < this.gridW; x++) {
        const b = this.grid[y][x].building;
        if (b) {
          buildings.push({ x, y, type: b.type, dir: b.dir });
        }
      }
    }
    return {
      v: 1,
      savedAt: Date.now(),
      credits: this.credits,
      data: this.data,
      cores: this.cores,
      totalCoresEarned: this.totalCoresEarned,
      ascensions: this.ascensions,
      activeChallenge: this.activeChallenge,
      completedChallenges: this.completedChallenges,
      tech: this.tech,
      ascUpgrades: this.ascUpgrades,
      achievements: this.achievements,
      stats: this.stats,
      gridW: this.gridW,
      gridH: this.gridH,
      buildings,
      contracts: this.contracts,
      blueprint: this.blueprint,
      tutorialStep: this.tutorialStep,
      showLabels: this.showLabels,
      showAllTabs: this.showAllTabs,
      lastCps: this.creditsPerSec,
      lastDps: this.dataPerSec
    };
  }

  loadData(obj) {
    if (!obj || typeof obj !== 'object') return false;
    try {
      this.credits = Number(obj.credits) || 120;
      this.data = Number(obj.data) || 15;
      this.cores = Number(obj.cores) || 0;
      this.totalCoresEarned = Number(obj.totalCoresEarned) || 0;
      this.ascensions = Number(obj.ascensions) || 0;
      this.activeChallenge = obj.activeChallenge || null;
      this.completedChallenges = obj.completedChallenges || {};
      this.tech = Object.assign({ tech_root: 1 }, obj.tech || {});
      this.ascUpgrades = obj.ascUpgrades || {};
      this.achievements = obj.achievements || {};
      this.stats = Object.assign({
        runCredits: 0, lifetimeCredits: 0, runData: 0, totalShipped: 0,
        produced: {}, exportedTypes: {}, overdrives: 0, qualityCrafted: 0,
        mythicCrafted: 0, contractsDone: 0, runContractsDone: 0, playTimeSec: 0,
        buildingsPlaced: 0, manualCranks: 0
      }, obj.stats || {});
      this.blueprint = obj.blueprint || null;
      if (typeof obj.tutorialStep === 'number') {
        this.tutorialStep = obj.tutorialStep;
      } else {
        this.tutorialStep = (this.getUnlockedTechCount() > 0 || this.ascensions > 0) ? 4 : 0;
      }
      this.showLabels = obj.showLabels !== undefined ? !!obj.showLabels : true;
      this.showAllTabs = !!obj.showAllTabs;

      this.grid = [];
      this.buildEmptyGrid(obj.gridW || 8, obj.gridH || 6);
      if (Array.isArray(obj.buildings)) {
        for (const b of obj.buildings) {
          if (BUILDINGS[b.type]) this.forcePlace(b.x, b.y, b.type, b.dir || 0);
        }
      }
      this.recalcGridStats();

      if (Array.isArray(obj.contracts) && obj.contracts.length === 3) {
        this.contracts = obj.contracts;
      } else {
        this.generateInitialContracts();
      }

      // Compute Offline Progress if away >= 30 seconds
      if (obj.savedAt) {
        const elapsed = Math.min(86400, (Date.now() - obj.savedAt) / 1000);
        if (elapsed >= 30) {
          const eff = this.getOfflineEfficiency();
          const offCredits = Math.floor((obj.lastCps || 0) * elapsed * eff);
          const offData = Math.floor((obj.lastDps || 0) * elapsed * eff);
          if (offCredits > 0 || offData > 0) {
            this.credits += offCredits;
            this.stats.runCredits += offCredits;
            this.stats.lifetimeCredits += offCredits;
            this.data += offData;
            this.stats.runData += offData;
            this.offlineReport = { elapsed, eff, offCredits, offData };
          }
        }
      }
      return true;
    } catch (e) {
      console.error('Failed to load save:', e);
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
      const json = decodeURIComponent(escape(atob(str.trim())));
      const ok = this.loadData(JSON.parse(json));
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
