// ============================================================================
// NEONFORGE // SECTOR-09 — 3D WebGL Main Game Loop
// ============================================================================

import './renderer3d.js';

(function bootNeonForge() {
  const engine = new GameEngine();
  engine.loadGame();

  const ui = new GameUI(engine);
  window.__NEONFORGE__ = { engine, ui };

  let lastTime = performance.now();
  let hudAccum = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    engine.step(dt);

    if (ui.renderer) {
      ui.renderer.render(dt);
    }

    hudAccum += dt;
    if (hudAccum >= 0.12) {
      hudAccum = 0;
      ui.refreshFast();
    }

    requestAnimationFrame(frame);
  }

  setInterval(() => {
    if (document.hidden) engine.step(0.1);
  }, 120);

  window.addEventListener('beforeunload', () => engine.saveGame());
  requestAnimationFrame(frame);
})();
