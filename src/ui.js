// ============================================================================
// NEONFORGE // LOWER LEVELS — Full-Screen 3D Workshop + Slide-Up CRT Drawers
// Combines full-screen 3D interaction (Probably Stolen / Egg, Inc.) with sleek
// half-screen slide-up industrial drawers (The Tower).
// ============================================================================

class GameUI {
  constructor(engine) {
    this.engine = engine;
    this.activeTab = 'bay'; // 'bay' (full 3D) | 'build' | 'upgrades' | 'reboot'
    this.buildSubTab = 'machines'; // 'machines' | 'stats'
    this.rebootSubTab = 'reboot';
    this.buyMode = 1;
    this.lastMachineSig = '';
    this.lastStatsSig = '';
    this.lastTreeSig = '';
    this.lastRebootSig = '';
    this.lastToastSig = '';
    this.lastNovaSig = '';
    this.lastMissionSig = '';
    this.lastShiftSig = '';
    this.lastRadioSig = '';
    this.lastQuickSig = '';
    this.radioExpanded = false;

    this.mountShell();
    this.renderer = new DioramaRenderer(
      document.getElementById('diorama-canvas'),
      this.engine,
      (refreshAllFlag) => {
        if (refreshAllFlag) this.refreshMachines(true);
        this.refreshFast();
      },
      (tabName) => this.switchTab(tabName),
      () => this.handleMicClick()
    );

    this.refreshMachines(true);
    this.refreshUpgradeTree(true);
    this.refreshFast();

    if (this.engine.offlineReport) {
      this.showOfflineModal(this.engine.offlineReport);
    }
  }

  handleMicClick() {
    if (this.engine.activeRadio) {
      this.radioExpanded = !this.radioExpanded;
      this.lastRadioSig = '';
      this.refreshFast();
    } else {
      this.engine.notify('📻 COMMS CLEAR — No incoming dispatch calls.', 'info');
      this.refreshFast();
    }
  }

  mountShell() {
    const novaAvatar = SpriteAtlas.getNovaPortraitURL();
    document.getElementById('app').innerHTML = `
      <!-- 100% FULL-SCREEN 3D WEBGL WORKSHOP -->
      <div id="viewport-3d" class="viewport-3d">
        <canvas id="diorama-canvas"></canvas>
      </div>

      <!-- FLOATING TOP DIEGETIC HARDWARE BEZEL HUD -->
      <div class="hud-top-wrap">
        <header class="top-bar">
          <div class="cash-cluster">
            <div id="hud-credits" class="cash-main">₡0</div>
            <div class="cash-sub">
              <span id="hud-cps">+₡1.2/s</span>
              <span id="hud-mult" class="mult-pill">×1.0</span>
              <span id="hud-crate" class="crate-pill">₡1/box</span>
              <span id="hud-frenzy" class="frenzy-pill" style="display:none;">🔥 3×</span>
            </div>
          </div>
          <div class="top-right">
            <button id="btn-radio" class="radio-btn" style="display:none;" title="Answer Incoming Dispatch Call">📻 CALL</button>
            <div id="hud-shards" class="shard-pill" style="display:none;" title="Unspent Ψ Shards boost passive income!">0 Ψ</div>
            <button id="btn-help" class="icon-btn" title="Field Manual & Replay Tutorial">?</button>
            <button id="btn-sfx" class="icon-btn on" title="Toggle Sound">🔊</button>
            <button id="btn-sys" class="icon-btn" title="Options & Save">⚙</button>
          </div>
        </header>

        <!-- SLIM SECTOR SHIFT QUOTA STRIP -->
        <div id="shift-strip" class="shift-strip">
          <div class="shift-row">
            <span id="shift-name" class="shift-name">SHIFT 01 // SCRAP SALVAGE</span>
            <span id="shift-badge" class="shift-badge">+25% PAY</span>
          </div>
          <div class="shift-bar-row">
            <div class="shift-track"><div id="shift-fill" class="shift-fill" style="width:0%"></div></div>
            <span id="shift-val" class="shift-val">₡0 / ₡500</span>
          </div>
        </div>

        <!-- LIVE DISPATCH RADIO CALL INTERCEPT CARD (Probably Stolen style!) -->
        <div id="radio-card" class="radio-card hidden">
          <img id="radio-avatar" class="radio-avatar" src="" alt="CALLER" />
          <div class="radio-body">
            <div class="radio-hdr">
              <span id="radio-caller" class="radio-caller">VEX // FIXER</span>
              <span id="radio-tag" class="radio-tag">SHADY CONTRACT</span>
              <button id="radio-dismiss" class="radio-x" title="Ignore Call">✕</button>
            </div>
            <div id="radio-msg" class="radio-msg"></div>
            <div class="radio-actions">
              <button id="radio-opt-a" class="radio-opt street"></button>
              <button id="radio-opt-b" class="radio-opt safe"></button>
            </div>
          </div>
        </div>

        <!-- NOVA-9 INTERACTIVE 4-STEP TUTORIAL -->
        <div id="nova-card" class="nova-card hidden">
          <img class="nova-avatar" src="${novaAvatar}" alt="NOVA-9" />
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

        <!-- COMPACT MISSION TRACKER -->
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
      </div>

      <!-- CELEBRATORY SHIFT CLEARED OVERLAY BANNER -->
      <div id="shift-banner" class="shift-banner hidden">
        <div class="sb-kicker">★ SECTOR QUOTA CLEARED ★</div>
        <div id="sb-title" class="sb-title">SHIFT 01 // SCRAP SALVAGE</div>
        <div id="sb-reward" class="sb-reward">+25% PERMANENT SECTOR PAY · +₡180</div>
      </div>

      <!-- ALWAYS-VISIBLE 1-TAP QUICK-UPGRADE CONSOLE BAR (Zero Menu Friction!) -->
      <div id="quick-buy-wrap" class="quick-buy-wrap">
        <div class="quick-buy-bar">
          <button id="qb-machine" class="qb-btn">
            <div id="qb-m-fill" class="qb-fill" style="width:0%"></div>
            <span id="qb-m-lbl" class="qb-lbl">+1 Scrap Bot</span>
            <span id="qb-m-cost" class="qb-cost">₡12</span>
          </button>
          <button id="qb-stat" class="qb-btn stat">
            <div id="qb-s-fill" class="qb-fill" style="width:0%"></div>
            <span id="qb-s-lbl" class="qb-lbl">📦 CRATE VAL</span>
            <span id="qb-s-cost" class="qb-cost">₡10</span>
          </button>
          <button id="qb-slot3" class="qb-btn tech">
            <div id="qb-t-fill" class="qb-fill" style="width:0%"></div>
            <span id="qb-t-lbl" class="qb-lbl">⚡ Servo Crank</span>
            <span id="qb-t-cost" class="qb-cost">₡45</span>
          </button>
        </div>
      </div>

      <!-- THE TOWER STYLE HALF-SCREEN SLIDE-UP CRT DRAWER (Live 3D factory runs visibly above!) -->
      <div class="drawer-wrap">
        <div id="drawer-sheet" class="drawer-sheet closed">
          <div class="drawer-hdr">
            <span id="drawer-title" class="drawer-title">ASSEMBLY LINE // MACHINES</span>
            <button id="drawer-close" class="drawer-close">▼ HIDE</button>
          </div>

          <!-- PANE: BUILD (8 MACHINES + 6 CORE WORKSHOP STATS!) -->
          <section id="pane-build" class="tab-pane">
            <div class="sub-tabs">
              <button id="sub-machines" class="pill-btn active">🏭 MACHINES</button>
              <button id="sub-stats" class="pill-btn">🔧 WORKSHOP STATS</button>
            </div>
            <div id="bulk-bar" class="bulk-bar">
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
              <div id="core-stat-grid" class="stat-grid" style="display:none;"></div>
            </div>
          </section>

          <!-- PANE: TECH (3-LANE CIRCUIT UPGRADE TREE) -->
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

          <!-- PANE: REBOOT (PRESTIGE & MEDALS) -->
          <section id="pane-reboot" class="tab-pane">
            <div class="sub-tabs">
              <button id="sub-reboot" class="pill-btn active">🌀 NEURAL REBOOT</button>
              <button id="sub-medals" class="pill-btn">★ MEDALS & STATS</button>
            </div>
            <div class="scroll-body" id="reboot-scroll"></div>
          </section>
        </div>
      </div>

      <!-- FIXED 4-TAB INDUSTRIAL HARDWARE BOTTOM DOCK -->
      <div class="bottom-nav-wrap">
        <nav class="bottom-nav">
          <button class="nav-btn active" data-tab="bay">
            <span class="nav-ico">👁</span>
            <span>3D BAY</span>
          </button>
          <button class="nav-btn" data-tab="build">
            <span class="nav-ico">🏭</span>
            <span>BUILD</span>
            <span id="badge-build" class="nav-badge" style="display:none;">!</span>
          </button>
          <button class="nav-btn" data-tab="upgrades">
            <span class="nav-ico">⚡</span>
            <span>TECH</span>
            <span id="badge-upg" class="nav-badge" style="display:none;">0</span>
          </button>
          <button class="nav-btn" data-tab="reboot">
            <span class="nav-ico">🌀</span>
            <span>REBOOT</span>
            <span id="badge-reb" class="nav-badge gold" style="display:none;">+Ψ</span>
          </button>
        </nav>
      </div>

      <div id="toast-stack" class="toast-stack"></div>

      <!-- FIELD MANUAL (?) -->
      <div id="guide-modal" class="modal-bg">
        <div class="modal-card">
          <div class="modal-hdr">
            <span>NOVA-9 // LOWER LEVELS MANUAL</span>
            <button id="guide-close" class="icon-btn">✕</button>
          </div>
          <div class="guide-item">
            <div class="guide-badge">1</div>
            <div>
              <strong style="color:var(--amber);font-size:12px;">Overclock Lever & Steam-Vent Surge</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">Hold the red <strong>3D Lever</strong> (or <strong>Spacebar</strong>) to ramp Boiler PSI. Release inside the <strong>Gold Sweet Spot (62–92%)</strong> to fire a massive <strong>STEAM VENT SURGE (+5s instant cash!)</strong>.</div>
            </div>
          </div>
          <div class="guide-item">
            <div class="guide-badge" style="background:var(--emerald);">2</div>
            <div>
              <strong style="color:var(--emerald);font-size:12px;">Live Radio Contracts & Reputation</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">Answer blinking <strong>📻 CALL</strong> alerts (or tap the dangling 3D dispatch mic) for shady Lower-Levels deals from Vex, Kane, Mira & Ghost-7! Build <strong>Street Rep</strong> (+Crit) & <strong>Corpo Rep</strong> (+CPS).</div>
            </div>
          </div>
          <div class="guide-item">
            <div class="guide-badge" style="background:var(--cyan);">3</div>
            <div>
              <strong style="color:var(--cyan);font-size:12px;">Truck Docks, Sector Shifts & Drones</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">Every departing cargo truck pays a <strong>Dock Dispatch Bonus</strong>. Clear all 10 <strong>Sector Shifts</strong> for +20% permanent pay each, and tap <strong>Golden Glitch Drones</strong> outside the hangar!</div>
            </div>
          </div>
          <div class="guide-item">
            <div class="guide-badge" style="background:var(--gold);">4</div>
            <div>
              <strong style="color:var(--gold);font-size:12px;">Neural Reboot Prestige (Ψ Shards)</strong>
              <div style="font-size:11px;color:var(--muted);margin-top:2px;">At <strong>₡5M</strong> run cash, Reboot for permanent <strong>Ψ Neural Shards</strong> (+10% income each) and unlock 12 permanent meta-perks!</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="btn-replay-tut" class="action-btn cyan" style="flex:1;margin-top:0;">REPLAY TUTORIAL</button>
            <button id="guide-ok" class="action-btn emerald" style="flex:1;margin-top:0;">GOT IT</button>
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
            Auto-saves every 10s. Drag horizontally in the 3D workshop to look around!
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

    // Bottom navigation (tapping an open drawer tab toggles back to full 3D BAY!)
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        if (target !== 'bay' && this.activeTab === target) {
          this.switchTab('bay');
        } else {
          this.switchTab(target);
        }
      });
    });

    document.getElementById('drawer-close').addEventListener('click', () => this.switchTab('bay'));

    // BUILD drawer sub-tabs (Machines vs 6 repeatable Core Workshop Stats!)
    const syncBuildSub = () => {
      const isStats = this.buildSubTab === 'stats';
      document.getElementById('sub-machines').classList.toggle('active', !isStats);
      document.getElementById('sub-stats').classList.toggle('active', isStats);
      document.getElementById('bulk-bar').style.display = isStats ? 'none' : 'flex';
      document.getElementById('machine-list').style.display = isStats ? 'none' : 'flex';
      document.getElementById('core-stat-grid').style.display = isStats ? 'grid' : 'none';
      if (isStats) this.refreshCoreStats(true);
      else this.refreshMachines(true);
    };
    document.getElementById('sub-machines').addEventListener('click', () => {
      this.buildSubTab = 'machines';
      syncBuildSub();
    });
    document.getElementById('sub-stats').addEventListener('click', () => {
      this.buildSubTab = 'stats';
      syncBuildSub();
    });

    // Always-Visible 1-Tap Quick-Upgrade Bar buttons!
    document.getElementById('qb-machine').addEventListener('click', () => {
      const sug = this.engine.getQuickBuySuggestions();
      if (sug.machine && this.engine.buyMachine(sug.machine.id, 1)) {
        if (this.renderer) this.renderer.spawnBeltItem(sug.machine.id, false);
        this.refreshMachines(true);
        this.refreshFast();
      } else {
        this.switchTab('build');
      }
    });
    document.getElementById('qb-stat').addEventListener('click', () => {
      const sug = this.engine.getQuickBuySuggestions();
      if (sug.stat && this.engine.buyCoreStat(sug.stat.id)) {
        this.lastStatsSig = '';
        if (this.renderer) this.renderer.spawnBeltItem(null, true);
        this.refreshFast();
      } else {
        this.buildSubTab = 'stats';
        this.switchTab('build');
        syncBuildSub();
      }
    });
    document.getElementById('qb-slot3').addEventListener('click', () => {
      const sug = this.engine.getQuickBuySuggestions();
      const s3 = sug.slot3;
      if (!s3) { this.switchTab('upgrades'); return; }
      if (s3.kind === 'mission') {
        if (this.engine.claimMission()) {
          this.lastMissionSig = '';
          this.refreshFast();
        }
      } else if (s3.kind === 'tech') {
        if (this.engine.buyUpgrade(s3.id)) {
          this.refreshUpgradeTree(true);
          this.refreshMachines(true);
          this.refreshFast();
        } else {
          this.switchTab('upgrades');
        }
      } else if (s3.kind === 'reboot') {
        this.switchTab('reboot');
      }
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

    // Mission claim
    document.getElementById('mission-claim').addEventListener('click', () => {
      if (this.engine.claimMission()) {
        this.lastMissionSig = '';
        this.refreshFast();
      }
    });

    // Live Dispatch Radio Comms button & choice actions
    document.getElementById('btn-radio').addEventListener('click', () => {
      if (!this.engine.activeRadio) return;
      this.radioExpanded = !this.radioExpanded;
      this.lastRadioSig = '';
      if (typeof SFX !== 'undefined') SFX.play('switch');
      this.refreshFast();
    });
    document.getElementById('radio-dismiss').addEventListener('click', () => {
      this.engine.dismissRadio();
      this.radioExpanded = false;
      this.lastRadioSig = '';
      this.refreshFast();
    });
    document.getElementById('radio-opt-a').addEventListener('click', () => {
      if (this.engine.resolveRadioChoice('optA')) {
        this.radioExpanded = false;
        this.lastRadioSig = '';
        this.refreshFast();
      }
    });
    document.getElementById('radio-opt-b').addEventListener('click', () => {
      if (this.engine.resolveRadioChoice('optB')) {
        this.radioExpanded = false;
        this.lastRadioSig = '';
        this.refreshFast();
      }
    });

    // NOVA-9 tutorial CTA & Skip
    document.getElementById('nova-cta').addEventListener('click', () => {
      const st = this.engine.tutorialStep;
      if (st === 1 && this.activeTab !== 'build') {
        this.switchTab('build');
      } else if (st === 2 && this.activeTab !== 'upgrades') {
        this.switchTab('upgrades');
      } else if (st === 3) {
        this.engine.completeTutorial();
        this.switchTab('bay');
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
      this.switchTab('bay');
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

    // Spacebar also physically slams & holds the Big 3D Overclock Lever!
    window.addEventListener('keydown', e => {
      if (e.code === 'Space' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
        if (!e.repeat && this.renderer) this.renderer.setLeverHeld(true);
      }
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'Space' && this.renderer) this.renderer.setLeverHeld(false);
    });
  }

  switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));

    const sheet = document.getElementById('drawer-sheet');
    const titleEl = document.getElementById('drawer-title');
    const qbWrap = document.getElementById('quick-buy-wrap');

    if (tab === 'bay') {
      sheet.classList.add('closed');
      if (qbWrap) qbWrap.classList.remove('hidden');
    } else {
      sheet.classList.remove('closed');
      if (qbWrap) qbWrap.classList.add('hidden');
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === `pane-${tab}`));
      if (tab === 'build') {
        titleEl.textContent = '🏭 WORKSHOP // MACHINES & STATS';
        if (this.buildSubTab === 'stats') this.refreshCoreStats(true);
        else this.refreshMachines(true);
      } else if (tab === 'upgrades') {
        titleEl.textContent = '⚡ CIRCUIT LAB // UPGRADE TREE';
        this.refreshUpgradeTree(true);
      } else if (tab === 'reboot') {
        titleEl.textContent = '🌀 NEURAL REBOOT // PRESTIGE';
        this.lastRebootSig = '';
        this.refreshRebootTab();
      }
    }

    this.lastNovaSig = '';
    this.refreshTutorialAndMission();
  }

  // ---- NOVA-9 GUIDED TUTORIAL + LIVE MISSION TRACKER ----
  refreshTutorialAndMission() {
    const e = this.engine;
    const st = e.tutorialStep;
    const nova = document.getElementById('nova-card');
    const buildTabBtn = document.querySelector('.nav-btn[data-tab="build"]');
    const upgTabBtn = document.querySelector('.nav-btn[data-tab="upgrades"]');
    const scrapBuyBtn = document.querySelector('[data-buy="scrap_bot"]');

    if (buildTabBtn) buildTabBtn.classList.toggle('tut-ring', st === 1 && this.activeTab !== 'build');
    if (upgTabBtn) upgTabBtn.classList.toggle('tut-ring', st === 2 && this.activeTab !== 'upgrades');
    if (scrapBuyBtn) scrapBuyBtn.classList.toggle('tut-ring', st === 1 && this.activeTab === 'build' && !scrapBuyBtn.disabled);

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
          msgEl.innerHTML = 'Welcome to Control Tower 09! <strong>Grab & hold the red 3D Lever</strong> on your right console to overclock the conveyors below!';
          ctaEl.style.display = 'none';
        } else if (st === 1) {
          msgEl.innerHTML = this.activeTab === 'build'
            ? 'Buy <strong>3 Scrap Bots</strong> below! Watch them assemble on the factory floor & load trucks across all 3 docks.'
            : 'Nice! Press the <strong>3D BUILD button</strong> on your control panel (or tap <strong>🏭 BUILD</strong>) to add 3 Scrap Bots!';
          ctaEl.style.display = this.activeTab === 'build' ? 'none' : 'inline-block';
          ctaEl.textContent = 'BUILD →';
        } else if (st === 2) {
          msgEl.innerHTML = this.activeTab === 'upgrades'
            ? 'Tap any <strong>glowing node</strong> below to install your first circuit mod!'
            : 'Cash ready! Press the <strong>3D TECH button</strong> on your control panel (or tap <strong>⚡ TECH</strong>) for your first upgrade.';
          ctaEl.style.display = this.activeTab === 'upgrades' ? 'none' : 'inline-block';
          ctaEl.textContent = 'TECH →';
        } else {
          msgEl.innerHTML = 'You\'re in command! Drag across the tower window to pan the factory, blast <strong>Golden Drones</strong> outside the hangar, and <strong>Reboot</strong> at ₡5M!';
          ctaEl.style.display = 'inline-block';
          ctaEl.textContent = 'PLAY! →';
        }
      }
      document.getElementById('mission-bar').classList.add('hidden');
      return;
    }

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

  // ---- DRAWER: MACHINES (BUILD) ----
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
                <div class="machine-icon" style="font-size:18px;color:var(--muted);">?</div>
                <div class="machine-mid">
                  <div class="machine-name" style="color:var(--muted);">NEXT ASSEMBLY LINE</div>
                  <div class="machine-cps">Unlocks at ₡${fmt(m.unlockAt)} earned</div>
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
          <div class="machine-card ${canAfford ? 'can-buy' : ''}" data-mid="${m.id}">
            <div class="machine-icon" style="border-color:${owned > 0 ? m.color : 'var(--border)'}">
              <img src="${iconUrl}" alt="${m.name}" />
            </div>
            <div class="machine-mid">
              <div class="machine-top">
                <span class="machine-name">${m.name}</span>
                <span class="machine-lvl" style="color:${m.color}">Lv.${owned}</span>
              </div>
              <div class="machine-cps">
                ${owned > 0
                  ? `<strong>+₡${fmt(mCps)}/s</strong> · ${share}%`
                  : `+₡${fmt(unitCps)}/s each`}
              </div>
              <div class="ms-bar-wrap">
                <div class="ms-track"><div class="ms-fill" style="width:${milePct}%;background:${m.color};"></div></div>
                <span class="ms-label">${mile.next ? `${owned}/${mile.next} (${e.getMilestoneBaseMult()}×)` : 'MAX ★'}</span>
              </div>
            </div>
            <button class="buy-btn ${canAfford ? 'afford' : ''}" data-buy="${m.id}" ${!canAfford ? 'disabled' : ''}>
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
            if (this.renderer) this.renderer.spawnBeltItem(mid, false);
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
        const canAfford = e.credits >= cost;
        btn.disabled = !canAfford;
        btn.classList.toggle('afford', canAfford);
        const card = btn.closest('.machine-card');
        if (card) card.classList.toggle('can-buy', canAfford);
        const qtyEl = btn.querySelector('.buy-qty');
        const prEl = btn.querySelector('.buy-price');
        if (qtyEl) qtyEl.textContent = this.buyMode === 'max' ? `+${e.getMaxAffordable(mid) || 1}` : `BUY +${qty}`;
        if (prEl) prEl.textContent = `₡${fmt(cost)}`;
      });
    }
  }

  // ---- DRAWER: 3-LANE CIRCUIT UPGRADE TREE (TECH) ----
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
      html += `<div class="tree-tier-row">`;
      for (const u of rows[r]) {
        if (!u) { html += `<div></div>`; continue; }
        const bought = e.hasUpgrade(u.id);
        const reqMet = e.isUpgradeReqMet(u.id);
        const afford = e.canBuyUpgrade(u.id);
        const cls = bought ? 'bought' : afford ? 'afford' : reqMet ? '' : 'locked';
        const tutGlow = (e.tutorialStep === 2 && afford) ? 'tut-ring' : '';
        html += `
          <button class="tree-node ${cls} ${tutGlow}" data-uid="${u.id}">
            <div class="tn-name">${u.name}</div>
            <div class="tn-desc">${u.effect}</div>
            <div class="tn-cost">
              ${bought ? 'INSTALLED ✓' : !reqMet ? 'LOCKED' : `₡${fmt(u.cost)}`}
            </div>
          </button>
        `;
      }
      html += `</div>`;
    }

    if (visibleRows < rows.length) {
      html += `<div style="text-align:center;font-size:10px;color:var(--muted);padding:4px;">Install upgrades above to reveal deeper circuit tiers...</div>`;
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

  // ---- DRAWER: NEURAL REBOOT PRESTIGE & MEDALS ----
  refreshRebootTab() {
    const e = this.engine;
    const scroll = document.getElementById('reboot-scroll');

    if (this.rebootSubTab === 'medals') {
      const doneCount = Object.values(e.achievements).filter(Boolean).length;
      const sig = `medals_${doneCount}_${Math.floor(e.stats.taps / 5)}_${e.reboots}_${e.shiftIndex}_${e.repStreet}_${e.repCorpo}_${e.steamVentCount}`;
      if (sig === this.lastRebootSig) return;
      this.lastRebootSig = sig;

      const mins = Math.floor(e.stats.playTimeSec / 60);
      const secs = Math.floor(e.stats.playTimeSec % 60);

      scroll.innerHTML = `
        <div class="stat-box">
          <div><span>Lifetime:</span> <strong>₡${fmt(e.stats.lifetimeCredits)}</strong></div>
          <div><span>Machines:</span> <strong>${e.getTotalMachines()}</strong></div>
          <div><span>Shift Pay:</span> <strong>${e.getSectorShiftMult().toFixed(2)}× (S${e.shiftIndex})</strong></div>
          <div><span>Steam Vents:</span> <strong>${e.steamVentCount || 0}</strong></div>
          <div><span>Street Rep:</span> <strong>${e.repStreet || 0} (+${e.repStreet || 0}% Crit)</strong></div>
          <div><span>Corpo Rep:</span> <strong>${e.repCorpo || 0} (+${e.repCorpo || 0}% CPS)</strong></div>
          <div><span>Drones:</span> <strong>${e.stats.goldenHits}</strong></div>
          <div><span>Time:</span> <strong>${mins}m ${secs}s</strong></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0 6px;font-size:10px;font-weight:900;">
          <span style="color:var(--emerald);">MEDALS (+3% EACH · ${doneCount}/${ACHIEVEMENTS.length})</span>
          <span style="color:var(--gold);">BONUS: ${e.getAchievementMult().toFixed(2)}×</span>
        </div>
        <div class="medal-grid">
          ${ACHIEVEMENTS.map(a => {
            const ok = !!e.achievements[a.id];
            return `
              <div class="medal-card ${ok ? 'unlocked' : ''}">
                <div class="medal-name">${ok ? '★ ' : '○ '}${a.name}</div>
                <div class="medal-desc">${a.desc}</div>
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
      <div class="reboot-hero">
        <div style="display:flex;justify-content:space-between;align-items:baseline;">
          <span class="reboot-big">NEURAL REBOOT</span>
          <strong style="color:var(--gold);font-size:12px;">${fmt(e.shards)} Ψ OWNED</strong>
        </div>
        <div class="reboot-sub">
          Resets machines & run upgrades to claim permanent <strong style="color:var(--gold);">Ψ Shards</strong>
          (+${perShardPct}% income each · active: <strong style="color:var(--emerald);">+${fmt(passivePct)}%</strong>).
        </div>
        <div style="margin-top:8px;">
          <div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:3px;color:var(--muted);">
            <span>Run Cash: <strong style="color:var(--text);">₡${fmt(e.stats.runCredits)}</strong> / ₡${fmt(thresh)}</span>
            <span>${pct}%</span>
          </div>
          <div class="ms-track"><div class="ms-fill" style="width:${pct}%;background:var(--gold);"></div></div>
        </div>
        <button id="btn-do-reboot" class="action-btn gold" ${pending <= 0 ? 'disabled' : ''}>
          ${pending > 0 ? `🌀 REBOOT & CLAIM +${fmt(pending)} Ψ SHARDS` : `EARN ₡${fmt(thresh)} TO UNLOCK REBOOT`}
        </button>
      </div>

      <div style="font-size:10px;font-weight:900;color:var(--gold);letter-spacing:0.6px;margin:8px 0 6px;">
        PERMANENT META PERKS (SPEND Ψ)
      </div>
      <div class="perk-grid">
        ${REBOOT_UPGRADES.map(u => {
          const lvl = e.rebLvl(u.id);
          const maxed = lvl >= u.maxLevel;
          const cost = e.getRebootUpgradeCost(u.id);
          const canBuy = !maxed && e.shards >= cost;
          return `
            <button class="perk-card ${maxed ? 'bought' : canBuy ? 'afford' : ''}" data-ruid="${u.id}" ${!canBuy ? 'disabled' : ''}>
              <div style="display:flex;justify-content:space-between;gap:4px;">
                <span class="perk-name">${u.name}</span>
                <span style="font-size:9px;color:var(--muted);">${lvl}/${u.maxLevel}</span>
              </div>
              <div class="perk-desc">${u.desc}</div>
              <div class="perk-cost">${maxed ? 'MAXED ✓' : `BUY · ${fmt(cost)} Ψ`}</div>
            </button>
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
          this.switchTab('bay');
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

  refreshShiftAndRadio() {
    const e = this.engine;
    const now = Date.now();

    // 1. Sector Shift Quota Strip
    const sh = e.getCurrentShift();
    const strip = document.getElementById('shift-strip');
    if (sh) {
      const pct = Math.min(100, Math.round((e.stats.runCredits / sh.target) * 100));
      const sSig = `${sh.id}_${pct}_${fmt(e.stats.runCredits)}`;
      if (sSig !== this.lastShiftSig) {
        this.lastShiftSig = sSig;
        strip.style.display = 'block';
        document.getElementById('shift-name').textContent = sh.name;
        document.getElementById('shift-badge').textContent = `${sh.bonusText} (×${e.getSectorShiftMult().toFixed(2)})`;
        document.getElementById('shift-fill').style.width = `${pct}%`;
        document.getElementById('shift-val').textContent = `₡${fmt(e.stats.runCredits)} / ₡${fmt(sh.target)}`;
      }
    } else if (this.lastShiftSig !== 'ALL_DONE') {
      this.lastShiftSig = 'ALL_DONE';
      strip.style.display = 'block';
      document.getElementById('shift-name').textContent = '★ ALL 10 SECTOR SHIFTS CLEARED';
      document.getElementById('shift-badge').textContent = `×${e.getSectorShiftMult().toFixed(2)} PAY`;
      document.getElementById('shift-fill').style.width = '100%';
      document.getElementById('shift-val').textContent = 'MAX CONTRACT';
    }

      // 2. Celebratory Shift Cleared Overlay Banner (auto-hides after 3.2s)
    const banner = document.getElementById('shift-banner');
    if (e.pendingShiftBanner) {
      if (now - e.pendingShiftBanner.clearedAt < 3200) {
        document.getElementById('sb-title').textContent = e.pendingShiftBanner.name;
        document.getElementById('sb-reward').textContent = `+25% PERMANENT SECTOR PAY · +₡${fmt(e.pendingShiftBanner.cashDrop)}`;
        banner.classList.remove('hidden');
      } else {
        e.pendingShiftBanner = null;
        banner.classList.add('hidden');
      }
    } else {
      banner.classList.add('hidden');
    }

    // 3. Blinking Radio Call Button + Sleek Radio Intercept Card
    const radioBtn = document.getElementById('btn-radio');
    const radioCard = document.getElementById('radio-card');
    const r = e.activeRadio;
    const rSig = `${r ? r.id : 'none'}_${this.radioExpanded ? '1' : '0'}`;
    if (rSig !== this.lastRadioSig) {
      this.lastRadioSig = rSig;
      if (r) {
        radioBtn.style.display = 'inline-flex';
        radioBtn.classList.add('ringing');
        if (this.radioExpanded) {
          document.getElementById('radio-avatar').src = SpriteAtlas.getCharacterPortraitURL(r.avatar);
          document.getElementById('radio-caller').textContent = r.caller;
          document.getElementById('radio-tag').textContent = r.tag;
          document.getElementById('radio-msg').textContent = r.msg;
          const btnA = document.getElementById('radio-opt-a');
          const btnB = document.getElementById('radio-opt-b');
          btnA.textContent = r.optA.label;
          btnA.className = `radio-opt ${r.optA.kind || 'street'}`;
          btnB.textContent = r.optB.label;
          btnB.className = `radio-opt ${r.optB.kind || 'safe'}`;
          radioCard.classList.remove('hidden');
        } else {
          radioCard.classList.add('hidden');
        }
      } else {
        this.radioExpanded = false;
        radioBtn.style.display = 'none';
        radioBtn.classList.remove('ringing');
        radioCard.classList.add('hidden');
      }
    }
  }

  refreshCoreStats(force = false) {
    const e = this.engine;
    const sig = CORE_STATS.map(s => `${e.statLvl(s.id)}_${e.credits >= e.getCoreStatCost(s.id) ? 1 : 0}`).join('|');
    if (!force && sig === this.lastStatsSig) return;
    this.lastStatsSig = sig;
    const grid = document.getElementById('core-stat-grid');
    if (!grid) return;

    grid.innerHTML = CORE_STATS.map(s => {
      const lvl = e.statLvl(s.id);
      const maxed = lvl >= s.maxLevel;
      const cost = e.getCoreStatCost(s.id);
      const canBuy = !maxed && e.credits >= cost;
      const pct = maxed ? 100 : Math.min(100, Math.round((e.credits / Math.max(1, cost)) * 100));
      return `
        <button class="stat-card ${maxed ? 'bought' : canBuy ? 'afford' : ''}" data-csid="${s.id}" ${!canBuy ? 'disabled' : ''}>
          <div class="sc-hdr">
            <span class="sc-name">${s.icon} ${s.name}</span>
            <span class="sc-lvl" style="color:${s.color}">Lv.${lvl}</span>
          </div>
          <div class="sc-desc">${s.desc}</div>
          <div class="sc-foot">
            <span class="sc-cur" style="color:${s.color}">${s.effectLabel(lvl)}</span>
            <span class="sc-cost">${maxed ? 'MAX ✓' : `₡${fmt(cost)}`}</span>
          </div>
          <div class="sc-bar"><div class="sc-fill" style="width:${pct}%;background:${s.color};"></div></div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-csid]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.engine.buyCoreStat(btn.dataset.csid)) {
          if (this.renderer) this.renderer.spawnBeltItem(null, true);
          this.refreshCoreStats(true);
          this.refreshFast();
        }
      });
    });
  }

  refreshQuickBuyBar() {
    const e = this.engine;
    const sug = e.getQuickBuySuggestions();
    const m = sug.machine;
    const s = sug.stat;
    const s3 = sug.slot3;
    const sig = `${m ? `${m.id}_${m.lvl}_${m.cost}_${m.pct}_${m.ready}` : ''}|${s ? `${s.id}_${s.cost}_${s.pct}_${s.ready}` : ''}|${s3 ? `${s3.kind}_${s3.label}_${s3.sub}_${s3.pct}_${s3.ready}` : ''}`;
    if (sig === this.lastQuickSig) return;
    this.lastQuickSig = sig;

    const bm = document.getElementById('qb-machine');
    if (bm && m) {
      bm.classList.toggle('ready', m.ready);
      document.getElementById('qb-m-lbl').textContent = m.label;
      document.getElementById('qb-m-cost').textContent = `₡${fmt(m.cost)}`;
      document.getElementById('qb-m-fill').style.width = `${m.pct}%`;
    }

    const bs = document.getElementById('qb-stat');
    if (bs && s) {
      bs.classList.toggle('ready', s.ready);
      document.getElementById('qb-s-lbl').textContent = `${s.icon} ${s.label}`;
      document.getElementById('qb-s-cost').textContent = `₡${fmt(s.cost)}`;
      document.getElementById('qb-s-fill').style.width = `${s.pct}%`;
    }

    const bt = document.getElementById('qb-slot3');
    if (bt && s3) {
      bt.classList.toggle('ready', s3.ready);
      bt.classList.toggle('gold-ready', s3.ready && (s3.kind === 'mission' || s3.kind === 'reboot'));
      document.getElementById('qb-t-lbl').textContent = s3.kind === 'tech' ? `⚡ ${s3.label}` : s3.label;
      document.getElementById('qb-t-cost').textContent = s3.sub;
      document.getElementById('qb-t-fill').style.width = `${s3.pct}%`;
    }
  }

  // ---- FAST HUD TICK (~8Hz) ----
  refreshFast() {
    const e = this.engine;
    document.getElementById('hud-credits').textContent = `₡${fmt(e.credits)}`;
    document.getElementById('hud-cps').textContent = `+₡${fmt(e.getTotalCps())}/s`;

    const multEl = document.getElementById('hud-mult');
    if (multEl) multEl.textContent = `×${fmt(e.getGlobalMult())}`;
    const crateEl = document.getElementById('hud-crate');
    if (crateEl) crateEl.textContent = `₡${fmt(e.getCrateValue())}/box`;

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

    // Live affordable badges on BUILD, TECH, REBOOT dock tabs!
    const availMachines = MACHINES.filter((m, i) => e.isMachineRevealed(m, i) && e.credits >= e.getBulkCost(m.id, 1)).length;
    const availStats = CORE_STATS.filter(s => e.statLvl(s.id) < s.maxLevel && e.credits >= e.getCoreStatCost(s.id)).length;
    const bb = document.getElementById('badge-build');
    if (bb) {
      const totalBuild = availMachines + availStats;
      bb.style.display = totalBuild > 0 ? 'inline-block' : 'none';
      bb.textContent = totalBuild;
    }

    const availUpg = UPGRADE_TREE.filter(u => e.canBuyUpgrade(u.id)).length;
    const bu = document.getElementById('badge-upg');
    bu.style.display = availUpg > 0 ? 'inline-block' : 'none';
    bu.textContent = availUpg;

    const pending = e.getPendingShards();
    const br = document.getElementById('badge-reb');
    br.style.display = pending > 0 ? 'inline-block' : 'none';
    br.textContent = `+${fmt(pending)}Ψ`;

    this.refreshQuickBuyBar();
    this.refreshShiftAndRadio();
    this.refreshTutorialAndMission();

    if (this.activeTab === 'build') {
      if (this.buildSubTab === 'stats') this.refreshCoreStats(false);
      else this.refreshMachines(false);
    } else if (this.activeTab === 'upgrades') this.refreshUpgradeTree(false);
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
      <div>Your Lower Levels workshop kept producing while you were away for <strong>${tStr}</strong> (${Math.round(rep.eff * 100)}% offline speed):</div>
      <div style="font-size:22px;font-weight:900;color:var(--emerald);text-align:center;margin:10px 0;">+₡${fmt(rep.earned)}</div>
    `;
    document.getElementById('off-modal').classList.add('open');
  }

  refreshAll() {
    this.lastMachineSig = '';
    this.lastStatsSig = '';
    this.lastTreeSig = '';
    this.lastRebootSig = '';
    this.lastNovaSig = '';
    this.lastMissionSig = '';
    this.lastShiftSig = '';
    this.lastRadioSig = '';
    this.lastQuickSig = '';
    this.refreshMachines(true);
    this.refreshCoreStats(true);
    this.refreshUpgradeTree(true);
    if (this.activeTab === 'reboot') this.refreshRebootTab();
    this.refreshFast();
  }
}
