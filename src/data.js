// ============================================================================
// NEONFORGE // SECTOR-09 — Carefully Balanced Incremental Cyberpunk Data
// Tuned for hours of smooth, rewarding progression across 8 tiers, 33 upgrades,
// 25/50/100+ milestones, Golden Glitch Drones, and Neural Reboot prestige.
// ============================================================================

const MACHINES = [
  {
    id: 'scrap_bot',
    name: 'Scrap Bot',
    item: 'Scrap Chip',
    desc: 'Salvages raw neon scrap chips onto the main belt.',
    baseCost: 12,
    costScale: 1.16,
    baseCps: 1.2,
    color: '#00f0ff',
    accent: '#99faff',
    unlockAt: 0
  },
  {
    id: 'wafer_etcher',
    name: 'Wafer Etcher',
    item: 'Micro-Wafer',
    desc: 'UV-laser etches precision 2nm silicon dies.',
    baseCost: 120,
    costScale: 1.17,
    baseCps: 9,
    color: '#2dd4bf',
    accent: '#ccfbf1',
    unlockAt: 45
  },
  {
    id: 'optic_spinner',
    name: 'Optic Spinner',
    item: 'Optic Coil',
    desc: 'Spins high-bandwidth photonic fiber coils.',
    baseCost: 1600,
    costScale: 1.18,
    baseCps: 68,
    color: '#f472b6',
    accent: '#fbcfe8',
    unlockAt: 550
  },
  {
    id: 'deck_stamper',
    name: 'Deck Stamper',
    item: 'Cyber-Deck',
    desc: 'Presses overclocked netrunner consoles.',
    baseCost: 24000,
    costScale: 1.18,
    baseCps: 520,
    color: '#ffb000',
    accent: '#fef08a',
    unlockAt: 8500
  },
  {
    id: 'synapse_loom',
    name: 'Synapse Loom',
    item: 'Neural Link',
    desc: 'Weaves biocompatible neural bridge implants.',
    baseCost: 420000,
    costScale: 1.19,
    baseCps: 4500,
    color: '#05ffa1',
    accent: '#bbf7d0',
    unlockAt: 140000
  },
  {
    id: 'drone_foundry',
    name: 'Drone Foundry',
    item: 'Cargo Drone',
    desc: 'Assembles autonomous sky-logistics quadcopters.',
    baseCost: 9500000,
    costScale: 1.20,
    baseCps: 46000,
    color: '#38bdf8',
    accent: '#e0f2fe',
    unlockAt: 3000000
  },
  {
    id: 'quantum_forge',
    name: 'Quantum Forge',
    item: 'Q-Core',
    desc: 'Entangles sub-zero quantum processor cores.',
    baseCost: 280000000,
    costScale: 1.20,
    baseCps: 540000,
    color: '#ff2a6d',
    accent: '#fda4af',
    unlockAt: 85000000
  },
  {
    id: 'singularity_core',
    name: 'Singularity Core',
    item: 'AI Shard',
    desc: 'Synthesizes self-evolving AI consciousness shards.',
    baseCost: 12000000000,
    costScale: 1.21,
    baseCps: 7800000,
    color: '#facc15',
    accent: '#ffffff',
    unlockAt: 3200000000
  }
];

const MACHINE_MAP = Object.fromEntries(MACHINES.map(m => [m.id, m]));

// Early & deep milestones — feel immediate 2× bursts at Lv.5 and Lv.10, then 25/50/100+!
const MILESTONES = [5, 10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000];

// ============================================================================
// 6 REPEATABLE CORE WORKSHOP STATS (The Tower / Egg, Inc. constant upgrade loop!)
// ============================================================================
const CORE_STATS = [
  {
    id: 's_value', name: 'Crate Value', short: 'CRATE VAL', icon: '📦',
    desc: '+25% Credit value on every crate & machine output.',
    baseCost: 10, costScale: 1.34, maxLevel: 100, color: '#d4a14c',
    effectLabel: lvl => `×${(1 + lvl * 0.25).toFixed(2)}`
  },
  {
    id: 's_belt', name: 'Belt Overdrive', short: 'BELT SPD', icon: '⏩',
    desc: '+15% conveyor speed & factory throughput per level.',
    baseCost: 20, costScale: 1.38, maxLevel: 60, color: '#67b896',
    effectLabel: lvl => `+${lvl * 15}%`
  },
  {
    id: 's_fleet', name: 'Truck Fleet', short: 'TRUCK PAY', icon: '🚚',
    desc: '+30% Truck Dock dispatch payout & +10% global freight pay.',
    baseCost: 32, costScale: 1.42, maxLevel: 60, color: '#38bdf8',
    effectLabel: lvl => `+${lvl * 30}%`
  },
  {
    id: 's_lever', name: 'Overclock Rig', short: 'LEVER PWR', icon: '🔥',
    desc: '+35% Lever pulse power & +0.15× Max Combo cap.',
    baseCost: 25, costScale: 1.44, maxLevel: 40, color: '#f97316',
    effectLabel: lvl => `+${(lvl * 0.15).toFixed(2)}×`
  },
  {
    id: 's_boiler', name: 'Boiler Turbine', short: 'STEAM VENT', icon: '💨',
    desc: '+25% Steam-Vent Surge payout & faster PSI charge.',
    baseCost: 55, costScale: 1.48, maxLevel: 35, color: '#facc15',
    effectLabel: lvl => `+${lvl * 25}%`
  },
  {
    id: 's_crit', name: 'Crit Matrix', short: 'CRIT MOD', icon: '⚡',
    desc: '+2% Crit chance & +0.35× Crit multiplier per level.',
    baseCost: 75, costScale: 1.52, maxLevel: 30, color: '#f472b6',
    effectLabel: lvl => `+${lvl * 2}%`
  }
];
const CORE_STAT_MAP = Object.fromEntries(CORE_STATS.map(s => [s.id, s]));

// ============================================================================
// VERTICAL 3-LANE CIRCUIT UPGRADE TREE (33 Balanced Nodes across 11 Rows)
// Lanes: 0 = OUTPUT (Cyan), 1 = OVERCLOCK & TAP (Amber), 2 = SYNERGY (Emerald)
// ============================================================================
const UPGRADE_TREE = [
  // ---- ROW 0: First 60–90 Seconds! ----
  {
    id: 'u_belt_1', name: 'Mag-Lev Belt', lane: 0, row: 0, req: [],
    cost: 65, effect: 'All machines +30% output & faster belt.',
    type: 'global_mult', value: 1.30
  },
  {
    id: 'u_tap_1', name: 'Servo Crank', lane: 1, row: 0, req: [],
    cost: 45, effect: 'Base tap 2× and taps add +0.8% of ₡/s.',
    type: 'tap_boost', value: 2.0
  },
  {
    id: 'u_scrap_1', name: 'Tungsten Claws', lane: 2, row: 0, req: [],
    cost: 95, effect: 'Scrap Bots produce 2× Credits.',
    type: 'machine_mult', target: 'scrap_bot', value: 2
  },

  // ---- ROW 1: First Expansion (2–4 mins) ----
  {
    id: 'u_wafer_1', name: 'UV Optics', lane: 0, row: 1, req: ['u_belt_1'],
    cost: 650, effect: 'Wafer Etchers produce 2× Credits.',
    type: 'machine_mult', target: 'wafer_etcher', value: 2
  },
  {
    id: 'u_combo_1', name: 'Overclock Capacitor', lane: 1, row: 1, req: ['u_tap_1'],
    cost: 480, effect: 'Max Hold/Tap Combo rises to 2.5× & decays slower.',
    type: 'max_combo', value: 2.5
  },
  {
    id: 'u_syn_1', name: 'Scrap Recycling', lane: 2, row: 1, req: ['u_scrap_1'],
    cost: 900, effect: 'Every Wafer Etcher boosts Scrap Bots by +5%.',
    type: 'synergy', src: 'wafer_etcher', dst: 'scrap_bot', pct: 0.05
  },

  // ---- ROW 2: Optics & Chrome (4–8 mins) ----
  {
    id: 'u_optic_1', name: 'Laser Spools', lane: 0, row: 2, req: ['u_wafer_1'],
    cost: 6500, effect: 'Optic Spinners produce 2× Credits.',
    type: 'machine_mult', target: 'optic_spinner', value: 2.0
  },
  {
    id: 'u_crit_1', name: 'Chrome Finisher', lane: 1, row: 2, req: ['u_combo_1'],
    cost: 4800, effect: '+8% Crit chance on taps (Chrome crits hit 4×!).',
    type: 'crit_chance', value: 0.08
  },
  {
    id: 'u_mile_1', name: 'Milestone Turbo', lane: 2, row: 2, req: ['u_syn_1'],
    cost: 8500, effect: 'All milestones boost 2.25× instead of 2×.',
    type: 'milestone_mult', value: 2.25
  },

  // ---- ROW 3: Cyber-Decks & Robot Arms (8–14 mins) ----
  {
    id: 'u_arms', name: 'Robotic Loader Arms', lane: 0, row: 3, req: ['u_optic_1'],
    cost: 65000, effect: 'Installs animated Robot Arms! Global output +40%.',
    type: 'global_mult', value: 1.40, visual: 'arms'
  },
  {
    id: 'u_drone_luck', name: 'Sky-Radar Scanner', lane: 1, row: 3, req: ['u_crit_1'],
    cost: 48000, effect: 'Golden Glitch Drones spawn 30% faster & pay +50% more.',
    type: 'golden_boost', value: 1.5
  },
  {
    id: 'u_deck_1', name: 'Gold-Plated PCBs', lane: 2, row: 3, req: ['u_mile_1'],
    cost: 92000, effect: 'Deck Stampers 2× & boost Wafer Etchers +4% each.',
    type: 'machine_and_syn', target: 'deck_stamper', mult: 2.0, dst: 'wafer_etcher', pct: 0.04
  },

  // ---- ROW 4: Pre-Reboot Midgame ----
  {
    id: 'u_belt_2', name: 'Hyper-Flux Conveyor', lane: 0, row: 4, req: ['u_arms'],
    cost: 750000, effect: 'Upgrades belt to golden Hyper-Flux! Global +50%.',
    type: 'global_mult', value: 1.50, visual: 'belt2'
  },
  {
    id: 'u_combo_2', name: 'Plasma Overdrive', lane: 1, row: 4, req: ['u_drone_luck'],
    cost: 550000, effect: 'Max Combo rises to 3.5× & taps add +1.5% of ₡/s.',
    type: 'max_combo', value: 3.5
  },
  {
    id: 'u_interest', name: 'Darknet Vault', lane: 2, row: 4, req: ['u_deck_1'],
    cost: 980000, effect: 'Unspent Credits boost income +4% per digit (log10).',
    type: 'bank_interest', value: 0.04
  },

  // ---- ROW 5: Neural Loom Era ----
  {
    id: 'u_synapse_1', name: 'Bioluminescent Vats', lane: 0, row: 5, req: ['u_belt_2'],
    cost: 45000000, effect: 'Synapse Looms produce 2.5× Credits.',
    type: 'machine_mult', target: 'synapse_loom', value: 2.5
  },
  {
    id: 'u_auto_tap', name: 'Auto-Pulse Daemon', lane: 1, row: 5, req: ['u_combo_2'],
    cost: 35000000, effect: 'Automatically pulses the factory 2×/sec while idle.',
    type: 'auto_tap', value: 2
  },
  {
    id: 'u_syn_all', name: 'Factory Mesh Network', lane: 2, row: 5, req: ['u_interest'],
    cost: 58000000, effect: 'Every total machine owned grants +0.3% global output.',
    type: 'total_machine_bonus', value: 0.003
  },

  // ---- ROW 6: Drone Era ----
  {
    id: 'u_sky_drones', name: 'Autonomous Sky-Drones', lane: 0, row: 6, req: ['u_synapse_1'],
    cost: 750000000, effect: 'Deploys flying Drones in your bay! Global +60%.',
    type: 'global_mult', value: 1.60, visual: 'drones'
  },
  {
    id: 'u_crit_2', name: 'Neon Mythic Etching', lane: 1, row: 6, req: ['u_auto_tap'],
    cost: 600000000, effect: '+10% Crit chance & Mythic Crits hit for 8× value!',
    type: 'crit_power', value: 8
  },
  {
    id: 'u_foundry_1', name: 'Swarm Assembly', lane: 2, row: 6, req: ['u_syn_all'],
    cost: 1100000000, effect: 'Drone Foundries 2.5× & boost lower lines +4% each.',
    type: 'drone_synergy', mult: 2.5, pct: 0.04
  },

  // ---- ROW 7: Automation & Shards ----
  {
    id: 'u_autobuy_1', name: 'AI Procurement Bot', lane: 0, row: 7, req: ['u_sky_drones'],
    cost: 15000000000, effect: 'Unlocks toggleable Auto-Buy for Tier 1–4 machines.',
    type: 'autobuy_t1', value: 1
  },
  {
    id: 'u_combo_3', name: 'Zero-Point Overclock', lane: 1, row: 7, req: ['u_crit_2'],
    cost: 12000000000, effect: 'Max Combo rises to 5.0× & Auto-Pulse sustains combo.',
    type: 'max_combo', value: 5.0
  },
  {
    id: 'u_shard_amp1', name: 'Neural Siphon I', lane: 2, row: 7, req: ['u_foundry_1'],
    cost: 22000000000, effect: '+30% more Ψ Neural Shards earned on Neural Reboot.',
    type: 'shard_mult', value: 1.3
  },

  // ---- ROW 8: Quantum Era ----
  {
    id: 'u_qforge_1', name: 'Cryo-Containment', lane: 0, row: 8, req: ['u_autobuy_1'],
    cost: 320000000000, effect: 'Quantum Forges 2.5× & global output +50%.',
    type: 'machine_and_global', target: 'quantum_forge', mult: 2.5, gmult: 1.5
  },
  {
    id: 'u_golden_2', name: 'Black-Market Hack', lane: 1, row: 8, req: ['u_combo_3'],
    cost: 260000000000, effect: 'Golden Glitch Drones give +75% stronger bursts!',
    type: 'golden_boost', value: 1.75
  },
  {
    id: 'u_mile_2', name: 'Hyper-Milestones', lane: 2, row: 8, req: ['u_shard_amp1'],
    cost: 480000000000, effect: 'All machine milestones jump from 2.25× to 2.5×.',
    type: 'milestone_mult', value: 2.5
  },

  // ---- ROW 9: Singularity Era ----
  {
    id: 'u_belt_3', name: 'Quantum Laser Portal', lane: 0, row: 9, req: ['u_qforge_1'],
    cost: 9000000000000, effect: 'Upgrades Export Portal to Golden Beam! Global 2×.',
    type: 'global_mult', value: 2.0, visual: 'portal3'
  },
  {
    id: 'u_autobuy_2', name: 'Full-Grid AI Manager', lane: 1, row: 9, req: ['u_golden_2'],
    cost: 7500000000000, effect: 'Auto-Buy now covers ALL 8 machine tiers.',
    type: 'autobuy_t2', value: 1
  },
  {
    id: 'u_singularity_1', name: 'Awakened Shards', lane: 2, row: 9, req: ['u_mile_2'],
    cost: 15000000000000, effect: 'Singularity Cores 3× & +40% Ψ Neural Shards.',
    type: 'singularity_boost', mult: 3.0, smult: 1.4
  },

  // ---- ROW 10: Endgame Megaprojects ----
  {
    id: 'u_omega_1', name: 'Orbital Dyson Relay', lane: 0, row: 10, req: ['u_belt_3'],
    cost: 300000000000000, effect: 'Global factory output ×3.0!',
    type: 'global_mult', value: 3.0
  },
  {
    id: 'u_omega_2', name: 'Infinite Overclock', lane: 1, row: 10, req: ['u_autobuy_2'],
    cost: 240000000000000, effect: 'Auto-Pulse fires 5×/sec & Max Combo becomes 7.5×.',
    type: 'omega_tap', value: 7.5
  },
  {
    id: 'u_omega_3', name: 'Project Neon-God', lane: 2, row: 10, req: ['u_singularity_1'],
    cost: 500000000000000, effect: '+50% Ψ Neural Shards & Medals boost +5% each!',
    type: 'shard_mult', value: 1.5
  }
];

const UPGRADE_MAP = Object.fromEntries(UPGRADE_TREE.map(u => [u.id, u]));

// ============================================================================
// NEURAL REBOOT PRESTIGE TREE (Bought with Ψ Neural Shards)
// Unspent Ψ also give +10% passive income each!
// ============================================================================
const REBOOT_UPGRADES = [
  {
    id: 'r_speed', name: 'Chrono-Clock', maxLevel: 10, baseCost: 1, costScale: 2.2,
    desc: 'Permanent +25% global factory output per level.'
  },
  {
    id: 'r_seed', name: 'Syndicate Seed', maxLevel: 6, baseCost: 1, costScale: 2.5,
    desc: 'Start every Reboot with instant Credits (₡250 × 5^(lvl-1)).'
  },
  {
    id: 'r_discount', name: 'Nanoforge Cost Cut', maxLevel: 6, baseCost: 2, costScale: 2.4,
    desc: 'All machine costs reduced by 8% per level.'
  },
  {
    id: 'r_shard_power', name: 'Resonant Shards', maxLevel: 8, baseCost: 2, costScale: 2.5,
    desc: 'Each unspent Ψ Shard gives +5% MORE passive income (base +10%).'
  },
  {
    id: 'r_offline', name: 'Ghost Daemon (Offline)', maxLevel: 5, baseCost: 2, costScale: 2.2,
    desc: '+10% Offline idle efficiency per level (starts at 50%, up to 100%).'
  },
  {
    id: 'r_tap', name: 'Cyber-Reflexes', maxLevel: 6, baseCost: 2, costScale: 2.2,
    desc: 'Permanent +50% Tap Power & +0.5× Max Combo cap per level.'
  },
  {
    id: 'r_golden', name: 'Rogue Signal Jammer', maxLevel: 5, baseCost: 3, costScale: 2.4,
    desc: 'Golden Glitch Drones spawn faster & pay +35% more per level.'
  },
  {
    id: 'r_keep_auto', name: 'Persistent AI Bots', maxLevel: 1, baseCost: 6, costScale: 1,
    desc: 'Keep Auto-Buy enabled from second 1 of every Neural Reboot.'
  },
  {
    id: 'r_keep_t1', name: 'Memory Backup', maxLevel: 1, baseCost: 8, costScale: 1,
    desc: 'Start every Reboot with Row 0 & Row 1 Upgrades already installed.'
  },
  {
    id: 'r_shard_gain', name: 'Singularity Echo', maxLevel: 8, baseCost: 4, costScale: 2.5,
    desc: '+25% more Ψ Neural Shards earned on every Neural Reboot.'
  },
  {
    id: 'r_crit', name: 'Mythic Calibration', maxLevel: 5, baseCost: 5, costScale: 2.6,
    desc: '+5% permanent Crit Chance & +25% Crit multiplier per level.'
  },
  {
    id: 'r_megaproject', name: 'Sector-09 Overlord', maxLevel: 5, baseCost: 12, costScale: 3.0,
    desc: 'Each completed Neural Reboot grants +15% global output per level.'
  }
];

// ============================================================================
// 28 ACHIEVEMENTS / MEDALS (Each gives +3% multiplicative income!)
// ============================================================================
const ACHIEVEMENTS = [
  { id: 'a_tap1', name: 'First Spark', desc: 'Tap the factory to produce cash.', check: s => s.stats.taps >= 1 },
  { id: 'a_tap100', name: 'Overclock Finger', desc: 'Tap the factory 100 times.', check: s => s.stats.taps >= 100 },
  { id: 'a_tap1k', name: 'Chrome Reflex', desc: 'Tap the factory 1,000 times.', check: s => s.stats.taps >= 1000 },
  { id: 'a_c1k', name: 'Street Hustler', desc: 'Earn ₡1,000 lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e3 },
  { id: 'a_c100k', name: 'Night Fixer', desc: 'Earn ₡100K lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e5 },
  { id: 'a_c10m', name: 'Corp Executive', desc: 'Earn ₡10M lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e7 },
  { id: 'a_c1b', name: 'Neon Billionaire', desc: 'Earn ₡1B lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e9 },
  { id: 'a_c1t', name: 'Orbital Trillionaire', desc: 'Earn ₡1T lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e12 },
  { id: 'a_c1qa', name: 'Post-Scarcity', desc: 'Earn ₡1Qa lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e15 },
  { id: 'a_m10', name: 'Tiny Workshop', desc: 'Own 10 total machines.', check: s => s.getTotalMachines() >= 10 },
  { id: 'a_m50', name: 'Assembly Floor', desc: 'Own 50 total machines.', check: s => s.getTotalMachines() >= 50 },
  { id: 'a_m150', name: 'Neon Megaplex', desc: 'Own 150 total machines.', check: s => s.getTotalMachines() >= 150 },
  { id: 'a_m400', name: 'Industrial Titan', desc: 'Own 400 total machines.', check: s => s.getTotalMachines() >= 400 },
  { id: 'a_wafer', name: '2nm Silicon', desc: 'Buy your first Wafer Etcher.', check: s => (s.machines.wafer_etcher || 0) >= 1 },
  { id: 'a_optic', name: 'Speed of Light', desc: 'Buy your first Optic Spinner.', check: s => (s.machines.optic_spinner || 0) >= 1 },
  { id: 'a_deck', name: 'Jacked In', desc: 'Buy your first Deck Stamper.', check: s => (s.machines.deck_stamper || 0) >= 1 },
  { id: 'a_synapse', name: 'Ghost Wire', desc: 'Buy your first Synapse Loom.', check: s => (s.machines.synapse_loom || 0) >= 1 },
  { id: 'a_drone', name: 'Sky Fleet', desc: 'Buy your first Drone Foundry.', check: s => (s.machines.drone_foundry || 0) >= 1 },
  { id: 'a_qforge', name: 'Quantum Leap', desc: 'Buy your first Quantum Forge.', check: s => (s.machines.quantum_forge || 0) >= 1 },
  { id: 'a_sing', name: 'Digital God', desc: 'Buy your first Singularity Core.', check: s => (s.machines.singularity_core || 0) >= 1 },
  { id: 'a_u5', name: 'Modded Circuit', desc: 'Install 5 Tree Upgrades.', check: s => s.getUpgradeCount() >= 5 },
  { id: 'a_u15', name: 'Cyber Architect', desc: 'Install 15 Tree Upgrades.', check: s => s.getUpgradeCount() >= 15 },
  { id: 'a_u28', name: 'Full Circuit', desc: 'Install 28 Tree Upgrades.', check: s => s.getUpgradeCount() >= 28 },
  { id: 'a_gold1', name: 'Drone Hunter', desc: 'Intercept 1 Golden Glitch Drone.', check: s => s.stats.goldenHits >= 1 },
  { id: 'a_gold10', name: 'Sky Sniper', desc: 'Intercept 10 Golden Glitch Drones.', check: s => s.stats.goldenHits >= 10 },
  { id: 'a_combo', name: 'Redline', desc: 'Hit a 2.5× Overclock Combo.', check: s => s.stats.maxComboReached >= 2.5 },
  { id: 'a_reb1', name: 'Neural Rebirth', desc: 'Perform your first Neural Reboot.', check: s => s.reboots >= 1 },
  { id: 'a_reb5', name: 'Recursive Mind', desc: 'Perform 5 Neural Reboots.', check: s => s.reboots >= 5 }
];

// ============================================================================
// 15 ESCALATING SECTOR-09 MISSIONS (Egg, Inc.-style bite-sized goals!)
// ============================================================================
const MISSIONS = [
  { id: 'm1', title: 'Warm Up the Line', desc: 'Reach Scrap Bot Lv.10', rewardLabel: '+₡250', reward: { credits: 250 }, prog: s => [s.machines.scrap_bot || 0, 10] },
  { id: 'm2', title: 'UV Lithography', desc: 'Buy your first Wafer Etcher', rewardLabel: '+₡750', reward: { credits: 750 }, prog: s => [s.machines.wafer_etcher || 0, 1] },
  { id: 'm3', title: 'First 2× Milestone', desc: 'Reach Scrap Bot Lv.25', rewardLabel: '+₡4,000', reward: { credits: 4000 }, prog: s => [s.machines.scrap_bot || 0, 25] },
  { id: 'm4', title: 'Modded Circuit', desc: 'Install 4 Tree Upgrades', rewardLabel: '+₡10K', reward: { credits: 10000 }, prog: s => [s.getUpgradeCount(), 4] },
  { id: 'm5', title: 'Sky Sniper', desc: 'Tap & blast 1 Golden Glitch Drone', rewardLabel: '🔥 4× FRENZY!', reward: { frenzy: 4, dur: 20 }, prog: s => [s.stats.goldenHits || 0, 1] },
  { id: 'm6', title: 'Photonic Age', desc: 'Buy your first Optic Spinner', rewardLabel: '+₡25K', reward: { credits: 25000 }, prog: s => [s.machines.optic_spinner || 0, 1] },
  { id: 'm7', title: 'Redline Overclock', desc: 'Hit a 2.5× Overclock Combo', rewardLabel: '+₡75K', reward: { credits: 75000 }, prog: s => [Math.floor((s.stats.maxComboReached || 1) * 10) / 10, 2.5] },
  { id: 'm8', title: 'Netrunner Hardware', desc: 'Buy your first Deck Stamper', rewardLabel: '+₡500K', reward: { credits: 500000 }, prog: s => [s.machines.deck_stamper || 0, 1] },
  { id: 'm9', title: 'Factory Sprawl', desc: 'Own 100 total machines', rewardLabel: '+₡2M', reward: { credits: 2000000 }, prog: s => [s.getTotalMachines(), 100] },
  { id: 'm10', title: 'Deep Circuit', desc: 'Install 12 Tree Upgrades', rewardLabel: '+₡5M', reward: { credits: 5000000 }, prog: s => [s.getUpgradeCount(), 12] },
  { id: 'm11', title: 'Synaptic Loom', desc: 'Buy your first Synapse Loom', rewardLabel: '+₡20M', reward: { credits: 20000000 }, prog: s => [s.machines.synapse_loom || 0, 1] },
  { id: 'm12', title: 'Neural Rebirth', desc: 'Perform your first Neural Reboot', rewardLabel: '+2 Ψ Shards!', reward: { shards: 2 }, prog: s => [s.reboots || 0, 1] },
  { id: 'm13', title: 'Sky Fleet', desc: 'Buy your first Drone Foundry', rewardLabel: '+₡1.2B', reward: { credits: 1200000000 }, prog: s => [s.machines.drone_foundry || 0, 1] },
  { id: 'm14', title: 'Quantum Leap', desc: 'Buy your first Quantum Forge', rewardLabel: '+₡80B', reward: { credits: 80000000000 }, prog: s => [s.machines.quantum_forge || 0, 1] },
  { id: 'm15', title: 'Sector Sovereign', desc: 'Buy your first Singularity Core', rewardLabel: '+25 Ψ Shards!', reward: { shards: 25 }, prog: s => [s.machines.singularity_core || 0, 1] }
];

// ============================================================================
// 10 SECTOR SHIFT CONTRACTS (The Tower / Egg, Inc. escalating shift tiers!)
// Completing each Shift grants a permanent +25% Sector Contract Bonus & payout!
// ============================================================================
const SECTOR_SHIFTS = [
  { id: 1,  name: 'SHIFT 01 // SCRAP SALVAGE',      target: 500,             bonusText: '+25% Sector Pay', cashDrop: 180 },
  { id: 2,  name: 'SHIFT 02 // GREY SILICON',       target: 4500,            bonusText: '+25% Sector Pay', cashDrop: 1400 },
  { id: 3,  name: 'SHIFT 03 // BLACK OPTICS',       target: 40000,           bonusText: '+25% Sector Pay', cashDrop: 12000 },
  { id: 4,  name: 'SHIFT 04 // DECK SYNDICATE',     target: 350000,          bonusText: '+25% Sector Pay', cashDrop: 95000 },
  { id: 5,  name: 'SHIFT 05 // LOWER-LEVEL CARTEL', target: 4000000,         bonusText: '+25% Sector Pay', cashDrop: 900000 },
  { id: 6,  name: 'SHIFT 06 // NEURAL SMUGGLERS',   target: 60000000,        bonusText: '+25% Sector Pay', cashDrop: 12000000 },
  { id: 7,  name: 'SHIFT 07 // ORBITAL FREIGHT',    target: 1000000000,      bonusText: '+25% Sector Pay', cashDrop: 200000000 },
  { id: 8,  name: 'SHIFT 08 // QUANTUM MONOPOLY',   target: 25000000000,     bonusText: '+25% Sector Pay', cashDrop: 4500000000 },
  { id: 9,  name: 'SHIFT 09 // DARKNET SOVEREIGN',  target: 800000000000,    bonusText: '+25% Sector Pay', cashDrop: 140000000000 },
  { id: 10, name: 'SHIFT 10 // SINGULARITY BARON',  target: 35000000000000,  bonusText: '+25% Sector Pay', cashDrop: 6000000000000 }
];

// ============================================================================
// LIVE DISPATCH RADIO CALLS (Probably Stolen style Lower-Levels characters!)
// ============================================================================
const RADIO_EVENTS = [
  {
    id: 'vex_hot_crates',
    caller: 'VEX // FIXER',
    avatar: 'vex',
    tag: 'SHADY CONTRACT',
    msg: '"Psst, Tower-09. Got an off-books rush order for hot cyberdecks. Run a Blackout Shift?"',
    optA: { label: 'SMUGGLE (4× / 22s)', kind: 'street', effect: { frenzy: 4, dur: 22, repStreet: 1 } },
    optB: { label: 'SAFE CUT (+18s PAY)', kind: 'safe',   effect: { secs: 18, repCorpo: 1 } }
  },
  {
    id: 'kane_audit',
    caller: 'AUDITOR KANE',
    avatar: 'kane',
    tag: 'CORPO AUDIT',
    msg: '"OmniCorp compliance check! Log your manifests cleanly, or jam our orbital scanners?"',
    optA: { label: 'LOG CLEAN (+15s PAY)', kind: 'corpo',  effect: { secs: 15, repCorpo: 2 } },
    optB: { label: 'JAM RADAR (5× / 16s)', kind: 'street', effect: { frenzy: 5, dur: 16, repStreet: 2 } }
  },
  {
    id: 'mira_convoy',
    caller: 'MIRA // DOCKS',
    avatar: 'mira',
    tag: 'UNION CONVOY',
    msg: '"Drivers on Docks 1–3 found an express expressway. Push turbo freight or collect fuel rebate?"',
    optA: { label: 'TURBO CONVOY (3.5×/25s)', kind: 'safe',  effect: { frenzy: 3.5, dur: 25, repCorpo: 1 } },
    optB: { label: 'FUEL BONUS (+22s PAY)',   kind: 'corpo', effect: { secs: 22, repStreet: 1 } }
  },
  {
    id: 'ghost_drone',
    caller: 'GHOST-7 // AI',
    avatar: 'ghost',
    tag: 'ROGUE SIGNAL',
    msg: '"0101... Tower-09. Reroute your hangar radar to me and I\'ll lure a Golden Glitch Drone right in."',
    optA: { label: 'LURE GOLDEN DRONE!', kind: 'street', effect: { spawnDrone: true, secs: 8, repStreet: 2 } },
    optB: { label: 'SCRAP SIGNAL (+20s)', kind: 'safe',  effect: { secs: 20, repCorpo: 1 } }
  },
  {
    id: 'vex_overpress',
    caller: 'VEX // FIXER',
    avatar: 'vex',
    tag: 'BLACK MARKET',
    msg: '"Found military-grade coolant coils — probably stolen. Want instant boiler pressure boost?"',
    optA: { label: 'INSTALL (4.5× / 18s)', kind: 'street', effect: { frenzy: 4.5, dur: 18, repStreet: 1 } },
    optB: { label: 'FENCE IT (+25s PAY)',  kind: 'safe',   effect: { secs: 25 } }
  },
  {
    id: 'mira_scrap_crate',
    caller: 'MIRA // DOCKS',
    avatar: 'mira',
    tag: 'LOST CARGO',
    msg: '"Unmarked cargo truck backed into Bay 02 with a full bed of spare parts. Keep or liquidate?"',
    optA: { label: 'LIQUIDATE (+28s PAY)', kind: 'safe',  effect: { secs: 28, repStreet: 1 } },
    optB: { label: 'OVERCLOCK (3× / 30s)', kind: 'corpo', effect: { frenzy: 3, dur: 30, repCorpo: 1 } }
  }
];


