// ============================================================================
// NEONFORGE // SECTOR-09 — Incremental Cyberpunk Factory Game Data
// Clean, addictive 1-thumb mobile-first incremental + deep branching upgrades
// ============================================================================

const MACHINES = [
  {
    id: 'scrap_bot',
    name: 'Scrap Bot',
    item: 'Scrap Chip',
    desc: 'Salvages raw neon scrap chips onto the main belt.',
    baseCost: 15,
    costScale: 1.15,
    baseCps: 1.5,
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
    costScale: 1.15,
    baseCps: 10,
    color: '#2dd4bf',
    accent: '#ccfbf1',
    unlockAt: 50
  },
  {
    id: 'optic_spinner',
    name: 'Optic Spinner',
    item: 'Optic Coil',
    desc: 'Spins high-bandwidth photonic fiber coils.',
    baseCost: 1100,
    costScale: 1.15,
    baseCps: 65,
    color: '#f472b6',
    accent: '#fbcfe8',
    unlockAt: 500
  },
  {
    id: 'deck_stamper',
    name: 'Deck Stamper',
    item: 'Cyber-Deck',
    desc: 'Presses overclocked netrunner consoles.',
    baseCost: 12000,
    costScale: 1.15,
    baseCps: 420,
    color: '#ffb000',
    accent: '#fef08a',
    unlockAt: 5000
  },
  {
    id: 'synapse_loom',
    name: 'Synapse Loom',
    item: 'Neural Link',
    desc: 'Weaves biocompatible neural bridge implants.',
    baseCost: 145000,
    costScale: 1.15,
    baseCps: 2900,
    color: '#05ffa1',
    accent: '#bbf7d0',
    unlockAt: 65000
  },
  {
    id: 'drone_foundry',
    name: 'Drone Foundry',
    item: 'Cargo Drone',
    desc: 'Assembles autonomous sky-logistics quadcopters.',
    baseCost: 2100000,
    costScale: 1.15,
    baseCps: 22000,
    color: '#38bdf8',
    accent: '#e0f2fe',
    unlockAt: 900000
  },
  {
    id: 'quantum_forge',
    name: 'Quantum Forge',
    item: 'Q-Core',
    desc: 'Entangles sub-zero quantum processor cores.',
    baseCost: 36000000,
    costScale: 1.15,
    baseCps: 185000,
    color: '#ff2a6d',
    accent: '#fda4af',
    unlockAt: 15000000
  },
  {
    id: 'singularity_core',
    name: 'Singularity Core',
    item: 'AI Shard',
    desc: 'Synthesizes self-evolving AI consciousness shards.',
    baseCost: 750000000,
    costScale: 1.15,
    baseCps: 1800000,
    color: '#facc15',
    accent: '#ffffff',
    unlockAt: 250000000
  }
];

const MACHINE_MAP = Object.fromEntries(MACHINES.map(m => [m.id, m]));

// Milestones per machine count — huge satisfying bursts like Egg, Inc. & AdCap!
const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000];

// ============================================================================
// VERTICAL 3-LANE CIRCUIT UPGRADE TREE (Fits phones cleanly — scroll straight down!)
// Lanes: 0 = OUTPUT (Cyan), 1 = OVERCLOCK & TAP (Amber), 2 = SYNERGY & MARKET (Emerald)
// Rows: 0..10 (33 interconnected nodes with real visual & gameplay evolution!)
// ============================================================================
const UPGRADE_TREE = [
  // ---- ROW 0: Starter Tier ----
  {
    id: 'u_belt_1', name: 'Mag-Lev Belt', lane: 0, row: 0, req: [],
    cost: 60, effect: 'All machines +50% output & faster belt.',
    type: 'global_mult', value: 1.5
  },
  {
    id: 'u_tap_1', name: 'Servo Crank', lane: 1, row: 0, req: [],
    cost: 45, effect: 'Tap power 2× and adds +1% of ₡/s per tap.',
    type: 'tap_boost', value: 2.0
  },
  {
    id: 'u_scrap_1', name: 'Tungsten Claws', lane: 2, row: 0, req: [],
    cost: 80, effect: 'Scrap Bots produce 2× Credits.',
    type: 'machine_mult', target: 'scrap_bot', value: 2
  },

  // ---- ROW 1 ----
  {
    id: 'u_wafer_1', name: 'UV Optics', lane: 0, row: 1, req: ['u_belt_1'],
    cost: 420, effect: 'Wafer Etchers produce 2× Credits.',
    type: 'machine_mult', target: 'wafer_etcher', value: 2
  },
  {
    id: 'u_combo_1', name: 'Overclock Capacitor', lane: 1, row: 1, req: ['u_tap_1'],
    cost: 350, effect: 'Max Hold/Tap Combo rises to 4.0× & decays slower!',
    type: 'max_combo', value: 4.0
  },
  {
    id: 'u_syn_1', name: 'Scrap Recycling', lane: 2, row: 1, req: ['u_scrap_1'],
    cost: 550, effect: 'Every Wafer Etcher boosts Scrap Bots by +8%.',
    type: 'synergy', src: 'wafer_etcher', dst: 'scrap_bot', pct: 0.08
  },

  // ---- ROW 2 ----
  {
    id: 'u_optic_1', name: 'Laser Spools', lane: 0, row: 2, req: ['u_wafer_1'],
    cost: 2800, effect: 'Optic Spinners produce 2.5× Credits.',
    type: 'machine_mult', target: 'optic_spinner', value: 2.5
  },
  {
    id: 'u_crit_1', name: 'Chrome Finisher', lane: 1, row: 2, req: ['u_combo_1'],
    cost: 2200, effect: '12% chance for Chrome items worth 5× value!',
    type: 'crit_chance', value: 0.12
  },
  {
    id: 'u_mile_1', name: 'Milestone Turbo', lane: 2, row: 2, req: ['u_syn_1'],
    cost: 3400, effect: 'All machine 10/25/50/100 milestones boost 2.5× instead of 2×!',
    type: 'milestone_mult', value: 2.5
  },

  // ---- ROW 3 ----
  {
    id: 'u_arms', name: 'Robotic Loader Arms', lane: 0, row: 3, req: ['u_optic_1'],
    cost: 18000, effect: 'Installs animated Robot Arms! Global output 2×.',
    type: 'global_mult', value: 2.0, visual: 'arms'
  },
  {
    id: 'u_drone_luck', name: 'Sky-Radar Scanner', lane: 1, row: 3, req: ['u_crit_1'],
    cost: 14000, effect: 'Golden Glitch Drones appear 40% more often & give 2× rewards!',
    type: 'golden_boost', value: 2.0
  },
  {
    id: 'u_deck_1', name: 'Gold-Plated PCBs', lane: 2, row: 3, req: ['u_mile_1'],
    cost: 24000, effect: 'Deck Stampers produce 2.5× & boost Wafer Etchers +6% each.',
    type: 'machine_and_syn', target: 'deck_stamper', mult: 2.5, dst: 'wafer_etcher', pct: 0.06
  },

  // ---- ROW 4 ----
  {
    id: 'u_belt_2', name: 'Hyper-Flux Conveyor', lane: 0, row: 4, req: ['u_arms'],
    cost: 120000, effect: 'Upgrades belt to neon Hyper-Flux! Global output 2.2×.',
    type: 'global_mult', value: 2.2, visual: 'belt2'
  },
  {
    id: 'u_combo_2', name: 'Plasma Overdrive', lane: 1, row: 4, req: ['u_drone_luck'],
    cost: 95000, effect: 'Max Hold/Tap Combo rises to 6.5× & taps add +3% of ₡/s!',
    type: 'max_combo', value: 6.5
  },
  {
    id: 'u_interest', name: 'Darknet Vault', lane: 2, row: 4, req: ['u_deck_1'],
    cost: 160000, effect: 'Unspent Credits boost all income by +12% per digit (log10).',
    type: 'bank_interest', value: 0.12
  },

  // ---- ROW 5 ----
  {
    id: 'u_synapse_1', name: 'Bioluminescent Vats', lane: 0, row: 5, req: ['u_belt_2'],
    cost: 680000, effect: 'Synapse Looms produce 3× Credits.',
    type: 'machine_mult', target: 'synapse_loom', value: 3.0
  },
  {
    id: 'u_auto_tap', name: 'Auto-Pulse Daemon', lane: 1, row: 5, req: ['u_combo_2'],
    cost: 550000, effect: 'Automatically pulses the factory 4×/sec even while idle!',
    type: 'auto_tap', value: 4
  },
  {
    id: 'u_syn_all', name: 'Factory Mesh Network', lane: 2, row: 5, req: ['u_interest'],
    cost: 850000, effect: 'Every total machine owned grants +0.8% global output!',
    type: 'total_machine_bonus', value: 0.008
  },

  // ---- ROW 6 ----
  {
    id: 'u_sky_drones', name: 'Autonomous Sky-Drones', lane: 0, row: 6, req: ['u_synapse_1'],
    cost: 4500000, effect: 'Deploys flying Drones in your factory! Global output 2.5×.',
    type: 'global_mult', value: 2.5, visual: 'drones'
  },
  {
    id: 'u_crit_2', name: 'Neon Mythic Etching', lane: 1, row: 6, req: ['u_auto_tap'],
    cost: 3800000, effect: '+15% Crit chance & Mythic Crits hit for 20× value!',
    type: 'crit_power', value: 20
  },
  {
    id: 'u_foundry_1', name: 'Swarm Assembly', lane: 2, row: 6, req: ['u_syn_all'],
    cost: 6200000, effect: 'Drone Foundries produce 3× & boost all lower machines +10% each!',
    type: 'drone_synergy', mult: 3.0, pct: 0.10
  },

  // ---- ROW 7 ----
  {
    id: 'u_autobuy_1', name: 'AI Procurement Bot', lane: 0, row: 7, req: ['u_sky_drones'],
    cost: 28000000, effect: 'Unlocks toggleable Auto-Buy for Tier 1–4 machines!',
    type: 'autobuy_t1', value: 1
  },
  {
    id: 'u_combo_3', name: 'Zero-Point Overclock', lane: 1, row: 7, req: ['u_crit_2'],
    cost: 24000000, effect: 'Max Combo rises to 10× & Auto-Pulse keeps combo charged!',
    type: 'max_combo', value: 10.0
  },
  {
    id: 'u_shard_amp1', name: 'Neural Siphon I', lane: 2, row: 7, req: ['u_foundry_1'],
    cost: 35000000, effect: '+40% more Neural Shards (Ψ) earned on Neural Reboot!',
    type: 'shard_mult', value: 1.4
  },

  // ---- ROW 8 ----
  {
    id: 'u_qforge_1', name: 'Cryo-Containment', lane: 0, row: 8, req: ['u_autobuy_1'],
    cost: 180000000, effect: 'Quantum Forges produce 3.5× & global output 2×!',
    type: 'machine_and_global', target: 'quantum_forge', mult: 3.5, gmult: 2.0
  },
  {
    id: 'u_golden_2', name: 'Black-Market Hack', lane: 1, row: 8, req: ['u_combo_3'],
    cost: 160000000, effect: 'Golden Glitch Drones give 3× bigger Frenzy & Cash bursts!',
    type: 'golden_boost', value: 3.0
  },
  {
    id: 'u_mile_2', name: 'Hyper-Milestones', lane: 2, row: 8, req: ['u_shard_amp1'],
    cost: 240000000, effect: 'All machine milestones jump from 2.5× to 3.2×!',
    type: 'milestone_mult', value: 3.2
  },

  // ---- ROW 9 ----
  {
    id: 'u_belt_3', name: 'Quantum Laser Portal', lane: 0, row: 9, req: ['u_qforge_1'],
    cost: 2200000000, effect: 'Upgrades Export Portal to Golden Quantum Beam! Global 3×.',
    type: 'global_mult', value: 3.0, visual: 'portal3'
  },
  {
    id: 'u_autobuy_2', name: 'Full-Grid AI Manager', lane: 1, row: 9, req: ['u_golden_2'],
    cost: 1800000000, effect: 'Auto-Buy now covers ALL 8 machine tiers!',
    type: 'autobuy_t2', value: 1
  },
  {
    id: 'u_singularity_1', name: 'Awakened Shards', lane: 2, row: 9, req: ['u_mile_2'],
    cost: 3500000000, effect: 'Singularity Cores produce 4× & +60% Neural Shards (Ψ)!',
    type: 'singularity_boost', mult: 4.0, smult: 1.6
  },

  // ---- ROW 10: Capstone Megaprojects ----
  {
    id: 'u_omega_1', name: 'Orbital Dyson Relay', lane: 0, row: 10, req: ['u_belt_3'],
    cost: 45000000000, effect: 'Global factory output ×5.0!',
    type: 'global_mult', value: 5.0
  },
  {
    id: 'u_omega_2', name: 'Infinite Overclock', lane: 1, row: 10, req: ['u_autobuy_2'],
    cost: 38000000000, effect: 'Auto-Pulse fires 12×/sec & Max Combo becomes 15×!',
    type: 'omega_tap', value: 15.0
  },
  {
    id: 'u_omega_3', name: 'Project Neon-God', lane: 2, row: 10, req: ['u_singularity_1'],
    cost: 80000000000, effect: 'Doubles Neural Shard (Ψ) gain AND every achievement gives +10%!',
    type: 'shard_mult', value: 2.0
  }
];

const UPGRADE_MAP = Object.fromEntries(UPGRADE_TREE.map(u => [u.id, u]));

// ============================================================================
// NEURAL REBOOT PRESTIGE TREE (Bought with Ψ Neural Shards)
// Note: Unspent Ψ also give +10% passive income each!
// ============================================================================
const REBOOT_UPGRADES = [
  {
    id: 'r_speed', name: 'Chrono-Clock', maxLevel: 10, baseCost: 1, costScale: 2.0,
    desc: 'Permanent +40% global factory output per level.'
  },
  {
    id: 'r_seed', name: 'Syndicate Seed', maxLevel: 6, baseCost: 1, costScale: 2.4,
    desc: 'Start every Reboot with instant Credits (₡250 × 6^(lvl-1)).'
  },
  {
    id: 'r_discount', name: 'Nanoforge Cost Cut', maxLevel: 6, baseCost: 2, costScale: 2.2,
    desc: 'All machine costs reduced by 12% per level.'
  },
  {
    id: 'r_shard_power', name: 'Resonant Shards', maxLevel: 8, baseCost: 2, costScale: 2.3,
    desc: 'Each unspent Ψ Shard gives +10% MORE passive income (base +10% → +90%/Ψ!).'
  },
  {
    id: 'r_offline', name: 'Ghost Daemon (Offline)', maxLevel: 5, baseCost: 2, costScale: 2.0,
    desc: '+10% Offline idle efficiency per level (starts at 50%, up to 100% for 24h).'
  },
  {
    id: 'r_tap', name: 'Cyber-Reflexes', maxLevel: 6, baseCost: 2, costScale: 2.1,
    desc: 'Permanent +100% Tap Power & +1.0× Max Combo cap per level.'
  },
  {
    id: 'r_golden', name: 'Rogue Signal Jammer', maxLevel: 5, baseCost: 3, costScale: 2.2,
    desc: 'Golden Glitch Drones spawn faster & drop 2× bigger rewards per level.'
  },
  {
    id: 'r_keep_auto', name: 'Persistent AI Bots', maxLevel: 1, baseCost: 5, costScale: 1,
    desc: 'Keep Auto-Buy enabled from second 1 of every Neural Reboot!'
  },
  {
    id: 'r_keep_t1', name: 'Memory Backup', maxLevel: 1, baseCost: 6, costScale: 1,
    desc: 'Start every Reboot with Row 0 & Row 1 Upgrades already installed!'
  },
  {
    id: 'r_shard_gain', name: 'Singularity Echo', maxLevel: 8, baseCost: 4, costScale: 2.4,
    desc: '+45% more Ψ Neural Shards earned on every Neural Reboot.'
  },
  {
    id: 'r_crit', name: 'Mythic Calibration', maxLevel: 5, baseCost: 5, costScale: 2.5,
    desc: '+8% permanent Crit Chance & +50% Crit multiplier per level.'
  },
  {
    id: 'r_megaproject', name: 'Sector-09 Overlord', maxLevel: 5, baseCost: 12, costScale: 3.0,
    desc: 'Every Neural Reboot multiplies total output by +50% per level!'
  }
];

// ============================================================================
// 28 ACHIEVEMENTS / MEDALS (Each gives +5% multiplicative income!)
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
  { id: 'a_combo', name: 'Redline', desc: 'Hit a 3.0× Overclock Combo.', check: s => s.stats.maxComboReached >= 3 },
  { id: 'a_reb1', name: 'Neural Rebirth', desc: 'Perform your first Neural Reboot.', check: s => s.reboots >= 1 },
  { id: 'a_reb5', name: 'Recursive Mind', desc: 'Perform 5 Neural Reboots.', check: s => s.reboots >= 5 }
];
