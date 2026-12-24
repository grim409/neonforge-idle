// ============================================================================
// NEONFORGE // SECTOR-09 — Main Game Loop Bootstrapper
// ============================================================================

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

    if (ui.activeTab === 'factory' && ui.renderer) {
      ui.renderer.render(dt);
    }

    hudAccum += dt;
    if (hudAccum >= 0.14) {
      hudAccum = 0;
      ui.refreshHUD();
    }

    requestAnimationFrame(frame);
  }

  // Keep simulation ticking gently even when tab is backgrounded
  setInterval(() => {
    if (document.hidden) {
      engine.step(0.1);
    }
  }, 120);

  window.addEventListener('beforeunload', () => engine.saveGame());
  requestAnimationFrame(frame);
})();
