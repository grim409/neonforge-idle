// ============================================================================
// NEONFORGE — Boot, frame loop, and everything phones do to a web page:
// locking, backgrounding, killing the tab.
// ============================================================================
import { GameUI } from './ui.js';

const engine = new GameEngine();
engine.loadGame();
ICONS.install();
const ui = new GameUI(engine);
window.__NEONFORGE__ = { engine, ui };

let last = performance.now(), hud = 0, awaySince = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  if (raw < 1 / 70) return;                 // 120 Hz screens: save the battery, 60 fps is plenty
  last = now;
  const dt = Math.min(0.1, raw);
  engine.step(dt);
  if (ui.world) ui.world.render(dt);
  ui.frame(dt);
  if ((hud += dt) >= 0.1) { hud = 0; ui.refresh(); }
}

// A locked phone stops running the page. Save on the way out, and pay for the
// missing time on the way back in.
function leave() {
  if (awaySince) return;
  awaySince = Date.now();
  engine.setLever(false);
  engine.saveGame();
}
function back() {
  if (!awaySince) return;
  const secs = (Date.now() - awaySince) / 1000;
  awaySince = 0; last = performance.now();
  if (engine.applyAway(secs)) ui.showOffline();
}
document.addEventListener('visibilitychange', () => (document.hidden ? leave() : back()));
window.addEventListener('pagehide', leave);
window.addEventListener('pageshow', back);
window.addEventListener('beforeunload', () => engine.saveGame());

const start = () => requestAnimationFrame(t => { last = t; frame(t + 17); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(start, start); else start();
