// ============================================================================
// NEONFORGE — Interface: HUD, overclock lever, quick-buy bar and the five decks
// (FACTORY, SENTRY, TECH, LAB, REBOOT). Nodes are built once and then patched,
// so buying never rebuilds the list under your thumb.
// ============================================================================
import { TowerRenderer } from './renderer.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const ic = ICONS.html;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pct = v => clamp(Math.round(v * 100), 0, 100);

// Only touch the DOM when a value really changed
function text(el, v) { if (el.__t !== v) { el.__t = v; el.textContent = v; } }
function rich(el, v) { if (el.__t !== v) { el.__t = v; el.innerHTML = ICONS.rich(v); } }
function flag(el, cls, on) { on = !!on; const k = '__' + cls; if (el[k] !== on) { el[k] = on; el.classList.toggle(cls, on); } }
function bar(el, v) { const p = clamp(v, 0, 1).toFixed(3); if (el.__b !== p) { el.__b = p; el.style.transform = `scaleX(${p})`; } }
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }

const TABS = [
  { id: 'factory', name: 'FACTORY' }, { id: 'sentry', name: 'SENTRY' }, { id: 'tech', name: 'TECH' }, { id: 'lab', name: 'LAB' }, { id: 'reboot', name: 'REBOOT' }
];
const LANES = [['OUTPUT', 'crate'], ['OVERCLOCK', 'lever'], ['DEFENSE', 'shield']];
const TECH_ICON = fx => fx.machine ? 'gear' : fx.global ? 'belt' : fx.combo || fx.idleCombo || fx.tap ? 'lever' : fx.shield || fx.regen ? 'shield' : fx.dmg ? 'bullet'
  : fx.golden || fx.goldenFreq ? 'drone' : fx.multi ? 'multi' : fx.crit || fx.tapCrit ? 'crit' : fx.bounty ? 'skull' : fx.slow ? 'slow' : fx.shards ? 'psi' : fx.milestone ? 'star' : fx.interest ? 'coin' : 'tech';
const GUIDE = [
  { msg: 'Name\'s NOVA-9. I run your lights. <b>Hold the lever</b> to overclock the line, and <b>let go in the gold zone</b> for a steam bonus.', target: '#lever', prog: e => `${Math.min(8, e.stats.taps)}/8` },
  { msg: 'Money. Spend it before someone else does: grow the line to <b>5 Scrap Bots</b>.', target: '#q-line', prog: e => `${Math.min(5, e.getTotalMachines())}/5` },
  { msg: 'Repo drones on the roof! They want your machines. <b>Upgrade the sentry twice.</b>', target: '#q-stat', prog: e => `${Math.min(2, e.statLvl('t_dmg') + e.statLvl('t_shield'))}/2` },
  { msg: 'Now something clever. Save up for a <b>TECH upgrade</b>. It boosts every line at once.', target: '#q-tech', prog: e => `${Math.min(1, e.getUpgradeCount())}/1` }
];

export class GameUI {
  constructor(engine) {
    this.engine = engine; this.tab = null; this.mode = 1; this.statTab = 'attack'; this.techSel = null; this.pickDistrict = engine.district;
    this.haptics = true; try { this.haptics = localStorage.getItem('neonforge_haptics') !== 'off'; } catch (_) {}
    this.slow = 0; this.queue = []; this.news = []; this.newsUntil = 0;
    this.build();
    this.layout();
    this.bind();
    try {
      this.world = new TowerRenderer($('#world'), $('#pixels'), engine, {
        onFloor: id => { this.open('factory'); this.reveal(id); }, onSentry: () => this.open('sentry'), haptic: ms => this.buzz(ms)
      });
      this.layout();
      const t = this.world.machineThumbs();
      for (const id in t) for (const i of $$(`[data-thumb="${id}"]`)) i.style.backgroundImage = `url(${t[id]})`;
      this.thumbs = t;
    } catch (err) {
      console.error(err);
      $('#stage').classList.add('no-gl');
      $('#stage').append(el('<p class="nogl">This device can\'t draw the tower (WebGL 2 is missing), but the factory still runs.</p>'));
    }
    if (this.docked) this.open('factory');
    this.refresh(true);
    if (engine.offlineReport) this.showOffline();
  }

  buzz(ms) { if (this.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (_) {} }

  // ==== Markup ===============================================================
  build() {
    $('#app').innerHTML = `
    <main id="stage"><canvas id="world" aria-label="Your factory tower"></canvas><canvas id="pixels"></canvas></main>
    <header id="hud">
      <div class="hud-main">
        <div class="cash">${ic('coin', 'x2')}<div><strong id="h-cash">0</strong><span><b id="h-cps">0</b>/s <em id="h-combo"></em></span></div></div>
        <div class="purse"><span class="pill psi" id="p-psi" title="Psi: each one adds 5% income">${ic('psi')}<b id="h-psi">0</b></span><span class="pill chips" title="Chips: spend in the lab">${ic('chip')}<b id="h-chips">0</b></span></div>
        <button id="b-menu" class="btn square" aria-label="Menu">${ic('menu')}</button>
      </div>
      <div class="hud-raid">
        <button id="b-wave" class="g-tap" aria-label="Raid wave"><i class="gauge wave"><i class="fill" id="h-wave-f"></i><span>${ic('skull')}<b id="h-wave">WAVE 1</b><em id="h-push">PUSH</em></span></i></button>
        <div class="gauge shield"><i class="fill" id="h-sh-f"></i><span>${ic('shield')}<b id="h-sh">0</b></span></div>
      </div>
      <div id="jobs"><div class="j-in">${[0, 1, 2].map(i => `<button class="job" data-job="${i}"><i class="fill"></i><span class="j-t">${ic('star')}<b></b></span><span class="j-r"></span><i class="pips"><u></u><u></u><u></u></i></button>`).join('')}</div></div>
      <div id="frenzy" class="frenzy" hidden></div>
    </header>
    <div id="toasts" aria-live="polite"></div>
    <div id="banner" aria-live="polite"><strong></strong><span></span></div>
    <div id="float-stack">
      <section id="radio" class="card-pop" hidden><img alt="" /><div class="r-b"><header><b id="r-n"></b><em id="r-tag"></em></header><p id="r-m"></p><div class="r-o"><button class="btn amber" data-r="optA"></button><button class="btn" data-r="optB"></button></div><i class="life"><i id="r-l"></i></i></div></section>
      <section id="nova" class="card-pop" hidden><img alt="NOVA-9" src="${SpriteAtlas.getNovaPortraitURL()}" /><div class="r-b"><header><b>NOVA-9</b><em id="n-p"></em><button id="n-skip">SKIP</button></header><p id="n-m"></p></div></section>
    </div>
    <section id="sheet" aria-hidden="true"><header id="sheet-h"><h2></h2><div class="modes" id="modes">${[1, 10, 'next', 'max'].map(m => `<button data-m="${m}">${m === 1 || m === 10 ? '×' + m : String(m).toUpperCase()}</button>`).join('')}</div><button id="b-close" class="btn square" aria-label="Close">${ic('close')}</button></header><div id="decks"></div></section>
    <section id="console">
      <div id="quick">
        ${[['line', 'LINE'], ['stat', 'SENTRY'], ['tech', 'TECH']].map(([k, n]) => `<button id="q-${k}" class="q q-${k}"><i class="fill"></i><span class="q-i"></span><span class="q-t"><small>${n}</small><b></b></span><span class="q-c"></span></button>`).join('')}
      </div>
      <button id="lever" aria-label="Hold to overclock"><canvas id="lever-c"></canvas></button>
    </section>
    <nav id="tabs">${TABS.map(t => `<button data-tab="${t.id}">${ic(t.id, 'x2')}<span>${t.name}</span><u></u></button>`).join('')}</nav>
    <div id="modal" hidden><div class="m-card"></div></div>`;
    this.buildFactory(); this.buildSentry(); this.buildTech(); this.buildLab(); this.buildReboot();
    this.jobs = $$('.job').map(n => ({ n, d: $('b', n), f: $('.fill', n), r: $('.j-r', n), p: $$('u', n) }));
    this.leverC = $('#lever-c'); this.lx = this.leverC.getContext('2d');
  }

  buildFactory() {
    const d = el('<div class="deck" data-deck="factory"></div>');
    this.lines = MACHINES.map((m, i) => {
      const n = el(`<article class="row" data-id="${m.id}" style="--c:${m.color}">
        <i class="thumb" data-thumb="${m.id}"></i>
        <div class="info"><h3>${m.name}</h3><p><em></em><span></span></p><div class="mile"><i class="fill"></i><span></span></div></div>
        <button class="buy" data-buy="${m.id}"><i class="fill"></i><small></small><b></b></button></article>`);
      d.append(n);
      const r = { m, i, n, lv: $('p em', n), p: $('p span', n), mf: $('.mile .fill', n), mt: $('.mile span', n), b: $('.buy', n), bf: $('.buy .fill', n), bq: $('.buy small', n), bc: $('.buy b', n) };
      return r;
    });
    $('#decks').append(d);
  }
  buildSentry() {
    const d = el(`<div class="deck" data-deck="sentry"><section class="s-card"><i id="s-pic"></i><div><h3 id="s-mk"></h3><p id="s-next"></p><div class="mile"><i class="fill" id="s-f"></i><span id="s-hint"></span></div></div></section><div class="subtabs">${[['attack', 'ATTACK', 'bullet'], ['defense', 'DEFENSE', 'shield'], ['utility', 'UTILITY', 'crate']].map(([k, n, i]) => `<button data-st="${k}">${ic(i)}${n}</button>`).join('')}</div><div class="stats"></div></div>`);
    const g = $('.stats', d);
    this.stats = CORE_STATS.map(s => {
      const n = el(`<button class="stat ${s.tab}" data-stat="${s.id}"><i class="fill"></i><span class="s-i">${ic(s.icon, 'x2')}</span><span class="s-n">${s.name}<em></em></span><strong></strong><span class="s-c"></span></button>`);
      g.append(n);
      return { s, n, lv: $('em', n), v: $('strong', n), c: $('.s-c', n), f: $('.fill', n) };
    });
    $('#decks').append(d);
  }
  buildTech() {
    const d = el(`<div class="deck" data-deck="tech"><div class="t-detail"><span class="t-i"></span><div><h3></h3><p></p></div><button class="buy mint" data-tech-buy><i class="fill"></i><small></small><b></b></button></div>
      <div class="lanes">${LANES.map(([n, i]) => `<h4>${ic(i)}${n}</h4>`).join('')}</div><div class="tree"></div></div>`);
    const g = $('.tree', d);
    this.tech = [];
    for (let row = 0; row < 11; row++) for (let lane = 0; lane < 3; lane++) {
      const u = UPGRADE_TREE.find(x => x.row === row && x.lane === lane);
      const n = el(`<button class="node l${lane}" data-tech="${u.id}">${ic(TECH_ICON(u.fx), 'x2')}<span>${u.name}</span><em></em></button>`);
      g.append(n); this.tech.push({ u, n, c: $('em', n) });
    }
    this.td = { i: $('.t-i', d), h: $('.t-detail h3', d), p: $('.t-detail p', d), b: $('.t-detail .buy', d), f: $('.t-detail .fill', d), q: $('.t-detail small', d), c: $('.t-detail b', d) };
    $('#decks').append(d);
  }
  buildLab() {
    const d = el(`<div class="deck" data-deck="lab"><p class="note">Research is permanent. It costs ${ic('chip')} and real time, and keeps going while you're away.</p><div class="slots"></div><div class="labs"></div></div>`);
    const s = $('.slots', d);
    this.slots = LAB_SLOT_COSTS.map((c, i) => { const n = el(`<button class="slot" data-slot="${i}"><i class="fill"></i><span></span><em></em></button>`); s.append(n); return { i, n, t: $('span', n), e: $('em', n), f: $('.fill', n) }; });
    const g = $('.labs', d);
    this.labs = LABS.map(l => {
      const n = el(`<article class="row lab"><span class="s-i">${ic(l.icon, 'x2')}</span><div class="info"><h3>${l.name}<em></em></h3><p>${ICONS.rich(l.desc)}</p></div><button class="buy violet" data-lab="${l.id}"><i class="fill"></i><small></small><b></b></button></article>`);
      g.append(n); return { l, n, lv: $('em', n), b: $('.buy', n), f: $('.fill', n), q: $('small', n), c: $('b', n) };
    });
    $('#decks').append(d);
  }
  buildReboot() {
    const d = el(`<div class="deck" data-deck="reboot">
      <section class="hero"><img alt="" src="${SpriteAtlas.getNovaPortraitURL()}" /><div><small>NEURAL REBOOT</small><strong id="rb-x"></strong><p id="rb-p"></p></div><div class="gauge"><i class="fill" id="rb-f"></i><span id="rb-g"></span></div></section>
      <h4>PICK A DISTRICT</h4><div class="districts"></div>
      <button id="rb-go" class="btn amber big"></button>
      <h4 id="md-h"></h4><div class="medals"></div><p id="md-d" class="note">Tap a medal to see how it's earned.</p>
      <h4>LEDGER</h4><dl class="ledger"></dl></div>`);
    const g = $('.districts', d);
    this.dists = DISTRICTS.map(x => {
      const n = el(`<button class="dist d${x.id}" data-dist="${x.id}"><i class="sky"></i><b>${x.name}</b><span>${x.goods}</span><strong>×${fmt(x.value)}</strong><em></em></button>`);
      g.append(n); return { x, n, e: $('em', n) };
    });
    const m = $('.medals', d);
    this.medals = ACHIEVEMENTS.map(a => { const n = el(`<button class="medal" data-medal="${a.id}" aria-label="${a.name}">${ic('medal', 'x2')}</button>`); m.append(n); return { a, n }; });
    this.ledger = $('.ledger', d);
    $('#decks').append(d);
  }

  // ==== Layout ===============================================================
  // Portrait: bottom sheet. Landscape: the sheet docks to the right.
  layout() {
    const w = innerWidth, h = innerHeight, land = w > h && w >= 640;
    this.docked = land;
    document.body.classList.toggle('land', land); document.body.classList.toggle('short', h < 480); document.body.classList.toggle('wide', w >= 700 && !land);
    if (land && !this.tab && this.world) this.open('factory');
    this.placeWorld();
    this.sizeLever();
  }
  placeWorld() {
    if (!this.world) return;
    const box = s => $(s).getBoundingClientRect(), top = box('#hud').bottom;
    document.documentElement.style.setProperty('--console', $('#console').offsetHeight + 'px');
    const talk = this.engine.tutorialStep < 4 && !this.tab && !this.docked ? $('#nova').offsetHeight : 0;
    if (document.body.classList.contains('cine')) this.world.setInsets({ top: 0, bottom: 0, left: 0, right: this.docked ? innerWidth - box('#sheet').left : 0 });
    else if (this.docked) this.world.setInsets({ top, bottom: innerHeight - box('#console').top, left: 0, right: innerWidth - box('#sheet').left });
    else this.world.setInsets({ top, bottom: innerHeight - (this.tab ? innerHeight - $('#tabs').offsetHeight - $('#sheet').offsetHeight : innerHeight - $('#tabs').offsetHeight - $('#console').offsetHeight - talk), left: 0, right: 0 });
  }
  sizeLever() {
    const r = $('#lever').getBoundingClientRect(), dpr = devicePixelRatio || 1, s = Math.max(1, Math.round(1.67 * dpr)) / dpr;
    this.lpx = s; this.lw = Math.max(40, Math.floor(r.width / s)); this.lh = Math.max(20, Math.floor(r.height / s));
    this.leverC.width = this.lw; this.leverC.height = this.lh; this.leverC.style.width = this.lw * s + 'px'; this.leverC.style.height = this.lh * s + 'px'; this.leverSig = '';
  }

  open(id) {
    if (!id || (id === this.tab && !this.docked)) { if (this.docked) return; this.tab = null; }
    else { if (!this.unlocked(id)) { this.toast(id === 'lab' ? 'LAB opens with your first ◆. Finish a job to earn some.' : 'REBOOT opens once you have earned ₡100K in a run.', 'info'); return; } this.tab = id; }
    const on = !!this.tab;
    document.body.classList.toggle('sheet-open', on); $('#sheet').setAttribute('aria-hidden', String(!on));
    $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === this.tab));
    if (on) {
      text($('#sheet-h h2'), TABS.find(t => t.id === this.tab).name);
      $('#modes').hidden = this.tab !== 'factory' && this.tab !== 'sentry';
      $$('.deck').forEach(d => { d.hidden = d.dataset.deck !== this.tab; });
      if (this.tab === 'reboot') this.pickDistrict = this.engine.district;
      if (this.tab === 'tech') { this.techSel = null; }
      if (this.world && (this.tab === 'sentry')) this.world.focusTop();
    }
    this.placeWorld(); this.refresh(true);
    if (this.tab === 'tech') { const n = $(`[data-tech="${this.techSel}"]`); if (n) $('#decks').scrollTop = Math.max(0, n.offsetTop - 150); } else if (on) $('#decks').scrollTop = 0;
  }
  reveal(id) { const n = $(`.row[data-id="${id}"]`); if (n) { $('#decks').scrollTop = Math.max(0, n.offsetTop - 60); n.classList.remove('ping'); void n.offsetWidth; n.classList.add('ping'); } }
  unlocked(id) {
    const e = this.engine;
    if (id === 'lab') return e.chips > 0 || e.getLabLevels() > 0 || e.labs.active.length > 0 || e.reboots > 0;
    if (id === 'reboot') return e.reboots > 0 || e.stats.runCredits >= 1e5;
    return true;
  }

  // ==== Input ================================================================
  bind() {
    let rs; const relayout = () => { clearTimeout(rs); rs = setTimeout(() => this.layout(), 60); };
    addEventListener('resize', relayout); addEventListener('orientationchange', relayout);
    document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
    // Any tap skips the reboot sequence, and does nothing else
    const skip = e => { if (!document.body.classList.contains('cine')) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'click' || e.type === 'keydown') this.world.skipReboot(); };
    for (const t of ['pointerdown', 'pointerup', 'click', 'keydown']) document.addEventListener(t, skip, true);
    document.addEventListener('gesturestart', e => e.preventDefault());
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { SFX.play('tap'); this.open(b.dataset.tab); } });
    $('#b-close').addEventListener('click', () => this.open(null));
    $('#b-menu').addEventListener('click', () => this.showMenu());
    $('#jobs').addEventListener('click', e => { const b = e.target.closest('.job'); if (b) this.tapJob(+b.dataset.job); });
    document.addEventListener('pointerdown', e => { if (this.jobsOpen && !e.target.closest('#jobs')) this.showJobs(false); });
    $('#b-wave').addEventListener('click', () => this.tapWave());
    $('#n-skip').addEventListener('click', () => { this.engine.completeTutorial(); this.refresh(true); });
    $('#radio').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { this.engine.resolveRadioChoice(b.dataset.r); this.buzz(12); this.refresh(true); } });
    $('#modes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; this.mode = isNaN(+b.dataset.m) ? b.dataset.m : +b.dataset.m; SFX.play('tap'); this.refresh(true); });

    // Lever
    const L = $('#lever'), down = e => { if (e.cancelable) e.preventDefault(); const r = this.engine.setLever(true); if (r.held) { SFX.play('lever'); this.buzz(10); } };
    const up = () => { const r = this.engine.setLever(false); if (r && r.vented) this.vented(r.bonus); };
    L.addEventListener('pointerdown', e => { try { L.setPointerCapture(e.pointerId); } catch (_) {} down(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) L.addEventListener(t, up);
    addEventListener('keydown', e => {
      if (e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) down(e); }
      else if (e.key === 'Escape') { if (!$('#modal').hidden) this.closeModal(); else this.open(null); }
      else if (/^[1-5]$/.test(e.key)) this.open(TABS[+e.key - 1].id);
    });
    addEventListener('keyup', e => { if (e.code === 'Space') up(); });
    addEventListener('blur', up);

    // Tap to buy, hold to keep buying. A scroll cancels the hold.
    this.holdable($('#sheet'), '[data-buy],[data-stat]', b => b.dataset.buy ? this.buyLine(b.dataset.buy, b) : this.buyStat(b.dataset.stat, b));
    this.holdable($('#quick'), '.q', b => this.quickBuy(b));

    $('#decks').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, en = this.engine;
      if (d.st) { this.statTab = d.st; SFX.play('tap'); }
      else if (d.tech) { this.techSel = d.tech; SFX.play('tap'); }
      else if ('techBuy' in d) { if (en.buyUpgrade(this.techSel)) { this.buzz(18); this.techSel = null; } else this.deny(b); }
      else if (d.lab) this.labClick(d.lab, b);
      else if (d.slot) { if (+d.slot === en.labs.slots) { if (!en.buyLabSlot()) this.deny(b); } }
      else if (d.dist) { if (en.isDistrictUnlocked(+d.dist)) { this.pickDistrict = +d.dist; SFX.play('tap'); } else this.deny(b); }
      else if (d.medal) { const a = ACHIEVEMENTS.find(x => x.id === d.medal); rich($('#md-d'), `${a.name}: ${a.desc}${en.achievements[a.id] ? '  Earned, +2% income.' : ''}`); }
      else if (b.id === 'rb-go') this.askReboot();
      this.refresh(true);
    });
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && this.modalSoft) this.closeModal(); });
  }
  holdable(root, sel, act) {
    let b = null, id = null, x = 0, y = 0, timer = 0, held = false, n = 0;
    const stop = () => { clearTimeout(timer); timer = 0; };
    const again = () => { if (!b) return; held = true; n++; if (act(b) === false) { stop(); return; } timer = setTimeout(again, n < 8 ? 120 : 60); };
    root.addEventListener('pointerdown', e => { const t = e.target.closest(sel); if (!t) return; b = t; id = e.pointerId; x = e.clientX; y = e.clientY; held = false; n = 0; stop(); timer = setTimeout(again, 380); });
    root.addEventListener('pointermove', e => { if (e.pointerId === id && Math.hypot(e.clientX - x, e.clientY - y) > 12) { stop(); } });
    const end = () => { stop(); id = null; b = null; };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    root.addEventListener('click', e => { const t = e.target.closest(sel); if (!t) return; if (held) { held = false; return; } act(t); });
  }
  deny(b) { b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); SFX.play('error'); return false; }
  thump(b) { b.classList.remove('bought'); void b.offsetWidth; b.classList.add('bought'); this.buzz(8); }
  buyLine(id, b) {
    const ok = this.engine.buyMachine(id, this.mode); if (!ok) return this.deny(b);
    this.thump(b); if (this.world) this.world.buildingPop(id); this.refresh(true); return true;
  }
  buyStat(id, b) { const ok = this.engine.buyCoreStat(id, this.mode); if (!ok) return this.deny(b); this.thump(b); this.refresh(true); return true; }
  quickBuy(b) {
    const s = this.engine.getQuickBuySuggestions(), e = this.engine; let ok = false;
    if (b.id === 'q-line' && s.line) { ok = e.buyMachine(s.line.id, 1); if (ok && this.world) this.world.buildingPop(s.line.id); }
    else if (b.id === 'q-stat' && s.stat) ok = e.buyCoreStat(s.stat.id, 1);
    else if (b.id === 'q-tech' && s.tech) ok = e.buyUpgrade(s.tech.id);
    if (!ok) return this.deny(b);
    this.thump(b); this.refresh(true); return b.id !== 'q-tech';
  }
  labClick(id, b) {
    const e = this.engine;
    if (e.isLabActive(id)) { if (!e.rushLab(id)) this.deny(b); else this.buzz(18); return; }
    if (e.startLab(id)) { this.buzz(12); return; }
    if (e.labs.active.length >= e.labs.slots && e.labLvl(id) < LAB_MAP[id].max) this.toast('All lab benches are busy.', 'info');
    this.deny(b);
  }
  vented(bonus) {
    this.buzz([14, 30, 26]);
    if (this.world) { this.world.steamBlast(); this.world.float('STEAM +₡' + fmt(bonus), 0, this.world.roofY - 1.4, 2, '#ffd24a', 2); }
  }
  // Jobs: one line while you play, all three when you tap it. Ready ones pay out
  // on the first tap; the rest take you to where they get done.
  tapJob(i) {
    const m = this.engine.getJobs()[i]; if (!m) return;
    if (m.ready) { if (this.engine.claimJob(i)) { this.buzz([10, 30, 16]); this.refresh(true); } return; }
    if (!this.jobsOpen && !document.body.classList.contains('wide')) { SFX.play('tap'); this.showJobs(true); return; }
    this.showJobs(false); SFX.play('tap');
    const d = m.desc;
    if (/wave|sentry|raider/i.test(d)) this.open('sentry'); else if (/TECH/.test(d)) this.open('tech'); else if (/lab/i.test(d)) this.open('lab'); else if (/reboot/i.test(d)) this.open('reboot'); else if (/steam|drone/i.test(d) && !/Buy/.test(d)) { if (this.world) this.world.focusTop(); } else this.open('factory');
  }
  showJobs(on) { this.jobsOpen = on; flag($('#jobs'), 'open', on); this.refresh(); }
  refreshJobs() {
    const e = this.engine, box = $('#jobs'), tut = e.tutorialStep < 4; box.hidden = tut; if (tut) return;
    const all = e.getJobs(), lead = e.getLeadJob().slot;
    this.jobs.forEach((r, i) => {
      const m = all[i]; flag(r.n, 'lead', i === lead); flag(r.n, 'ready', m.ready);
      text(r.d, m.desc); bar(r.f, m.cur / m.target); rich(r.r, m.ready ? `CLAIM ${m.chips}◆` : m.target > 1 ? `${fmt(m.cur)}/${fmt(m.target)}` : `${m.chips}◆`);
      r.p.forEach((u, k) => flag(u, 'on', all[k].ready));
    });
  }
  tapWave() {
    const e = this.engine;
    if (e.lockdown > 0) return;
    if (!e.hold) { if (this.world) this.world.focusTop(); return; }
    if (e.pushOn()) { this.buzz(14); SFX.play('milestone'); this.toast(`On to wave ${e.wave + 1}.`, 'info'); this.refresh(true); }
  }

  // ==== Refresh ==============================================================
  refresh(full = false) {
    const e = this.engine; e.ensure();
    text($('#h-cash'), fmt(e.credits)); text($('#h-cps'), '+' + fmt(e.getTotalCps()));
    const mult = e.combo * (e.frenzyTimer > 0 ? e.frenzyMult : 1);
    text($('#h-combo'), mult > 1.01 ? '×' + mult.toFixed(2) : '');
    text($('#h-psi'), fmt(e.shards)); flag($('#p-psi'), 'gone', e.shards <= 0); text($('#h-chips'), fmt(e.chips));
    const holding = !!e.hold && e.lockdown <= 0; flag($('.gauge.wave'), 'hold', holding);
    text($('#h-wave'), e.lockdown > 0 ? 'LOCKDOWN' : (holding ? 'HOLDING ' : e.wave % 10 === 0 ? 'BOSS ' : 'WAVE ') + e.wave); bar($('#h-wave-f'), e.lockdown > 0 ? 1 : holding ? e.getHoldProgress() : e.waveKilled / e.waveTotal);
    const max = e.getShieldMax(), sh = clamp(e.shield / max, 0, 1);
    text($('#h-sh'), fmt(Math.max(0, e.shield)) + '/' + fmt(max)); bar($('#h-sh-f'), sh); flag($('.gauge.shield'), 'low', sh < 0.35);
    const fr = $('#frenzy'); fr.hidden = e.frenzyTimer <= 0; if (e.frenzyTimer > 0) rich(fr, `×${e.frenzyMult.toFixed(1)} FRENZY  ${Math.ceil(e.frenzyTimer)}s`);

    this.refreshJobs();
    this.refreshQuick();
    for (const t of TABS) { const b = $(`#tabs [data-tab="${t.id}"]`); flag(b, 'locked', !this.unlocked(t.id)); flag(b, 'alert', this.tabAlert(t.id)); }
    this.refreshNova(); this.refreshRadio(); this.drainNews();
    if (this.tab && (full || (this.slow = (this.slow + 1) % 2) === 0)) this['deck_' + this.tab]();
    if (full) $$('#modes button').forEach(b => b.classList.toggle('on', b.dataset.m === String(this.mode)));
  }
  tabAlert(id) {
    const e = this.engine; if (this.tab === id) return false;
    if (id === 'tech') return UPGRADE_TREE.some(u => e.canBuyUpgrade(u.id));
    if (id === 'sentry') return !!e.hold && e.tutorialStep >= 4 && CORE_STATS.some(s => s.tab !== 'utility' && e.statLvl(s.id) < s.maxLevel && e.getCoreStatCost(s.id) <= e.credits);
    if (id === 'lab') return e.labs.active.length < e.labs.slots && LABS.some(l => e.canStartLab(l.id));
    if (id === 'reboot') return e.shouldReboot();
    return false;
  }
  refreshQuick() {
    const e = this.engine, s = e.getQuickBuySuggestions();
    const put = (key, node, item, name, icon, pending) => {
      const c = node.children; flag(node, 'empty', !item);
      if (node.__k !== key) { node.__k = key; c[1].innerHTML = icon; }
      text(c[2].lastElementChild, item ? name : pending); rich(c[3], item ? fmt(item.cost) : '');
      bar(c[0], item ? e.credits / item.cost : 0); flag(node, 'can', item && e.credits >= item.cost);
    };
    const l = s.line && MACHINE_MAP[s.line.id], t = s.stat && CORE_STAT_MAP[s.stat.id], u = s.tech && UPGRADE_MAP[s.tech.id];
    put(l && l.id + !!this.thumbs, $('#q-line'), s.line, l && l.name, l ? (this.thumbs ? `<i class="thumb sm" style="background-image:url(${this.thumbs[l.id]})"></i>` : ic('factory', 'x2')) : '', '');
    put(t && t.id, $('#q-stat'), s.stat, t && t.name, t ? ic(t.icon, 'x2') : ic('check', 'x2'), 'ALL MAX');
    put(u && u.id, $('#q-tech'), s.tech, u && u.name, u ? ic(TECH_ICON(u.fx), 'x2') : ic('check', 'x2'), 'ALL DONE');
  }
  deck_factory() {
    const e = this.engine;
    for (const r of this.lines) {
      const id = r.m.id, show = e.isMachineRevealed(r.m, r.i), own = e.machines[id] || 0;
      r.n.hidden = !show && !(r.i > 0 && e.isMachineRevealed(MACHINES[r.i - 1], r.i - 1)); flag(r.n, 'mystery', !show); flag(r.n, 'fresh', show && !own);
      if (r.n.hidden) continue;
      if (!show) { text(r.lv, ''); text(r.p, `Buy ${MACHINES[r.i - 1].name} to unlock.`); text(r.bq, ''); text(r.bc, ''); continue; }
      const q = e.resolveQty(id, this.mode), cost = e.getBulkCost(id, q), mi = e.getMachineMilestoneInfo(id), cps = e.getMachineTotalCps(id) * e.combo;
      text(r.lv, own ? 'LV ' + own : 'NEW'); rich(r.p, own ? `₡${fmt(cps)}/s` : r.m.desc);
      bar(r.mf, mi.next ? (own - mi.prev) / (mi.next - mi.prev) : 1); text(r.mt, mi.next ? `×${e.getMilestoneBaseMult().toFixed(e.getMilestoneBaseMult() % 1 ? 1 : 0)} at ${mi.next}` : 'MAX TIER');
      text(r.bq, own ? '+' + q : 'BUILD'); rich(r.bc, '₡' + fmt(cost)); bar(r.bf, e.credits / cost); flag(r.b, 'can', e.credits >= cost);
    }
  }
  deck_sentry() {
    const e = this.engine, k = e.getSentryLook(), n = k.next;
    if (this.world && this.picSig !== k.sig) { this.picSig = k.sig; $('#s-pic').style.backgroundImage = `url(${this.world.sentryPhoto(k)})`; }
    text($('#s-mk'), 'SENTRY MK ' + k.mark); text($('#s-next'), n ? `Next: ${n.name}` : 'Fully built. Nothing on this street is safe.'); text($('#s-hint'), n ? n.hint : 'MAX'); bar($('#s-f'), n ? n.near : 1);
    $$('[data-st]').forEach(b => b.classList.toggle('on', b.dataset.st === this.statTab));
    for (const r of this.stats) {
      r.n.hidden = r.s.tab !== this.statTab; if (r.n.hidden) continue;
      const lv = e.statLvl(r.s.id), maxed = lv >= r.s.maxLevel, q = e.getStatQty(r.s.id, this.mode), cost = maxed ? 0 : e.getCoreStatCost(r.s.id, q);
      text(r.lv, 'LV ' + lv); text(r.v, r.s.label(e)); rich(r.c, maxed ? 'MAX' : (q > 1 ? `+${q}  ` : '') + '₡' + fmt(cost)); bar(r.f, maxed ? 0 : e.credits / cost); flag(r.n, 'can', !maxed && e.credits >= cost); flag(r.n, 'max', maxed);
    }
  }
  deck_tech() {
    const e = this.engine, s = e.getQuickBuySuggestions().tech;
    if (!this.techSel) this.techSel = s ? s.id : UPGRADE_TREE[UPGRADE_TREE.length - 1].id;
    for (const r of this.tech) {
      const own = !!e.upgrades[r.u.id], req = e.isUpgradeReqMet(r.u.id);
      flag(r.n, 'own', own); flag(r.n, 'open', !own && req); flag(r.n, 'can', e.canBuyUpgrade(r.u.id)); flag(r.n, 'sel', this.techSel === r.u.id); rich(r.c, own ? 'ON' : '₡' + fmt(e.getUpgradeCost(r.u.id)));
    }
    const u = UPGRADE_MAP[this.techSel], own = !!e.upgrades[u.id], req = e.isUpgradeReqMet(u.id), cost = e.getUpgradeCost(u.id), d = this.td;
    if (d.k !== u.id) { d.k = u.id; d.i.innerHTML = ic(TECH_ICON(u.fx), 'x3'); }
    text(d.h, u.name); rich(d.p, own || req ? u.effect : `${u.effect} Needs ${UPGRADE_MAP[u.req[0]].name}.`); text(d.q, own ? '' : 'INSTALL'); rich(d.c, own ? 'INSTALLED' : '₡' + fmt(cost)); bar(d.f, own ? 0 : e.credits / cost); flag(d.b, 'can', e.canBuyUpgrade(u.id)); flag(d.b, 'max', own);
  }
  deck_lab() {
    const e = this.engine, now = e.now();
    for (const s of this.slots) {
      const a = e.labs.active[s.i], open = s.i < e.labs.slots, next = s.i === e.labs.slots;
      flag(s.n, 'busy', !!a); flag(s.n, 'shut', !open); flag(s.n, 'can', next && e.chips >= LAB_SLOT_COSTS[s.i]);
      text(s.t, a ? LAB_MAP[a.id].name : open ? 'Free bench' : 'Bench ' + (s.i + 1)); rich(s.e, a ? fmtTime((a.end - now) / 1000) : open ? 'idle' : LAB_SLOT_COSTS[s.i] + '◆'); bar(s.f, a ? (now - a.start) / (a.end - a.start) : 0);
    }
    for (const r of this.labs) {
      const id = r.l.id, lv = e.labLvl(id), a = e.labs.active.find(x => x.id === id), max = lv >= r.l.max;
      text(r.lv, `LV ${lv}/${r.l.max}`); flag(r.n, 'busy', !!a);
      if (a) { text(r.q, fmtTime((a.end - now) / 1000)); rich(r.c, `RUSH ${e.getRushCost(a)}◆`); bar(r.f, (now - a.start) / (a.end - a.start)); flag(r.b, 'can', e.chips >= e.getRushCost(a)); }
      else { text(r.q, max ? '' : fmtTime(e.getLabTime(id))); rich(r.c, max ? 'MAX' : e.getLabCost(id) + '◆'); bar(r.f, max ? 0 : e.chips / e.getLabCost(id)); flag(r.b, 'can', e.canStartLab(id)); }
      flag(r.b, 'max', max);
    }
  }
  deck_reboot() {
    const e = this.engine, gain = e.getPendingShards(), d = DISTRICTS[this.pickDistrict], cur = e.getDistrict();
    const boost = e.getRebootBoost(), goods = d.value / cur.value, need = BAL.rebootMinRun;
    text($('#rb-x'), gain > 0 ? `×${(boost * goods).toFixed(2)} INCOME` : 'NOT YET');
    rich($('#rb-p'), gain > 0 ? `Wipe the floors, keep the mind: +${fmt(gain)}Ψ for good${goods > 1 ? `, and ${d.goods.toLowerCase()} sell for ×${fmt(goods)} more` : ''}. Each Ψ adds 5% income.` : 'Earn enough in one run and you can start over stronger. Labs, chips, medals and Ψ all stay.');
    bar($('#rb-f'), gain > 0 ? 1 : e.stats.runCredits / need); rich($('#rb-g'), gain > 0 ? `${fmt(e.shards)}Ψ now, ${fmt(e.shards + gain)}Ψ after` : `₡${fmt(e.stats.runCredits)} of ₡${fmt(need)} this run`);
    for (const r of this.dists) {
      const open = e.isDistrictUnlocked(r.x.id); flag(r.n, 'shut', !open); flag(r.n, 'sel', this.pickDistrict === r.x.id); flag(r.n, 'here', e.district === r.x.id); r.n.hidden = r.x.id > 0 && !open && !e.isDistrictUnlocked(r.x.id - 1);
      text(r.e, open ? 'Best wave ' + (e.bestWave[r.x.id] || 1) : `Clear wave ${r.x.unlockWave} in ${DISTRICTS[r.x.id - 1].name}`);
    }
    const go = $('#rb-go'); flag(go, 'off', gain <= 0); rich(go, gain > 0 ? `REBOOT INTO ${d.name.toUpperCase()}` : 'KEEP EARNING');
    text($('#md-h'), `MEDALS ${e.getMedalCount()}/${ACHIEVEMENTS.length}  +${Math.round(e.getMedalCount() * MEDAL_BONUS * 100)}% INCOME`); for (const m of this.medals) flag(m.n, 'got', !!e.achievements[m.a.id]);
    const s = e.stats, L = [['Earned, all time', '₡' + fmt(s.lifetimeCredits)], ['Reboots', e.reboots], ['Raiders shot down', fmt(s.kills)], ['Waves cleared', fmt(s.wavesCleared)], ['Couriers caught', s.goldenHits], ['Steam vents', e.steamVentCount], ['This run', fmtTime(s.runTimeSec)], ['Time played', fmtTime(s.playTimeSec)]].map(([k, v]) => `<dt>${k}</dt><dd>${ICONS.rich(v)}</dd>`).join('');
    if (this.ledger.__t !== L) { this.ledger.__t = L; this.ledger.innerHTML = L; }
  }

  refreshNova() {
    const e = this.engine, n = $('#nova'), st = e.tutorialStep; const hide = st >= 4 || (!!this.tab && !this.docked);
    if (n.hidden !== hide) { n.hidden = hide; this.placeWorld(); }
    $$('.hint').forEach(x => { if (st >= 4 || !x.matches(GUIDE[st].target)) x.classList.remove('hint'); });
    if (st >= 4) return;
    const g = GUIDE[st]; text($('#n-p'), g.prog(e));
    if (this.novaStep !== st) { this.novaStep = st; $('#n-m').innerHTML = g.msg; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); if (st > 0) SFX.play('milestone'); }
    $(g.target).classList.add('hint');
  }
  refreshRadio() {
    const r = this.engine.activeRadio, n = $('#radio'), hide = !r || (!!this.tab && !this.docked); if (n.hidden !== hide) n.hidden = hide; if (!r) { this.radioId = null; return; }
    if (this.radioId !== r.id) { this.radioId = r.id; $('img', n).src = SpriteAtlas.getCharacterPortraitURL(r.avatar); text($('#r-n'), r.caller); text($('#r-tag'), r.tag); text($('#r-m'), r.msg); for (const k of ['optA', 'optB']) rich($(`[data-r="${k}"]`), r[k].label); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); this.buzz([8, 60, 8]); }
    bar($('#r-l'), r.life / 45);
  }
  drainNews() {
    const e = this.engine; for (const t of e.toasts.splice(0)) this.news.push([t.text, t.kind]);
    this.pumpToasts();
    if (e.stats.breaches !== this.breaches) { if (this.breaches !== undefined && e.lockdown > 0) this.queue.push({ title: 'SHIELD DOWN', sub: `Back to wave ${e.wave}. Build up the sentry.`, low: true }); this.breaches = e.stats.breaches; }
    if (e.pendingBanner) { this.queue.push(e.pendingBanner); e.pendingBanner = null; }
    if (!this.bannerOn && this.queue.length && !document.body.classList.contains('cine')) {
      const b = this.queue.shift(), n = $('#banner'); this.bannerOn = true; rich(n.children[0], b.title); rich(n.children[1], b.sub || ''); n.classList.toggle('low', !!b.low && (!this.tab || this.docked)); n.classList.add('on');
      setTimeout(() => n.classList.remove('on'), 2300); setTimeout(() => { this.bannerOn = false; }, 2700);
    }
  }
  // One toast at a time, parked right above the controls so it never covers a raid.
  // Replies to a tap jump the line.
  toast(msg, kind = 'info') { if (kind === 'info') { this.news.unshift([msg, kind]); this.newsUntil = 0; } else this.news.push([msg, kind]); this.pumpToasts(); }
  pumpToasts() {
    const now = performance.now(), box = $('#toasts'); if (now < this.newsUntil) return;
    const next = this.news.shift(); if (!next) { if (box.firstChild) box.replaceChildren(); return; }
    this.newsUntil = now + (this.news.length ? 1300 : 2800);
    const above = !$('#modal').hidden ? [] : this.docked ? ['#console', '#nova', '#radio'] : this.tab ? ['#sheet'] : ['#console', '#nova', '#radio'];
    const top = above.map(s => $(s)).filter(n => !n.hidden).map(n => n.getBoundingClientRect().top);
    box.style.bottom = (top.length ? Math.max(64, innerHeight - Math.min(...top) + 6) : innerHeight - 64) + 'px';
    box.replaceChildren(el(`<div class="toast ${next[1]}">${ICONS.rich(next[0])}</div>`));
  }

  // ==== Lever, drawn on its own pixel canvas =================================
  frame() {
    const e = this.engine, over = e.overheatTimer > 0, cool = e.ventTimer > 0, sweet = e.isSweetSpot(), t = performance.now();
    this.pull = (this.pull || 0) + ((e.leverHeld ? 1 : 0) - (this.pull || 0)) * 0.35; if (Math.abs(this.pull - (e.leverHeld ? 1 : 0)) < 0.01) this.pull = e.leverHeld ? 1 : 0;
    if (sweet && e.leverHeld && !this.wasSweet) this.buzz(12); this.wasSweet = sweet && e.leverHeld;
    const sig = [e.boilerPsi.toFixed(0), this.pull.toFixed(2), over, Math.ceil(e.ventTimer), sweet && (t / 120 | 0) % 2, e.combo.toFixed(2), this.lw].join();
    if (sig === this.leverSig) return; this.leverSig = sig;
    const x = this.lx, w = this.lw, h = this.lh, R = (c, a, b, d, f) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(d), Math.round(f)); };
    const T = (s, a, b, c, k = 1) => this.world ? this.leverText(s, a, b, c, k) : null;
    x.clearRect(0, 0, w, h);
    // Lever block on the left
    const cx = 25, top = 9, bot = h - 10, hy = top + (bot - top) * this.pull, hot = over || (e.leverHeld && e.boilerPsi > 95);
    R('#0d0b1c', 6, 4, 38, h - 8); R('#3a365e', 7, 5, 36, h - 10); R('#524d82', 7, 5, 36, 1); R('#23203e', 7, h - 6, 36, 1);
    for (const [a, b] of [[9, 7], [39, 7], [9, h - 9], [39, h - 9]]) R('#7d77b0', a, b, 2, 2);
    R('#0d0b1c', cx - 3, 8, 6, h - 16); for (let i = 0; i < 5; i++) R(i === 4 ? '#ffb45a' : '#5b558c', cx + 6, 10 + i * (h - 21) / 4, 4, 1);
    R('#a3a8cc', cx - 1, Math.min(hy, h / 2), 2, Math.abs(h / 2 - hy) + 1); R('#0d0b1c', cx - 13, hy - 5, 26, 11); R(hot ? '#ff8a5a' : '#ff3f66', cx - 12, hy - 4, 24, 9); R('#ff9ab0', cx - 11, hy - 4, 22, 2); R('#a82048', cx - 12, hy + 3, 24, 2); for (let i = -8; i <= 8; i += 4) R('#c42c54', cx + i, hy - 1, 1, 3);
    // Pressure gauge
    const gx = 51, gw = w - gx - 7, gy = h - 17, gh = 10, n = Math.max(8, Math.floor((gw - 3) / 5)), psi = e.boilerPsi;
    R('#0d0b1c', gx, gy, n * 5 + 3, gh);
    for (let i = 0; i < n; i++) {
      const p = (i + 0.5) / n * 100, gold = p >= 62 && p <= 95, on = psi >= p;
      R(on ? (over ? '#ff4a6a' : gold ? '#ffd24a' : p > 95 ? '#ff4a6a' : '#4fe6c4') : gold ? (cool ? '#2c2848' : '#5e4426') : p > 95 ? '#4a1f38' : '#262246', gx + 2 + i * 5, gy + 2, 4, gh - 4);
    }
    if (!cool && !over) { const a = gx + 2 + 0.62 * n * 5, b = gx + 2 + 0.95 * n * 5; R('#ffd24a', a, gy - 2, b - a, 1); R('#ffd24a', a, gy - 2, 1, 3); R('#ffd24a', b, gy - 2, 1, 3); }
    const label = over ? 'OVERHEAT!' : sweet && e.leverHeld ? 'RELEASE!' : cool ? (e.leverHeld ? 'OVERCLOCK' : 'HOLD') : e.leverHeld ? 'BUILDING STEAM' : 'HOLD TO OVERCLOCK';
    const big = this.lh > 41, k = label.length * 8 < gw - 40 && h > 32 ? 2 : 1;
    T(label, gx + 1, big ? 8 : 4, over ? '#ff6f86' : sweet && e.leverHeld ? ((t / 120 | 0) % 2 ? '#ffffff' : '#ffd24a') : '#ffe9c4', k);
    if (big) T(cool ? `STEAM READY IN ${Math.ceil(e.ventTimer)}S` : 'STEAM READY', gx + 1, k === 2 ? 21 : 17, cool ? '#8f88b8' : '#ffd24a', 1);
    const cm = '×' + e.combo.toFixed(2); T(cm, w - 7 - cm.length * 4, big ? 9 : 4, e.combo > 1.01 ? '#4fe6c4' : '#6d6796', 1);
  }
  leverText(s, a, b, c, k) { const o = this.world.octx; this.world.octx = this.lx; this.world.text(s, a, b, c, k, null); this.world.octx = o; }

  // ==== Modals ===============================================================
  modal(html, soft = true) { const m = $('#modal'); m.firstElementChild.innerHTML = html; m.hidden = false; this.modalSoft = soft; return m.firstElementChild; }
  closeModal() { $('#modal').hidden = true; }
  showOffline() {
    const r = this.engine.offlineReport; if (!r) return; this.engine.offlineReport = null;
    const c = this.modal(`<img class="m-face" alt="" src="${SpriteAtlas.getNovaPortraitURL()}" /><h2>WHILE YOU WERE OUT</h2><p>${fmtTime(r.elapsed)} on the night shift at ${Math.round(r.eff * 100)}% speed.${r.capped ? ' The crew stops after a day without orders.' : ''}</p><strong class="m-big">${ICONS.rich('₡' + fmt(r.earned))}</strong><button class="btn amber big">BACK TO WORK</button>`, false);
    $('button', c).addEventListener('click', () => { this.closeModal(); SFX.play('truck_depart'); this.buzz(16); });
  }
  askReboot() {
    const e = this.engine, gain = e.getPendingShards(); if (gain <= 0) return this.deny($('#rb-go'));
    const d = DISTRICTS[this.pickDistrict];
    const c = this.modal(`<h2>REBOOT INTO ${d.name.toUpperCase()}?</h2><p>You lose credits, floors, sentry levels and TECH.</p><p>You keep Ψ, ◆, labs, medals and jobs.</p><strong class="m-big">${ICONS.rich(`+${fmt(gain)}Ψ`)}</strong><div class="m-row"><button class="btn" data-x>NOT YET</button><button class="btn amber" data-go>REBOOT</button></div>`.replace('Ψ, ◆', ICONS.rich('Ψ, ◆')));
    $('[data-x]', c).addEventListener('click', () => this.closeModal());
    $('[data-go]', c).addEventListener('click', () => { this.closeModal(); this.reboot(d); });
  }
  reboot(d) {
    const e = this.engine, w = this.world, info = { name: d.name, gain: `+${fmt(e.getPendingShards())} PSI` };
    const show = w && w.playReboot(info, () => { document.body.classList.remove('cine'); clearTimeout(this.cineT); this.placeWorld(); });
    if (!e.performReboot(this.pickDistrict)) { if (show) w.skipReboot(); return; }
    this.buzz([30, 40, 60]); this.techSel = null;
    if (show) { e.pendingBanner = null; document.body.classList.add('cine'); this.cineT = setTimeout(() => w.skipReboot(), 12000); }
    if (!this.docked) this.open(null); else this.open('factory');
    if (w && !show) w.focusTop();
  }
  showMenu() {
    const e = this.engine, row = (id, name, on, sub = '') => `<button class="opt" data-o="${id}"><span>${name}${sub ? `<small>${sub}</small>` : ''}</span><b class="${on ? 'on' : ''}">${on ? 'ON' : 'OFF'}</b></button>`;
    const auto = e.labLvl('l_auto') > 0 || e.labLvl('l_autostat') > 0;
    const c = this.modal(`<h2>OPTIONS</h2>${row('music', 'Music', MUSIC.on, MUSIC.on && MUSIC.T ? MUSIC.T.name : '')}${row('sound', 'Sound effects', SFX.enabled)}${navigator.vibrate ? row('haptic', 'Vibration', this.haptics) : ''}${auto ? row('auto', 'Auto-buy', e.autoBuyEnabled) : ''}
      <details><summary>How it works</summary><p><b>Hold the lever</b> (or Space) to overclock. Let go in the gold zone for a steam payout. Hold too long and it overheats.</p><p><b>Lines</b> double at levels 10, 25, 50, 100 and up. Tap a floor in the tower to jump to it. Hold a buy button to keep buying.</p><p><b>Raids</b> never stop. Every wave you reach adds 3% income this run. If the shield breaks or nearly does, the raid holds at one wave until the sentry is stronger. Tap <b>PUSH</b> to go on early.</p><p><b>Reboot</b> when income slows down. Ψ adds 5% each, forever. Harder districts pay far more.</p><p><b>Gold couriers</b> cross the sky now and then. Tap them.</p></details>
      <details><summary>Save file</summary><textarea id="sv" rows="3" spellcheck="false" aria-label="Save code"></textarea><div class="m-row"><button class="btn" data-o="export">COPY</button><button class="btn" data-o="import">LOAD</button></div><button class="btn danger" data-o="reset">ERASE EVERYTHING</button></details>
      <button class="btn amber big" data-o="close">RESUME</button>`);
    c.onclick = ev => {
      const b = ev.target.closest('[data-o]'); if (!b) return; const o = b.dataset.o, t = $('#sv');
      if (o === 'close') this.closeModal();
      else if (o === 'sound') { SFX.toggle(); if (SFX.enabled) SFX.init(); this.showMenu(); }
      else if (o === 'music') { MUSIC.toggle(); if (MUSIC.on) SFX.init(); this.showMenu(); }
      else if (o === 'haptic') { this.haptics = !this.haptics; try { localStorage.setItem('neonforge_haptics', this.haptics ? 'on' : 'off'); } catch (_) {} this.buzz(20); this.showMenu(); }
      else if (o === 'auto') { e.autoBuyEnabled = !e.autoBuyEnabled; this.showMenu(); }
      else if (o === 'export') { t.value = e.exportSaveString(); t.select(); if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(() => this.toast('Save code copied.', 'gold'), () => this.toast('Select the code and copy it.')); }
      else if (o === 'import') { if (e.importSaveString(t.value)) { this.closeModal(); this.toast('Save loaded.', 'gold'); this.novaStep = null; this.pickDistrict = e.district; this.refresh(true); } else this.toast('That code doesn\'t work.', 'info'); }
      else if (o === 'reset') { if (b.dataset.sure) { e.hardReset(); this.closeModal(); this.novaStep = null; this.pickDistrict = 0; if (!this.docked) this.open(null); this.refresh(true); } else { b.dataset.sure = 1; b.textContent = 'TAP AGAIN TO ERASE'; } }
    };
  }
}
