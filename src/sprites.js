// ============================================================================
// NEONFORGE // SECTOR-09 — Procedural Pixel-Art Sprite Bakery
// Detailed 20x20 machine icons & 8x8/10x10 item sprites with shading & glow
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

  function box(ctx, x, y, w, h, base, hi, lo) {
    px(ctx, x, y, '#070a12', w, h);
    px(ctx, x + 1, y + 1, base, w - 2, h - 2);
    px(ctx, x + 1, y + 1, hi, w - 2, 1);
    px(ctx, x + 1, y + 1, hi, 1, h - 2);
    px(ctx, x + 1, y + h - 2, lo, w - 2, 1);
    px(ctx, x + w - 2, y + 1, lo, 1, h - 2);
  }

  function bakeMachineIcon(id) {
    const { c, ctx } = make(20, 20);
    switch (id) {
      case 'scrap_bot':
        box(ctx, 2, 2, 16, 16, '#213044', '#3d587a', '#111926');
        px(ctx, 4, 15, '#eab308', 2, 2); px(ctx, 8, 15, '#eab308', 2, 2); px(ctx, 12, 15, '#eab308', 2, 2);
        px(ctx, 5, 5, '#09111c', 10, 8);
        px(ctx, 6, 7, '#00f0ff', 3, 3); px(ctx, 7, 7, '#ffffff', 1, 1);
        px(ctx, 11, 7, '#00f0ff', 3, 3); px(ctx, 12, 7, '#ffffff', 1, 1);
        px(ctx, 9, 1, '#64748b', 2, 2); px(ctx, 9, 0, '#00f0ff', 2, 1);
        break;
      case 'wafer_etcher':
        box(ctx, 2, 2, 16, 16, '#1b2d36', '#335869', '#0e191f');
        px(ctx, 4, 4, '#07141c', 12, 11);
        px(ctx, 6, 10, '#0f766e', 8, 4);
        px(ctx, 7, 11, '#2dd4bf', 6, 2);
        px(ctx, 9, 4, '#94a3b8', 2, 3);
        px(ctx, 9, 7, '#00f0ff', 2, 4);
        px(ctx, 10, 7, '#ffffff', 1, 4);
        break;
      case 'optic_spinner':
        box(ctx, 2, 2, 16, 16, '#2a1d36', '#4d3563', '#140d1c');
        px(ctx, 5, 4, '#0b0714', 10, 12);
        px(ctx, 6, 5, '#9d174d', 8, 10);
        px(ctx, 7, 6, '#f472b6', 6, 2);
        px(ctx, 7, 9, '#f472b6', 6, 2);
        px(ctx, 7, 12, '#f472b6', 6, 2);
        px(ctx, 9, 6, '#ffffff', 2, 8);
        break;
      case 'deck_stamper':
        box(ctx, 2, 2, 16, 16, '#2e261f', '#574738', '#17120e');
        px(ctx, 4, 4, '#0f0c0a', 12, 12);
        px(ctx, 5, 5, '#78716c', 10, 3);
        px(ctx, 6, 9, '#d97706', 8, 4);
        px(ctx, 7, 10, '#ffb000', 6, 2);
        px(ctx, 8, 10, '#00f0ff', 3, 1);
        px(ctx, 5, 13, '#57534e', 10, 2);
        break;
      case 'synapse_loom':
        box(ctx, 2, 2, 16, 16, '#132b23', '#235243', '#091712');
        px(ctx, 5, 4, '#04140e', 10, 12);
        px(ctx, 6, 5, '#065f46', 8, 10);
        px(ctx, 7, 6, '#05ffa1', 2, 2); px(ctx, 11, 8, '#05ffa1', 2, 2);
        px(ctx, 7, 10, '#05ffa1', 2, 2); px(ctx, 11, 12, '#05ffa1', 2, 2);
        px(ctx, 9, 8, '#ffffff', 2, 4);
        break;
      case 'drone_foundry':
        box(ctx, 2, 2, 16, 16, '#1a293a', '#314f6e', '#0c141d');
        px(ctx, 4, 4, '#0a121c', 12, 12);
        px(ctx, 5, 6, '#38bdf8', 4, 1); px(ctx, 11, 6, '#38bdf8', 4, 1);
        px(ctx, 5, 13, '#38bdf8', 4, 1); px(ctx, 11, 13, '#38bdf8', 4, 1);
        px(ctx, 7, 7, '#64748b', 6, 6);
        px(ctx, 8, 8, '#00f0ff', 4, 4);
        px(ctx, 9, 9, '#ffffff', 2, 2);
        break;
      case 'quantum_forge':
        box(ctx, 1, 1, 18, 18, '#261426', '#4d264d', '#120812');
        px(ctx, 4, 4, '#0a040c', 12, 12);
        px(ctx, 5, 5, '#881337', 10, 10);
        px(ctx, 7, 7, '#ff2a6d', 6, 6);
        px(ctx, 8, 8, '#00f0ff', 4, 4);
        px(ctx, 9, 9, '#ffffff', 2, 2);
        px(ctx, 4, 4, '#00f0ff', 2, 2); px(ctx, 14, 14, '#facc15', 2, 2);
        break;
      case 'singularity_core':
        box(ctx, 1, 1, 18, 18, '#2a220e', '#634f1d', '#141006');
        px(ctx, 2, 2, '#facc15', 16, 1); px(ctx, 2, 17, '#facc15', 16, 1);
        px(ctx, 4, 4, '#050507', 12, 12);
        px(ctx, 5, 5, '#eab308', 10, 10);
        px(ctx, 6, 6, '#fef08a', 8, 8);
        px(ctx, 8, 8, '#000000', 4, 4);
        px(ctx, 9, 4, '#ffffff', 2, 2); px(ctx, 9, 14, '#ffffff', 2, 2);
        break;
    }
    return c;
  }

  function bakeItem(id) {
    const { c, ctx } = make(10, 10);
    const m = MACHINE_MAP[id];
    const col = m ? m.color : '#00f0ff';
    const acc = m ? m.accent : '#ffffff';
    px(ctx, 1, 2, '#070a12', 8, 7);
    px(ctx, 2, 3, col, 6, 5);
    px(ctx, 2, 3, acc, 6, 1);
    px(ctx, 3, 5, '#0b1220', 4, 2);
    px(ctx, 4, 5, '#ffffff', 2, 1);
    return c;
  }

  function bakeNovaPortrait() {
    const { c, ctx } = make(24, 24);
    // Dark tactical backdrop + scan accent
    px(ctx, 0, 0, '#070b14', 24, 24);
    px(ctx, 1, 1, '#0e172a', 22, 22);
    px(ctx, 2, 2, '#142542', 20, 1);
    // Tactical cyber-jacket shoulders + glowing collar
    px(ctx, 4, 18, '#1e293b', 16, 5);
    px(ctx, 6, 17, '#334155', 12, 6);
    px(ctx, 8, 17, '#00f0ff', 8, 2);
    px(ctx, 9, 19, '#0f172a', 6, 4);
    // Cybernetic hair / hood silhouette
    px(ctx, 6, 4, '#111827', 12, 12);
    px(ctx, 5, 6, '#1e293b', 14, 9);
    px(ctx, 7, 3, '#ff2a6d', 10, 2); // Neon hair streak
    px(ctx, 6, 5, '#e11d48', 3, 4);
    // Face
    px(ctx, 8, 7, '#cbd5e1', 8, 9);
    px(ctx, 9, 15, '#94a3b8', 6, 2);
    // Iconic glowing Cyberpunk Visor
    px(ctx, 7, 9, '#04121c', 10, 4);
    px(ctx, 8, 10, '#00f0ff', 8, 2);
    px(ctx, 9, 10, '#ffffff', 3, 1);
    px(ctx, 14, 10, '#99faff', 2, 1);
    // Headset comm LED
    px(ctx, 5, 11, '#475569', 2, 3);
    px(ctx, 5, 12, '#05ffa1', 1, 1);
    px(ctx, 17, 11, '#475569', 2, 3);
    // Subtle smile & corner frame pips
    px(ctx, 11, 14, '#475569', 2, 1);
    px(ctx, 1, 1, '#00f0ff', 3, 1); px(ctx, 1, 1, '#00f0ff', 1, 3);
    px(ctx, 20, 22, '#00f0ff', 3, 1); px(ctx, 22, 20, '#00f0ff', 1, 3);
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
    }
  };
})();
