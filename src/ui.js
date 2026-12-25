// ============================================================================
// NEONFORGE // SECTOR-09 — Award-Winning 3-Tab Mobile-First UI Controller
// Features: NOVA-9 Interactive 4-Step Tutorial, 15 Escalating Missions,
// Field Manual (?), Live Pixel Diorama, Vertical 3-Lane Circuit Tree, Reboot
// ============================================================================

class GameUI {
  constructor(engine) {
    this.engine = engine;
    this.activeTab = 'factory';
    this.rebootSubTab = 'reboot';
    this.buyMode = 1;
    this.lastMachineSig = '';
    this.lastTreeSig = '';
    this.lastRebootSig = '';
    this.lastToastSig = '';
    this.lastNovaSig = '';
    this.lastMissionSig = '';

    this.mountShell();
    this.renderer = new DioramaRenderer(
      document.getElementById('diorama-canvas'),
      this.engine,
      () => this.refreshFast()
    );

    this.refreshMachines(true);
    this.refreshUpgradeTree(true);
    this.refreshFast();

    if (this.engine.offlineReport) {
      this.showOfflineModal(this.engine.offlineReport);
    }
  }

  mountShell() {
    const novaAvatar = SpriteAtlas.getNovaPortraitURL();
    document.getElementById('app').innerHTML = `
      <!-- SLIM TOP CASH BAR -->
      <header class="top-bar">
        <div class="cash-cluster">
          <div id="hud-credits" class="cash-main">₡0</div>
          <div class="cash-sub">
            <span id="hud-cps">+₡0.7/s</span>
            <span id="hud-frenzy" class="frenzy-pill" style="display:none;">🔥 3×</span>
          </div>
        </div>
        <div class="top-right">
          <div id="hud-shards" class="shard-pill" style="display:none;" title="Unspent Ψ Shards boost passive income!">0 Ψ</div>
          <button id="btn-help" class="icon-btn" title="Field Manual & Replay Tutorial">?</button>
          <button id="btn-sfx" class="icon-btn on" title="Toggle Sound">🔊</button>
          <button id="btn-sys" class="icon-btn" title="Options & Save">⚙</button>
        </div>
      </header>

      <!-- NOVA-9 INTERACTIVE ONBOARDING BRIEFING -->
      <div id="nova-card" class="nova-card hidden">
        <img class="nova-avatar pixel-img" src="${novaAvatar}" alt="NOVA-9" />
        <div class="nova-body">
          <div class="nova-hdr">
            <span id="nova-tag" class="nova-tag">NOVA-9 // STEP 1/4</span>
            <span id="nova-prog" class="nova-prog">0/5</span>
          </div>
          <div id="nova-msg" class="nova-msg"></div>
        </div>
        <div class="nova-btns">
          <button id="nova-cta" class="nova-cta" style="display:none;">GO</button>
          <button id="nova-skip" class="nova-skip">SKIP</button>
        </div>
      </div>

      <!-- MAIN STAGE -->
      <main class="stage">
        <!-- TAB 1: FACTORY -->
        <section id="pane-factory" class="tab-pane active">
          <div id="diorama-wrap" class="diorama-wrap">
            <canvas id="diorama-canvas"></canvas>
          </div>
          <!-- TACTILE HOLD-DOWN CYBERPUNK OVERCLOCK LEVER -->
          <div class="lever-dock">
            <button id="lever-btn" class="lever-btn" type="button" aria-label="Hold to Overclock">
              <div id="lever-fill" class="lever-fill" style="width:0%"></div>
              <div class="lever-housing">
                <div class="lever-slot"></div>
                <div class="lever-knob"></div>
              </div>
              <div class="lever-copy">
                <div class="lever-title">
                  <span id="lever-title-txt">⚡ HOLD OVERCLOCK LEVER</span>
                  <span id="lever-combo-txt" style="color:var(--gold);">1.0×</span>
                </div>
                <div class="lever-sub">
                  <span id="lever-sub-txt">Pull & hold to boost bay & charge combo</span>
                  <span id="lever-tap-val">+₡1/pulse</span>
                </div>
              </div>
            </button>
          </div>
          <!-- COMPACT MISSION TRACKER (Appears after tutorial) -->
          <div id="mission-bar" class="mission-bar hidden">
            <div class="mission-info">
              <div id="mission-title" class="mission-title"></div>
              <div class="mission-sub">
                <div class="mission-track"><div id="mission-fill" class="mission-fill" style="width:0%"></div></div>
                <span id="mission-count" style="font-size:10px;color:var(--muted);flex-shrink:0;">0/10</span>
              </div>
            </div>
            <button id="mission-claim" class="mission-claim">+₡250</button>
          </div>
          <div class="bulk-bar">
            <div class="bulk-group">
              <span style="font-size:10px;color:var(--muted);font-weight:800;margin-right:2px;">BUY:</span>
              <button class="pill-btn active" data-bulk="1">×1</button>
              <button class="pill-btn" data-bulk="10">×10</button>
              <button class="pill-btn" data-bulk="max">MAX</button>
            </div>
            <button id="btn-autobuy" class="pill-btn emerald active" style="display:none;">AUTO: ON</button>
          </div>
          <div class="scroll-body">
            <div id="machine-list" class="machine-list"></div>
          </div>
        </section>

        <!-- TAB 2: VERTICAL 3-LANE CIRCUIT UPGRADE TREE -->
        <section id="pane-upgrades" class="tab-pane">
          <div class="tree-lanes-hdr">
            <span style="color:var(--cyan);">⚡ OUTPUT</span>
            <span style="color:var(--amber);">🔥 OVERCLOCK</span>
            <span style="color:var(--emerald);">◈ SYNERGY</span>
          </div>
          <div class="scroll-body">
            <div id="upgrade-tree" class="tree-grid-wrap"></div>
          </div>
        </section>

        <!-- TAB 3: NEURAL REBOOT PRESTIGE & MEDALS -->
        <section id="pane-reboot" class="tab-pane">
          <div class="sub-tabs">
            <button id="sub-reboot" class="pill-btn active">🌀 NEURAL REBOOT</button>
            <button id="sub-medals" class="pill-btn">★ MEDALS & STATS</button>
          </div>
          <div class="scroll-body" id="reboot-scroll"></div>
        </section>
      </main>

      <!-- FIXED THUMB-ZONE BOTTOM NAV -->
      <nav class="bottom-nav">
        <button class="nav-btn active" data-tab="factory">
          <span class="nav-ico">🏭</span>
          <span>FACTORY</span>
        </button>
        <button class="nav-btn" data-tab="upgrades">
          <span class="nav-ico">⚡</span>
          <span>UPGRADES</span>
          <span id="badge-upg" class="nav-badge" style="display:none;">0</span>
        </button>
        <button class="nav-btn" data-tab="reboot">
          <span class="nav-ico">🌀</span>
          <span>REBOOT</span>
          <span id="badge-reb" class="nav-badge gold" style="display:none;">+Ψ</span>
        </button>
      </nav>

      <div id="toast-stack" class="toast-stack"></div>

      <!-- OPERATOR FIELD MANUAL (?) -->
      <div id="guide-modal" class="modal-bg">
        <div class="modal-card">
          <div class="modal-hdr">
            <span>NOVA-9 // FIELD MANUAL</span>
            <button id="guide-close" class="icon-btn">✕</button>
          </div>
          <div class="guide-item">
            <div class="guide-badge">1</div>
            <div>
              <strong style="color:var(--cyan);font-size:12px;">Pull & Hold the Overclock Lever</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">Hold down the <strong>Overclock Lever</strong> (or press Space) to fire sparks & items across your bay and charge your <strong>Combo</strong> up to 7.5×!</div>
            </div>
          </div>
          <div class="guide-item">
            <div class="guide-badge" style="background:var(--emerald);">2</div>
            <div>
              <strong style="color:var(--emerald);font-size:12px;">Buy Lines & Hit 25/50/100 Milestones</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">Each machine tier physically appears on your factory floor. Reaching <strong>Lv.25, 50, 100+</strong> multiplies that line's output by <strong>2×–2.5×</strong>!</div>
            </div>
          </div>
          <div class="guide-item">
            <div class="guide-badge" style="background:var(--amber);">3</div>
            <div>
              <strong style="color:var(--amber);font-size:12px;">3-Lane Circuit Tree & Glitch Drones</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">Scroll <strong>UPGRADES</strong> to install Output, Overclock, and Synergy mods — and tap glowing <strong>Golden Glitch Drones</strong> in the sky for laser-blasted Frenzies!</div>
            </div>
          </div>
          <div class="guide-item">
            <div class="guide-badge" style="background:var(--gold);">4</div>
            <div>
              <strong style="color:var(--gold);font-size:12px;">Neural Reboot Prestige (Ψ Shards)</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">At <strong>₡5M</strong> run earnings, Reboot for permanent <strong>Ψ Neural Shards</strong> (+10% passive income each) and unlock permanent Reboot Perks!</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="btn-replay-tut" class="action-btn cyan" style="flex:1;">REPLAY TUTORIAL</button>
            <button id="guide-ok" class="action-btn emerald" style="flex:1;">GOT IT</button>
          </div>
        </div>
      </div>

      <!-- OPTIONS / SAVE MODAL -->
      <div id="sys-modal" class="modal-bg">
        <div class="modal-card">
          <div class="modal-hdr">
            <span>NEONFORGE // OPTIONS</span>
            <button id="sys-close" class="icon-btn">✕</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="opt-sfx" class="icon-btn on">SOUND: ON</button>
            <button id="opt-crt" class="icon-btn on">CRT LINES: ON</button>
          </div>
          <div style="font-size:11px;color:var(--muted);">
            Auto-saves every 10s. Offline production runs up to 24 hours while away.
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="btn-save" class="icon-btn on">SAVE</button>
            <button id="btn-export" class="icon-btn">EXPORT</button>
            <button id="btn-import" class="icon-btn">IMPORT</button>
            <button id="btn-reset" class="icon-btn" style="border-color:var(--crimson);color:#fda4af;">RESET</button>
          </div>
          <textarea id="save-ta" class="save-box" placeholder="Exported save code appears here, or paste to import..."></textarea>
        </div>
      </div>

      <!-- OFFLINE WELCOME BACK MODAL -->
      <div id="off-modal" class="modal-bg">
        <div class="modal-card" style="border-color:var(--emerald);">
          <div class="modal-hdr" style="color:var(--emerald);">
            <span>OFFLINE EARNINGS</span>
            <button id="off-close" class="icon-btn">✕</button>
          </div>
          <div id="off-body" style="font-size:13px;line-height:1.45;"></div>
          <button id="off-ok" class="action-btn emerald">COLLECT CREDITS</button>
        </div>
      </div>
    `;

    // Bottom navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    // Bulk buy buttons
    document.querySelectorAll('[data-bulk]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.bulk;
        this.buyMode = val === 'max' ? 'max' : Number(val);
        document.querySelectorAll('[data-bulk]').forEach(b => b.classList.toggle('active', b === btn));
        this.refreshMachines(true);
      });
    });

    // Auto-buy toggle
    document.getElementById('btn-autobuy').addEventListener('click', () => {
      this.engine.autoBuyEnabled = !this.engine.autoBuyEnabled;
      this.refreshFast();
    });

    // Mission claim button
    document.getElementById('mission-claim').addEventListener('click', () => {
      if (this.engine.claimMission()) {
        this.lastMissionSig = '';
        this.refreshFast();
      }
    });

    // NOVA-9 tutorial CTA & Skip
    document.getElementById('nova-cta').addEventListener('click', () => {
      const st = this.engine.tutorialStep;
      if (st === 2 && this.activeTab !== 'upgrades') {
        this.switchTab('upgrades');
      } else if (st === 3) {
        this.engine.completeTutorial();
        this.switchTab('factory');
      }
      this.lastNovaSig = '';
      this.refreshFast();
    });
    document.getElementById('nova-skip').addEventListener('click', () => {
      this.engine.completeTutorial();
      this.lastNovaSig = '';
      this.refreshFast();
    });

    // Field Manual (?)
    document.getElementById('btn-help').addEventListener('click', () => {
      document.getElementById('guide-modal').classList.add('open');
    });
    document.getElementById('guide-close').addEventListener('click', () => document.getElementById('guide-modal').classList.remove('open'));
    document.getElementById('guide-ok').addEventListener('click', () => document.getElementById('guide-modal').classList.remove('open'));
    document.getElementById('btn-replay-tut').addEventListener('click', () => {
      this.engine.tutorialStep = 0;
      this.lastNovaSig = '';
      document.getElementById('guide-modal').classList.remove('open');
      this.switchTab('factory');
      this.refreshFast();
    });

    // Reboot sub-tabs
    document.getElementById('sub-reboot').addEventListener('click', () => {
      this.rebootSubTab = 'reboot';
      document.getElementById('sub-reboot').classList.add('active');
      document.getElementById('sub-medals').classList.remove('active');
      this.lastRebootSig = '';
      this.refreshRebootTab();
    });
    document.getElementById('sub-medals').addEventListener('click', () => {
      this.rebootSubTab = 'medals';
      document.getElementById('sub-medals').classList.add('active');
      document.getElementById('sub-reboot').classList.remove('active');
      this.lastRebootSig = '';
      this.refreshRebootTab();
    });

    // Sound & Options modal
    const syncOpts = () => {
      const sfxOn = SFX.enabled;
      const crtOn = document.body.classList.contains('crt-on');
      document.getElementById('btn-sfx').textContent = sfxOn ? '🔊' : '🔇';
      document.getElementById('btn-sfx').classList.toggle('on', sfxOn);
      document.getElementById('opt-sfx').textContent = sfxOn ? 'SOUND: ON' : 'SOUND: OFF';
      document.getElementById('opt-sfx').classList.toggle('on', sfxOn);
      document.getElementById('opt-crt').textContent = crtOn ? 'CRT LINES: ON' : 'CRT LINES: OFF';
      document.getElementById('opt-crt').classList.toggle('on', crtOn);
    };

    document.getElementById('btn-sfx').addEventListener('click', () => { SFX.toggle(); syncOpts(); });
    document.getElementById('opt-sfx').addEventListener('click', () => { SFX.toggle(); syncOpts(); });
    document.getElementById('opt-crt').addEventListener('click', () => { document.body.classList.toggle('crt-on'); syncOpts(); });

    document.getElementById('btn-sys').addEventListener('click', () => {
      syncOpts();
      document.getElementById('save-ta').value = '';
      document.getElementById('sys-modal').classList.add('open');
    });
    document.getElementById('sys-close').addEventListener('click', () => document.getElementById('sys-modal').classList.remove('open'));
    document.getElementById('btn-save').addEventListener('click', () => {
      this.engine.saveGame();
      this.engine.notify('Saved to browser storage.', 'info');
    });
    document.getElementById('btn-export').addEventListener('click', () => {
      const ta = document.getElementById('save-ta');
      ta.value = this.engine.exportSaveString();
      ta.select();
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).catch(() => {});
      this.engine.notify('Save string exported.', 'info');
    });
    document.getElementById('btn-import').addEventListener('click', () => {
      if (this.engine.importSaveString(document.getElementById('save-ta').value)) {
        document.getElementById('sys-modal').classList.remove('open');
        this.engine.notify('Save imported!', 'tech');
        this.refreshAll();
      } else {
        this.engine.notify('Invalid save string!', 'info');
      }
    });
    document.getElementById('btn-reset').addEventListener('click', () => {
      if (confirm('Erase ALL progress, Neural Shards, and Medals?')) {
        this.engine.hardReset();
        document.getElementById('sys-modal').classList.remove('open');
        this.refreshAll();
      }
    });

    document.getElementById('off-close').addEventListener('click', () => document.getElementById('off-modal').classList.remove('open'));
    document.getElementById('off-ok').addEventListener('click', () => document.getElementById('off-modal').classList.remove('open'));

    // Tactile Overclock Throttle Lever (Hold touch / mouse / Spacebar)
    const leverBtn = document.getElementById('lever-btn');
    const pullLever = e => {
      if (e) e.preventDefault();
      leverBtn.classList.add('pulled');
      if (this.renderer) this.renderer.setLeverHeld(true);
    };
    const releaseLever = () => {
      leverBtn.classList.remove('pulled');
      if (this.renderer) this.renderer.setLeverHeld(false);
    };
    leverBtn.addEventListener('pointerdown', pullLever);
    leverBtn.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('pointerup', releaseLever);
    window.addEventListener('pointercancel', releaseLever);
    window.addEventListener('blur', releaseLever);
    window.addEventListener('keydown', e => {
      if (e.code === 'Space' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT' && this.activeTab === 'factory') {
        e.preventDefault();
        if (!e.repeat) pullLever();
      }
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space') releaseLever();
    });
  }

  switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `pane-${tab}`));
    this.lastNovaSig = '';
    if (tab === 'upgrades') this.refreshUpgradeTree(true);
    else if (tab === 'reboot') {
      this.lastRebootSig = '';
      this.refreshRebootTab();
    } else {
      this.refreshMachines(true);
    }
    this.refreshTutorialAndMission();
  }

  // ---- NOVA-9 GUIDED TUTORIAL + LIVE MISSION TRACKER ----
  refreshTutorialAndMission() {
    const e = this.engine;
    const st = e.tutorialStep;
    const nova = document.getElementById('nova-card');
    const lever = document.getElementById('lever-btn');
    const upgTabBtn = document.querySelector('.nav-btn[data-tab="upgrades"]');
    const scrapBuyBtn = document.querySelector('[data-buy="scrap_bot"]');

    // Manage pulsing target spotlights cleanly
    if (lever) lever.classList.toggle('tut-ring', st === 0 && this.activeTab === 'factory');
    if (upgTabBtn) upgTabBtn.classList.toggle('tut-ring', st === 2 && this.activeTab !== 'upgrades');
    if (scrapBuyBtn) scrapBuyBtn.classList.toggle('tut-ring', st === 1 && this.activeTab === 'factory' && !scrapBuyBtn.disabled);

    if (st >= 0 && st <= 3) {
      const progVal = st === 0 ? `${Math.min(5, e.stats.taps)}/5 PULSES`
        : st === 1 ? `${Math.min(3, e.getTotalMachines())}/3 BOTS`
        : st === 2 ? `${e.getUpgradeCount()}/1 MOD`
        : 'READY!';
      const sig = `${st}_${progVal}_${this.activeTab}`;
      if (sig !== this.lastNovaSig) {
        this.lastNovaSig = sig;
        nova.classList.remove('hidden');
        document.getElementById('nova-tag').textContent = `NOVA-9 // BRIEFING ${st + 1}/4`;
        document.getElementById('nova-prog').textContent = progVal;
        const msgEl = document.getElementById('nova-msg');
        const ctaEl = document.getElementById('nova-cta');

        if (st === 0) {
          msgEl.innerHTML = 'Welcome to Sector-09! <strong>Pull & hold the Overclock Lever</strong> below the bay to supercharge output & build combo!';
          ctaEl.style.display = 'none';
        } else if (st === 1) {
          msgEl.innerHTML = 'Nice! Buy <strong>Scrap Bots</strong> below to grow passive ₡/s. Reach <strong>Lv.25</strong> on any line for a <strong>2× Milestone</strong>!';
          ctaEl.style.display = 'none';
        } else if (st === 2) {
          msgEl.innerHTML = this.activeTab === 'upgrades'
            ? 'Tap any <strong>glowing emerald node</strong> below to install your first circuit upgrade!'
            : 'Cash ready! Open <strong>⚡ UPGRADES</strong> at the bottom to install your first circuit mod.';
          ctaEl.style.display = this.activeTab === 'upgrades' ? 'none' : 'inline-block';
          ctaEl.textContent = 'OPEN →';
        } else {
          msgEl.innerHTML = 'You\'re set! Blast rogue <strong>Golden Glitch Drones</strong> in the sky for Frenzies, claim <strong>Missions</strong>, and <strong>Reboot</strong> at ₡5M for Ψ Shards!';
          ctaEl.style.display = 'inline-block';
          ctaEl.textContent = 'START! →';
        }
      }
      // Hide mission bar while tutorial is active so screen stays ultra-clean
      document.getElementById('mission-bar').classList.add('hidden');
      return;
    }

    // Tutorial complete -> hide NOVA-9 card, show sleek Mission Goal Strip!
    nova.classList.add('hidden');
    const bar = document.getElementById('mission-bar');
    const m = e.getCurrentMission();
    if (!m) {
      bar.classList.add('hidden');
      return;
    }
    const mSig = `${m.id}_${m.cur}_${m.ready}`;
    if (mSig === this.lastMissionSig) return;
    this.lastMissionSig = mSig;
    bar.classList.remove('hidden');
    bar.classList.toggle('ready', m.ready);
    const pct = Math.min(100, Math.round((m.cur / m.target) * 100));
    document.getElementById('mission-title').innerHTML = `<span>★ MISSION ${e.missionIndex + 1}/${MISSIONS.length}</span> ${m.desc}`;
    document.getElementById('mission-fill').style.width = `${pct}%`;
    document.getElementById('mission-count').textContent = `${m.cur}/${m.target}`;
    const claimBtn = document.getElementById('mission-claim');
    claimBtn.textContent = m.ready ? `CLAIM ${m.rewardLabel}` : m.rewardLabel;
  }

  // ---- TAB 1: ASSEMBLY LINE MACHINE CARDS ----
  refreshMachines(force = false) {
    const e = this.engine;
    const revealed = MACHINES.map((m, i) => e.isMachineRevealed(m, i));
    const sig = revealed.join('') + '_' + this.buyMode + '_' + MACHINES.map(m => e.machines[m.id] || 0).join(',');

    if (force || sig !== this.lastMachineSig) {
      this.lastMachineSig = sig;
      const list = document.getElementById('machine-list');
      const totalCps = Math.max(0.01, e.getTotalCps());
      let html = '';
      let showedMystery = false;

      for (let i = 0; i < MACHINES.length; i++) {
        const m = MACHINES[i];
        if (!revealed[i]) {
          if (!showedMystery) {
            showedMystery = true;
            html += `
              <div class="machine-card mystery">
                <div class="m-icon-box" style="font-size:18px;color:var(--muted);">?</div>
                <div class="m-info">
                  <div class="m-name" style="color:var(--muted);">NEXT ASSEMBLY LINE</div>
                  <div class="m-cps">Unlocks at ₡${fmt(m.unlockAt)} earned (or buy previous tier)</div>
                </div>
              </div>
            `;
          }
          continue;
        }

        const owned = e.machines[m.id] || 0;
        const mCps = e.getMachineTotalCps(m.id);
        const unitCps = e.getMachineUnitCps(m.id);
        const share = owned > 0 ? Math.round((mCps / totalCps) * 100) : 0;
        const mile = e.getMachineMilestoneInfo(m.id);
        const milePct = mile.next ? Math.min(100, Math.round(((owned - mile.prev) / (mile.next - mile.prev)) * 100)) : 100;
        const iconUrl = SpriteAtlas.getMachineIconURL(m.id);

        const qty = this.buyMode === 'max' ? Math.max(1, e.getMaxAffordable(m.id)) : this.buyMode;
        const cost = e.getBulkCost(m.id, qty);
        const canAfford = e.credits >= cost;

        html += `
          <div class="machine-card" data-mid="${m.id}">
            <div class="m-icon-box" style="border-color:${owned > 0 ? m.color : 'var(--border)'}">
              <img class="pixel-img" src="${iconUrl}" alt="${m.name}" />
            </div>
            <div class="m-info">
              <div class="m-head">
                <span class="m-name">${m.name}</span>
                <span class="m-lvl" style="color:${m.color}">Lv.${owned}</span>
              </div>
              <div class="m-cps">
                ${owned > 0
                  ? `<strong>+₡${fmt(mCps)}/s</strong> · ${share}%`
                  : `+₡${fmt(unitCps)}/s each`}
              </div>
              <div class="mile-wrap">
                <div class="mile-track"><div class="mile-fill" style="width:${milePct}%;background:${m.color};"></div></div>
                <div class="mile-label">
                  <span>${mile.next ? `${owned}/${mile.next} → ${e.getMilestoneBaseMult()}×` : 'MAX MILESTONE ★'}</span>
                  <span>${mile.mult > 1 ? `×${fmt(mile.mult)}` : ''}</span>
                </div>
              </div>
            </div>
            <button class="buy-btn" data-buy="${m.id}" ${!canAfford ? 'disabled' : ''}>
              <span class="buy-qty">${this.buyMode === 'max' ? `+${e.getMaxAffordable(m.id) || 1}` : `BUY +${qty}`}</span>
              <span class="buy-price">₡${fmt(cost)}</span>
            </button>
          </div>
        `;
      }

      list.innerHTML = html;
      list.querySelectorAll('[data-buy]').forEach(btn => {
        btn.addEventListener('click', () => {
          const mid = btn.dataset.buy;
          if (this.engine.buyMachine(mid, this.buyMode)) {
            this.renderer.spawnBeltItem(mid, false);
            this.refreshMachines(true);
            this.refreshFast();
          }
        });
      });
    } else {
      document.querySelectorAll('[data-buy]').forEach(btn => {
        const mid = btn.dataset.buy;
        const qty = this.buyMode === 'max' ? Math.max(1, e.getMaxAffordable(mid)) : this.buyMode;
        const cost = e.getBulkCost(mid, qty);
        btn.disabled = e.credits < cost;
        const qtyEl = btn.querySelector('.buy-qty');
        const prEl = btn.querySelector('.buy-price');
        if (qtyEl) qtyEl.textContent = this.buyMode === 'max' ? `+${e.getMaxAffordable(mid) || 1}` : `BUY +${qty}`;
        if (prEl) prEl.textContent = `₡${fmt(cost)}`;
      });
    }
  }

  // ---- TAB 2: VERTICAL 3-LANE CIRCUIT UPGRADE TREE ----
  refreshUpgradeTree(force = false) {
    const e = this.engine;
    const sig = UPGRADE_TREE.map(u => (e.hasUpgrade(u.id) ? '2' : e.canBuyUpgrade(u.id) ? '1' : e.isUpgradeReqMet(u.id) ? '0' : '_')).join('') + '_t' + e.tutorialStep;
    if (!force && sig === this.lastTreeSig) return;
    this.lastTreeSig = sig;

    const rows = [];
    for (let r = 0; r <= 10; r++) {
      rows.push([0, 1, 2].map(lane => UPGRADE_TREE.find(u => u.row === r && u.lane === lane)));
    }

    let highestUnlockedRow = 1;
    for (const u of UPGRADE_TREE) {
      if (e.hasUpgrade(u.id) && u.row + 2 > highestUnlockedRow) highestUnlockedRow = u.row + 2;
    }
    const visibleRows = Math.min(rows.length, Math.max(4, highestUnlockedRow + 1));

    let html = '';
    for (let r = 0; r < visibleRows; r++) {
      html += `<div class="tree-row">`;
      for (const u of rows[r]) {
        if (!u) { html += `<div></div>`; continue; }
        const bought = e.hasUpgrade(u.id);
        const reqMet = e.isUpgradeReqMet(u.id);
        const afford = e.canBuyUpgrade(u.id);
        const cls = bought ? 'bought' : afford ? 'afford avail' : reqMet ? 'avail' : 'locked';
        const tutGlow = (e.tutorialStep === 2 && afford) ? 'tut-ring' : '';
        html += `
          <button class="tree-node lane-${u.lane} ${cls} ${tutGlow}" data-uid="${u.id}">
            <div class="tn-name">${u.name}</div>
            <div class="tn-desc">${u.effect}</div>
            <div class="tn-foot ${bought ? 'done' : afford ? 'ok' : 'no'}">
              ${bought ? 'INSTALLED ✓' : !reqMet ? 'LOCKED' : `₡${fmt(u.cost)}`}
            </div>
          </button>
        `;
      }
      html += `</div>`;
    }

    if (visibleRows < rows.length) {
      html += `<div style="text-align:center;font-size:11px;color:var(--muted);padding:6px;">Install upgrades above to reveal deeper circuit tiers...</div>`;
    }

    const wrap = document.getElementById('upgrade-tree');
    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-uid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        if (this.engine.buyUpgrade(uid)) {
          this.refreshUpgradeTree(true);
          this.refreshMachines(true);
          this.refreshFast();
        } else if (!this.engine.hasUpgrade(uid) && !this.engine.isUpgradeReqMet(uid)) {
          const reqs = UPGRADE_MAP[uid].req.map(r => UPGRADE_MAP[r].name).join(', ');
          this.engine.notify(`Unlock ${reqs} first!`, 'info');
        }
      });
    });
  }

  // ---- TAB 3: NEURAL REBOOT PRESTIGE & MEDALS ----
  refreshRebootTab() {
    const e = this.engine;
    const scroll = document.getElementById('reboot-scroll');

    if (this.rebootSubTab === 'medals') {
      const doneCount = Object.values(e.achievements).filter(Boolean).length;
      const sig = `medals_${doneCount}_${Math.floor(e.stats.taps / 5)}_${e.reboots}`;
      if (sig === this.lastRebootSig) return;
      this.lastRebootSig = sig;

      const mins = Math.floor(e.stats.playTimeSec / 60);
      const secs = Math.floor(e.stats.playTimeSec % 60);

      scroll.innerHTML = `
        <div class="card">
          <div style="font-weight:900;color:var(--cyan);font-size:12px;">OPERATOR TELEMETRY</div>
          <div class="stat-row"><span>Lifetime Credits:</span><strong style="color:var(--emerald)">₡${fmt(e.stats.lifetimeCredits)}</strong></div>
          <div class="stat-row"><span>Total Machines Owned:</span><strong>${e.getTotalMachines()}</strong></div>
          <div class="stat-row"><span>Factory Taps:</span><strong>${fmt(e.stats.taps)}</strong></div>
          <div class="stat-row"><span>Golden Drones Blasted:</span><strong style="color:var(--gold)">${e.stats.goldenHits}</strong></div>
          <div class="stat-row"><span>Missions Completed:</span><strong style="color:var(--amber)">${e.missionIndex}/${MISSIONS.length}</strong></div>
          <div class="stat-row"><span>Neural Reboots:</span><strong style="color:var(--gold)">${e.reboots}</strong></div>
          <div class="stat-row"><span>Offline Efficiency:</span><strong style="color:var(--cyan)">${Math.round(e.getOfflineEfficiency() * 100)}%</strong></div>
          <div class="stat-row"><span>Playtime:</span><strong>${mins}m ${secs}s</strong></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:10px 0 7px;font-size:11px;font-weight:800;">
          <span style="color:var(--emerald);">MEDALS (+3% EACH · ${doneCount}/${ACHIEVEMENTS.length})</span>
          <span style="color:var(--gold);">BONUS: ${e.getAchievementMult().toFixed(2)}×</span>
        </div>
        <div class="grid-2">
          ${ACHIEVEMENTS.map(a => {
            const ok = !!e.achievements[a.id];
            return `
              <div class="medal-card ${ok ? 'unlocked' : ''}">
                <div style="font-size:11px;font-weight:900;color:${ok ? 'var(--emerald)' : '#94a3b8'};">${ok ? '★ ' : '○ '}${a.name}</div>
                <div style="font-size:10px;color:var(--muted);margin-top:2px;">${a.desc}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      return;
    }

    const pending = e.getPendingShards();
    const thresh = e.getRebootThreshold();
    const pct = Math.min(100, Math.round((e.stats.runCredits / thresh) * 100));
    const sig = `reb_${pending}_${e.shards}_${pct}_${Object.values(e.rebootUpgrades).join(',')}`;
    if (sig === this.lastRebootSig) return;
    this.lastRebootSig = sig;

    const perShardPct = Math.round((0.10 + 0.05 * e.rebLvl('r_shard_power')) * 100);
    const passivePct = Math.round((e.getShardPassiveMult() - 1) * 100);

    scroll.innerHTML = `
      <div class="card gold">
        <div style="display:flex;justify-content:space-between;align-items:baseline;">
          <strong style="color:var(--gold);font-size:14px;">NEURAL REBOOT</strong>
          <strong style="color:var(--gold);font-size:13px;">${fmt(e.shards)} Ψ OWNED</strong>
        </div>
        <div style="font-size:11px;color:var(--muted);">
          Reboot resets machines & run upgrades to claim permanent <strong style="color:var(--gold);">Ψ Neural Shards</strong>.
          Every unspent Ψ gives <strong style="color:var(--emerald);">+${perShardPct}% income</strong> (active: <strong>+${fmt(passivePct)}%</strong>)!
        </div>
        <div>
          <div class="stat-row" style="font-size:11px;margin-bottom:3px;">
            <span>Run Cash: <strong>₡${fmt(e.stats.runCredits)}</strong> / ₡${fmt(thresh)}</span>
            <span>${pct}%</span>
          </div>
          <div class="mile-track"><div class="mile-fill" style="width:${pct}%;background:var(--gold);"></div></div>
        </div>
        <button id="btn-do-reboot" class="action-btn" ${pending <= 0 ? 'disabled' : ''}>
          ${pending > 0 ? `🌀 REBOOT & CLAIM +${fmt(pending)} Ψ SHARDS` : `EARN ₡${fmt(thresh)} TO UNLOCK REBOOT`}
        </button>
      </div>

      <div style="font-size:11px;font-weight:900;color:var(--gold);letter-spacing:0.08em;margin:10px 0 7px;">
        PERMANENT REBOOT PERKS (SPEND Ψ)
      </div>
      <div class="grid-2">
        ${REBOOT_UPGRADES.map(u => {
          const lvl = e.rebLvl(u.id);
          const maxed = lvl >= u.maxLevel;
          const cost = e.getRebootUpgradeCost(u.id);
          const canBuy = !maxed && e.shards >= cost;
          return `
            <div class="card ${maxed ? 'done' : ''}" style="margin-bottom:0;">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px;">
                <strong style="font-size:12px;color:var(--gold);">${u.name}</strong>
                <span style="font-size:10px;color:var(--muted);">${lvl}/${u.maxLevel}</span>
              </div>
              <div style="font-size:11px;color:var(--muted);flex:1;">${u.desc}</div>
              <button class="action-btn" data-ruid="${u.id}" ${!canBuy ? 'disabled' : ''} style="padding:7px 8px;font-size:11px;">
                ${maxed ? 'MAXED ✓' : `BUY (${fmt(cost)} Ψ)`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const rebBtn = document.getElementById('btn-do-reboot');
    if (rebBtn) {
      rebBtn.onclick = () => {
        if (confirm(`Perform Neural Reboot to claim +${fmt(pending)} Ψ Shards?`)) {
          this.engine.performReboot();
          this.refreshAll();
          this.switchTab('factory');
        }
      };
    }

    scroll.querySelectorAll('[data-ruid]').forEach(btn => {
      btn.onclick = () => {
        if (this.engine.buyRebootUpgrade(btn.dataset.ruid)) {
          this.lastRebootSig = '';
          this.refreshRebootTab();
          this.refreshFast();
        }
      };
    });
  }

  // ---- FAST HUD TICK (~8Hz) ----
  refreshFast() {
    const e = this.engine;
    document.getElementById('hud-credits').textContent = `₡${fmt(e.credits)}`;
    document.getElementById('hud-cps').textContent = `+₡${fmt(e.getTotalCps())}/s`;

    const fr = document.getElementById('hud-frenzy');
    if (e.frenzyTimer > 0) {
      fr.style.display = 'inline-block';
      fr.textContent = `🔥 ${e.frenzyMult}× (${Math.ceil(e.frenzyTimer)}s)`;
    } else {
      fr.style.display = 'none';
    }

    const sp = document.getElementById('hud-shards');
    if (e.shards > 0 || e.reboots > 0) {
      sp.style.display = 'block';
      sp.textContent = `${fmt(e.shards)} Ψ`;
    } else {
      sp.style.display = 'none';
    }

    const ab = document.getElementById('btn-autobuy');
    const hasAuto = e.hasUpgrade('u_autobuy_1') || e.hasUpgrade('u_autobuy_2') || e.rebLvl('r_keep_auto') > 0;
    ab.style.display = hasAuto ? 'inline-block' : 'none';
    ab.textContent = e.autoBuyEnabled ? 'AUTO: ON' : 'AUTO: OFF';
    ab.classList.toggle('active', e.autoBuyEnabled);

    const availUpg = UPGRADE_TREE.filter(u => e.canBuyUpgrade(u.id)).length;
    const bu = document.getElementById('badge-upg');
    bu.style.display = availUpg > 0 ? 'inline-block' : 'none';
    bu.textContent = availUpg;

    const pending = e.getPendingShards();
    const br = document.getElementById('badge-reb');
    br.style.display = pending > 0 ? 'inline-block' : 'none';
    br.textContent = `+${fmt(pending)}Ψ`;

    // Live Overclock Lever telemetry
    const maxC = e.getMaxCombo();
    const cPct = Math.min(100, Math.round(((e.combo - 1) / Math.max(0.1, maxC - 1)) * 100));
    const lFill = document.getElementById('lever-fill');
    if (lFill) lFill.style.width = `${cPct}%`;
    const lTitle = document.getElementById('lever-title-txt');
    const pulled = document.getElementById('lever-btn')?.classList.contains('pulled');
    if (lTitle) {
      lTitle.textContent = e.frenzyTimer > 0
        ? `🔥 FRENZY ${e.frenzyMult}× ACTIVE!`
        : pulled ? '🔥 OVERCLOCK ENGAGED!' : '⚡ HOLD OVERCLOCK LEVER';
    }
    const lCombo = document.getElementById('lever-combo-txt');
    if (lCombo) lCombo.textContent = `${e.combo.toFixed(1)}× / ${maxC.toFixed(1)}×`;
    const lTap = document.getElementById('lever-tap-val');
    if (lTap) lTap.textContent = `+₡${fmt(e.getTapValue())}/pulse`;

    this.refreshTutorialAndMission();

    if (this.activeTab === 'factory') this.refreshMachines(false);
    else if (this.activeTab === 'upgrades') this.refreshUpgradeTree(false);
    else if (this.activeTab === 'reboot') this.refreshRebootTab();

    const now = Date.now();
    e.toasts = e.toasts.filter(t => now - t.time < 3600);
    const tSig = e.toasts.map(t => t.id).join(',');
    if (tSig !== this.lastToastSig) {
      this.lastToastSig = tSig;
      document.getElementById('toast-stack').innerHTML = e.toasts
        .map(t => `<div class="toast ${t.kind}">${t.text}</div>`)
        .join('');
    }
  }

  showOfflineModal(rep) {
    const mins = Math.floor(rep.elapsed / 60);
    const hrs = Math.floor(mins / 60);
    const tStr = hrs > 0 ? `${hrs}h ${mins % 60}m` : `${mins}m ${Math.floor(rep.elapsed % 60)}s`;
    document.getElementById('off-body').innerHTML = `
      <div>Your Sector-09 factory kept producing while you were away for <strong>${tStr}</strong> (${Math.round(rep.eff * 100)}% offline speed):</div>
      <div style="font-size:22px;font-weight:900;color:var(--emerald);text-align:center;margin:10px 0;">+₡${fmt(rep.earned)}</div>
    `;
    document.getElementById('off-modal').classList.add('open');
  }

  refreshAll() {
    this.lastMachineSig = '';
    this.lastTreeSig = '';
    this.lastRebootSig = '';
    this.lastNovaSig = '';
    this.lastMissionSig = '';
    this.refreshMachines(true);
    this.refreshUpgradeTree(true);
    if (this.activeTab === 'reboot') this.refreshRebootTab();
    this.refreshFast();
  }
}
