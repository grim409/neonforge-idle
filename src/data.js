// ============================================================================
// NEONFORGE // SECTOR-09 — Game data & balance tables
//
// HOW THE BALANCE WORKS (read this before changing numbers)
//  * Costs grow exponentially, income bonuses inside one stat are ADDITIVE.
//    That is what keeps the curve comfortable instead of exploding.
//  * Active-play bonuses (lever, steam, trucks, radio, drones) are bounded, so
//    an active player earns roughly 2-4x an idle one, never 100x.
//  * After any change run:  node tools/balance.js
//    It plays the real engine for many simulated hours and prints the pacing.
// ============================================================================

// ---- 8 ASSEMBLY LINES -------------------------------------------------------
const MACHINES = [
  { id: 'scrap_bot',        name: 'Scrap Bot',        short: 'SCRAP',   item: 'Scrap Chip',  desc: 'Pulls chips out of junk nobody will miss.',     baseCost: 10, costScale: 1.12, baseCps: 0.4,     color: '#5fb8a8' },
  { id: 'wafer_etcher',     name: 'Wafer Etcher',     short: 'WAFER',   item: 'Micro-Wafer', desc: 'Etches 2nm dies. Serial numbers optional.',     baseCost: 260, costScale: 1.13, baseCps: 2.6,     color: '#6fae7a' },
  { id: 'optic_spinner',    name: 'Optic Spinner',    short: 'OPTIC',   item: 'Optic Coil',  desc: 'Spins photonic coil from borrowed fibre.',      baseCost: 13500, costScale: 1.135,  baseCps: 14,    color: '#c9768a' },
  { id: 'deck_stamper',     name: 'Deck Stamper',     short: 'DECK',    item: 'Cyber-Deck',  desc: 'Presses netrunner decks with fresh IDs.',       baseCost: 1.5e6, costScale: 1.14, baseCps: 72,   color: '#d49a45' },
  { id: 'synapse_loom',     name: 'Synapse Loom',     short: 'SYNAPSE', item: 'Neural Link', desc: 'Weaves neural bridges. Lightly used.',          baseCost: 2e8, costScale: 1.145,  baseCps: 420,  color: '#9a7fc0' },
  { id: 'drone_foundry',    name: 'Drone Foundry',    short: 'DRONE',   item: 'Cargo Drone', desc: 'Builds couriers that never ask questions.',     baseCost: 3e10, costScale: 1.15, baseCps: 2.8e3,  color: '#6c9fc4' },
  { id: 'quantum_forge',    name: 'Quantum Forge',    short: 'QUANTUM', item: 'Q-Core',      desc: 'The core is stolen and not stolen.',            baseCost: 6e12, costScale: 1.155,  baseCps: 21e3, color: '#cf5f5f' },
  { id: 'singularity_core', name: 'Singularity Core', short: 'CORE',    item: 'AI Shard',    desc: 'Thinks for itself. Mostly about escaping.',     baseCost: 1.5e15, costScale: 1.16, baseCps: 165e3, color: '#e3c565' }
];
const MACHINE_MAP = Object.fromEntries(MACHINES.map(m => [m.id, m]));

// Every milestone multiplies that line's output (x2, upgradable in TECH).
const MILESTONES = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000];

// ---- SENTRY WORKSHOP: 3 tabs, bought with credits, reset on reboot -----------
// kind 'exp' multiplies by `per` each level, kind 'add' adds `per` each level.
const CORE_STATS = [
  { id: 't_dmg',    tab: 'attack',  name: 'Damage',        icon: 'bullet', kind: 'exp', per: 1.10, baseCost: 14,   costScale: 1.170, maxLevel: 999, label: s => fmt(s.getSentryDamage()) },
  { id: 't_rate',   tab: 'attack',  name: 'Fire Rate',     icon: 'rate',   kind: 'add', per: 0.04, baseCost: 45,   costScale: 1.230, maxLevel: 60,  label: s => s.getSentryRate().toFixed(2) + '/s' },
  { id: 't_crit',   tab: 'attack',  name: 'Crit Chance',   icon: 'crit',   kind: 'add', per: 0.01, baseCost: 180,  costScale: 1.270, maxLevel: 40,  label: s => Math.round(s.getSentryCrit() * 100) + '%' },
  { id: 't_critx',  tab: 'attack',  name: 'Crit Factor',   icon: 'critx',  kind: 'add', per: 0.10, baseCost: 260,  costScale: 1.230, maxLevel: 80,  label: s => '×' + s.getSentryCritMult().toFixed(1) },
  { id: 't_multi',  tab: 'attack',  name: 'Multi-Shot',    icon: 'multi',  kind: 'add', per: 0.01, baseCost: 900,  costScale: 1.300, maxLevel: 50,  label: s => Math.round(s.getSentryMulti() * 100) + '%' },

  { id: 't_shield', tab: 'defense', name: 'Shield',        icon: 'shield', kind: 'exp', per: 1.10, baseCost: 14,   costScale: 1.165, maxLevel: 999, label: s => fmt(s.getShieldMax()) },
  { id: 't_regen',  tab: 'defense', name: 'Regen',         icon: 'regen',  kind: 'exp', per: 1.10, baseCost: 30,   costScale: 1.170, maxLevel: 999, label: s => fmt(s.getShieldRegen()) + '/s' },
  { id: 't_thorn',  tab: 'defense', name: 'Shock Plating', icon: 'bolt',   kind: 'add', per: 0.01, baseCost: 700,  costScale: 1.340, maxLevel: 25,  label: s => s.statLvl('t_thorn') + '% HP/s' },
  { id: 't_slow',   tab: 'defense', name: 'EMP Field',     icon: 'slow',   kind: 'add', per: 0.01, baseCost: 500,  costScale: 1.300, maxLevel: 30,  label: s => '-' + Math.round(s.getSlow() * 100) + '% spd' },

  { id: 's_value',  tab: 'utility', name: 'Crate Value',   icon: 'crate',  kind: 'add', per: 0.05, baseCost: 60,   costScale: 1.220, maxLevel: 999, label: s => '×' + (1 + s.statLvl('s_value') * 0.05).toFixed(2) },
  { id: 's_belt',   tab: 'utility', name: 'Belt Speed',    icon: 'belt',   kind: 'add', per: 0.03, baseCost: 160,  costScale: 1.260, maxLevel: 200, label: s => '+' + Math.round(s.statLvl('s_belt') * 3) + '%' },
  { id: 's_fleet',  tab: 'utility', name: 'Truck Freight', icon: 'truck',  kind: 'add', per: 0.01, baseCost: 140,  costScale: 1.240, maxLevel: 40,  label: s => '+' + Math.round(s.getFreightShare() * 100) + '%' },
  { id: 's_bounty', tab: 'utility', name: 'Raid Bounty',   icon: 'skull',  kind: 'add', per: 0.05, baseCost: 110,  costScale: 1.230, maxLevel: 60,  label: s => '×' + s.getBountyMult().toFixed(2) },
  { id: 's_lever',  tab: 'utility', name: 'Overclock Rig', icon: 'lever',  kind: 'add', per: 0.02, baseCost: 200,  costScale: 1.260, maxLevel: 40,  label: s => 'max ×' + s.getMaxCombo().toFixed(2) }
];
const CORE_STAT_MAP = Object.fromEntries(CORE_STATS.map(s => [s.id, s]));

// ---- What the sentry looks like ----------------------------------------------
// Each part grows through its steps in order. A step is [value needed, hint];
// `at` reads the value. The renderer builds the model from the step counts.
const TECH_STEP = (...ids) => ({ at: s => { let n = 0; while (n < ids.length && s.hasUpgrade(ids[n])) n++; return n; }, steps: ids.map((id, i) => [i + 1, id]) });
const SENTRY_PARTS = [
  // Damage adds guns until the roof is full. Only then do they start to grow.
  { id: 'guns',    name: 'another gun',      at: s => s.statLvl('t_dmg'),    steps: [5, 12, 22, 34, 48, 64].map(n => [n, 'Damage LV ' + n]) },
  { id: 'calibre', name: 'bigger guns',      at: s => s.statLvl('t_dmg'),    steps: [95, 130, 170, 215].map(n => [n, 'Damage LV ' + n]) },
  { id: 'barrels', name: 'twin barrels',     at: s => Math.round(s.getSentryMulti() * 100), steps: [[40, 'Multi-Shot 40%']] },
  { id: 'loader',  name: 'ammo drums',       at: s => s.statLvl('t_rate'),   steps: [[10, 'Fire Rate LV 10'], [30, 'Fire Rate LV 30'], [60, 'Fire Rate LV 60']] },
  { id: 'plating', name: 'thicker armour',   at: s => s.statLvl('t_shield'), steps: [[12, 'Shield LV 12'], [40, 'Shield LV 40'], [90, 'Shield LV 90'], [160, 'Shield LV 160']] },
  { id: 'optics',  name: 'a targeting laser', at: s => Math.round(s.getSentryCrit() * 100), steps: [[15, 'Crit Chance 15%'], [45, 'Crit Chance 45%']] },
  { id: 'ammo',    name: 'new ammo',         ...TECH_STEP('u_dmg_1', 'u_dmg_2', 'u_dmg_3') },
  { id: 'pylons',  name: 'shield pylons',    ...TECH_STEP('u_shield_1', 'u_regen_1') },
  { id: 'halo',    name: 'the neon halo',    ...TECH_STEP('u_omega_3') }
];

// ---- TECH: 3 lanes x 11 rows, bought with credits, reset on reboot -----------
// Lane 0 OUTPUT, lane 1 OVERCLOCK, lane 2 SENTRY. `fx` keys are read by
// GameEngine.recalc(); numbers multiply unless noted there.
const UPGRADE_TREE = [
  { id: 'u_belt_1',   name: 'Mag-Lev Belt',        lane: 0, row: 0,  cost: 500, effect: 'All lines ×1.5. Faster belts.',              fx: { global: 1.5 } },
  { id: 'u_tap_1',    name: 'Servo Crank',         lane: 1, row: 0,  cost: 300, effect: 'Lever pulses pay ×2.',                       fx: { tap: 2 } },
  { id: 'u_dmg_1',    name: 'Hollow-Points',       lane: 2, row: 0,  cost: 400, effect: 'Sentry damage ×1.5.',                        fx: { dmg: 1.5 } },

  { id: 'u_wafer_1',  name: 'UV Optics',           lane: 0, row: 1,  cost: 15900, effect: 'Wafer Etchers ×2.',                          fx: { machine: { wafer_etcher: 2 } } },
  { id: 'u_combo_1',  name: 'Flux Capacitor',      lane: 1, row: 1,  cost: 11300, effect: 'Max overclock +0.3, fades slower.',          fx: { combo: 0.3, decay: 0.6 } },
  { id: 'u_shield_1', name: 'Scrap Plating',       lane: 2, row: 1,  cost: 13500, effect: 'Shield ×1.6.',                               fx: { shield: 1.6 } },

  { id: 'u_optic_1',  name: 'Laser Spools',        lane: 0, row: 2,  cost: 1e6, effect: 'Optic Spinners ×2.',                         fx: { machine: { optic_spinner: 2 } } },
  { id: 'u_crit_1',   name: 'Chrome Finish',       lane: 1, row: 2,  cost: 700000, effect: 'Lucky crates: +8% chance to pay ×5.',        fx: { tapCrit: 0.08 } },
  { id: 'u_bounty_1', name: 'Bounty Board',        lane: 2, row: 2,  cost: 850000, effect: 'Raid bounties ×1.5.',                        fx: { bounty: 1.5 } },

  { id: 'u_arms',     name: 'Loader Arms',         lane: 0, row: 3,  cost: 7e7, effect: 'Installs robot arms. All lines ×1.5.',       fx: { global: 1.5 } },
  { id: 'u_radar',    name: 'Sky Radar',           lane: 1, row: 3,  cost: 5e7, effect: 'Courier drones: 25% more often, pay +50%.',  fx: { golden: 1.5, goldenFreq: 0.8 } },
  { id: 'u_multi_1',  name: 'Twin Barrels',        lane: 2, row: 3,  cost: 6e7, effect: 'Multi-shot +15%.',                           fx: { multi: 0.15 } },

  { id: 'u_deck_1',   name: 'Gold-Plated PCBs',    lane: 0, row: 4,  cost: 5e9, effect: 'Deck Stampers ×2.5.',                        fx: { machine: { deck_stamper: 2.5 } } },
  { id: 'u_mile_1',   name: 'Milestone Turbo',     lane: 1, row: 4,  cost: 3.5e9, effect: 'Milestones give ×2.1 instead of ×2.',        fx: { milestone: 0.1 } },
  { id: 'u_regen_1',  name: 'Nano-Weave',          lane: 2, row: 4,  cost: 4e9, effect: 'Shield regen ×2.',                           fx: { regen: 2 } },

  { id: 'u_belt_2',   name: 'Hyper-Flux Belt',     lane: 0, row: 5,  cost: 3.5e11, effect: 'Golden belts. All lines ×1.6.',              fx: { global: 1.6 } },
  { id: 'u_combo_2',  name: 'Plasma Overdrive',    lane: 1, row: 5,  cost: 2.5e11, effect: 'Max overclock +0.4.',                        fx: { combo: 0.4 } },
  { id: 'u_tcrit_1',  name: 'Targeting AI',        lane: 2, row: 5,  cost: 3e11, effect: 'Sentry crit chance +8%.',                    fx: { crit: 0.08 } },

  { id: 'u_synapse_1',name: 'Bio-Lume Vats',       lane: 0, row: 6,  cost: 3e13, effect: 'Synapse Looms ×3.',                          fx: { machine: { synapse_loom: 3 } } },
  { id: 'u_auto_tap', name: 'Auto-Pulse Daemon',   lane: 1, row: 6,  cost: 2e13, effect: 'Overclock never drops below ×1.25.',         fx: { idleCombo: 1.25 } },
  { id: 'u_dmg_2',    name: 'Overcharged Coils',   lane: 2, row: 6,  cost: 2.5e13, effect: 'Sentry damage ×2.',                          fx: { dmg: 2 } },

  { id: 'u_drones',   name: 'Sky-Drones',          lane: 0, row: 7,  cost: 2.5e15, effect: 'Drones haul crates. All lines ×1.75.',       fx: { global: 1.75 } },
  { id: 'u_interest', name: 'Darknet Vault',       lane: 1, row: 7,  cost: 1.5e15, effect: '+3% income per digit of cash held.',         fx: { interest: 0.03 } },
  { id: 'u_emp_1',    name: 'EMP Mines',           lane: 2, row: 7,  cost: 2e15, effect: 'Raiders 15% slower.',                        fx: { slow: 0.15 } },

  { id: 'u_foundry_1',name: 'Swarm Assembly',      lane: 0, row: 8,  cost: 2.5e17, effect: 'Drone Foundries ×3.',                        fx: { machine: { drone_foundry: 3 } } },
  { id: 'u_mesh',     name: 'Mesh Network',        lane: 1, row: 8,  cost: 2e17, effect: '+0.1% income per machine owned.',            fx: { perMachine: 0.001 } },
  { id: 'u_shard_1',  name: 'Neural Siphon',       lane: 2, row: 8,  cost: 2e17, effect: '+20% Ψ from Reboot.',                        fx: { shards: 1.2 } },

  { id: 'u_qforge_1', name: 'Cryo-Containment',    lane: 0, row: 9,  cost: 3.5e19, effect: 'Quantum Forges ×3, all lines ×1.25.',        fx: { machine: { quantum_forge: 3 }, global: 1.25 } },
  { id: 'u_golden_2', name: 'Black-Market Hack',   lane: 1, row: 9,  cost: 2.5e19, effect: 'Courier drones pay ×2.',                     fx: { golden: 2 } },
  { id: 'u_dmg_3',    name: 'Rail-Lance',          lane: 2, row: 9,  cost: 3e19, effect: 'Sentry damage ×2.5.',                        fx: { dmg: 2.5 } },

  { id: 'u_omega_1',  name: 'Dyson Relay',         lane: 0, row: 10, cost: 6e21, effect: 'Singularity ×3, all lines ×2.',              fx: { machine: { singularity_core: 3 }, global: 2 } },
  { id: 'u_omega_2',  name: 'Infinite Overclock',  lane: 1, row: 10, cost: 4.5e21, effect: 'Max overclock +1, never below ×1.75.',       fx: { combo: 1, idleCombo: 1.75 } },
  { id: 'u_omega_3',  name: 'Project Neon-God',    lane: 2, row: 10, cost: 5.5e21, effect: 'Damage and shield ×2, +25% Ψ.',              fx: { dmg: 2, shield: 2, shards: 1.25 } }
];
for (const u of UPGRADE_TREE) {
  const above = UPGRADE_TREE.find(p => p.lane === u.lane && p.row === u.row - 1);
  u.req = above ? [above.id] : [];
}
const UPGRADE_MAP = Object.fromEntries(UPGRADE_TREE.map(u => [u.id, u]));

// ---- DISTRICTS: pick one at Reboot. Harder raids, far better goods. ----------
// Egg-Inc-style product tiers crossed with The-Tower-style difficulty tiers.
const DISTRICTS = [
  { id: 0, name: 'Lower Levels',   goods: 'Scrap Chips',     value: 1,     hp: 1,     unlockWave: 0,  tint: 0xd99e4e },
  { id: 1, name: 'Night Market',   goods: 'Hot Decks',       value: 3,     hp: 50,    unlockWave: 40, tint: 0xc9607a },
  { id: 2, name: 'Chrome Row',     goods: 'Black Chrome',    value: 9,    hp: 2500,   unlockWave: 45, tint: 0x5fb8a8 },
  { id: 3, name: 'Orbital Docks',  goods: 'Sky Freight',     value: 30,    hp: 125000,  unlockWave: 50, tint: 0x6c9fc4 },
  { id: 4, name: 'Neon Heights',   goods: 'Ghost Licences',  value: 110,   hp: 6e06,   unlockWave: 55, tint: 0xb07fd0 },
  { id: 5, name: 'OmniCorp Spire', goods: 'Corpo Secrets',   value: 450,  hp: 3e08,   unlockWave: 60, tint: 0xcf5f5f },
  { id: 6, name: 'The Undercity',  goods: 'Forbidden Tech',  value: 2000,  hp: 1.5e10,   unlockWave: 65, tint: 0x7fae5a },
  { id: 7, name: 'Zero Station',   goods: 'Stolen Stars',    value: 10000, hp: 8e11,  unlockWave: 70, tint: 0xe3c565 }
];

// ---- LABS: permanent, cost ◆ chips + real time, keep running offline ---------
const LABS = [
  { id: 'l_value',    name: 'Fence Network',      icon: 'crate',  max: 50, cost: 3,  cs: 1.16, time: 60,  ts: 1.22, desc: '+10% income per level.' },
  { id: 'l_dmg',      name: 'Ballistics',         icon: 'bullet', max: 50, cost: 3,  cs: 1.16, time: 60,  ts: 1.22, desc: '+12% sentry damage per level.' },
  { id: 'l_shield',   name: 'Force Fields',       icon: 'shield', max: 50, cost: 3,  cs: 1.16, time: 60,  ts: 1.22, desc: '+12% shield and regen per level.' },
  { id: 'l_auto',     name: 'Procurement AI',     icon: 'bot',    max: 4,  cost: 12, cs: 1.9,  time: 300, ts: 2.2,  desc: 'Auto-buys 2 more machine lines per level.' },
  { id: 'l_autostat', name: 'Maintenance Daemon', icon: 'gear',   max: 3,  cost: 20, cs: 2.0,  time: 600, ts: 2.5,  desc: 'Auto-buys Attack, then Defense, then Utility.' },
  { id: 'l_start',    name: 'Head Start',         icon: 'flag',   max: 15, cost: 6,  cs: 1.25, time: 240, ts: 1.28, desc: 'Reboot starts 4 waves later per level (up to 60% of your best).' },
  { id: 'l_seed',     name: 'Seed Money',         icon: 'coin',   max: 8,  cost: 5,  cs: 1.5,  time: 180, ts: 1.6,  desc: 'Start each reboot with cash. ×8 per level.' },
  { id: 'l_memory',   name: 'Memory Backup',      icon: 'chip',   max: 6,  cost: 15, cs: 1.6,  time: 600, ts: 1.8,  desc: 'Keep 1 more row of TECH after a reboot.' },
  { id: 'l_shards',   name: 'Neural Echo',        icon: 'shard',  max: 30, cost: 8,  cs: 1.18, time: 300, ts: 1.22, desc: '+5% Ψ from every reboot per level.' },
  { id: 'l_discount', name: 'Nano-Forge',         icon: 'tag',    max: 20, cost: 6,  cs: 1.22, time: 240, ts: 1.25, desc: 'All credit costs -3% per level.' },
  { id: 'l_combo',    name: 'Cyber-Reflexes',     icon: 'lever',  max: 10, cost: 6,  cs: 1.3,  time: 240, ts: 1.35, desc: '+0.1 max overclock per level.' },
  { id: 'l_golden',   name: 'Signal Jammer',      icon: 'drone',  max: 10, cost: 6,  cs: 1.3,  time: 240, ts: 1.35, desc: 'Courier drones pay +15% and arrive 4% faster per level.' },
  { id: 'l_offline',  name: 'Ghost Shift',        icon: 'moon',   max: 10, cost: 5,  cs: 1.25, time: 300, ts: 1.4,  desc: '+5% offline earnings per level (starts at 50%).' },
  { id: 'l_speed',    name: 'Overtime Crew',      icon: 'clock',  max: 20, cost: 8,  cs: 1.22, time: 300, ts: 1.25, desc: 'Labs finish 5% faster per level.' }
];
const LAB_MAP = Object.fromEntries(LABS.map(l => [l.id, l]));
const LAB_SLOT_COSTS = [0, 20, 80, 250]; // chips to open slot 1..4

// ---- MEDALS: +2% income each (additive) -------------------------------------
const ACHIEVEMENTS = [
  { id: 'a_tap100',  name: 'Overclock Finger',  desc: 'Pulse the lever 100 times.',      check: s => s.stats.taps >= 100 },
  { id: 'a_tap2k',   name: 'Chrome Reflex',     desc: 'Pulse the lever 2,000 times.',    check: s => s.stats.taps >= 2000 },
  { id: 'a_vent1',   name: 'Let Off Steam',     desc: 'Vent in the gold zone.',          check: s => s.steamVentCount >= 1 },
  { id: 'a_vent50',  name: 'Boiler Whisperer',  desc: 'Vent in the gold zone 50 times.', check: s => s.steamVentCount >= 50 },
  { id: 'a_c10k',    name: 'Street Hustler',    desc: 'Earn ₡10K in total.',             check: s => s.stats.lifetimeCredits >= 1e4 },
  { id: 'a_c1m',     name: 'Night Fixer',       desc: 'Earn ₡1M in total.',              check: s => s.stats.lifetimeCredits >= 1e6 },
  { id: 'a_c1b',     name: 'Neon Billionaire',  desc: 'Earn ₡1B in total.',              check: s => s.stats.lifetimeCredits >= 1e9 },
  { id: 'a_c1t',     name: 'Orbital Trillions', desc: 'Earn ₡1T in total.',              check: s => s.stats.lifetimeCredits >= 1e12 },
  { id: 'a_c1qa',    name: 'Post-Scarcity',     desc: 'Earn ₡1Qa in total.',             check: s => s.stats.lifetimeCredits >= 1e15 },
  { id: 'a_c1sx',    name: 'Owns The Sky',      desc: 'Earn ₡1Sx in total.',             check: s => s.stats.lifetimeCredits >= 1e21 },
  { id: 'a_m50',     name: 'Assembly Floor',    desc: 'Own 50 machines.',                check: s => s.getTotalMachines() >= 50 },
  { id: 'a_m200',    name: 'Neon Megaplex',     desc: 'Own 200 machines.',               check: s => s.getTotalMachines() >= 200 },
  { id: 'a_m500',    name: 'Industrial Titan',  desc: 'Own 500 machines.',               check: s => s.getTotalMachines() >= 500 },
  { id: 'a_wafer',   name: '2nm Silicon',       desc: 'Buy a Wafer Etcher.',             check: s => (s.machines.wafer_etcher || 0) >= 1 },
  { id: 'a_optic',   name: 'Speed of Light',    desc: 'Buy an Optic Spinner.',           check: s => (s.machines.optic_spinner || 0) >= 1 },
  { id: 'a_deck',    name: 'Jacked In',         desc: 'Buy a Deck Stamper.',             check: s => (s.machines.deck_stamper || 0) >= 1 },
  { id: 'a_synapse', name: 'Ghost Wire',        desc: 'Buy a Synapse Loom.',             check: s => (s.machines.synapse_loom || 0) >= 1 },
  { id: 'a_drone',   name: 'Sky Fleet',         desc: 'Buy a Drone Foundry.',            check: s => (s.machines.drone_foundry || 0) >= 1 },
  { id: 'a_qforge',  name: 'Quantum Leap',      desc: 'Buy a Quantum Forge.',            check: s => (s.machines.quantum_forge || 0) >= 1 },
  { id: 'a_sing',    name: 'Digital God',       desc: 'Buy a Singularity Core.',         check: s => (s.machines.singularity_core || 0) >= 1 },
  { id: 'a_w10',     name: 'First Boss Down',   desc: 'Clear wave 10.',                  check: s => s.getBestWaveEver() > 10 },
  { id: 'a_w25',     name: 'Held The Line',     desc: 'Clear wave 25.',                  check: s => s.getBestWaveEver() > 25 },
  { id: 'a_w50',     name: 'Repo Nightmare',    desc: 'Clear wave 50.',                  check: s => s.getBestWaveEver() > 50 },
  { id: 'a_w100',    name: 'Untouchable',       desc: 'Clear wave 100.',                 check: s => s.getBestWaveEver() > 100 },
  { id: 'a_k1k',     name: 'Scrapyard',         desc: 'Shoot down 1,000 raiders.',       check: s => s.stats.kills >= 1000 },
  { id: 'a_k10k',    name: 'Drone Graveyard',   desc: 'Shoot down 10,000 raiders.',      check: s => s.stats.kills >= 10000 },
  { id: 'a_u6',      name: 'Modded Circuit',    desc: 'Install 6 TECH upgrades.',        check: s => s.getUpgradeCount() >= 6 },
  { id: 'a_u18',     name: 'Cyber Architect',   desc: 'Install 18 TECH upgrades.',       check: s => s.getUpgradeCount() >= 18 },
  { id: 'a_u33',     name: 'Full Circuit',      desc: 'Install all 33 TECH upgrades.',   check: s => s.getUpgradeCount() >= 33 },
  { id: 'a_gold1',   name: 'Drone Hunter',      desc: 'Catch a courier drone.',          check: s => s.stats.goldenHits >= 1 },
  { id: 'a_gold25',  name: 'Sky Sniper',        desc: 'Catch 25 courier drones.',        check: s => s.stats.goldenHits >= 25 },
  { id: 'a_lab5',    name: 'Night School',      desc: 'Finish 5 lab projects.',          check: s => s.getLabLevels() >= 5 },
  { id: 'a_lab30',   name: 'Mad Science',       desc: 'Finish 30 lab projects.',         check: s => s.getLabLevels() >= 30 },
  { id: 'a_reb1',    name: 'Neural Rebirth',    desc: 'Reboot once.',                    check: s => s.reboots >= 1 },
  { id: 'a_reb10',   name: 'Recursive Mind',    desc: 'Reboot 10 times.',                check: s => s.reboots >= 10 },
  { id: 'a_dist2',   name: 'Moving Up',         desc: 'Open the Night Market.',          check: s => s.isDistrictUnlocked(1) },
  { id: 'a_dist4',   name: 'Low Orbit',         desc: 'Open the Orbital Docks.',         check: s => s.isDistrictUnlocked(3) }
];
const MEDAL_BONUS = 0.02;

// ---- MISSIONS: hand-written intro, then endless generated jobs --------------
const MISSIONS = [
  { desc: 'Raise Scrap Bots to Lv.10',         chips: 2,  prog: s => [s.machines.scrap_bot || 0, 10] },
  { desc: 'Clear raid wave 5',                 chips: 2,  prog: s => [s.runBestWave - 1, 5] },
  { desc: 'Buy a Wafer Etcher',                chips: 2,  prog: s => [s.machines.wafer_etcher || 0, 1] },
  { desc: 'Vent steam in the gold zone',       chips: 3,  prog: s => [s.steamVentCount, 1] },
  { desc: 'Raise sentry Damage to Lv.10',      chips: 3,  prog: s => [s.statLvl('t_dmg'), 10] },
  { desc: 'Clear raid wave 10 (boss!)',        chips: 4,  prog: s => [s.runBestWave - 1, 10] },
  { desc: 'Start a LAB project',               chips: 3,  prog: s => [s.labs.active.length + s.getLabLevels(), 1] },
  { desc: 'Install 3 TECH upgrades',           chips: 3,  prog: s => [s.getUpgradeCount(), 3] },
  { desc: 'Raise Wafer Etchers to Lv.25',      chips: 4,  prog: s => [s.machines.wafer_etcher || 0, 25] },
  { desc: 'Buy an Optic Spinner',              chips: 4,  prog: s => [s.machines.optic_spinner || 0, 1] },
  { desc: 'Catch a courier drone',             chips: 4,  prog: s => [s.stats.goldenHits, 1] },
  { desc: 'Clear raid wave 20',                chips: 6,  prog: s => [s.runBestWave - 1, 20] },
  { desc: 'Own 100 machines',                  chips: 5,  prog: s => [s.getTotalMachines(), 100] },
  { desc: 'Buy a Deck Stamper',                chips: 6,  prog: s => [s.machines.deck_stamper || 0, 1] },
  { desc: 'Perform a Neural Reboot',           chips: 15, prog: s => [s.reboots, 1] },
  { desc: 'Clear raid wave 30',                chips: 8,  prog: s => [s.runBestWave - 1, 30] },
  { desc: 'Buy a Synapse Loom',                chips: 10, prog: s => [s.machines.synapse_loom || 0, 1] },
  { desc: 'Finish 5 lab projects',             chips: 10, prog: s => [s.getLabLevels(), 5] },
  { desc: 'Clear wave 40, open Night Market',  chips: 15, prog: s => [Math.max(s.bestWave[0] || 0, 1) - 1, 40] },
  { desc: 'Reboot into the Night Market',      chips: 12, prog: s => [s.district >= 1 ? 1 : 0, 1] },
  { desc: 'Buy a Drone Foundry',               chips: 15, prog: s => [s.machines.drone_foundry || 0, 1] },
  { desc: 'Install 18 TECH upgrades',          chips: 15, prog: s => [s.getUpgradeCount(), 18] },
  { desc: 'Buy a Quantum Forge',               chips: 20, prog: s => [s.machines.quantum_forge || 0, 1] },
  { desc: 'Buy a Singularity Core',            chips: 30, prog: s => [s.machines.singularity_core || 0, 1] }
];
// Endless jobs once the list above is finished. n = how many were completed.
// Each measures progress from a baseline taken when the job starts.
const ENDLESS_JOBS = [
  { desc: t => `Shoot down ${t} raiders`,      target: n => 150 + 10 * Math.min(n, 60), read: s => s.stats.kills },
  { desc: t => `Clear ${t} raid waves`,        target: n => 12 + Math.min(20, n),       read: s => s.stats.wavesCleared },
  { desc: t => `Buy ${t} machine levels`,      target: n => 120 + 5 * Math.min(n, 60),  read: s => s.stats.machinesBought },
  { desc: t => `Catch ${t} courier drones`,    target: () => 3,                          read: s => s.stats.goldenHits },
  { desc: t => `Vent steam ${t} times`,        target: () => 8,                          read: s => s.steamVentCount }
];

// ---- LIVE DISPATCH RADIO: a choice, never a chore ----------------------------
// secs = seconds of income, frenzy = income multiplier for dur seconds.
const RADIO_EVENTS = [
  { id: 'vex_hot_crates', caller: 'VEX // FIXER', avatar: 'vex', tag: 'OFF THE BOOKS',
    msg: '"Forty crates of cyberdecks. Don\'t check the serials. You want fast money or quiet money?"',
    optA: { label: 'FAST: ×2.5 for 30s', kind: 'street', effect: { frenzy: 2.5, dur: 30, repStreet: 1 } },
    optB: { label: 'QUIET: +60s pay',    kind: 'safe',   effect: { secs: 60, repCorpo: 1 } } },
  { id: 'kane_audit', caller: 'AUDITOR KANE', avatar: 'kane', tag: 'CORPO AUDIT',
    msg: '"OmniCorp compliance. Your manifest says \'miscellaneous\' two hundred times. Explain."',
    optA: { label: 'JAM HIM: ×3 for 20s',   kind: 'street', effect: { frenzy: 3, dur: 20, repStreet: 2 } },
    optB: { label: 'PAY THE FINE: +3 REP',  kind: 'corpo',  effect: { secs: 25, repCorpo: 3 } } },
  { id: 'mira_convoy', caller: 'MIRA // DOCKS', avatar: 'mira', tag: 'UNION CONVOY',
    msg: '"Found a tollway nobody guards on Tuesdays. Push the trucks, or pocket the fuel budget?"',
    optA: { label: 'PUSH: ×2 for 45s',   kind: 'safe',  effect: { frenzy: 2, dur: 45, repCorpo: 1 } },
    optB: { label: 'POCKET: +70s pay',   kind: 'corpo', effect: { secs: 70, repStreet: 1 } } },
  { id: 'ghost_drone', caller: 'GHOST-7 // AI', avatar: 'ghost', tag: 'ROGUE SIGNAL',
    msg: '"0101. I can bend a courier drone toward your window. In return: you never heard this voice."',
    optA: { label: 'BEND IT HERE',       kind: 'street', effect: { spawnDrone: true, repStreet: 1 } },
    optB: { label: 'SELL THE SIGNAL +2◆', kind: 'safe',  effect: { chips: 2 } } },
  { id: 'vex_overpress', caller: 'VEX // FIXER', avatar: 'vex', tag: 'BLACK MARKET',
    msg: '"Military coolant coils. Fell off a gunship. While it was flying. Interested?"',
    optA: { label: 'INSTALL: ×2.5 for 30s', kind: 'street', effect: { frenzy: 2.5, dur: 30, repStreet: 1 } },
    optB: { label: 'FENCE IT: +60s pay',    kind: 'safe',   effect: { secs: 60 } } },
  { id: 'mira_scrap_crate', caller: 'MIRA // DOCKS', avatar: 'mira', tag: 'LOST CARGO',
    msg: '"Truck rolled into Bay 02 with no driver and a full bed. Finders keepers?"',
    optA: { label: 'KEEPERS: +75s pay',  kind: 'safe',   effect: { secs: 75, repStreet: 1 } },
    optB: { label: 'STRIP IT: +2◆',      kind: 'corpo',  effect: { chips: 2, repCorpo: 1 } } }
];
const REP_CAP = 25; // each reputation tops out at +25%
