// ============================================================================
// NEONFORGE // SECTOR-09 — Hi-Bit Procedural Pixel-Art Sprite Engine
// Renders detailed 32x32 multi-shaded machine icons, 32x32 NOVA-9 portrait,
// and 8 bespoke 14x14 item sprites with metallic bevels, rivets & neon glow.
// ============================================================================

const SpriteAtlas = (() => {
  const cache = {};

  function make(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  function px(ctx, x, y, col, w = 1, h = 1) {
    ctx.fillStyle = col;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function glow(ctx, x, y, r, rgba) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(Math.floor(x - r), Math.floor(y - r), Math.ceil(r * 2), Math.ceil(r * 2));
  }

  function chassis(ctx, x, y, w, h, base, hi, mid, lo) {
    px(ctx, x, y, '#05080f', w, h);
    px(ctx, x + 1, y + 1, base, w - 2, h - 2);
    // Top & left metallic highlight
    px(ctx, x + 1, y + 1, hi, w - 2, 1);
    px(ctx, x + 1, y + 2, mid, w - 3, 1);
    px(ctx, x + 1, y + 1, hi, 1, h - 2);
    // Bottom & right deep bevel shadow
    px(ctx, x + 1, y + h - 2, lo, w - 2, 1);
    px(ctx, x + w - 2, y + 1, lo, 1, h - 2);
    // Corner rivets
    px(ctx, x + 3, y + 3, '#64748b');
    px(ctx, x + w - 4, y + 3, '#64748b');
    px(ctx, x + 3, y + h - 4, '#64748b');
    px(ctx, x + w - 4, y + h - 4, '#64748b');
  }

  function hazard(ctx, x, y, w, h) {
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) {
        px(ctx, x + i, y + j, ((i + j) % 6 < 3) ? '#eab308' : '#18181b');
      }
    }
  }

  // ---- 32x32 HI-BIT MACHINE ICONS ----
  function bakeMachineIcon(id) {
    const { c, ctx } = make(32, 32);
    switch (id) {
      case 'scrap_bot': {
        // Antenna & optic mast
        px(ctx, 15, 1, '#94a3b8', 2, 4);
        px(ctx, 14, 1, '#00f0ff', 4, 2);
        chassis(ctx, 3, 5, 26, 23, '#1e2c40', '#48668a', '#2c415c', '#0e1622');
        hazard(ctx, 5, 24, 22, 3);
        // Dark visor recess
        px(ctx, 6, 8, '#060c16', 20, 13);
        px(ctx, 7, 9, '#0a1829', 18, 11);
        glow(ctx, 16, 14, 10, 'rgba(0,240,255,0.32)');
        // Twin glowing eyes + articulated pincers
        px(ctx, 9, 11, '#0891b2', 5, 5);
        px(ctx, 10, 12, '#00f0ff', 3, 3);
        px(ctx, 10, 12, '#ffffff', 1, 1);
        px(ctx, 18, 11, '#0891b2', 5, 5);
        px(ctx, 19, 12, '#00f0ff', 3, 3);
        px(ctx, 19, 12, '#ffffff', 1, 1);
        // Side servo clamps
        px(ctx, 1, 12, '#475569', 2, 9); px(ctx, 29, 12, '#475569', 2, 9);
        px(ctx, 1, 14, '#00f0ff', 1, 5); px(ctx, 30, 14, '#00f0ff', 1, 5);
        // Bottom treads
        px(ctx, 6, 28, '#1e293b', 7, 3); px(ctx, 19, 28, '#1e293b', 7, 3);
        break;
      }

      case 'wafer_etcher': {
        chassis(ctx, 2, 3, 28, 26, '#182b33', '#396273', '#23404c', '#0b151a');
        // Cleanroom glass hood
        px(ctx, 5, 6, '#051118', 22, 18);
        px(ctx, 6, 7, '#092230', 20, 16);
        // Diagonal glass reflection
        px(ctx, 7, 8, 'rgba(204,251,241,0.18)', 4, 1);
        px(ctx, 7, 9, 'rgba(204,251,241,0.14)', 2, 2);
        // Circular etched silicon wafer disc on platter
        px(ctx, 9, 17, '#0f766e', 14, 5);
        px(ctx, 11, 16, '#14b8a6', 10, 6);
        px(ctx, 12, 17, '#2dd4bf', 8, 4);
        px(ctx, 14, 18, '#ccfbf1', 4, 2);
        // Precision UV laser gantry & beam
        px(ctx, 6, 8, '#64748b', 20, 2);
        px(ctx, 14, 7, '#94a3b8', 4, 5);
        glow(ctx, 16, 17, 9, 'rgba(45,212,191,0.45)');
        px(ctx, 15, 12, '#00f0ff', 2, 7);
        px(ctx, 16, 12, '#ffffff', 1, 7);
        // Telemetry strip
        px(ctx, 6, 25, '#00f0ff', 5, 2);
        px(ctx, 13, 25, '#2dd4bf', 3, 2);
        px(ctx, 23, 25, '#facc15', 3, 2);
        break;
      }

      case 'optic_spinner': {
        chassis(ctx, 2, 3, 28, 26, '#261a33', '#52386e', '#36244a', '#120b1a');
        // Left cryo canister
        px(ctx, 5, 6, '#082f49', 6, 18);
        px(ctx, 6, 7, '#0284c7', 4, 16);
        px(ctx, 7, 8, '#38bdf8', 2, 14);
        px(ctx, 7, 9, '#e0f2fe', 1, 6);
        // Right photonic drum housing
        px(ctx, 13, 6, '#12061c', 14, 18);
        glow(ctx, 20, 15, 10, 'rgba(244,114,182,0.42)');
        // Glowing wrapped optic coils
        px(ctx, 15, 7, '#9d174d', 10, 16);
        for (let y = 8; y <= 20; y += 3) {
          px(ctx, 15, y, '#f472b6', 10, 2);
          px(ctx, 17, y, '#fbcfe8', 5, 1);
        }
        px(ctx, 19, 7, '#ffffff', 2, 16);
        // Bottom manifold
        px(ctx, 5, 25, '#475569', 22, 2);
        px(ctx, 11, 25, '#f472b6', 6, 2);
        break;
      }

      case 'deck_stamper': {
        chassis(ctx, 2, 2, 28, 28, '#2b241d', '#5c4c3d', '#3d3329', '#14100d');
        hazard(ctx, 4, 4, 24, 3);
        px(ctx, 5, 8, '#0c0907', 22, 18);
        // Hydraulic ram head
        px(ctx, 7, 9, '#64748b', 18, 4);
        px(ctx, 7, 9, '#cbd5e1', 18, 1);
        px(ctx, 11, 13, '#475569', 10, 2);
        // Glowing stamped Cyber-Deck PCB
        glow(ctx, 16, 18, 10, 'rgba(255,176,0,0.4)');
        px(ctx, 8, 16, '#92400e', 16, 6);
        px(ctx, 9, 17, '#ffb000', 14, 4);
        px(ctx, 11, 18, '#00f0ff', 6, 2);
        px(ctx, 19, 18, '#fef08a', 3, 1);
        px(ctx, 19, 20, '#fef08a', 3, 1);
        // Anvil base
        px(ctx, 7, 23, '#57534e', 18, 3);
        px(ctx, 6, 27, '#ffb000', 4, 1);
        px(ctx, 22, 27, '#05ffa1', 4, 1);
        break;
      }

      case 'synapse_loom': {
        chassis(ctx, 3, 2, 26, 28, '#102921', '#265c4b', '#183d31', '#071410');
        // Bioluminescent containment cylinder
        px(ctx, 7, 5, '#03120d', 18, 21);
        px(ctx, 8, 6, '#064e3b', 16, 19);
        glow(ctx, 16, 15, 11, 'rgba(5,255,161,0.4)');
        // Glowing double-helix synaptic loom
        for (let i = 0; i < 16; i++) {
          const w = Math.round(Math.sin(i * 0.65) * 4);
          px(ctx, 15 + w, 7 + i, '#05ffa1', 3, 1);
          px(ctx, 15 - w, 7 + i, '#34d399', 2, 1);
          if (i % 4 === 0) px(ctx, 12, 7 + i, '#bbf7d0', 8, 1);
        }
        // Glass highlights & chrome caps
        px(ctx, 9, 7, 'rgba(255,255,255,0.28)', 1, 16);
        px(ctx, 7, 4, '#64748b', 18, 2);
        px(ctx, 7, 26, '#64748b', 18, 2);
        break;
      }

      case 'drone_foundry': {
        chassis(ctx, 2, 2, 28, 28, '#182636', '#355475', '#23384f', '#0b121a');
        px(ctx, 5, 5, '#08101c', 22, 22);
        // Landing H markers
        px(ctx, 6, 6, '#eab308', 20, 1);
        px(ctx, 6, 25, '#eab308', 20, 1);
        glow(ctx, 16, 16, 10, 'rgba(56,189,248,0.35)');
        // Detailed quadcopter drone in bay
        px(ctx, 7, 9, '#00f0ff', 7, 2); px(ctx, 18, 9, '#00f0ff', 7, 2);
        px(ctx, 7, 21, '#00f0ff', 7, 2); px(ctx, 18, 21, '#00f0ff', 7, 2);
        px(ctx, 10, 11, '#64748b', 3, 10); px(ctx, 19, 11, '#64748b', 3, 10);
        px(ctx, 11, 11, '#334155', 10, 10);
        px(ctx, 13, 13, '#0284c7', 6, 6);
        px(ctx, 14, 14, '#38bdf8', 4, 4);
        px(ctx, 15, 15, '#ffffff', 2, 2);
        break;
      }

      case 'quantum_forge': {
        chassis(ctx, 2, 2, 28, 28, '#241226', '#522857', '#361b39', '#100712');
        px(ctx, 5, 5, '#09040d', 22, 22);
        glow(ctx, 16, 16, 13, 'rgba(255,42,109,0.5)');
        // Magnetic gimbal rings
        px(ctx, 7, 7, '#881337', 18, 18);
        px(ctx, 8, 8, '#09040d', 16, 16);
        px(ctx, 10, 10, '#ff2a6d', 12, 12);
        px(ctx, 11, 11, '#00f0ff', 10, 10);
        px(ctx, 13, 13, '#ffffff', 6, 6);
        // Corner quantum emitters
        px(ctx, 5, 5, '#00f0ff', 3, 3);
        px(ctx, 24, 5, '#facc15', 3, 3);
        px(ctx, 5, 24, '#facc15', 3, 3);
        px(ctx, 24, 24, '#00f0ff', 3, 3);
        break;
      }

      case 'singularity_core': {
        chassis(ctx, 1, 1, 30, 30, '#29210c', '#735c1f', '#473913', '#141005');
        px(ctx, 2, 2, '#facc15', 28, 1); px(ctx, 2, 29, '#facc15', 28, 1);
        px(ctx, 5, 5, '#040406', 22, 22);
        glow(ctx, 16, 16, 14, 'rgba(250,204,21,0.55)');
        // Radiant accretion corona
        px(ctx, 8, 8, '#ca8a04', 16, 16);
        px(ctx, 9, 9, '#facc15', 14, 14);
        px(ctx, 11, 11, '#fef08a', 10, 10);
        // Event horizon black hole
        px(ctx, 13, 13, '#000000', 6, 6);
        px(ctx, 14, 14, '#0f172a', 2, 2);
        // Prismatic flares
        px(ctx, 15, 4, '#ffffff', 2, 4); px(ctx, 15, 24, '#ffffff', 2, 4);
        px(ctx, 4, 15, '#00f0ff', 4, 2); px(ctx, 24, 15, '#ff2a6d', 4, 2);
        break;
      }
    }
    return c;
  }

  // ---- 8 BESPOKE 14x14 HI-BIT CONVEYOR ITEM SPRITES ----
  function bakeItem(id) {
    const { c, ctx } = make(14, 14);
    switch (id) {
      case 'scrap_bot': // Salvaged cyan-etched circuit chip
        px(ctx, 2, 3, '#05080f', 10, 9);
        px(ctx, 3, 4, '#0e7490', 8, 7);
        px(ctx, 4, 5, '#00f0ff', 6, 4);
        px(ctx, 5, 6, '#cffafe', 3, 2);
        px(ctx, 1, 5, '#facc15', 1, 2); px(ctx, 12, 5, '#facc15', 1, 2);
        px(ctx, 1, 8, '#facc15', 1, 2); px(ctx, 12, 8, '#facc15', 1, 2);
        break;
      case 'wafer_etcher': // Iridescent circular silicon wafer die
        px(ctx, 4, 2, '#05080f', 6, 10);
        px(ctx, 2, 4, '#05080f', 10, 6);
        px(ctx, 4, 3, '#0f766e', 6, 8);
        px(ctx, 3, 4, '#14b8a6', 8, 6);
        px(ctx, 4, 5, '#2dd4bf', 6, 4);
        px(ctx, 5, 5, '#ccfbf1', 2, 2);
        px(ctx, 8, 7, '#00f0ff', 2, 1);
        break;
      case 'optic_spinner': // Glowing magenta fiber-optic spool
        px(ctx, 2, 2, '#05080f', 10, 10);
        px(ctx, 3, 3, '#94a3b8', 8, 2);
        px(ctx, 3, 9, '#94a3b8', 8, 2);
        px(ctx, 4, 5, '#be185d', 6, 4);
        px(ctx, 4, 5, '#f472b6', 6, 2);
        px(ctx, 5, 6, '#ffffff', 4, 1);
        break;
      case 'deck_stamper': // Sleek amber Cyber-Deck console
        px(ctx, 1, 3, '#05080f', 12, 8);
        px(ctx, 2, 4, '#b45309', 10, 6);
        px(ctx, 2, 4, '#ffb000', 10, 2);
        px(ctx, 3, 5, '#00f0ff', 5, 2);
        px(ctx, 9, 5, '#fef08a', 2, 1);
        px(ctx, 3, 8, '#fef08a', 2, 1); px(ctx, 6, 8, '#fef08a', 4, 1);
        break;
      case 'synapse_loom': // Bioluminescent emerald neural ring
        px(ctx, 3, 2, '#05080f', 8, 10);
        px(ctx, 2, 3, '#05080f', 10, 8);
        px(ctx, 3, 3, '#059669', 8, 8);
        px(ctx, 4, 4, '#05ffa1', 6, 6);
        px(ctx, 5, 5, '#064e3b', 4, 4);
        px(ctx, 6, 6, '#ffffff', 2, 2);
        break;
      case 'drone_foundry': // Mini quadcopter crate
        px(ctx, 1, 3, '#00f0ff', 4, 1); px(ctx, 9, 3, '#00f0ff', 4, 1);
        px(ctx, 1, 10, '#00f0ff', 4, 1); px(ctx, 9, 10, '#00f0ff', 4, 1);
        px(ctx, 3, 4, '#05080f', 8, 6);
        px(ctx, 4, 5, '#38bdf8', 6, 4);
        px(ctx, 6, 6, '#ffffff', 2, 2);
        break;
      case 'quantum_forge': // Crimson-cyan Quantum Core cube
        px(ctx, 2, 2, '#05080f', 10, 10);
        px(ctx, 3, 3, '#be123c', 8, 8);
        px(ctx, 4, 4, '#ff2a6d', 6, 6);
        px(ctx, 5, 5, '#00f0ff', 4, 4);
        px(ctx, 6, 6, '#ffffff', 2, 2);
        break;
      case 'singularity_core': // Radiant golden AI Shard octahedron
        px(ctx, 5, 1, '#422006', 4, 12);
        px(ctx, 3, 3, '#422006', 8, 8);
        px(ctx, 6, 2, '#eab308', 2, 10);
        px(ctx, 4, 4, '#facc15', 6, 6);
        px(ctx, 5, 5, '#fef08a', 4, 4);
        px(ctx, 6, 6, '#ffffff', 2, 2);
        px(ctx, 1, 6, '#00f0ff', 2, 2);
        px(ctx, 11, 6, '#ff2a6d', 2, 2);
        break;
    }
    return c;
  }

  // ---- 32x32 HI-BIT NOVA-9 CYBERPUNK AI PORTRAIT ----
  function bakeNovaPortrait() {
    const { c, ctx } = make(32, 32);
    px(ctx, 0, 0, '#060a12', 32, 32);
    px(ctx, 1, 1, '#0d1629', 30, 30);
    glow(ctx, 16, 13, 15, 'rgba(0,240,255,0.22)');
    // Subtle scan bars in background
    for (let y = 2; y < 30; y += 3) px(ctx, 2, y, 'rgba(0,240,255,0.06)', 28, 1);

    // Armored cyber-collar & jacket
    px(ctx, 4, 23, '#0f172a', 24, 8);
    px(ctx, 6, 22, '#1e293b', 20, 9);
    px(ctx, 8, 22, '#334155', 16, 4);
    px(ctx, 10, 22, '#00f0ff', 12, 2);
    px(ctx, 12, 24, '#09111e', 8, 7);
    px(ctx, 15, 25, '#05ffa1', 2, 4);

    // Hair & tactical hood
    px(ctx, 8, 4, '#111827', 16, 16);
    px(ctx, 7, 7, '#1e293b', 18, 13);
    // Neon magenta cyberpunk hair bangs
    px(ctx, 9, 4, '#e11d48', 14, 3);
    px(ctx, 10, 4, '#ff2a6d', 10, 2);
    px(ctx, 8, 6, '#be123c', 4, 7);
    px(ctx, 21, 6, '#be123c', 3, 5);

    // Sculpted face & neck shading
    px(ctx, 13, 19, '#94a3b8', 6, 4);
    px(ctx, 10, 9, '#e2e8f0', 12, 11);
    px(ctx, 10, 17, '#cbd5e1', 12, 3);
    px(ctx, 11, 19, '#94a3b8', 10, 1);

    // Iconic glowing curved Cyberpunk Visor
    px(ctx, 8, 11, '#040d18', 16, 5);
    px(ctx, 9, 12, '#0891b2', 14, 3);
    px(ctx, 10, 12, '#00f0ff', 12, 2);
    px(ctx, 11, 12, '#ffffff', 4, 1);
    px(ctx, 18, 12, '#cffafe', 3, 1);

    // Headset & comm mic
    px(ctx, 6, 12, '#475569', 3, 5);
    px(ctx, 7, 13, '#05ffa1', 1, 2);
    px(ctx, 23, 12, '#475569', 3, 5);
    px(ctx, 9, 17, '#334155', 5, 1);

    // Subtle confident smirk
    px(ctx, 14, 18, '#64748b', 4, 1);

    // Crisp HUD corner brackets
    px(ctx, 1, 1, '#00f0ff', 5, 1); px(ctx, 1, 1, '#00f0ff', 1, 5);
    px(ctx, 26, 1, '#00f0ff', 5, 1); px(ctx, 30, 1, '#00f0ff', 1, 5);
    px(ctx, 1, 30, '#ff2a6d', 5, 1); px(ctx, 1, 26, '#ff2a6d', 1, 5);
    px(ctx, 26, 30, '#ff2a6d', 5, 1); px(ctx, 30, 26, '#ff2a6d', 1, 5);
    return c;
  }

  // ---- 24x24 GRITTY LOWER-LEVELS CHARACTER PORTRAITS (RADIO CALLS) ----
  function bakeCharacterPortrait(key) {
    const { c, ctx } = make(24, 24);
    px(ctx, 0, 0, '#0a0f12', 24, 24);
    px(ctx, 1, 1, '#141c20', 22, 22);
    for (let y = 2; y < 22; y += 3) px(ctx, 1, y, 'rgba(0,0,0,0.22)', 22, 1);

    if (key === 'vex') {
      // Hooded black-market fixer with glowing amber slit visor & collar scarf
      glow(ctx, 12, 11, 11, 'rgba(212,161,76,0.26)');
      px(ctx, 3, 17, '#1d1a16', 18, 6);
      px(ctx, 5, 16, '#3c2e21', 14, 7);
      px(ctx, 8, 17, '#8c5a2b', 8, 2);
      // Heavy hood silhouette
      px(ctx, 5, 3, '#1e2428', 14, 14);
      px(ctx, 4, 6, '#2b3338', 16, 11);
      px(ctx, 6, 4, '#111619', 12, 11);
      // Shadowed jaw + smirking scar
      px(ctx, 8, 12, '#b9977a', 8, 4);
      px(ctx, 10, 14, '#5e4434', 4, 1);
      // Amber tactical visor slit
      px(ctx, 7, 8, '#0c0d0e', 10, 4);
      px(ctx, 8, 9, '#d4a14c', 8, 2);
      px(ctx, 9, 9, '#fef08a', 3, 1);
      px(ctx, 1, 1, '#d4a14c', 4, 1); px(ctx, 1, 1, '#d4a14c', 1, 4);
      px(ctx, 19, 22, '#d4a14c', 4, 1); px(ctx, 22, 19, '#d4a14c', 1, 4);
    } else if (key === 'kane') {
      // Cold OmniCorp Auditor: slicked hair, high-collar suit, icy cyan glasses
      glow(ctx, 12, 11, 11, 'rgba(94,180,210,0.24)');
      px(ctx, 3, 17, '#18222e', 18, 6);
      px(ctx, 5, 16, '#243447', 14, 7);
      px(ctx, 10, 17, '#cbd5e1', 4, 6);
      px(ctx, 11, 18, '#c94b54', 2, 5); // crimson corpo tie
      // Sharp head & slicked hair
      px(ctx, 7, 4, '#1e293b', 10, 4);
      px(ctx, 8, 3, '#334155', 8, 2);
      px(ctx, 8, 7, '#d1bfa7', 8, 9);
      px(ctx, 9, 14, '#7c6b58', 6, 1); // stern frown
      // Glowing cold rectangular spectacles
      px(ctx, 7, 9, '#09111a', 10, 3);
      px(ctx, 8, 10, '#38bdf8', 3, 1);
      px(ctx, 13, 10, '#38bdf8', 3, 1);
      px(ctx, 11, 10, '#64748b', 2, 1);
      px(ctx, 1, 1, '#38bdf8', 4, 1); px(ctx, 1, 1, '#38bdf8', 1, 4);
      px(ctx, 19, 22, '#38bdf8', 4, 1); px(ctx, 22, 19, '#38bdf8', 1, 4);
    } else if (key === 'mira') {
      // Dock Union Boss: yellow scuffed hard-hat, oil-stained work jacket, headset
      glow(ctx, 12, 11, 11, 'rgba(103,184,150,0.24)');
      px(ctx, 3, 17, '#222d2a', 18, 6);
      px(ctx, 5, 16, '#354a42', 14, 7);
      px(ctx, 6, 17, '#d4a14c', 2, 5); // hi-vis vest straps
      px(ctx, 16, 17, '#d4a14c', 2, 5);
      // Yellow safety hard-hat
      px(ctx, 6, 3, '#c89b2d', 12, 5);
      px(ctx, 5, 7, '#eab308', 14, 2);
      px(ctx, 10, 4, '#fef08a', 4, 2); // headlamp
      // Warm face + oil smudge + confident grin
      px(ctx, 8, 9, '#c69572', 8, 7);
      px(ctx, 9, 10, '#1e293b', 2, 2);
      px(ctx, 13, 10, '#1e293b', 2, 2);
      px(ctx, 10, 14, '#fef3c7', 4, 1);
      px(ctx, 6, 11, '#475569', 2, 4); // radio earcup
      px(ctx, 1, 1, '#67b896', 4, 1); px(ctx, 1, 1, '#67b896', 1, 4);
      px(ctx, 19, 22, '#67b896', 4, 1); px(ctx, 22, 19, '#67b896', 1, 4);
    } else {
      // GHOST-7 // AI: glitching phosphor-green CRT skull/wireframe silhouette
      glow(ctx, 12, 12, 12, 'rgba(5,255,161,0.30)');
      px(ctx, 6, 4, '#0c3324', 12, 14);
      px(ctx, 7, 5, '#13523a', 10, 12);
      // Glitch horizontal shift bars
      px(ctx, 4, 7, '#05ffa1', 15, 1);
      px(ctx, 6, 14, '#05ffa1', 14, 1);
      px(ctx, 5, 19, '#0f4733', 14, 3);
      // Glowing hollow data eyes + waveform mouth
      px(ctx, 8, 9, '#05ffa1', 3, 3);
      px(ctx, 13, 9, '#05ffa1', 3, 3);
      px(ctx, 9, 10, '#ffffff', 1, 1);
      px(ctx, 14, 10, '#ffffff', 1, 1);
      px(ctx, 9, 15, '#67b896', 6, 2);
      px(ctx, 10, 15, '#0a0f12', 1, 2);
      px(ctx, 13, 15, '#0a0f12', 1, 2);
      px(ctx, 1, 1, '#05ffa1', 4, 1); px(ctx, 1, 1, '#05ffa1', 1, 4);
      px(ctx, 19, 22, '#05ffa1', 4, 1); px(ctx, 22, 19, '#05ffa1', 1, 4);
    }
    return c;
  }

  return {
    getMachineIconURL(id) {
      const k = 'm_' + id;
      if (!cache[k]) cache[k] = bakeMachineIcon(id).toDataURL();
      return cache[k];
    },
    getItemSprite(id) {
      const k = 'i_' + id;
      if (!cache[k]) cache[k] = bakeItem(id);
      return cache[k];
    },
    getNovaPortraitURL() {
      if (!cache.nova) cache.nova = bakeNovaPortrait().toDataURL();
      return cache.nova;
    },
    getCharacterPortraitURL(key) {
      const k = 'char_' + key;
      if (!cache[k]) cache[k] = bakeCharacterPortrait(key).toDataURL();
      return cache[k];
    }
  };
})();
