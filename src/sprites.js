// ============================================================================
// NEONFORGE // SECTOR-09 — Detailed Procedural Pixel-Art Sprite Engine
// Renders 24x24 animated pixel-art building sprites & 10x10 item sprites onto
// offscreen canvases with crisp nearest-neighbor scaling.
// ============================================================================

const SpriteAtlas = (() => {
  const cache = {};
  const TILE_PX = 24;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  function px(ctx, x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  // Draw a detailed beveled cyberpunk metal chassis
  function drawChassis(ctx, x, y, w, h, base = '#222b3a', light = '#364359', dark = '#121824', border = '#080b12') {
    px(ctx, x, y, border, w, h);
    px(ctx, x + 1, y + 1, base, w - 2, h - 2);
    // top/left bevel highlight
    px(ctx, x + 1, y + 1, light, w - 2, 1);
    px(ctx, x + 1, y + 1, light, 1, h - 2);
    // bottom/right shadow
    px(ctx, x + 1, y + h - 2, dark, w - 2, 1);
    px(ctx, x + w - 2, y + 1, dark, 1, h - 2);
    // corner rivets
    px(ctx, x + 2, y + 2, '#52637d', 1, 1);
    px(ctx, x + w - 3, y + 2, '#52637d', 1, 1);
    px(ctx, x + 2, y + h - 3, '#52637d', 1, 1);
    px(ctx, x + w - 3, y + h - 3, '#52637d', 1, 1);
  }

  // Draw hazard stripe band
  function drawHazard(ctx, x, y, w, h) {
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++) {
        px(ctx, x + i, y + j, ((i + j) % 4 < 2) ? '#eab308' : '#18181b');
      }
    }
  }

  // Draw directional output port indicator (always facing EAST on base sprite; rotated on draw)
  function drawOutputPort(ctx, color = '#00f0ff') {
    px(ctx, 21, 9, '#090d14', 3, 6);
    px(ctx, 21, 10, '#334155', 2, 4);
    px(ctx, 22, 11, color, 2, 2);
  }

  // ---- FLOOR & VEIN TILES ----
  function bakeFloor(variant, vein) {
    const { c, ctx } = makeCanvas(TILE_PX, TILE_PX);
    // Deep industrial metallic floor
    px(ctx, 0, 0, '#0d121b', 24, 24);
    px(ctx, 0, 0, '#131a27', 23, 23);
    px(ctx, 1, 1, '#0f1520', 21, 21);

    // Grating ridges
    for (let i = 3; i < 21; i += 4) {
      px(ctx, 2, i, '#151e2e', 20, 1);
    }
    // Corner bolts
    px(ctx, 2, 2, '#233047'); px(ctx, 21, 2, '#233047');
    px(ctx, 2, 21, '#233047'); px(ctx, 21, 21, '#233047');

    // Subtle micro-details by variant
    if (variant === 1) {
      px(ctx, 6, 11, '#1a2538', 5, 2);
      px(ctx, 15, 16, '#1a2538', 4, 1);
    } else if (variant === 2) {
      px(ctx, 4, 18, '#172235', 14, 1);
      px(ctx, 10, 5, '#0b3540', 2, 1);
    } else if (variant === 3) {
      px(ctx, 12, 2, '#162033', 1, 19);
      px(ctx, 18, 8, '#1e293b', 2, 2);
    }

    // Resource Veins
    if (vein === 'silicon') {
      // Glowing cyan crystalline fissure
      px(ctx, 4, 12, '#042f40', 16, 8);
      px(ctx, 6, 7, '#064e63', 12, 11);
      // Crystals
      px(ctx, 7, 9, '#0891b2', 3, 7);
      px(ctx, 8, 7, '#00f0ff', 2, 6);
      px(ctx, 8, 8, '#cffafe', 1, 2);
      px(ctx, 12, 10, '#06b6d4', 4, 6);
      px(ctx, 13, 8, '#22d3ee', 2, 5);
      px(ctx, 14, 9, '#ecfeff', 1, 2);
      px(ctx, 15, 13, '#00f0ff', 2, 4);
      px(ctx, 5, 14, '#0891b2', 2, 3);
    } else if (vein === 'alloy') {
      // Industrial metallic amber/iron ore deposit
      px(ctx, 4, 8, '#2b1810', 16, 11);
      px(ctx, 6, 6, '#432012', 12, 13);
      px(ctx, 6, 9, '#b45309', 5, 5);
      px(ctx, 7, 8, '#f59e0b', 3, 3);
      px(ctx, 8, 8, '#fde68a', 1, 1);
      px(ctx, 12, 11, '#c2410c', 6, 5);
      px(ctx, 13, 10, '#fb923c', 4, 3);
      px(ctx, 14, 11, '#ffedd5', 2, 1);
      px(ctx, 8, 15, '#9a3412', 4, 3);
    } else if (vein === 'cryo') {
      // Bubbling sub-zero cryo fissure
      px(ctx, 4, 6, '#0c2742', 16, 12);
      px(ctx, 6, 8, '#0369a1', 12, 8);
      px(ctx, 8, 9, '#38bdf8', 8, 6);
      px(ctx, 9, 10, '#bae6fd', 4, 3);
      px(ctx, 10, 11, '#ffffff', 2, 1);
      px(ctx, 6, 6, '#7dd3fc', 2, 1);
      px(ctx, 16, 16, '#7dd3fc', 2, 1);
      px(ctx, 14, 8, '#e0f2fe', 2, 2);
    }
    return c;
  }

  // ---- CONVEYOR BELT (Facing EAST, 4 frames, 4 speed tiers) ----
  function bakeBelt(tier, frame) {
    const { c, ctx } = makeCanvas(TILE_PX, TILE_PX);
    const trims = ['#475569', '#00f0ff', '#ffb000', '#05ffa1'];
    const glow = trims[Math.min(tier, 3)];

    // Outer frame rails (top & bottom)
    px(ctx, 0, 2, '#090d14', 24, 20);
    px(ctx, 0, 3, '#334155', 24, 2);
    px(ctx, 0, 19, '#334155', 24, 2);
    // Glowing trim line on rails
    px(ctx, 0, 4, glow, 24, 1);
    px(ctx, 0, 19, glow, 24, 1);
    // Rail rivets
    for (let x = 2; x < 24; x += 6) {
      px(ctx, x, 3, '#64748b');
      px(ctx, x, 20, '#64748b');
    }

    // Belt bed
    px(ctx, 0, 5, '#131926', 24, 14);
    // Animated treads scrolling east
    const shift = (frame * 2) % 6;
    for (let x = -6 + shift; x < 24; x += 6) {
      px(ctx, x, 6, '#1e293b', 2, 12);
      px(ctx, x + 2, 6, '#0f172a', 1, 12);
    }

    // Animated directional chevron arrows
    const arrowPositions = [((frame * 2) % 12) + 2, ((frame * 2) % 12) + 14];
    for (const ax of arrowPositions) {
      const rx = ax % 24;
      px(ctx, rx, 9, glow, 1, 1);
      px(ctx, rx + 1, 10, glow, 1, 1);
      px(ctx, rx + 2, 11, glow, 1, 2);
      px(ctx, rx + 1, 13, glow, 1, 1);
      px(ctx, rx, 14, glow, 1, 1);
    }
    return c;
  }

  // ---- BUILDING SPRITES (24x24, 4 animation frames, default facing EAST) ----
  function bakeBuilding(id, frame) {
    const { c, ctx } = makeCanvas(TILE_PX, TILE_PX);
    const pulse = (frame % 2 === 0);

    switch (id) {
      case 'splitter': {
        drawChassis(ctx, 2, 2, 20, 20, '#1e293b', '#475569', '#0f172a');
        // 4-way port openings
        px(ctx, 9, 1, '#090d14', 6, 3); px(ctx, 10, 2, '#05ffa1', 4, 1);
        px(ctx, 9, 20, '#090d14', 6, 3); px(ctx, 10, 21, '#05ffa1', 4, 1);
        px(ctx, 1, 9, '#090d14', 3, 6); px(ctx, 2, 10, '#05ffa1', 1, 4);
        px(ctx, 20, 9, '#090d14', 3, 6); px(ctx, 21, 10, '#05ffa1', 1, 4);
        // Rotating flux core
        px(ctx, 7, 7, '#0b1220', 10, 10);
        px(ctx, 8, 8, '#064e3b', 8, 8);
        const cx = 11 + (frame === 1 ? 1 : frame === 3 ? -1 : 0);
        const cy = 11 + (frame === 2 ? 1 : frame === 0 ? -1 : 0);
        px(ctx, 10, 10, '#05ffa1', 4, 4);
        px(ctx, cx, cy, '#ffffff', 2, 2);
        break;
      }

      case 'miner_si':
      case 'miner_fe':
      case 'tap_cy': {
        const tint = id === 'miner_si' ? '#00f0ff' : id === 'miner_fe' ? '#ff8c42' : '#38bdf8';
        const darkTint = id === 'miner_si' ? '#0e7490' : id === 'miner_fe' ? '#9a3412' : '#0369a1';
        drawChassis(ctx, 2, 2, 19, 20, '#243044', '#3f5170', '#131a27');
        drawHazard(ctx, 3, 18, 17, 2);
        drawOutputPort(ctx, tint);

        // Reciprocating drill / pump housing
        const bob = (frame === 1 || frame === 2) ? 1 : 0;
        px(ctx, 5, 4, '#0c111c', 11, 12);
        // Piston arms
        px(ctx, 6, 5 + bob, '#64748b', 2, 8);
        px(ctx, 13, 5 + bob, '#64748b', 2, 8);
        // Central core / drill bit
        px(ctx, 8, 5, darkTint, 5, 10);
        px(ctx, 9, 6 + bob, tint, 3, 7);
        px(ctx, 10, 7 + bob, '#ffffff', 1, 3);
        // Status LED
        px(ctx, 17, 4, pulse ? tint : '#1e293b', 2, 2);
        // Sparks on frame 2
        if (frame === 2) {
          px(ctx, 7, 14, '#fef08a'); px(ctx, 13, 13, tint);
        }
        break;
      }

      case 'smelter': {
        drawChassis(ctx, 2, 2, 19, 20, '#2b242c', '#4a3d4c', '#161118');
        drawOutputPort(ctx, '#ff8c42');
        // Smokestacks on left
        px(ctx, 4, 4, '#475569', 3, 5); px(ctx, 5, 4, '#1e293b', 1, 2);
        px(ctx, 4, 14, '#475569', 3, 5); px(ctx, 5, 14, '#1e293b', 1, 2);
        // Furnace fire core
        px(ctx, 8, 5, '#09090b', 11, 14);
        px(ctx, 9, 6, '#7c2d12', 9, 12);
        px(ctx, 10, 8, '#ea580c', 7, 8);
        const fh = frame % 2 === 0 ? 5 : 6;
        px(ctx, 11, 14 - fh, '#facc15', 5, fh);
        px(ctx, 12, 12 - (frame % 2), '#ffffff', 3, 2);
        // Iron grate bars
        px(ctx, 9, 9, '#27272a', 9, 1);
        px(ctx, 9, 13, '#27272a', 9, 1);
        // Heat LED
        px(ctx, 18, 3, '#ff2a6d', 2, 1);
        break;
      }

      case 'wafer_fab': {
        drawChassis(ctx, 2, 2, 19, 20, '#1e2a38', '#39516b', '#0f1620');
        drawOutputPort(ctx, '#2dd4bf');
        // Cleanroom glass viewport
        px(ctx, 5, 5, '#08121c', 13, 14);
        px(ctx, 6, 6, '#0d2638', 11, 12);
        // Silicon wafer disc inside
        px(ctx, 8, 8, '#0f766e', 7, 8);
        px(ctx, 9, 9, '#2dd4bf', 5, 6);
        px(ctx, 10, 10, '#0d9488', 3, 4);
        // Animated UV laser gantry sweeping horizontally
        const lx = 7 + (frame * 2);
        px(ctx, lx, 6, '#94a3b8', 1, 12);
        px(ctx, lx, 10, '#00f0ff', 1, 4);
        px(ctx, lx, 11, '#ffffff', 1, 2);
        break;
      }

      case 'refinery': {
        drawChassis(ctx, 2, 2, 19, 20, '#231f33', '#3f385c', '#12101c');
        drawOutputPort(ctx, '#f472b6');
        // Cryo tank (top)
        px(ctx, 4, 4, '#0c4a6e', 6, 6);
        px(ctx, 5, 5, '#38bdf8', 4, 4);
        px(ctx, 6, 5, '#e0f2fe', 1, 2);
        // Spinning optic spool (center-right)
        px(ctx, 11, 5, '#111827', 8, 14);
        px(ctx, 12, 6, '#831843', 6, 12);
        const shift = frame % 2;
        for (let y = 7 + shift; y < 17; y += 2) {
          px(ctx, 13, y, '#f472b6', 4, 1);
        }
        px(ctx, 14, 9 + shift, '#ffffff', 2, 2);
        // Lower conduit pipe
        px(ctx, 5, 12, '#475569', 5, 6);
        px(ctx, 6, 13, pulse ? '#00f0ff' : '#0284c7', 3, 4);
        break;
      }

      case 'circuit_press': {
        drawChassis(ctx, 2, 2, 19, 20, '#292524', '#4d4642', '#141211');
        drawHazard(ctx, 3, 3, 17, 2);
        drawOutputPort(ctx, '#ffb000');
        // Press bed
        px(ctx, 5, 6, '#0c0a09', 13, 13);
        // Animated hydraulic stamper closing in
        const squeeze = (frame === 1 || frame === 2) ? 2 : 0;
        px(ctx, 6, 7 + squeeze, '#78716c', 11, 3);
        px(ctx, 6, 15 - squeeze, '#78716c', 11, 3);
        // Gold circuit glow between plates
        px(ctx, 8, 11, '#b45309', 7, 3);
        px(ctx, 9, 11, '#ffb000', 5, 2);
        if (squeeze > 0) {
          px(ctx, 10, 11, '#ffffff', 3, 2);
        }
        break;
      }

      case 'bio_loom': {
        drawChassis(ctx, 2, 2, 19, 20, '#132a24', '#234d42', '#091713');
        drawOutputPort(ctx, '#05ffa1');
        // Bioluminescent synaptic chamber
        px(ctx, 5, 5, '#04120e', 13, 14);
        px(ctx, 6, 6, '#064e3b', 11, 12);
        // Animated double helix weaving
        for (let i = 0; i < 10; i++) {
          const wave = Math.round(Math.sin((i + frame * 1.5) * 0.8) * 3);
          px(ctx, 11 + wave, 7 + i, '#05ffa1', 2, 1);
          px(ctx, 11 - wave, 7 + i, '#34d399', 1, 1);
        }
        px(ctx, 11, 11, '#ffffff', 2, 2);
        break;
      }

      case 'qcore_fab': {
        drawChassis(ctx, 1, 1, 20, 22, '#1f1629', '#3e2b54', '#0e0a14');
        drawOutputPort(ctx, '#ff2a6d');
        // Containment rings
        px(ctx, 4, 4, '#09050f', 14, 16);
        px(ctx, 5, 5, '#4c0519', 12, 14);
        px(ctx, 7, 7, '#9f1239', 8, 10);
        // Levitating Q-Core orb
        px(ctx, 9, 9, '#ff2a6d', 4, 6);
        px(ctx, 10, 10, '#fda4af', 2, 4);
        px(ctx, 10, 11, '#ffffff', 2, 2);
        // Orbiting quantum particles
        const ox = [6, 15, 15, 6][frame];
        const oy = [6, 6, 16, 16][frame];
        px(ctx, ox, oy, '#00f0ff', 2, 2);
        px(ctx, 21 - ox, 22 - oy, '#facc15', 2, 2);
        break;
      }

      case 'singularity_loom': {
        drawChassis(ctx, 1, 1, 20, 22, '#241e10', '#5c4b21', '#120e07');
        // Gold filigree trim
        px(ctx, 2, 2, '#facc15', 18, 1);
        px(ctx, 2, 21, '#facc15', 18, 1);
        drawOutputPort(ctx, '#facc15');
        // Event horizon vortex
        px(ctx, 4, 4, '#050507', 14, 16);
        px(ctx, 6, 6, '#713f12', 10, 12);
        px(ctx, 7, 7, '#eab308', 8, 10);
        px(ctx, 8, 8, '#fef08a', 6, 8);
        // Black singularity core
        px(ctx, 9, 10, '#000000', 4, 4);
        // Animated corona flares
        if (frame % 2 === 0) {
          px(ctx, 10, 5, '#ffffff', 2, 2);
          px(ctx, 10, 17, '#ffffff', 2, 2);
        } else {
          px(ctx, 5, 11, '#00f0ff', 2, 2);
          px(ctx, 15, 11, '#ff2a6d', 2, 2);
        }
        break;
      }

      case 'export': {
        drawChassis(ctx, 1, 1, 22, 22, '#182436', '#2e4666', '#0c131d');
        // 4 corner laser emitter pylons
        px(ctx, 3, 3, '#00f0ff', 3, 3);
        px(ctx, 18, 3, '#00f0ff', 3, 3);
        px(ctx, 3, 18, '#00f0ff', 3, 3);
        px(ctx, 18, 18, '#00f0ff', 3, 3);
        // Center holographic uplink pad
        px(ctx, 6, 6, '#051525', 12, 12);
        const r = frame % 2 === 0 ? 1 : 0;
        px(ctx, 7 + r, 7 + r, '#0284c7', 10 - r * 2, 10 - r * 2);
        px(ctx, 9, 9, '#00f0ff', 6, 6);
        px(ctx, 10, 10, '#ffffff', 4, 4);
        // Upward arrow glyph
        px(ctx, 11, 8, '#05ffa1', 2, 2);
        break;
      }

      case 'lab': {
        drawChassis(ctx, 1, 1, 22, 22, '#1a2035', '#34416b', '#0d111e');
        // Server racks left & right
        px(ctx, 3, 4, '#090d16', 4, 16);
        px(ctx, 17, 4, '#090d16', 4, 16);
        for (let y = 5; y < 19; y += 3) {
          px(ctx, 4, y, ((y + frame) % 2 === 0) ? '#00f0ff' : '#05ffa1', 2, 1);
          px(ctx, 18, y, ((y + frame) % 2 === 1) ? '#ffb000' : '#00f0ff', 2, 1);
        }
        // Central holographic data prism
        px(ctx, 8, 5, '#071426', 8, 14);
        const bob = frame % 2;
        px(ctx, 10, 7 + bob, '#38bdf8', 4, 8);
        px(ctx, 11, 6 + bob, '#00f0ff', 2, 10);
        px(ctx, 11, 9 + bob, '#ffffff', 2, 3);
        break;
      }

      case 'drone_hub': {
        drawChassis(ctx, 1, 1, 22, 22, '#1d2834', '#384c63', '#0e141b');
        // Landing pad octagon
        px(ctx, 4, 4, '#0f172a', 16, 16);
        // Yellow pad lines & H glyph
        px(ctx, 5, 5, '#eab308', 14, 1);
        px(ctx, 5, 18, '#eab308', 14, 1);
        px(ctx, 8, 8, '#cbd5e1', 2, 8);
        px(ctx, 14, 8, '#cbd5e1', 2, 8);
        px(ctx, 10, 11, '#cbd5e1', 4, 2);
        // Blinking strobe beacons in corners
        const strobe = frame === 0 ? '#05ffa1' : frame === 2 ? '#00f0ff' : '#1e293b';
        px(ctx, 3, 3, strobe, 2, 2);
        px(ctx, 19, 3, strobe, 2, 2);
        px(ctx, 3, 19, strobe, 2, 2);
        px(ctx, 19, 19, strobe, 2, 2);
        break;
      }

      case 'generator': {
        drawChassis(ctx, 2, 2, 20, 20, '#2b2620', '#4d4438', '#14120f');
        drawHazard(ctx, 3, 19, 18, 2);
        // Engine block & animated pistons
        px(ctx, 4, 4, '#111827', 16, 13);
        const p1 = (frame % 2 === 0) ? 0 : 2;
        const p2 = (frame % 2 === 0) ? 2 : 0;
        px(ctx, 6, 5 + p1, '#94a3b8', 4, 8);
        px(ctx, 7, 6 + p1, '#ffb000', 2, 4);
        px(ctx, 14, 5 + p2, '#94a3b8', 4, 8);
        px(ctx, 15, 6 + p2, '#ffb000', 2, 4);
        // Center lightning emblem
        px(ctx, 11, 7, '#facc15', 2, 4);
        px(ctx, 10, 10, '#fef08a', 4, 2);
        px(ctx, 11, 12, '#facc15', 2, 3);
        break;
      }

      case 'plasma_gen': {
        drawChassis(ctx, 1, 1, 22, 22, '#162336', '#2c4669', '#0a111c');
        // Torus magnetic reactor
        px(ctx, 4, 4, '#07111e', 16, 16);
        px(ctx, 5, 5, '#0369a1', 14, 14);
        px(ctx, 7, 7, '#00f0ff', 10, 10);
        px(ctx, 9, 9, '#07111e', 6, 6);
        // Spinning white-hot plasma arc
        const pts = [[7, 7], [15, 7], [15, 15], [7, 15]];
        const p = pts[frame];
        px(ctx, p[0], p[1], '#ffffff', 2, 2);
        const p2 = pts[(frame + 2) % 4];
        px(ctx, p2[0], p2[1], '#e0f2fe', 2, 2);
        // Containment clamps
        px(ctx, 11, 2, '#64748b', 2, 4);
        px(ctx, 11, 18, '#64748b', 2, 4);
        px(ctx, 2, 11, '#64748b', 4, 2);
        px(ctx, 18, 11, '#64748b', 4, 2);
        break;
      }

      case 'beacon': {
        drawChassis(ctx, 2, 2, 20, 20, '#2a1626', '#52294a', '#140a12');
        // Tesla coil rings
        px(ctx, 5, 5, '#120710', 14, 14);
        const ring = frame % 2 === 0 ? '#ff2a6d' : '#f43f5e';
        px(ctx, 6, 6, '#881337', 12, 12);
        px(ctx, 8, 8, ring, 8, 8);
        px(ctx, 10, 10, '#ffffff', 4, 4);
        // Corner arcs
        if (frame === 1 || frame === 3) {
          px(ctx, 4, 4, '#fda4af', 2, 2);
          px(ctx, 18, 18, '#fda4af', 2, 2);
        } else {
          px(ctx, 18, 4, '#fda4af', 2, 2);
          px(ctx, 4, 18, '#fda4af', 2, 2);
        }
        break;
      }

      case 'cooler': {
        drawChassis(ctx, 2, 2, 20, 20, '#162836', '#2b4f6b', '#0b141c');
        // Cooling fan shroud
        px(ctx, 5, 5, '#08131d', 14, 14);
        // Spinning fan blades
        if (frame % 2 === 0) {
          px(ctx, 11, 6, '#38bdf8', 2, 12);
          px(ctx, 6, 11, '#38bdf8', 12, 2);
        } else {
          for (let i = 0; i < 10; i++) {
            px(ctx, 7 + i, 7 + i, '#7dd3fc', 2, 1);
            px(ctx, 16 - i, 7 + i, '#7dd3fc', 2, 1);
          }
        }
        px(ctx, 10, 10, '#e0f2fe', 4, 4);
        break;
      }
    }
    return c;
  }

  // ---- ITEM SPRITES (10x10 detailed pixel art) ----
  function bakeItem(id) {
    const { c, ctx } = makeCanvas(10, 10);
    switch (id) {
      case 'silicon': // Cyan crystal shard
        px(ctx, 4, 1, '#083344', 3, 8);
        px(ctx, 3, 3, '#083344', 5, 5);
        px(ctx, 4, 2, '#00f0ff', 2, 6);
        px(ctx, 3, 4, '#06b6d4', 4, 3);
        px(ctx, 4, 3, '#ffffff', 1, 2);
        break;
      case 'alloy': // Rusty orange ore chunk
        px(ctx, 2, 2, '#29150b', 6, 6);
        px(ctx, 3, 3, '#ea580c', 4, 4);
        px(ctx, 3, 3, '#fb923c', 2, 2);
        px(ctx, 6, 5, '#fed7aa', 1, 1);
        break;
      case 'cryo': // Blue glass coolant canister
        px(ctx, 3, 1, '#082f49', 4, 8);
        px(ctx, 4, 1, '#94a3b8', 2, 1);
        px(ctx, 3, 3, '#0284c7', 4, 5);
        px(ctx, 4, 4, '#38bdf8', 2, 3);
        px(ctx, 4, 4, '#ffffff', 1, 1);
        break;
      case 'steel': // Riveted Synth-Steel plate
        px(ctx, 1, 2, '#0f172a', 8, 6);
        px(ctx, 2, 3, '#94a3b8', 6, 4);
        px(ctx, 2, 3, '#f8fafc', 6, 1);
        px(ctx, 3, 5, '#475569', 1, 1);
        px(ctx, 6, 5, '#475569', 1, 1);
        break;
      case 'wafer': // Gold-pinned green/teal microchip
        px(ctx, 2, 2, '#042f2e', 6, 6);
        px(ctx, 1, 3, '#facc15', 1, 1); px(ctx, 1, 6, '#facc15', 1, 1);
        px(ctx, 8, 3, '#facc15', 1, 1); px(ctx, 8, 6, '#facc15', 1, 1);
        px(ctx, 3, 3, '#0d9488', 4, 4);
        px(ctx, 4, 4, '#2dd4bf', 2, 2);
        px(ctx, 4, 4, '#ffffff', 1, 1);
        break;
      case 'optic': // Magenta fiber spool
        px(ctx, 2, 2, '#4a044e', 6, 6);
        px(ctx, 3, 2, '#94a3b8', 4, 1);
        px(ctx, 3, 7, '#94a3b8', 4, 1);
        px(ctx, 3, 3, '#f472b6', 4, 4);
        px(ctx, 4, 4, '#ffffff', 2, 1);
        break;
      case 'deck': // Amber cyber-deck console
        px(ctx, 1, 2, '#1c1917', 8, 6);
        px(ctx, 2, 3, '#d97706', 6, 4);
        px(ctx, 3, 4, '#00f0ff', 4, 1);
        px(ctx, 3, 6, '#fef08a', 1, 1); px(ctx, 5, 6, '#fef08a', 2, 1);
        break;
      case 'neural': // Glowing emerald neural ring
        px(ctx, 2, 2, '#022c22', 6, 6);
        px(ctx, 3, 2, '#05ffa1', 4, 1);
        px(ctx, 3, 7, '#05ffa1', 4, 1);
        px(ctx, 2, 3, '#05ffa1', 1, 4);
        px(ctx, 7, 3, '#05ffa1', 1, 4);
        px(ctx, 4, 4, '#ffffff', 2, 2);
        break;
      case 'qcore': // Crimson/cyan quantum core
        px(ctx, 1, 1, '#4c0519', 8, 8);
        px(ctx, 2, 2, '#ff2a6d', 6, 6);
        px(ctx, 3, 3, '#00f0ff', 4, 4);
        px(ctx, 4, 4, '#ffffff', 2, 2);
        break;
      case 'aishard': // Radiant golden AI Shard prism
        px(ctx, 4, 0, '#713f12', 2, 10);
        px(ctx, 2, 2, '#713f12', 6, 6);
        px(ctx, 4, 1, '#facc15', 2, 8);
        px(ctx, 3, 3, '#fef08a', 4, 4);
        px(ctx, 4, 4, '#ffffff', 2, 2);
        px(ctx, 1, 4, '#00f0ff', 1, 2);
        px(ctx, 8, 4, '#ff2a6d', 1, 2);
        break;
    }
    return c;
  }

  // ---- FLYING DRONE SPRITE (12x12, 2 frames) ----
  function bakeDrone(frame) {
    const { c, ctx } = makeCanvas(12, 12);
    // Rotor blur
    const rc = frame === 0 ? '#00f0ff' : '#38bdf8';
    px(ctx, 0, 1, rc, 4, 1); px(ctx, 8, 1, rc, 4, 1);
    px(ctx, 0, 10, rc, 4, 1); px(ctx, 8, 10, rc, 4, 1);
    // Arms
    px(ctx, 2, 2, '#475569', 8, 8);
    px(ctx, 4, 2, '#00000000', 4, 8);
    // Re-draw clean X frame
    ctx.clearRect(0, 0, 12, 12);
    px(ctx, 0, 1, rc, 4, 1); px(ctx, 8, 1, rc, 4, 1);
    px(ctx, 0, 10, rc, 4, 1); px(ctx, 8, 10, rc, 4, 1);
    px(ctx, 2, 2, '#64748b', 2, 2); px(ctx, 8, 2, '#64748b', 2, 2);
    px(ctx, 2, 8, '#64748b', 2, 2); px(ctx, 8, 8, '#64748b', 2, 2);
    // Body
    px(ctx, 3, 3, '#0f172a', 6, 6);
    px(ctx, 4, 4, '#334155', 4, 4);
    px(ctx, 5, 5, frame === 0 ? '#05ffa1' : '#ffb000', 2, 2);
    return c;
  }

  return {
    getFloor(variant, vein) {
      const k = `fl_${variant}_${vein || 'n'}`;
      if (!cache[k]) cache[k] = bakeFloor(variant, vein);
      return cache[k];
    },
    getBelt(tier, frame) {
      const k = `bl_${tier}_${frame & 3}`;
      if (!cache[k]) cache[k] = bakeBelt(tier, frame & 3);
      return cache[k];
    },
    getBuilding(id, frame) {
      const k = `bd_${id}_${frame & 3}`;
      if (!cache[k]) cache[k] = bakeBuilding(id, frame & 3);
      return cache[k];
    },
    getItem(id) {
      const k = `it_${id}`;
      if (!cache[k]) cache[k] = bakeItem(id);
      return cache[k];
    },
    getDrone(frame) {
      const k = `dr_${frame & 1}`;
      if (!cache[k]) cache[k] = bakeDrone(frame & 1);
      return cache[k];
    },
    getIconDataURL(type, id) {
      const k = `url_${type}_${id}`;
      if (!cache[k]) {
        const src = type === 'item' ? this.getItem(id)
          : id === 'belt' ? this.getBelt(1, 0)
          : this.getBuilding(id, 0);
        cache[k] = src.toDataURL();
      }
      return cache[k];
    }
  };
})();
