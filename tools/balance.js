#!/usr/bin/env node
// Plays the real engine headlessly and prints the pacing.
//   node tools/balance.js                    all three play styles, 12h each
//   node tools/balance.js active 24          one style, 24 simulated hours
//
// active : holds the lever ~60% of the time, vents, catches drones, buys at once
// casual : checks in every 20s, holds the lever ~15% of the time
// idle   : never touches the lever, buys something every 2 minutes
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');

const STYLES = {
  active: { hold: 0.60, buyEvery: 1, taps: 2, holdBuy: 5,   vents: true,  drones: 0.9, radio: 0.9 },
  casual: { hold: 0.15, buyEvery: 20, taps: 12, holdBuy: 10,  vents: false, drones: 0.4, radio: 0.4 },
  idle:   { hold: 0,    buyEvery: 120, taps: 40, holdBuy: 10, vents: false, drones: 0,   radio: 0 }
};

function run(styleName, hours, seed = 7) {
  let s = seed;
  const M = Object.create(Math);
  for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
  M.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const ctx = vm.createContext({ Math: M, Date });
  vm.runInContext(src('data.js') + '\n' + src('engine.js') +
    '\nthis.X={GameEngine,MACHINES,CORE_STATS,UPGRADE_TREE,DISTRICTS,LABS,LAB_SLOT_COSTS,ACHIEVEMENTS,fmt,fmtTime};', ctx);
  const { GameEngine, MACHINES, CORE_STATS, UPGRADE_TREE, DISTRICTS, LABS, LAB_SLOT_COSTS, ACHIEVEMENTS, fmt } = ctx.X;
  const st = STYLES[styleName];
  const e = new GameEngine();
  let t = 0;
  e.now = () => t * 1000;
  e.saveDisabled = true;
  e.tutorialStep = 4;

  const firsts = [], runs = [], rows = [], seen = {}, gaps = [];
  let lastBuy = 0, buys = 0, runStart = 0, nextRow = 0;
  const first = (k) => { if (!seen[k]) { seen[k] = 1; firsts.push([t, k]); } };
  const bought = () => { const g = t - lastBuy; if (g > 0) gaps.push([t, g]); lastBuy = t; buys++; };

  const shop = () => {
    for (let n = 0; n < st.taps; n++) {   // humans only tap so fast
      const cps = Math.max(1, e.getTotalCps());
      const opts = [];
      MACHINES.forEach((m, i) => { if (e.isMachineRevealed(m, i)) { const c = e.getBulkCost(m.id, 1); opts.push([c / e.getMachineGain(m.id), c, () => e.buyMachine(m.id, 1, true), !e.machines[m.id], () => e.getBulkCost(m.id, 1)]); } });
      for (const u of UPGRADE_TREE) if (!e.hasUpgrade(u.id) && e.isUpgradeReqMet(u.id)) {
        const c = e.getUpgradeCost(u.id); opts.push([c / (cps * (u.lane === 0 ? 0.5 : 0.25)), c, () => e.buyUpgrade(u.id)]);
      }
      for (const cs of CORE_STATS) if (e.statLvl(cs.id) < cs.maxLevel) {
        const c = e.getCoreStatCost(cs.id), l = e.statLvl(cs.id);
        const gain = cs.id === 's_value' ? 0.05 / (1 + 0.05 * l) : cs.id === 's_belt' ? 0.03 / (1 + 0.03 * l)
          : cs.id === 't_dmg' || cs.id === 't_shield' ? 0.05 : cs.id === 't_regen' ? 0.035 : 0.02;
        opts.push([c / (cps * gain), c, () => e.buyCoreStat(cs.id, 1, true), false, () => (e.statLvl(cs.id) < cs.maxLevel ? e.getCoreStatCost(cs.id) : Infinity)]);
      }
      opts.sort((a, b) => a[0] - b[0]);
      // Take the best deal; if it is far away, grab the best cheap thing instead.
      // A brand new floor is irresistible: buy it the moment it is affordable.
      const pick = opts.find(o => o[3] && o[1] <= e.credits)
        || opts.find(o => o[1] <= e.credits && (o === opts[0] || o[1] < opts[0][1] * 0.15 || o[0] < opts[0][0] * 1.6));
      if (!pick || !pick[2]()) break;
      bought();
      // Holding the button repeats the purchase, as in the real UI.
      for (let h = 1; h < st.holdBuy && pick[4] && pick[4]() <= e.credits * 0.5 && pick[2](); h++) bought();
    }
  };
  const labPriority = ['l_auto', 'l_value', 'l_dmg', 'l_shield', 'l_shards', 'l_discount', 'l_seed', 'l_start', 'l_autostat', 'l_memory', 'l_speed', 'l_combo', 'l_golden', 'l_offline'];
  const doLabs = () => {
    if (e.chips >= LAB_SLOT_COSTS[e.labs.slots] * 1.2) e.buyLabSlot();
    if (e.labs.active.length < e.labs.slots) {
      const l = labPriority.filter(id => e.canStartLab(id)).sort((a, b) => e.getLabCost(a) - e.getLabCost(b))[0];
      if (l) e.startLab(l);
    }
  };

  const dt = 0.1, total = hours * 3600;
  let tick = 0;
  while (t < total) {
    if (st.hold > 0) {
      const cycle = 8, phase = t % cycle;
      const want = phase < cycle * st.hold;
      if (want && !e.leverHeld) e.setLever(true);
      else if (e.leverHeld && ((!want) || (st.vents && e.isSweetSpot() && e.boilerPsi > 72))) e.setLever(false);
    }
    e.step(dt); t += dt; tick++;
    if (tick % 200 === 0) for (let d = 0; d < 3; d++) e.claimTruckDispatch(d);
    if (tick % 10 === 0) {
      if (e.goldenDrone && e.goldenDrone.age > 3) { if (M.random() < st.drones) e.hitGoldenDrone(); else e.goldenDrone = null; }
      if (e.activeRadio && e.activeRadio.life < 40) { if (M.random() < st.radio) e.resolveRadioChoice(M.random() < 0.5 ? 'optA' : 'optB'); else e.dismissRadio(); }
    }
    if (tick % (st.buyEvery * 10) === 0) {
      for (let j; (j = e.getJobs().find(x => x.ready));) e.claimJob(j.slot);
      shop(); doLabs();
      for (const m of MACHINES) if (e.machines[m.id]) first(m.name);
      const uc = e.getUpgradeCount(); for (const k of [1, 6, 12, 18, 24, 30, 33]) if (uc >= k) first(k + ' tech');
      DISTRICTS.forEach(d => { if (d.id && e.isDistrictUnlocked(d.id)) first('unlock ' + d.name); });
      // Reboot when it is clearly worth it and the run has slowed down.
      const boost = e.getRebootBoost();
      const nextD = e.isDistrictUnlocked(e.district + 1) ? e.district + 1 : e.district;
      const runMin = (t - runStart) / 60;
      if (e.getPendingShards() > 0 && runMin > 12 && (boost > 1.55 || (boost > 1.25 && runMin > 45) || (nextD !== e.district && boost > 1.15) || runMin > 150)) {
        runs.push({ at: t, min: runMin, gain: e.getPendingShards(), boost, credits: e.stats.runCredits, wave: e.runBestWave, d: e.district, tech: e.getUpgradeCount() });
        e.performReboot(nextD); runStart = t; lastBuy = t; first('reboot #1');
      }
    }
    if (t >= nextRow) {
      rows.push([t, e.credits, e.getBaseCps(), e.wave, e.runBestWave, e.district, e.reboots, e.shards, e.chips, e.getLabLevels(), e.getUpgradeCount(), buys, e.getSentryDps()]);
      buys = 0; nextRow += t < 1800 ? 180 : t < 7200 ? 900 : Math.max(3600, total / 24);
    }
  }

  const T = x => x < 3600 ? (x / 60).toFixed(1) + 'm' : (x / 3600).toFixed(1) + 'h';
  console.log(`\n================ ${styleName.toUpperCase()} · ${hours}h ================`);
  console.log('time    credits   idle/s    wave(best) distr rebo  Ψ        ◆     labs tech buys  dps');
  for (const r of rows) console.log([T(r[0]).padEnd(7), fmt(r[1]).padEnd(9), fmt(r[2]).padEnd(9), `${r[3]}(${r[4]})`.padEnd(10), String(r[5]).padEnd(5), String(r[6]).padEnd(5), fmt(r[7]).padEnd(8), String(r[8]).padEnd(5), String(r[9]).padEnd(4), String(r[10]).padEnd(4), String(r[11]).padEnd(5), fmt(r[12])].join(' '));
  console.log('firsts:', firsts.map(f => `${f[1]} ${T(f[0])}`).join(' · '));
  console.log('runs  :', runs.slice(0, 40).map(r => `[${r.min.toFixed(0)}m D${r.d} w${r.wave} ₡${fmt(r.credits)} +${fmt(r.gain)}Ψ ×${r.boost.toFixed(2)} ${r.tech}t]`).join(' '));
  const g1 = gaps.map(g => g[1]).sort((a, b) => a - b), q = p => g1[Math.floor(g1.length * p)] || 0;
  console.log(`wait between buys: median ${q(.5).toFixed(0)}s · 90% ${q(.9).toFixed(0)}s · 99% ${q(.99).toFixed(0)}s · longest ${q(.99999).toFixed(0)}s · medals ${e.getMedalCount()}/${ACHIEVEMENTS.length} · jobs ${e.stats.jobs} · breaches ${e.stats.breaches} (one per ${(t / 60 / Math.max(1, e.stats.breaches)).toFixed(1)}m)`);
  return { rows, firsts, runs };
}

const [, , style, hrs] = process.argv;
if (style && !STYLES[style]) { console.error('styles: ' + Object.keys(STYLES).join(', ')); process.exit(1); }
for (const k of style ? [style] : Object.keys(STYLES)) run(k, Number(hrs) || 12);
