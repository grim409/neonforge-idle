// Headless sanity checks for the engine: node tools/check.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const store = {};
const ctx = vm.createContext({ window: {}, setTimeout, clearTimeout, setInterval, clearInterval, console, Math, Date, JSON, btoa, atob, escape, unescape, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } });
const load = f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), ctx, { filename: f });
load('data.js'); load('music.js'); load('engine.js');
const make = () => vm.runInContext('new GameEngine()', ctx);
const run = (e, secs) => { for (let i = 0; i < secs * 10; i++) e.step(0.1); };
const tests = {
  'a new game earns money on its own'() { const e = make(); run(e, 20); assert(e.credits > 15); },
  'buying takes exactly the quoted price'() { const e = make(); e.credits = 1e4; const c = e.getBulkCost('scrap_bot', 10); assert(e.buyMachine('scrap_bot', 10)); assert(Math.abs(e.credits - (1e4 - c)) < 1e-6); assert.equal(e.machines.scrap_bot, 11); },
  'you cannot spend what you do not have'() { const e = make(); e.credits = 1; assert(!e.buyMachine('scrap_bot', 1)); assert(!e.buyCoreStat('t_dmg', 1)); assert(!e.buyUpgrade('u_belt_1')); assert.equal(e.credits, 1); },
  'MAX never overspends'() { const e = make(); e.credits = 5e6; for (const m of ['scrap_bot', 'wafer_etcher']) { e.buyMachine(m, 'max'); assert(e.credits >= 0); } e.credits = 5e5; e.buyCoreStat('t_dmg', 'max'); assert(e.credits >= 0); },
  'steam pays only in the gold zone'() { const e = make(); e.setLever(true); run(e, 1); assert.equal(e.setLever(false).vented, false); e.boilerPsi = 0; e.setLever(true); run(e, 3); assert(e.isSweetSpot()); assert.equal(e.setLever(false).vented, true); assert(e.ventTimer > 0); },
  'holding too long overheats'() { const e = make(); e.setLever(true); run(e, 4.5); assert(e.overheatTimer > 0); assert(!e.leverHeld); assert(e.setLever(true).blocked); },
  'a broken shield is a setback, not a loss'() { const e = make(); e.runBestWave = 40; e.startWave(40); run(e, 60); assert(e.stats.breaches > 0); assert(e.wave < 40 && e.wave >= 1); assert.equal(e.runBestWave, 40); },
  'reboot wipes the run and keeps the rest'() { const e = make(); e.stats.runCredits = 1e9; e.chips = 7; e.labs.levels.l_value = 2; e.machines.wafer_etcher = 9; const g = e.getPendingShards(); assert(g > 0); assert(e.performReboot(0)); assert.equal(e.shards, g); assert.equal(e.chips, 7); assert.equal(e.labLvl('l_value'), 2); assert(!e.machines.wafer_etcher); assert.equal(e.stats.runCredits, 0); assert(!e.performReboot(0)); },
  'locked districts stay locked'() { const e = make(); e.stats.runCredits = 1e9; assert(!e.isDistrictUnlocked(1)); assert(!e.performReboot(1)); e.bestWave[0] = 41; assert(e.isDistrictUnlocked(1)); assert(e.performReboot(1)); assert.equal(e.district, 1); },
  'labs run on the wall clock, even while away'() { const e = make(); let t = 1e12; e.now = () => t; e.chips = 50; assert(e.startLab('l_value')); assert(!e.startLab('l_dmg')); t += e.getLabTime('l_value') * 1000 + 5; e.applyAway(4000); assert.equal(e.labLvl('l_value'), 1); assert.equal(e.labs.active.length, 0); },
  'offline pay is income x time x efficiency, capped'() { const e = make(); const b = e.getBaseCps(), c = e.credits; const r = e.applyAway(3600); assert(Math.abs(r.earned - b * 3600 * e.getOfflineEfficiency()) < 1e-6); assert(Math.abs(e.credits - c - r.earned) < 1e-6); assert(e.applyAway(1e7).capped); },
  'saves survive a round trip'() { const a = make(); a.credits = 12345; a.shards = 8; a.machines.wafer_etcher = 14; a.coreStats.t_dmg = 6; a.upgrades.u_belt_1 = true; a.labs.levels.l_dmg = 3; a.bestWave = [22]; a.saveGame(); const b = make(); assert(b.loadGame()); for (const k of ['shards', 'district']) assert.equal(b[k], a[k]); assert(b.credits >= 12345); assert.equal(b.machines.wafer_etcher, 14); assert.equal(b.statLvl('t_dmg'), 6); assert(b.hasUpgrade('u_belt_1')); assert.equal(b.labLvl('l_dmg'), 3); const c = make(); assert(c.importSaveString(a.exportSaveString())); assert.equal(c.shards, 8); assert(!c.importSaveString('garbage')); },
  'damaged saves never poison the game'() { for (const bad of ['{"v":4}', '{"v":4,"credits":"NaN","machines":{"scrap_bot":-5,"nope":3},"bestWave":"x"}', '[]', 'null', '{{{']) { store.neonforge_v4_save = bad; const e = make(); e.loadGame(); run(e, 3); assert(Number.isFinite(e.credits), bad); assert(Number.isFinite(e.getTotalCps()), bad); } delete store.neonforge_v4_save; },
  'old v3 saves are left alone and welcomed'() { store.neonforge_v3_save = '{"v":3,"reboots":3}'; const e = make(); e.loadGame(); assert.equal(e.chips, 40); assert.equal(store.neonforge_v3_save, '{"v":3,"reboots":3}'); const f = make(); f.loadGame(); assert.equal(f.chips, 40); },
  'every job, medal and radio call works'() {
    const e = make(); vm.runInContext('globalThis.R=RADIO_EVENTS; globalThis.M=MISSIONS', ctx);
    for (let i = 0; i < ctx.M.length + 12; i++) { e.jobs = []; e.missionIndex = i; const js = e.getJobs(); assert.equal(js.length, 3); for (const m of js) assert(m.desc && m.chips > 0 && m.target > 0, i); assert.equal(new Set(js.map(m => m.desc)).size, 3); }
    for (const r of ctx.R) for (const k of ['optA', 'optB']) { e.activeRadio = { ...r, life: 9 }; assert(e.resolveRadioChoice(k)); }
  },
  'a job you ignore never blocks the others'() {
    const e = make(); e.jobs = []; e.missionIndex = 200; e.getJobs(); const stuck = e.jobs[0].k; let claimed = 0;
    for (let n = 0; n < 40; n++) { const j = e.jobs[1]; j.base = -1e300; const c = e.chips; assert(e.claimJob(1)); assert(e.chips > c); claimed++; assert.equal(e.jobs.length, 3); assert.equal(e.jobs[0].k, stuck); }
    assert.equal(e.stats.jobs, claimed); assert(!e.claimJob(0) || e.jobs[0].k !== stuck);
  },
  'jobs survive a save, and older saves get three of them'() {
    const a = make(); a.jobs = []; a.missionIndex = 200; const want = a.getJobs().map(j => j.desc); a.saveGame(); const b = make(); b.loadGame(); assert.deepEqual(b.getJobs().map(j => j.desc), want);
    const raw = JSON.parse(store.neonforge_v4_save); delete raw.jobs; raw.missionIndex = 5; store.neonforge_v4_save = JSON.stringify(raw); const c = make(); c.loadGame(); assert.equal(c.getJobs()[0].k, 5); assert.equal(c.getJobs().length, 3);
    raw.jobs = [{ k: -1 }, { k: 'x' }, null, { k: 500 }, { k: 2 }]; store.neonforge_v4_save = JSON.stringify(raw); const d = make(); d.loadGame(); assert.equal(d.getJobs()[0].k, 2);
  },
  'after a break the raid holds until the sentry is stronger'() {
    const e = make(); e.startWave(23); e.breach(); assert.equal(e.wave, 19, 'never regroups on the boss at 20'); assert(e.hold); e.lockdown = 0;
    e.clearWave(); assert.equal(e.wave, 19); assert(e.getHoldProgress() < 0.2);
    e.coreStats.t_dmg = (e.coreStats.t_dmg || 0) + 12; e.coreStats.t_shield = (e.coreStats.t_shield || 0) + 12; e.dirty = true; e.clearWave(); assert.equal(e.wave, 20); assert(!e.hold);
    e.startWave(15); e.breach(); e.lockdown = 0; assert(e.pushOn()); e.clearWave(); assert.equal(e.wave, 13); assert(!e.pushOn());
    e.breach(); e.lockdown = 0; e.hold.t = 0; const w = e.wave; e.clearWave(); assert.equal(e.wave, w + 1, 'time runs out');
  },
  'every district opens with a raid even a bare roof can win'() {
    const n = vm.runInContext('DISTRICTS.length', ctx); for (let d = 0; d < n; d++) { const e = make(); e.district = d; e.startWave(1); e.shield = e.getShieldMax(); const b = e.stats.breaches; for (let i = 0; i < 2400 && e.runBestWave < 2; i++) { e.step(0.05); assert.equal(e.stats.breaches, b, 'district ' + d); } assert(e.runBestWave >= 2, 'district ' + d); }
  },
  'the reboot tab speaks up when a run stalls'() {
    const e = make(); assert(!e.shouldReboot()); e.shards = 100; e.getPendingShards = () => 30; e.getRebootBoost = () => 1.25;
    e.credits = 1e12; assert(!e.shouldReboot(), 'still plenty to buy'); e.credits = 0; for (const m of vm.runInContext('MACHINES', ctx)) e.machines[m.id] = 400; for (const s of vm.runInContext('CORE_STATS', ctx)) e.coreStats[s.id] = s.maxLevel; e.dirty = true;
    e.getTotalCps = () => 1; assert(e.shouldReboot()); e.getRebootBoost = () => 1.05; assert(!e.shouldReboot()); e.getRebootBoost = () => 1.6; assert(e.shouldReboot());
  },
  'the sentry grows with every kind of upgrade'() {
    const e = make(), P = vm.runInContext('SENTRY_PARTS', ctx); let k = e.getSentryLook(); assert.equal(k.mark, 1); assert(k.next && k.next.hint);
    for (const id of ['t_dmg', 't_rate', 't_shield', 't_multi', 't_crit']) { const m = e.getSentryLook().mark; e.coreStats[id] = 40; e.dirty = true; assert(e.getSentryLook().mark > m, id); }
    vm.runInContext('globalThis.CS=CORE_STATS; globalThis.UT=UPGRADE_TREE', ctx); for (const c of ctx.CS) e.coreStats[c.id] = c.maxLevel; for (const u of ctx.UT) e.upgrades[u.id] = true; e.dirty = true;
    k = e.getSentryLook(); assert.equal(k.mark, 1 + P.reduce((n, p) => n + p.steps.length, 0), 'every step can be reached'); assert.equal(k.next, null);
  },
  'the roof fills with guns before any of them grow'() {
    const e = make(); let was = { guns: 0, calibre: 0 }, full = 0;
    for (let l = 0; l <= 230; l++) { e.coreStats.t_dmg = l; e.dirty = true; const t = e.getSentryLook().tiers;
      if (t.calibre) assert.equal(t.guns, 6, 'no gun grows while a mount is empty'); assert(t.guns >= was.guns && t.guns - was.guns <= 1 && t.calibre - was.calibre <= 1, 'one step at a time'); if (!full && t.guns === 6) full = l; was = t; }
    assert.deepEqual([was.guns, was.calibre], [6, 4]); assert(full <= 70, 'the battery fills up during a first run');
  },
  'every district has a tune, and every bar of it can be played'() {
    // A stand-in for the browser's audio: accepts any wiring, and rejects bad numbers
    const num = v => { assert(Number.isFinite(v), 'bad number sent to audio'); return v; }, param = () => ({ value: 1, setValueAtTime: (v, t) => { num(v); num(t); }, linearRampToValueAtTime: (v, t) => { num(v); num(t); }, exponentialRampToValueAtTime: (v, t) => { assert(num(v) > 0); num(t); }, setTargetAtTime: (v, t, k) => { num(v); num(t); num(k); }, cancelScheduledValues() {} });
    let notes = 0; const node = () => ({ gain: param(), frequency: param(), Q: param(), pan: param(), detune: param(), delayTime: param(), threshold: param(), ratio: param(), attack: param(), release: param(), connect() {}, start(t) { num(t); notes++; }, stop: num });
    const audio = new Proxy({ currentTime: 0, sampleRate: 8000, destination: {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) }, { get: (o, k) => (k in o ? o[k] : node) });
    const T = vm.runInContext('TRACKS', ctx), n = vm.runInContext('DISTRICTS.length', ctx); assert.equal(T.length, n);
    for (const t of T) { assert.equal(t.prog.length, 8, t.name); for (const k of ['arpP', 'bassP', 'kick', 'snare', 'hat']) assert.equal(t[k].length, 16, t.name + ' ' + k); }
    for (let i = 0; i < n; i++) for (const loud of [0, 1]) { const m = vm.runInContext('new Music()', ctx); m.track = i; m.attach(audio); m.mood({ energy: loud, boss: loud }); notes = 0; m.pump(70); assert(notes > 150, T[i].name); }
    const q = vm.runInContext('new Music()', ctx); q.attach(audio); q.hold(); q.go(3); assert.equal(q.track, 3); assert(!q.leaving, 'a reboot with the music off must not mute it for good');
  },
  async 'every district has its own sky, street and skyline'() {
    const { PLACES, paintPlace, buildStreet } = await import('../src/places.js'), { Kit } = await import('../src/pixelkit.js'), n = vm.runInContext('DISTRICTS.length', ctx), seen = new Set(); assert.equal(PLACES.length, n);
    for (let d = 0; d < n; d++) {
      assert.equal(PLACES[d].pal.length, 7); const k = new Kit(); buildStreet(k, d); assert(k.pos.length > 3000 && k.pos.every(Number.isFinite), 'street ' + d);
      for (const t of paintPlace(d)) { let solid = 0, lit = 0, sum = 0; const p = t.image.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { solid++; if (p[i + 1] > 80) lit++; sum = (sum * 31 + p[i] + i) % 1e9; } assert(solid > 8000 && lit > 200, `skyline ${d}: ${solid} ${lit}`); seen.add(sum); }
    }
    assert.equal(seen.size, n * 3, 'no two skylines are the same');
  },
  'huge numbers stay finite'() { const e = make(); vm.runInContext('globalThis.MM=MACHINES', ctx); for (const m of ctx.MM) e.machines[m.id] = 1000; e.shards = 1e5; e.credits = 1e60; e.dirty = true; e.startWave(200); run(e, 20); assert(Number.isFinite(e.credits) && Number.isFinite(e.getEnemyHp())); }
};
(async () => {
let bad = 0;
for (const [name, fn] of Object.entries(tests)) { for (const k in store) delete store[k]; try { await fn(); console.log('ok    ' + name); } catch (err) { bad++; console.log('FAIL  ' + name + '\n      ' + String(err.stack).split('\n').slice(0, 3).join('\n      ')); } }
console.log(bad ? `${bad} failed` : 'all good'); process.exit(bad ? 1 : 0);
})();
