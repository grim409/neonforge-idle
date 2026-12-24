// ============================================================================
// NEONFORGE // SECTOR-09 — Core Game Data, Recipes, Tech Tree, Prestige & Lore
// ============================================================================

const ITEMS = {
  silicon: {
    id: 'silicon', name: 'Raw Silicon', short: 'Si', tier: 1,
    value: 6, dataValue: 2, color: '#00f0ff', accent: '#99faff',
    desc: 'Crystalline semiconductor ore mined from subterranean veins.'
  },
  alloy: {
    id: 'alloy', name: 'Alloy Ore', short: 'Fe', tier: 1,
    value: 8, dataValue: 2, color: '#ff8c42', accent: '#ffd0a8',
    desc: 'Ferrous scrap-metal deposits dense with industrial polymers.'
  },
  cryo: {
    id: 'cryo', name: 'Cryo-Fluid', short: 'Cy', tier: 1,
    value: 14, dataValue: 4, color: '#38bdf8', accent: '#e0f2fe',
    desc: 'Sub-zero dielectric coolant tapped from thermal fissures.'
  },
  steel: {
    id: 'steel', name: 'Synth-Steel', short: 'St', tier: 2,
    value: 32, dataValue: 8, color: '#cbd5e1', accent: '#f8fafc',
    desc: 'Arc-smelted carbon-reinforced structural plating.'
  },
  wafer: {
    id: 'wafer', name: 'Micro-Wafer', short: 'Wf', tier: 2,
    value: 38, dataValue: 11, color: '#2dd4bf', accent: '#ccfbf1',
    desc: 'Photolithographic silicon die etched at 2nm precision.'
  },
  optic: {
    id: 'optic', name: 'Optic Fiber', short: 'Of', tier: 2,
    value: 75, dataValue: 20, color: '#f472b6', accent: '#fbcfe8',
    desc: 'Cryo-spun photonic waveguides for lossless neural routing.'
  },
  deck: {
    id: 'deck', name: 'Cyber-Deck', short: 'Cd', tier: 3,
    value: 260, dataValue: 65, color: '#ffb000', accent: '#fef08a',
    desc: 'High-frequency netrunner console pressed from steel and wafers.'
  },
  neural: {
    id: 'neural', name: 'Neural Link', short: 'Nl', tier: 3,
    value: 440, dataValue: 120, color: '#05ffa1', accent: '#bbf7d0',
    desc: 'Biocompatible synaptic bridge woven from optic fiber and micro-wafers.'
  },
  qcore: {
    id: 'qcore', name: 'Q-Core', short: 'Qc', tier: 4,
    value: 2400, dataValue: 650, color: '#ff2a6d', accent: '#fda4af',
    desc: 'Cryo-stabilized quantum processor core capable of sub-millisecond inference.'
  },
  aishard: {
    id: 'aishard', name: 'AI Shard', short: 'Ai', tier: 5,
    value: 16500, dataValue: 4200, color: '#facc15', accent: '#ffffff',
    desc: 'Self-optimizing synthetic consciousness fragment. Peak Sector-09 output.'
  }
};

const ITEM_ORDER = ['silicon', 'alloy', 'cryo', 'steel', 'wafer', 'optic', 'deck', 'neural', 'qcore', 'aishard'];

const QUALITIES = [
  { id: 'std', name: 'Standard', mult: 1, color: null },
  { id: 'chrome', name: 'Chrome', mult: 2.5, color: '#e2e8f0' },
  { id: 'neon', name: 'Neon', mult: 6.0, color: '#00f0ff' },
  { id: 'mythic', name: 'Mythic', mult: 20.0, color: '#facc15' }
];

// Directions: 0=Right, 1=Down, 2=Left, 3=Up
const DIRS = [
  { dx: 1, dy: 0, name: 'EAST', arrow: '→' },
  { dx: 0, dy: 1, name: 'SOUTH', arrow: '↓' },
  { dx: -1, dy: 0, name: 'WEST', arrow: '←' },
  { dx: 0, dy: -1, name: 'NORTH', arrow: '↑' }
];

const BUILDINGS = {
  belt: {
    id: 'belt', name: 'Conveyor Belt', category: 'logistics', hotkey: '1',
    baseCost: 5, costScale: 1.04, power: 0, heat: 0,
    unlockedBy: null, rotatable: true,
    desc: 'Moves items cleanly between machines. Click & drag to auto-route corners!'
  },
  splitter: {
    id: 'splitter', name: 'Flux Splitter', category: 'logistics', hotkey: '2',
    baseCost: 45, costScale: 1.12, power: 1, heat: 0,
    unlockedBy: 'tech_splitter', rotatable: true,
    desc: 'Accepts items from any side and distributes them evenly across adjacent outputs.'
  },
  export: {
    id: 'export', name: 'Export Uplink', category: 'logistics', hotkey: '3',
    baseCost: 50, costScale: 1.25, power: 2, heat: 1,
    unlockedBy: null, rotatable: false,
    desc: 'Beams delivered items to orbital buyers for Credits (₡). Accepts from all 4 sides.'
  },
  lab: {
    id: 'lab', name: 'Research Lab', category: 'logistics', hotkey: '4',
    baseCost: 85, costScale: 1.24, power: 4, heat: 2,
    unlockedBy: null, rotatable: false,
    desc: 'Analyzes delivered items to generate Research Data (Δ). Higher-tier items yield far more Δ.'
  },
  drone_hub: {
    id: 'drone_hub', name: 'Drone Hub', category: 'logistics', hotkey: '5',
    baseCost: 1400, costScale: 1.32, power: 14, heat: 4,
    unlockedBy: 'tech_drones', rotatable: false,
    desc: 'Deploys autonomous quadcopters to wirelessly ferry items from full outputs to matching inputs or Uplinks.'
  },
  miner_si: {
    id: 'miner_si', name: 'Silicon Miner', category: 'extractors', hotkey: '6',
    baseCost: 25, costScale: 1.16, power: 2, heat: 1,
    cycleTime: 1.8, veinType: 'silicon', output: 'silicon', inputs: {},
    unlockedBy: null, rotatable: true,
    desc: 'Extracts Raw Silicon. Runs 2.5× faster when placed on a glowing Cyan Silicon Vein.'
  },
  miner_fe: {
    id: 'miner_fe', name: 'Scrap Extractor', category: 'extractors', hotkey: '7',
    baseCost: 60, costScale: 1.17, power: 3, heat: 2,
    cycleTime: 2.0, veinType: 'alloy', output: 'alloy', inputs: {},
    unlockedBy: 'tech_alloy', rotatable: true,
    desc: 'Excavates Alloy Ore. Runs 2.5× faster when placed on an Amber Alloy Deposit.'
  },
  tap_cy: {
    id: 'tap_cy', name: 'Cryo Tap', category: 'extractors', hotkey: '8',
    baseCost: 420, costScale: 1.18, power: 6, heat: -2,
    cycleTime: 2.2, veinType: 'cryo', output: 'cryo', inputs: {},
    unlockedBy: 'tech_cryo', rotatable: true,
    desc: 'Pumps Cryo-Fluid (2.5× faster on Ice Fissures) and passively cools the factory grid.'
  },
  smelter: {
    id: 'smelter', name: 'Arc Smelter', category: 'processors', hotkey: 'q',
    baseCost: 140, costScale: 1.18, power: 5, heat: 4,
    cycleTime: 2.2, inputs: { alloy: 1 }, output: 'steel',
    unlockedBy: 'tech_smelter', rotatable: true,
    desc: 'Refines 1 Alloy Ore → 1 Synth-Steel. Accepts input from any adjacent belt.'
  },
  wafer_fab: {
    id: 'wafer_fab', name: 'Wafer Fab', category: 'processors', hotkey: 'w',
    baseCost: 170, costScale: 1.18, power: 6, heat: 3,
    cycleTime: 2.4, inputs: { silicon: 1 }, output: 'wafer',
    unlockedBy: 'tech_wafer', rotatable: true,
    desc: 'Etches 1 Raw Silicon → 1 Micro-Wafer with precision UV lasers.'
  },
  refinery: {
    id: 'refinery', name: 'Optic Refinery', category: 'processors', hotkey: 'e',
    baseCost: 850, costScale: 1.20, power: 10, heat: 5,
    cycleTime: 2.6, inputs: { cryo: 1, silicon: 1 }, output: 'optic',
    unlockedBy: 'tech_optic', rotatable: true,
    desc: 'Spins 1 Cryo-Fluid + 1 Raw Silicon → 1 Optic Fiber.'
  },
  circuit_press: {
    id: 'circuit_press', name: 'Circuit Press', category: 'processors', hotkey: 'a',
    baseCost: 2200, costScale: 1.21, power: 14, heat: 7,
    cycleTime: 3.0, inputs: { wafer: 1, steel: 1 }, output: 'deck',
    unlockedBy: 'tech_deck', rotatable: true,
    desc: 'Assembles 1 Micro-Wafer + 1 Synth-Steel → 1 Cyber-Deck.'
  },
  bio_loom: {
    id: 'bio_loom', name: 'Bio-Loom', category: 'processors', hotkey: 's',
    baseCost: 4800, costScale: 1.22, power: 18, heat: 8,
    cycleTime: 3.4, inputs: { optic: 1, wafer: 1 }, output: 'neural',
    unlockedBy: 'tech_neural', rotatable: true,
    desc: 'Weaves 1 Optic Fiber + 1 Micro-Wafer → 1 Neural Link.'
  },
  qcore_fab: {
    id: 'qcore_fab', name: 'Q-Core Fab', category: 'processors', hotkey: 'd',
    baseCost: 24000, costScale: 1.24, power: 32, heat: 12,
    cycleTime: 4.2, inputs: { deck: 1, neural: 1 }, output: 'qcore',
    unlockedBy: 'tech_qcore', rotatable: true,
    desc: 'Entangles 1 Cyber-Deck + 1 Neural Link → 1 Quantum Core.'
  },
  singularity_loom: {
    id: 'singularity_loom', name: 'Singularity Loom', category: 'processors', hotkey: 'f',
    baseCost: 140000, costScale: 1.26, power: 60, heat: 20,
    cycleTime: 5.2, inputs: { qcore: 1, steel: 1 }, output: 'aishard',
    unlockedBy: 'tech_aishard', rotatable: true,
    desc: 'Forges 1 Q-Core + 1 Synth-Steel → 1 AI Shard. Ultimate cyber-commodity.'
  },
  generator: {
    id: 'generator', name: 'Fuel Generator', category: 'infra', hotkey: 'z',
    baseCost: 40, costScale: 1.17, power: -16, heat: 3,
    unlockedBy: null, rotatable: false,
    desc: 'Generates +16 MW of Grid Power. Keep Power Supply ≥ Demand to avoid brownouts.'
  },
  plasma_gen: {
    id: 'plasma_gen', name: 'Plasma Reactor', category: 'infra', hotkey: 'c',
    baseCost: 950, costScale: 1.21, power: -65, heat: 6,
    unlockedBy: 'tech_plasma', rotatable: false,
    desc: 'High-density fusion torus generating +65 MW of clean grid power.'
  },
  beacon: {
    id: 'beacon', name: 'Overclock Beacon', category: 'infra', hotkey: 'v',
    baseCost: 650, costScale: 1.28, power: 12, heat: 8,
    unlockedBy: 'tech_beacon', rotatable: false,
    desc: 'Emits a cyber-pulse boosting speed of all 8 surrounding machines by +40% (stackable!).'
  },
  cooler: {
    id: 'cooler', name: 'Cryo-Vent Tower', category: 'infra', hotkey: 'b',
    baseCost: 480, costScale: 1.22, power: 6, heat: -18,
    unlockedBy: 'tech_thermal', rotatable: false,
    desc: 'Dissipates -18 Grid Heat and converts excess cooling into Overdrive charge.'
  }
};

const BUILDING_CATEGORIES = [
  { id: 'extractors', label: 'EXTRACTORS', color: '#00f0ff' },
  { id: 'processors', label: 'FABRICATORS', color: '#ffb000' },
  { id: 'logistics', label: 'LOGISTICS', color: '#05ffa1' },
  { id: 'infra', label: 'POWER & MODS', color: '#ff2a6d' }
];

// ============================================================================
// INTERACTIVE UPGRADE TREE (4 Branches + Central Spine, ~42 Nodes)
// Coordinates on a 1400 x 920 logical canvas
// Branches:
//  - Spine (Center): core unlocks
//  - Top-Left (Cyan): AUTOMATION & LOGISTICS
//  - Top-Right (Amber): CYBER-PRODUCTION
//  - Bottom-Left (Crimson): POWER & OVERCLOCK
//  - Bottom-Right (Emerald): BLACK MARKET & SYNERGY
// ============================================================================
const TECH_TREE = [
  // ---- CENTRAL CORE ----
  {
    id: 'tech_root', name: 'Sector-09 Bootloader', branch: 'core',
    x: 700, y: 460, req: [], maxLevel: 1,
    costCredits: 0, costData: 0, free: true,
    desc: 'Initial neural grid uplink active. Unlock branches in all 4 directions.'
  },

  // ---- BRANCH 1: AUTOMATION & LOGISTICS (Top-Left, Cyan) ----
  {
    id: 'tech_belt2', name: 'Mag-Lev Belts Mk.2', branch: 'logistics',
    x: 540, y: 380, req: ['tech_root'], maxLevel: 3,
    costCredits: 120, costData: 15, costScale: 4.5,
    desc: '+45% Conveyor Belt transport speed per level.'
  },
  {
    id: 'tech_splitter', name: 'Flux Splitters', branch: 'logistics',
    x: 420, y: 300, req: ['tech_belt2'], maxLevel: 1,
    costCredits: 220, costData: 25,
    desc: 'Unlocks the Flux Splitter to branch and balance conveyor lines.'
  },
  {
    id: 'tech_grid1', name: 'Floor Expansion I', branch: 'logistics',
    x: 540, y: 240, req: ['tech_belt2'], maxLevel: 1,
    costCredits: 600, costData: 55,
    desc: 'Expands the Factory Grid from 8×6 to 10×7 with fresh Resource Veins.'
  },
  {
    id: 'tech_smart_ports', name: 'Omnidirectional Ports', branch: 'logistics',
    x: 280, y: 340, req: ['tech_splitter'], maxLevel: 1,
    costCredits: 1100, costData: 90,
    desc: 'Machines automatically spill output onto ANY adjacent belt if their front tile is blocked.'
  },
  {
    id: 'tech_drones', name: 'Autonomous Drone Hub', branch: 'logistics',
    x: 280, y: 210, req: ['tech_splitter', 'tech_grid1'], maxLevel: 1,
    costCredits: 3200, costData: 220,
    desc: 'Unlocks Drone Hubs: flying quadcopters ferry items wirelessly across the factory!'
  },
  {
    id: 'tech_drone_speed', name: 'Swarm Routing AI', branch: 'logistics',
    x: 130, y: 170, req: ['tech_drones'], maxLevel: 4,
    costCredits: 6500, costData: 450, costScale: 3.8,
    desc: '+1 Drone per Hub and +40% Drone flight speed per level.'
  },
  {
    id: 'tech_grid2', name: 'Floor Expansion II', branch: 'logistics',
    x: 420, y: 140, req: ['tech_grid1'], maxLevel: 1,
    costCredits: 12000, costData: 850,
    desc: 'Expands the Factory Grid to 12×8 and uncovers deep Cryo & Silicon veins.'
  },
  {
    id: 'tech_belt3', name: 'Hyper-Loop Belts', branch: 'logistics',
    x: 250, y: 90, req: ['tech_grid2'], maxLevel: 3,
    costCredits: 28000, costData: 1800, costScale: 4.5,
    desc: 'Doubles belt speed and allows belts to carry 3 items per tile.'
  },
  {
    id: 'tech_grid3', name: 'Megafactory Floor', branch: 'logistics',
    x: 560, y: 90, req: ['tech_grid2'], maxLevel: 1,
    costCredits: 160000, costData: 9500,
    desc: 'Maximum Sector-09 footprint: expands the Factory Grid to 14×10!'
  },

  // ---- BRANCH 2: CYBER-PRODUCTION (Top-Right, Amber) ----
  {
    id: 'tech_alloy', name: 'Alloy Excavation', branch: 'production',
    x: 860, y: 380, req: ['tech_root'], maxLevel: 1,
    costCredits: 90, costData: 10,
    desc: 'Unlocks Scrap Extractor to mine Alloy Ore (worth more than Silicon).'
  },
  {
    id: 'tech_wafer', name: 'UV Lithography', branch: 'production',
    x: 860, y: 260, req: ['tech_alloy'], maxLevel: 1,
    costCredits: 260, costData: 28,
    desc: 'Unlocks Wafer Fab: refines Raw Silicon into high-value Micro-Wafers.'
  },
  {
    id: 'tech_smelter', name: 'Arc Metallurgy', branch: 'production',
    x: 1000, y: 340, req: ['tech_alloy'], maxLevel: 1,
    costCredits: 220, costData: 22,
    desc: 'Unlocks Arc Smelter: refines Alloy Ore into Synth-Steel.'
  },
  {
    id: 'tech_vein_boost', name: 'Deep Bore Drills', branch: 'production',
    x: 1020, y: 440, req: ['tech_alloy'], maxLevel: 4,
    costCredits: 350, costData: 35, costScale: 4.2,
    desc: 'Increases Resource Vein speed multiplier (+0.5× per level) and base extractor speed +20%.'
  },
  {
    id: 'tech_cryo', name: 'Cryo-Tapping', branch: 'production',
    x: 1020, y: 220, req: ['tech_wafer', 'tech_smelter'], maxLevel: 1,
    costCredits: 1100, costData: 95,
    desc: 'Unlocks Cryo Tap to extract Cryo-Fluid while cooling the grid.'
  },
  {
    id: 'tech_deck', name: 'Cyber-Deck Assembly', branch: 'production',
    x: 1160, y: 320, req: ['tech_wafer', 'tech_smelter'], maxLevel: 1,
    costCredits: 2600, costData: 240,
    desc: 'Unlocks Circuit Press: combines Micro-Wafer + Synth-Steel → Cyber-Deck (₡260).'
  },
  {
    id: 'tech_optic', name: 'Photonic Refining', branch: 'production',
    x: 1160, y: 170, req: ['tech_cryo'], maxLevel: 1,
    costCredits: 2200, costData: 180,
    desc: 'Unlocks Optic Refinery: Cryo-Fluid + Raw Silicon → Optic Fiber (₡75).'
  },
  {
    id: 'tech_neural', name: 'Synaptic Looms', branch: 'production',
    x: 1290, y: 220, req: ['tech_optic'], maxLevel: 1,
    costCredits: 7500, costData: 600,
    desc: 'Unlocks Bio-Loom: Optic Fiber + Micro-Wafer → Neural Link (₡440).'
  },
  {
    id: 'tech_quality', name: 'Chrome Quality Modules', branch: 'production',
    x: 920, y: 130, req: ['tech_cryo'], maxLevel: 5,
    costCredits: 4000, costData: 320, costScale: 3.6,
    desc: '+8% chance per level for crafted items to roll Chrome (2.5×), Neon (6×), or Mythic (20×) value!'
  },
  {
    id: 'tech_double_out', name: 'Twin-Chamber Duplication', branch: 'production',
    x: 1100, y: 80, req: ['tech_quality'], maxLevel: 4,
    costCredits: 18000, costData: 1400, costScale: 4.5,
    desc: '+15% chance per level for any Fabricator to output TWO items per craft cycle.'
  },
  {
    id: 'tech_qcore', name: 'Quantum Entanglement', branch: 'production',
    x: 1300, y: 340, req: ['tech_deck', 'tech_neural'], maxLevel: 1,
    costCredits: 32000, costData: 2600,
    desc: 'Unlocks Q-Core Fab: Cyber-Deck + Neural Link → Quantum Core (₡2,400).'
  },
  {
    id: 'tech_aishard', name: 'Project Singularity', branch: 'production',
    x: 1290, y: 450, req: ['tech_qcore'], maxLevel: 1,
    costCredits: 180000, costData: 14000,
    desc: 'Unlocks Singularity Loom: Q-Core + Synth-Steel → AI Shard (₡16,500).'
  },

  // ---- BRANCH 3: POWER & OVERCLOCK (Bottom-Left, Crimson) ----
  {
    id: 'tech_overdrive', name: 'Neural Overdrive Bus', branch: 'power',
    x: 540, y: 550, req: ['tech_root'], maxLevel: 4,
    costCredits: 150, costData: 16, costScale: 4.0,
    desc: 'Increases Manual Overdrive Surge speed (+0.5×) and extends duration (+3s per level).'
  },
  {
    id: 'tech_grid_eff', name: 'Superconductor Wiring', branch: 'power',
    x: 410, y: 630, req: ['tech_overdrive'], maxLevel: 4,
    costCredits: 450, costData: 45, costScale: 3.8,
    desc: 'Generators produce +25% more MW and all machines draw -10% less power per level.'
  },
  {
    id: 'tech_beacon', name: 'Overclock Beacons', branch: 'power',
    x: 560, y: 690, req: ['tech_overdrive'], maxLevel: 1,
    costCredits: 950, costData: 85,
    desc: 'Unlocks Overclock Beacons: boosts all 8 adjacent machines by +40% speed.'
  },
  {
    id: 'tech_plasma', name: 'Plasma Fusion Cores', branch: 'power',
    x: 260, y: 580, req: ['tech_grid_eff'], maxLevel: 1,
    costCredits: 1800, costData: 160,
    desc: 'Unlocks the Plasma Reactor (+65 MW per tile).'
  },
  {
    id: 'tech_thermal', name: 'Cryo-Vent Cooling', branch: 'power',
    x: 260, y: 710, req: ['tech_grid_eff'], maxLevel: 1,
    costCredits: 1400, costData: 130,
    desc: 'Unlocks Cryo-Vent Tower to eliminate Grid Heat and auto-charge Overdrive.'
  },
  {
    id: 'tech_beacon_amp', name: 'Resonant Coils', branch: 'power',
    x: 430, y: 780, req: ['tech_beacon', 'tech_thermal'], maxLevel: 4,
    costCredits: 4500, costData: 380, costScale: 4.0,
    desc: '+20% additional Overclock Beacon aura strength per level (stacks multiplicatively!).'
  },
  {
    id: 'tech_thermal_turbo', name: 'Thermal Kinetic Siphon', branch: 'power',
    x: 130, y: 790, req: ['tech_thermal'], maxLevel: 3,
    costCredits: 12000, costData: 950, costScale: 4.2,
    desc: 'When Net Heat ≤ 0 (Cryo-Cooled), all machines gain +25% bonus speed per level!'
  },
  {
    id: 'tech_auto_surge', name: 'Auto-Overdrive Daemon', branch: 'power',
    x: 590, y: 820, req: ['tech_beacon_amp'], maxLevel: 1,
    costCredits: 22000, costData: 1800,
    desc: 'Automatically fires Overdrive Surge whenever charge hits 100% — pure idle bliss!'
  },
  {
    id: 'tech_zero_point', name: 'Zero-Point Tap', branch: 'power',
    x: 130, y: 650, req: ['tech_plasma'], maxLevel: 3,
    costCredits: 45000, costData: 3200, costScale: 5.0,
    desc: 'Grants +120 MW of passive free grid power and +20% global factory speed per level.'
  },

  // ---- BRANCH 4: BLACK MARKET & SYNERGY (Bottom-Right, Emerald) ----
  {
    id: 'tech_pricing', name: 'Shadow-Net Brokers', branch: 'market',
    x: 860, y: 550, req: ['tech_root'], maxLevel: 5,
    costCredits: 180, costData: 18, costScale: 3.8,
    desc: 'All exported items sell for +25% more Credits (₡) per level.'
  },
  {
    id: 'tech_lab_boost', name: 'Neural Data Mining', branch: 'market',
    x: 1000, y: 560, req: ['tech_pricing'], maxLevel: 5,
    costCredits: 240, costData: 20, costScale: 3.8,
    desc: 'Research Labs generate +35% more Data (Δ) per item and passive Δ/s increases.'
  },
  {
    id: 'tech_contracts', name: 'Megacorp Uplink', branch: 'market',
    x: 850, y: 690, req: ['tech_pricing'], maxLevel: 1,
    costCredits: 550, costData: 45,
    desc: 'Unlocks High-Value Megacorp Contracts & Market Surges (2× demand spikes!).'
  },
  {
    id: 'tech_surge_boost', name: 'Insider Algorithmic Trading', branch: 'market',
    x: 1010, y: 700, req: ['tech_contracts'], maxLevel: 4,
    costCredits: 2400, costData: 190, costScale: 4.0,
    desc: 'Market Surge multipliers increase by +0.5× per level and last 30s longer.'
  },
  {
    id: 'tech_offline', name: 'Ghost-in-the-Shell Daemon', branch: 'market',
    x: 740, y: 780, req: ['tech_contracts'], maxLevel: 4,
    costCredits: 1800, costData: 140, costScale: 3.5,
    desc: '+15% Offline Idle Production efficiency per level (starts at 40%, up to 100%).'
  },
  {
    id: 'tech_synergy', name: 'Factory Synergy Matrix', branch: 'market',
    x: 1150, y: 630, req: ['tech_lab_boost', 'tech_contracts'], maxLevel: 3,
    costCredits: 8500, costData: 700, costScale: 4.8,
    desc: 'Each unique item tier exported grants +12% multiplicative Credit value per level.'
  },
  {
    id: 'tech_interest', name: 'Darknet Compound Vault', branch: 'market',
    x: 920, y: 820, req: ['tech_surge_boost', 'tech_offline'], maxLevel: 3,
    costCredits: 26000, costData: 2000, costScale: 5.0,
    desc: 'Unspent Credits boost Export value by +12% per order of magnitude (log10) per level.'
  },
  {
    id: 'tech_ascension_amp', name: 'Quantum Core Siphon', branch: 'market',
    x: 1170, y: 780, req: ['tech_synergy'], maxLevel: 4,
    costCredits: 65000, costData: 5000, costScale: 4.5,
    desc: '+25% Ascension Cores (Ω) earned upon Neural Ascension per level.'
  }
];

const TECH_MAP = Object.fromEntries(TECH_TREE.map(t => [t.id, t]));

// ============================================================================
// MEGACORP CONTRACTS (Repeatable escalating contracts)
// ============================================================================
const CORPORATIONS = [
  { id: 'kurogane', name: 'KUROGANE HEAVY', color: '#ff8c42', focus: ['silicon', 'alloy', 'steel'] },
  { id: 'helios', name: 'HELIOS BIO-OPTICS', color: '#00f0ff', focus: ['wafer', 'cryo', 'optic', 'neural'] },
  { id: 'aegis', name: 'AEGIS CYBERNETICS', color: '#ffb000', focus: ['deck', 'qcore'] },
  { id: 'vortex', name: 'VORTEX SINGULARITY', color: '#ff2a6d', focus: ['qcore', 'aishard'] }
];

// ============================================================================
// ASCENSION MATRIX (Permanent Prestige Upgrades bought with Ω Cores)
// ============================================================================
const ASCENSION_UPGRADES = [
  {
    id: 'asc_speed', name: 'Chrono-Clocking', maxLevel: 10, baseCost: 1, costScale: 2.0,
    desc: 'Permanent +35% global factory speed (machines & belts) per level.'
  },
  {
    id: 'asc_value', name: 'Orbital Monopoly', maxLevel: 10, baseCost: 1, costScale: 2.1,
    desc: 'Permanent +50% Credit value on all exported items per level.'
  },
  {
    id: 'asc_data', name: 'Quantum Telemetry', maxLevel: 8, baseCost: 1, costScale: 2.0,
    desc: 'Permanent +60% Research Data (Δ) gain per level.'
  },
  {
    id: 'asc_capital', name: 'Syndicate Seed Fund', maxLevel: 5, baseCost: 2, costScale: 2.5,
    desc: 'Start every Ascension with extra Credits (₡500 × 4^(lvl-1)) & Data (50 × 3^(lvl-1)).'
  },
  {
    id: 'asc_keep_t1', name: 'Memory Retention I', maxLevel: 1, baseCost: 3, costScale: 1,
    desc: 'Keep Alloy Excavation, Arc Metallurgy, UV Lithography & Flux Splitters on reset!'
  },
  {
    id: 'asc_keep_grid', name: 'Expanded Lease', maxLevel: 2, baseCost: 4, costScale: 3.5,
    desc: 'Start every Ascension with Floor Expansion I (lvl 1) or II (lvl 2) already unlocked.'
  },
  {
    id: 'asc_drones', name: 'Day-One Drone Swarm', maxLevel: 1, baseCost: 6, costScale: 1,
    desc: 'Start every Ascension with Drone Hubs permanently unlocked.'
  },
  {
    id: 'asc_quality', name: 'Mythic Resonance', maxLevel: 5, baseCost: 4, costScale: 2.4,
    desc: '+6% permanent Quality Roll chance & +50% Mythic item value multiplier per level.'
  },
  {
    id: 'asc_overdrive', name: 'Hyper-Surge Capacitor', maxLevel: 5, baseCost: 3, costScale: 2.2,
    desc: '+1.0× to Overdrive Surge multiplier and 2× faster Overdrive charge per level.'
  },
  {
    id: 'asc_cost', name: 'Nanoforge Discounts', maxLevel: 5, baseCost: 5, costScale: 2.5,
    desc: 'All building costs reduced by 12% per level.'
  },
  {
    id: 'asc_cores', name: 'Singularity Echo', maxLevel: 6, baseCost: 8, costScale: 2.6,
    desc: '+40% Ascension Cores (Ω) earned from every Neural Ascension.'
  },
  {
    id: 'asc_ach_synergy', name: 'Legacy Protocol', maxLevel: 1, baseCost: 12, costScale: 1,
    desc: 'Your Achievement multiplier also boosts Ascension Core (Ω) gain!'
  }
];

// ============================================================================
// CHALLENGE PROTOCOLS (Selectable during Ascension for Permanent Rewards)
// ============================================================================
const CHALLENGES = [
  {
    id: 'ch_brownout', name: 'PROTOCOL: BROWNOUT',
    goalCredits: 350000,
    rule: 'All power generators produce 50% less MW.',
    rewardDesc: 'Permanent +100% Power Generation & +35% Machine Speed.'
  },
  {
    id: 'ch_minimal', name: 'PROTOCOL: MICRO-CELL',
    goalCredits: 750000,
    rule: 'Maximum 24 buildings placed on the factory floor at once.',
    rewardDesc: 'Permanent +100% Export Value & Beacons gain +25% bonus strength.'
  },
  {
    id: 'ch_nodrone', name: 'PROTOCOL: PURE CONVEYOR',
    goalCredits: 1800000,
    rule: 'Drone Hubs are disabled. Rely solely on belts & splitters.',
    rewardDesc: 'Permanent 2× Conveyor Belt speed & +60% Belt-delivered item value.'
  },
  {
    id: 'ch_inflation', name: 'PROTOCOL: HYPER-INFLATION',
    goalCredits: 5000000,
    rule: 'Building cost scaling is doubled (much pricier duplicates).',
    rewardDesc: 'Permanent -25% Building Cost Scaling exponent & +100% Ω Core gain.'
  }
];

// ============================================================================
// ACHIEVEMENTS (30 Milestones — each gives +6% multiplicative Global Output!)
// ============================================================================
const ACHIEVEMENTS = [
  { id: 'ach_ship1', name: 'First Shipment', desc: 'Export your first item.', check: s => s.stats.totalShipped >= 1 },
  { id: 'ach_ship100', name: 'Conveyor Apprentice', desc: 'Export 100 items total.', check: s => s.stats.totalShipped >= 100 },
  { id: 'ach_ship2500', name: 'Logistics Baron', desc: 'Export 2,500 items total.', check: s => s.stats.totalShipped >= 2500 },
  { id: 'ach_ship50k', name: 'Orbital Pipeline', desc: 'Export 50,000 items total.', check: s => s.stats.totalShipped >= 50000 },
  { id: 'ach_cred1k', name: 'Street Cred', desc: 'Earn ₡1,000 lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1000 },
  { id: 'ach_cred100k', name: 'Six-Figure Fixer', desc: 'Earn ₡100,000 lifetime Credits.', check: s => s.stats.lifetimeCredits >= 100000 },
  { id: 'ach_cred10m', name: 'Megacorp Rival', desc: 'Earn ₡10,000,000 lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e7 },
  { id: 'ach_cred1b', name: 'Sector Sovereign', desc: 'Earn ₡1,000,000,000 lifetime Credits.', check: s => s.stats.lifetimeCredits >= 1e9 },
  { id: 'ach_steel', name: 'Forged in Neon', desc: 'Produce a Synth-Steel plate.', check: s => (s.stats.produced.steel || 0) >= 1 },
  { id: 'ach_wafer', name: '2-Nanometer Dreams', desc: 'Produce a Micro-Wafer.', check: s => (s.stats.produced.wafer || 0) >= 1 },
  { id: 'ach_optic', name: 'Speed of Light', desc: 'Produce an Optic Fiber spool.', check: s => (s.stats.produced.optic || 0) >= 1 },
  { id: 'ach_deck', name: 'Jack In', desc: 'Assemble your first Cyber-Deck.', check: s => (s.stats.produced.deck || 0) >= 1 },
  { id: 'ach_neural', name: 'Ghost Protocol', desc: 'Weave your first Neural Link.', check: s => (s.stats.produced.neural || 0) >= 1 },
  { id: 'ach_qcore', name: 'Superposition', desc: 'Fabricate a Quantum Core.', check: s => (s.stats.produced.qcore || 0) >= 1 },
  { id: 'ach_aishard', name: 'Digital Awakening', desc: 'Forge an AI Shard.', check: s => (s.stats.produced.aishard || 0) >= 1 },
  { id: 'ach_tech5', name: 'Modded Rig', desc: 'Unlock 5 Upgrade Tree nodes.', check: s => Object.values(s.tech).filter(v => v > 0).length >= 6 },
  { id: 'ach_tech15', name: 'Cybernetic Architect', desc: 'Unlock 15 Upgrade Tree nodes.', check: s => Object.values(s.tech).filter(v => v > 0).length >= 16 },
  { id: 'ach_tech30', name: 'Omniscient Grid', desc: 'Unlock 30 Upgrade Tree nodes.', check: s => Object.values(s.tech).filter(v => v > 0).length >= 31 },
  { id: 'ach_drone', name: 'Sky Logistics', desc: 'Build a Drone Hub.', check: s => s.countBuilding('drone_hub') >= 1 },
  { id: 'ach_beacon', name: 'Overclocked', desc: 'Place an Overclock Beacon.', check: s => s.countBuilding('beacon') >= 1 },
  { id: 'ach_overdrive', name: 'Redline Surge', desc: 'Trigger Overdrive Surge 5 times.', check: s => s.stats.overdrives >= 5 },
  { id: 'ach_chrome', name: 'Shiny & Chrome', desc: 'Produce a Chrome or higher quality item.', check: s => s.stats.qualityCrafted >= 1 },
  { id: 'ach_mythic', name: 'Golden Glitch', desc: 'Produce a Mythic (20×) quality item.', check: s => s.stats.mythicCrafted >= 1 },
  { id: 'ach_contract1', name: 'Corporate Contractor', desc: 'Complete your first Megacorp Contract.', check: s => s.stats.contractsDone >= 1 },
  { id: 'ach_contract10', name: 'Boardroom Favorite', desc: 'Complete 10 Megacorp Contracts.', check: s => s.stats.contractsDone >= 10 },
  { id: 'ach_grid2', name: 'Urban Sprawl', desc: 'Expand the factory floor to 12×8.', check: s => s.gridW >= 12 },
  { id: 'ach_cooled', name: 'Sub-Zero Efficiency', desc: 'Reach Cryo-Cooled status with 15+ buildings.', check: s => s.buildingCount >= 15 && s.netHeat <= 0 },
  { id: 'ach_ascend1', name: 'Neural Rebirth', desc: 'Perform your first Neural Ascension.', check: s => s.ascensions >= 1 },
  { id: 'ach_ascend5', name: 'Recursive God', desc: 'Ascend 5 times.', check: s => s.ascensions >= 5 },
  { id: 'ach_challenge1', name: 'Protocol Breaker', desc: 'Complete any Challenge Protocol.', check: s => Object.values(s.completedChallenges).filter(Boolean).length >= 1 }
];
