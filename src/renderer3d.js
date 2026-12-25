// ============================================================================
// NEONFORGE // LOWER LEVELS — Full-Screen 3D Pixel-Cyberpunk Workshop Engine
// Inspired by cozy-grungy pixel-textured 3D cyberpunk ("Probably Stolen" vibe):
// - 100% Full-Screen WebGL 3D (Three.js r170, self-contained locally)
// - Crisp nearest-neighbor procedural pixel-art textures on real 3D geometry
// - Foreground Operator's Workbench with BIG Interactive 3D Pull-Down Lever,
//   3D Vacuum-Tube Overclock Meter, Live CRT Monitor, Cassette Deck & Coffee Mug
// - Two-tier 3D Assembly Workshop with tappable 3D Machines & Scrolling Belt
// - Redone 3D Cargo Shipping Bay + Hydraulic Stamper + Launching Cargo Drone
// - Lower-Levels Blast Window, Synth-Cola Vending Machine, Posters, Rain & Drones
// ============================================================================

import * as THREE from '../vendor/three.module.min.js';

// ---- PROCEDURAL RETRO CYBERPUNK AUDIO SYNTH ----
class SoundSynth {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }
  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
  play(kind) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = (type, f1, f2, dur, vol = 0.08, delay = 0) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, now + delay);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + delay + dur);
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(now + delay);
      o.stop(now + delay + dur);
    };
    if (kind === 'tap') {
      osc('triangle', 260, 440, 0.055, 0.055);
      osc('square', 130, 95, 0.04, 0.025);
    } else if (kind === 'lever_pull') {
      // Heavy mechanical clunk + electrical relay hum
      osc('sawtooth', 165, 52, 0.14, 0.10);
      osc('square', 92, 62, 0.11, 0.075, 0.025);
      osc('triangle', 320, 560, 0.09, 0.05, 0.05);
    } else if (kind === 'lever_release') {
      osc('triangle', 230, 125, 0.085, 0.06);
      osc('square', 140, 210, 0.045, 0.03, 0.03);
    } else if (kind === 'crit') {
      osc('square', 520, 1140, 0.10, 0.075);
      osc('triangle', 840, 1480, 0.12, 0.055, 0.04);
    } else if (kind === 'buy') {
      osc('square', 310, 465, 0.07, 0.065);
      osc('square', 465, 680, 0.09, 0.055, 0.05);
    } else if (kind === 'upgrade') {
      osc('triangle', 392, 523, 0.1, 0.07);
      osc('triangle', 523, 659, 0.1, 0.07, 0.08);
      osc('triangle', 659, 784, 0.16, 0.08, 0.16);
    } else if (kind === 'milestone' || kind === 'medal') {
      [523, 659, 784, 1046].forEach((f, i) => osc('square', f, f * 1.02, 0.14, 0.065, i * 0.07));
    } else if (kind === 'drone') {
      osc('sawtooth', 880, 220, 0.16, 0.09);
      osc('square', 640, 1320, 0.14, 0.07, 0.06);
      osc('triangle', 980, 1580, 0.22, 0.08, 0.14);
    } else if (kind === 'reboot') {
      osc('sawtooth', 120, 55, 0.35, 0.11);
      [262, 330, 392, 523, 784].forEach((f, i) => osc('triangle', f, f * 1.03, 0.25, 0.07, 0.12 + i * 0.08));
    }
  }
}
window.SFX = new SoundSynth();

// ---- CRISP PIXEL-ART TEXTURE FACTORY (NearestFilter for Authentic Pixel-3D) ----
function makePixelTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

// ---- FULL-SCREEN 3D PIXEL-CYBERPUNK WORKSHOP RENDERER ----
class DioramaRenderer {
  constructor(canvas, engine, onInteract, onOpenTab) {
    this.canvas = canvas;
    this.engine = engine;
    this.onInteract = onInteract;
    this.onOpenTab = onOpenTab;
    this.clock = 0;

    // Interactive state
    this.holdingLever = false;
    this.holdAccum = 0;
    this.leverAngle = -0.46;      // Resting angled toward player (-0.46 rad); pulled down = +0.58 rad
    this.leverTarget = -0.46;
    this.panX = 0;
    this.panTarget = 0;
    this.draggingPan = false;
    this.dragStartX = 0;
    this.dragStartPan = 0;
    this.dragMoved = false;

    this.beltItems = [];
    this.sparks = [];
    this.popups = [];
    this.itemSpawnAccum = 0;
    this.shipCrateCount = 0;
    this.flapTimer = 0;
    this.stampTimer = 0;
    this.laserLife = 0;
    this.laserMesh = null;
    this.crtAccum = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    // 2D Overlay for crisp screen-projected pixel labels (+₡ popups, lever badge, machine tags, drone reticle)
    this.overlay = document.createElement('canvas');
    this.overlay.className = 'diorama-overlay';
    this.canvas.parentElement.appendChild(this.overlay);
    this.octx = this.overlay.getContext('2d');

    this.initTextures();
    this.initThree();
    this.buildWorkshopShell();
    this.buildSkylineWindow();
    this.buildBackWallProps();
    this.buildConveyor();
    this.buildMachineBays();
    this.buildCargoShippingBay();
    this.buildForegroundWorkbench();
    this.buildUpgradeVisuals();
    this.buildGoldenDrone();
    this.bindInput();
    this.resize();
  }

  initTextures() {
    // 1. Grungy Lower-Levels grated metal floor with warm oil stains & amber rivet grid
    this.tex = {};
    this.tex.floor = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#2d373d';
      g.fillRect(0, 0, 64, 64);
      // Diamond plate / steel tiles
      g.fillStyle = '#38444b';
      g.fillRect(2, 2, 28, 28);
      g.fillRect(34, 34, 28, 28);
      g.fillStyle = '#263036';
      g.fillRect(34, 2, 28, 28);
      g.fillRect(2, 34, 28, 28);
      // Grate slats
      g.fillStyle = '#1b2227';
      for (let y = 5; y < 60; y += 6) {
        g.fillRect(5, y, 22, 2);
        g.fillRect(37, y, 22, 2);
      }
      // Subtle rust & bolt accents
      g.fillStyle = '#6c4833';
      g.fillRect(4, 38, 6, 4);
      g.fillRect(44, 8, 8, 3);
      g.fillStyle = '#738591';
      for (const [bx, by] of [[3,3],[28,3],[3,28],[28,28],[35,35],[60,35],[35,60],[60,60]]) {
        g.fillRect(bx, by, 2, 2);
      }
    }, 6, 5);

    // 2. Worn Lower-Levels riveted bulkhead wall (olive-slate steel with rust streaks)
    this.tex.wall = makePixelTex(64, 64, (g) => {
      g.fillStyle = '#2d393d';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#39484d';
      g.fillRect(2, 2, 60, 28);
      g.fillRect(2, 34, 60, 28);
      // Seams
      g.fillStyle = '#1c2427';
      g.fillRect(0, 31, 64, 2);
      g.fillRect(31, 0, 2, 64);
      // Warm rust drips (classic Probably Stolen Lower Levels grit)
      g.fillStyle = '#5e3b29';
      g.fillRect(10, 33, 5, 10);
      g.fillRect(11, 43, 3, 6);
      g.fillRect(48, 3, 4, 8);
      g.fillStyle = '#7c4c32';
      g.fillRect(11, 33, 3, 5);
      // Rivets
      g.fillStyle = '#687a82';
      for (let x = 5; x < 62; x += 12) {
        g.fillRect(x, 4, 2, 2);
        g.fillRect(x, 26, 2, 2);
        g.fillRect(x, 36, 2, 2);
        g.fillRect(x, 58, 2, 2);
      }
    }, 5, 3);

    // 3. Industrial weathered workbench top (scuffed dark steel + warm wood/rubber mat + scratch marks)
    this.tex.desk = makePixelTex(64, 32, (g) => {
      g.fillStyle = '#3a342e';
      g.fillRect(0, 0, 64, 32);
      // Rubber ESD cutting mat grain + rivets
      g.fillStyle = '#474038';
      g.fillRect(2, 2, 60, 28);
      g.fillStyle = '#2b2621';
      g.fillRect(0, 0, 64, 2);
      g.fillRect(0, 30, 64, 2);
      // Subtle scratches & oil smudges
      g.fillStyle = '#5c5247';
      g.fillRect(8, 10, 14, 1);
      g.fillRect(34, 18, 18, 1);
      g.fillRect(18, 22, 9, 1);
      g.fillStyle = '#734a31';
      g.fillRect(48, 6, 7, 5);
      // Brass corner rivets
      g.fillStyle = '#d49a45';
      g.fillRect(3, 4, 2, 2);
      g.fillRect(59, 4, 2, 2);
      g.fillRect(3, 26, 2, 2);
      g.fillRect(59, 26, 2, 2);
    }, 3, 1);

    // 4. Chunky pixel Conveyor Belt with glowing amber/teal directional chevrons
    this.tex.belt = makePixelTex(64, 32, (g) => {
      g.fillStyle = '#232b30';
      g.fillRect(0, 0, 64, 32);
      g.fillStyle = '#333e45';
      for (let x = 0; x < 64; x += 8) g.fillRect(x, 2, 6, 28);
      // Chipped worn rubber treads
      g.fillStyle = '#181e22';
      for (let x = 0; x < 64; x += 8) g.fillRect(x + 6, 0, 2, 32);
      // Bright directional chevrons
      g.fillStyle = '#ffb347';
      for (let i = 0; i < 6; i++) {
        g.fillRect(12 + i * 2, 10 + i, 3, 2);
        g.fillRect(12 + i * 2, 20 - i, 3, 2);
        g.fillRect(44 + i * 2, 10 + i, 3, 2);
        g.fillRect(44 + i * 2, 20 - i, 3, 2);
      }
      // Edge wear stripes
      g.fillStyle = '#53626b';
      g.fillRect(0, 0, 64, 2);
      g.fillRect(0, 30, 64, 2);
    }, 4, 1);

    // 5. Chipped Yellow/Black Industrial Hazard Stripes
    this.tex.hazard = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#e5a324';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#1b1d20';
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          if (((x + y) % 16) < 8) g.fillRect(x, y, 1, 1);
        }
      }
      // Paint chips
      g.fillStyle = '#594833';
      g.fillRect(4, 12, 3, 2);
      g.fillRect(21, 5, 2, 3);
      g.fillRect(14, 25, 4, 2);
    }, 3, 1);

    // 6. Pixel-Art Machine Panel Texture (vents, gauges, rivets)
    this.tex.machinePanel = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#4a5a63';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#38464d';
      g.fillRect(2, 2, 28, 28);
      // Cooling vents
      g.fillStyle = '#1d262b';
      for (let y = 6; y <= 14; y += 3) g.fillRect(5, y, 12, 2);
      // Mini status screen
      g.fillStyle = '#122922';
      g.fillRect(19, 6, 8, 8);
      g.fillStyle = '#5cf2b0';
      g.fillRect(20, 8, 4, 1);
      g.fillRect(20, 10, 6, 1);
      // Warning badge & rust
      g.fillStyle = '#e5a324';
      g.fillRect(5, 20, 8, 5);
      g.fillStyle = '#1a1e22';
      g.fillRect(7, 21, 4, 3);
      g.fillStyle = '#6f4730';
      g.fillRect(20, 22, 6, 4);
      // Bolts
      g.fillStyle = '#8fa3ad';
      g.fillRect(2, 2, 2, 2); g.fillRect(28, 2, 2, 2);
      g.fillRect(2, 28, 2, 2); g.fillRect(28, 28, 2, 2);
    });

    // 7. Pixel-Art Wooden/Steel Strapped Shipping Crate
    this.tex.crate = makePixelTex(32, 32, (g) => {
      g.fillStyle = '#8c6239';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#a87849';
      g.fillRect(3, 3, 26, 26);
      // Planks
      g.fillStyle = '#6e4926';
      g.fillRect(3, 10, 26, 2);
      g.fillRect(3, 20, 26, 2);
      // Steel corner straps
      g.fillStyle = '#47555e';
      g.fillRect(0, 0, 32, 3);
      g.fillRect(0, 29, 32, 3);
      g.fillRect(0, 0, 3, 32);
      g.fillRect(29, 0, 3, 32);
      // Mint glowing shipping barcode label
      g.fillStyle = '#12241f';
      g.fillRect(8, 12, 16, 8);
      g.fillStyle = '#5cf2b0';
      g.fillRect(10, 14, 2, 4);
      g.fillRect(13, 14, 1, 4);
      g.fillRect(16, 14, 3, 4);
      g.fillRect(20, 14, 2, 4);
    });

    // 8. Pixel-Art SYNTH-COLA Cyberpunk Vending Machine Front (direct nod to Probably Stolen!)
    this.tex.vending = makePixelTex(48, 80, (g) => {
      g.fillStyle = '#8f2938';
      g.fillRect(0, 0, 48, 80);
      g.fillStyle = '#b5384a';
      g.fillRect(2, 2, 44, 76);
      // Glowing top marquee "SYNTH"
      g.fillStyle = '#141e24';
      g.fillRect(4, 4, 40, 12);
      g.fillStyle = '#ffb347';
      g.font = 'bold 9px monospace';
      g.textAlign = 'center';
      g.fillText('SYNTH', 24, 13);
      // Illuminated drink window
      g.fillStyle = '#162d36';
      g.fillRect(5, 19, 26, 36);
      const colors = ['#5cf2b0', '#ffb347', '#ff5b6e', '#52d1ff'];
      for (let row = 0; row < 4; row++) {
        g.fillStyle = '#2a3e47';
        g.fillRect(6, 26 + row * 8, 24, 1);
        for (let col = 0; col < 4; col++) {
          g.fillStyle = colors[(row + col) % colors.length];
          g.fillRect(7 + col * 6, 21 + row * 8, 4, 5);
        }
      }
      // Coin slot & glowing keypad
      g.fillStyle = '#252f36';
      g.fillRect(34, 21, 10, 28);
      g.fillStyle = '#5cf2b0';
      g.fillRect(36, 24, 6, 4);
      g.fillStyle = '#ffb347';
      g.fillRect(36, 32, 2, 2); g.fillRect(40, 32, 2, 2);
      g.fillRect(36, 36, 2, 2); g.fillRect(40, 36, 2, 2);
      // Pickup chute
      g.fillStyle = '#12171a';
      g.fillRect(6, 60, 36, 13);
      g.fillStyle = '#2b363d';
      g.fillRect(8, 62, 32, 3);
    });

    // 9. Torn Cyberpunk Wall Posters (Probably Stolen Lower-Levels flavor!)
    this.tex.poster1 = makePixelTex(48, 64, (g) => {
      g.fillStyle = '#d9c69e';
      g.fillRect(0, 0, 48, 64);
      g.fillStyle = '#1d2a30';
      g.fillRect(3, 3, 42, 58);
      g.fillStyle = '#ff5b6e';
      g.fillRect(3, 3, 42, 13);
      g.fillStyle = '#fff5d6';
      g.font = 'bold 8px monospace';
      g.textAlign = 'center';
      g.fillText('SECTOR 09', 24, 12);
      // Silhouette skull / robot head
      g.fillStyle = '#ffb347';
      g.fillRect(14, 22, 20, 18);
      g.fillStyle = '#1d2a30';
      g.fillRect(17, 27, 5, 4);
      g.fillRect(26, 27, 5, 4);
      g.fillStyle = '#5cf2b0';
      g.fillRect(18, 28, 3, 2);
      g.fillRect(27, 28, 3, 2);
      g.fillStyle = '#d9c69e';
      g.font = 'bold 6px monospace';
      g.fillText('NO REFUNDS', 24, 52);
      // Tape strips at corners
      g.fillStyle = '#c4a975';
      g.fillRect(0, 0, 9, 4);
      g.fillRect(39, 0, 9, 4);
    });

    this.tex.poster2 = makePixelTex(48, 48, (g) => {
      g.fillStyle = '#22383a';
      g.fillRect(0, 0, 48, 48);
      g.strokeStyle = '#5cf2b0';
      g.lineWidth = 2;
      g.strokeRect(2, 2, 44, 44);
      g.fillStyle = '#ffb347';
      g.font = 'bold 7px monospace';
      g.textAlign = 'center';
      g.fillText('PROBABLY', 24, 15);
      g.fillStyle = '#5cf2b0';
      g.fillText('LEGAL™', 24, 25);
      g.fillStyle = '#ff5b6e';
      g.fillRect(8, 31, 32, 9);
      g.fillStyle = '#10161a';
      g.font = 'bold 6px monospace';
      g.fillText('SHIP BAY', 24, 38);
    });

    // 10. Glowing "LOADING DOCK" Pixel Sign
    this.tex.signShip = makePixelTex(128, 44, (g) => {
      g.fillStyle = '#162426';
      g.fillRect(0, 0, 128, 44);
      g.strokeStyle = '#ffb347';
      g.lineWidth = 4;
      g.strokeRect(2, 2, 124, 40);
      g.fillStyle = '#ffb347';
      g.font = 'bold 14px monospace';
      g.textAlign = 'center';
      g.fillText('LOADING DOCK', 64, 22);
      g.fillStyle = '#5cf2b0';
      g.font = 'bold 10px monospace';
      g.fillText('FREIGHT BAY ₡', 64, 36);
    });

    // 11. Lever Faceplate Sign ("OVERCLOCK")
    this.tex.leverPlate = makePixelTex(96, 36, (g) => {
      g.fillStyle = '#232a2e';
      g.fillRect(0, 0, 96, 36);
      g.fillStyle = '#e5a324';
      g.fillRect(2, 2, 92, 6);
      g.fillRect(2, 28, 92, 6);
      g.fillStyle = '#1b1d20';
      for (let x = 2; x < 94; x += 12) {
        g.fillRect(x, 2, 6, 6);
        g.fillRect(x + 6, 28, 6, 6);
      }
      g.fillStyle = '#ffdf8e';
      g.font = 'bold 12px monospace';
      g.textAlign = 'center';
      g.fillText('OVERCLOCK', 48, 22);
    });

    // 12. Dynamic Live CRT Desk Monitor Canvas Texture!
    this.crtCanvas = document.createElement('canvas');
    this.crtCanvas.width = 96;
    this.crtCanvas.height = 64;
    this.crtCtx = this.crtCanvas.getContext('2d');
    this.crtCtx.imageSmoothingEnabled = false;
    this.tex.crtScreen = new THREE.CanvasTexture(this.crtCanvas);
    this.tex.crtScreen.magFilter = THREE.NearestFilter;
    this.tex.crtScreen.minFilter = THREE.NearestFilter;
    this.tex.crtScreen.colorSpace = THREE.SRGBColorSpace;
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161d24);
    this.scene.fog = new THREE.FogExp2(0x182128, 0.022);

    this.camera = new THREE.PerspectiveCamera(54, 1, 0.1, 80);
    this.camera.position.set(0, 4.3, 10.8);
    this.camera.lookAt(0, 1.95, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false, // Crisp pixel-3D aesthetic + butter-smooth mobile FPS!
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    // ---- WARM COZY-GRUNGY "PROBABLY STOLEN" WORKSHOP LIGHTING ----
    this.scene.add(new THREE.HemisphereLight(0xffd296, 0x2c424d, 1.5));
    this.scene.add(new THREE.AmbientLight(0x8899a6, 0.9));

    const keyLight = new THREE.DirectionalLight(0xffca80, 1.8);
    keyLight.position.set(-2.5, 9, 6);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5cf2d6, 1.1);
    rimLight.position.set(4, 6, -5);
    this.scene.add(rimLight);

    // Warm tungsten workbench lamp right over the Prominent 3D Overclock Lever!
    this.deskLight = new THREE.PointLight(0xffb347, 6.5, 11, 1.05);
    this.deskLight.position.set(0.25, 3.4, 6.4);
    this.scene.add(this.deskLight);

    // Dynamic Overclock center lamp
    this.overclockLight = new THREE.PointLight(0xffb347, 4.0, 14, 1.1);
    this.overclockLight.position.set(-0.2, 4.2, 0.5);
    this.scene.add(this.overclockLight);

    // Loading Dock warm-mint floodlight
    this.shipLight = new THREE.PointLight(0x5cf2b0, 4.8, 9, 1.1);
    this.shipLight.position.set(1.9, 2.7, 0.9);
    this.scene.add(this.shipLight);

    const crtGlow = new THREE.PointLight(0x5cf2b0, 2.2, 4.5, 1.2);
    crtGlow.position.set(-0.85, 2.0, 6.3);
    this.scene.add(crtGlow);
  }

  buildWorkshopShell() {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 16),
      new THREE.MeshStandardMaterial({ map: this.tex.floor, roughness: 0.72, metalness: 0.25 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.8);
    this.scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ map: this.tex.wall, roughness: 0.78, metalness: 0.22 });
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(16, 2.45, 0.35), wallMat);
    lowerWall.position.set(0, 1.225, -2.55);
    this.scene.add(lowerWall);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x3b494f, roughness: 0.65, metalness: 0.3 });
    for (const px of [-4.6, -2.65, 2.65, 4.6]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.6, 0.55), pillarMat);
      p.position.set(px, 3.3, -2.42);
      this.scene.add(p);
    }

    const header = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 0.65), pillarMat);
    header.position.set(0, 5.75, -2.35);
    this.scene.add(header);

    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.22, 0.52),
      new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.55, metalness: 0.15 })
    );
    sill.position.set(0, 2.46, -2.36);
    this.scene.add(sill);

    const mezzMat = new THREE.MeshStandardMaterial({ map: this.tex.floor, roughness: 0.65, metalness: 0.3 });
    const mezzDeck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 1.45), mezzMat);
    mezzDeck.position.set(-0.65, 2.25, -1.65);
    this.scene.add(mezzDeck);

    const strutMat = new THREE.MeshStandardMaterial({ color: 0x4c5d66, roughness: 0.55, metalness: 0.35 });
    for (const sx of [-2.3, 1.0]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.14), strutMat);
      st.position.set(sx, 1.125, -1.0);
      this.scene.add(st);
    }
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe5a324, roughness: 0.5, metalness: 0.25 });
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 0.06), railMat);
    topRail.position.set(-0.65, 2.72, -0.96);
    this.scene.add(topRail);
    for (let rx = -2.35; rx <= 1.05; rx += 0.68) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), railMat);
      post.position.set(rx, 2.5, -0.96);
      this.scene.add(post);
    }

    this.lampBulbs = [];
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x1a2024 });
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x3a484f, roughness: 0.5, metalness: 0.4 });
    for (const lx of [-1.4, 0.4, 2.0]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), cordMat);
      cord.position.set(lx, 5.2, 0.15);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 8), shadeMat);
      shade.position.set(lx, 4.55, 0.15);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xffd280, emissive: 0xffa834, emissiveIntensity: 2.2
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMat);
      bulb.position.set(lx, 4.44, 0.15);
      this.scene.add(cord, shade, bulb);
      this.lampBulbs.push(bulbMat);
    }

    const cableMat1 = new THREE.MeshStandardMaterial({ color: 0x1b2126, roughness: 0.8 });
    const cableMat2 = new THREE.MeshStandardMaterial({ color: 0x8f4328, roughness: 0.7 });
    const curves = [
      [new THREE.Vector3(-4.2, 5.1, -2.1), new THREE.Vector3(-2.6, 4.3, -2.0), new THREE.Vector3(-1.2, 5.0, -2.1)],
      [new THREE.Vector3(-1.0, 5.2, -2.1), new THREE.Vector3(0.8, 4.45, -2.0), new THREE.Vector3(2.6, 5.1, -2.1)],
      [new THREE.Vector3(-2.6, 2.35, -2.2), new THREE.Vector3(-1.2, 1.9, -2.15), new THREE.Vector3(0.2, 2.35, -2.2)]
    ];
    curves.forEach((pts, i) => {
      const curve = new THREE.QuadraticBezierCurve3(pts[0], pts[1], pts[2]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.035, 6, false), i === 2 ? cableMat2 : cableMat1);
      this.scene.add(tube);
    });

    const copperMat = new THREE.MeshStandardMaterial({ color: 0x9c5a3c, roughness: 0.48, metalness: 0.45 });
    for (const py of [3.1, 3.45]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.5, 8), copperMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(4.1, py, -2.18);
      this.scene.add(pipe);
    }
  }

  buildSkylineWindow() {
    const towerPalette = [0x1c2730, 0x22303b, 0x293640, 0x1e2833];
    const neonPalette = [0xffb347, 0x5cf2b0, 0xff5b6e, 0x52d1ff];

    for (let i = 0; i < 16; i++) {
      const bx = -8.5 + i * 1.15 + (i % 2) * 0.2;
      const bw = 0.72 + (i % 3) * 0.34;
      const bh = 3.8 + ((i * 19) % 7) * 0.78;
      const bz = -6.8 - (i % 4) * 2.4;

      const bMat = new THREE.MeshStandardMaterial({
        color: towerPalette[i % towerPalette.length],
        roughness: 0.85,
        metalness: 0.15
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.8), bMat);
      b.position.set(bx, 1.2 + bh * 0.5, bz);
      this.scene.add(b);

      const nCol = neonPalette[i % neonPalette.length];
      const wMat = new THREE.MeshBasicMaterial({ color: nCol });
      for (let r = 0; r < 3; r++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.62, 0.09, 0.04), wMat);
        strip.position.set(bx, 2.7 + r * 0.75 + (i % 2) * 0.25, bz + bw * 0.42);
        this.scene.add(strip);
      }
    }

    this.skyCars = [];
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const col = dir > 0 ? 0xffb347 : 0x5cf2b0;
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.09, 0.12),
        new THREE.MeshBasicMaterial({ color: col })
      );
      car.position.set(-7 + i * 2.8, 3.1 + (i % 3) * 0.72, -4.6 - (i % 2) * 1.6);
      this.scene.add(car);
      this.skyCars.push({ mesh: car, dir, speed: 1.4 + (i % 3) * 0.65 });
    }

    const rainCount = 95;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 13;
      rainPos[i * 3 + 1] = 2.4 + Math.random() * 4.2;
      rainPos[i * 3 + 2] = -3.2 - Math.random() * 3.5;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0x99d6d0, size: 0.09, transparent: true, opacity: 0.55 })
    );
    this.scene.add(this.rainPoints);
  }

  buildBackWallProps() {
    const vendGroup = new THREE.Group();
    vendGroup.position.set(-2.55, 0, -1.95);
    const vendSide = new THREE.MeshStandardMaterial({ color: 0x782330, roughness: 0.5, metalness: 0.28 });
    const vendFront = new THREE.MeshStandardMaterial({
      map: this.tex.vending, emissive: 0x2a1414, emissiveIntensity: 0.55, roughness: 0.45
    });
    const vend = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 1.65, 0.62),
      [vendSide, vendSide, vendSide, vendSide, vendFront, vendSide]
    );
    vend.position.y = 0.825;
    vendGroup.add(vend);
    this.scene.add(vendGroup);

    const p1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.92),
      new THREE.MeshStandardMaterial({ map: this.tex.poster1, roughness: 0.85 })
    );
    p1.position.set(-2.65, 3.35, -2.13);
    p1.rotation.z = 0.04;
    this.scene.add(p1);

    const p2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.72),
      new THREE.MeshStandardMaterial({ map: this.tex.poster2, roughness: 0.85 })
    );
    p2.position.set(2.65, 3.45, -2.13);
    p2.rotation.z = -0.05;
    this.scene.add(p2);

    const boxMat = new THREE.MeshStandardMaterial({ color: 0x45545c, roughness: 0.6, metalness: 0.3 });
    const breaker = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.22), boxMat);
    breaker.position.set(2.65, 2.0, -2.18);
    this.scene.add(breaker);
    this.breakerLedMat = new THREE.MeshBasicMaterial({ color: 0x5cf2b0 });
    const bLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), this.breakerLedMat);
    bLed.position.set(2.8, 2.2, -2.06);
    this.scene.add(bLed);
  }

  buildConveyor() {
    this.conveyorGroup = new THREE.Group();
    this.conveyorGroup.position.set(-1.02, 0, 0.35);

    const legMat = new THREE.MeshStandardMaterial({ color: 0x4b5c66, roughness: 0.55, metalness: 0.35 });
    for (const lx of [-1.45, -0.45, 0.55, 1.45]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 1.08), legMat);
      leg.position.set(lx, 0.475, 0);
      this.conveyorGroup.add(leg);
    }

    this.railMat = new THREE.MeshStandardMaterial({
      color: 0x506570, emissive: 0x1d4047, emissiveIntensity: 0.6, roughness: 0.45, metalness: 0.35
    });
    for (const rz of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.24, 0.12), this.railMat);
      rail.position.set(0, 1.0, rz);
      this.conveyorGroup.add(rail);
    }

    const beltMat = new THREE.MeshStandardMaterial({
      map: this.tex.belt, roughness: 0.72, metalness: 0.15
    });
    const belt = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.12, 0.92), beltMat);
    belt.position.set(0, 1.0, 0);
    this.conveyorGroup.add(belt);

    this.rollers = [];
    const rollerGeo = new THREE.CylinderGeometry(0.10, 0.10, 1.16, 8);
    rollerGeo.rotateX(Math.PI / 2);
    const rollerMat = new THREE.MeshStandardMaterial({ color: 0x8fa3ad, roughness: 0.4, metalness: 0.4 });
    for (let i = 0; i < 7; i++) {
      const r = new THREE.Mesh(rollerGeo, rollerMat);
      r.position.set(-1.35 + i * 0.44, 0.88, 0);
      this.conveyorGroup.add(r);
      this.rollers.push(r);
    }

    // Crisp sloped steel Loading Chute at the right end of the conveyor dropping into the Hover-Truck!
    const chuteMat = new THREE.MeshStandardMaterial({ color: 0x627782, roughness: 0.45, metalness: 0.4 });
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.84), chuteMat);
    chute.position.set(1.72, 0.90, 0);
    chute.rotation.z = -0.34;
    this.conveyorGroup.add(chute);

    const chuteGuideMat = new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.5, metalness: 0.15 });
    for (const cz of [-0.44, 0.44]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.06), chuteGuideMat);
      side.position.set(1.72, 0.98, cz);
      side.rotation.z = -0.34;
      this.conveyorGroup.add(side);
    }

    this.itemGeos = {
      scrap_bot: new THREE.BoxGeometry(0.28, 0.20, 0.26),
      wafer_etcher: new THREE.BoxGeometry(0.32, 0.11, 0.30),
      optic_spinner: new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10),
      deck_stamper: new THREE.BoxGeometry(0.36, 0.13, 0.24),
      synapse_loom: new THREE.CylinderGeometry(0.12, 0.12, 0.32, 8),
      drone_foundry: new THREE.OctahedronGeometry(0.20),
      quantum_forge: new THREE.TorusGeometry(0.15, 0.055, 6, 12),
      singularity_core: new THREE.IcosahedronGeometry(0.21)
    };

    this.scene.add(this.conveyorGroup);
  }

  buildMachineBays() {
    const specs = [
      { id: 'scrap_bot',     x: -2.02, y: 0,    z: -0.68, col: 0x5cf2b0, accent: 0xffb347, kind: 'welder',  label: 'SCRAP BOT' },
      { id: 'wafer_etcher',  x: -1.18, y: 0,    z: -0.68, col: 0x52d1ff, accent: 0x5cf2b0, kind: 'laser',   label: 'WAFER ETCH' },
      { id: 'optic_spinner', x: -0.34, y: 0,    z: -0.68, col: 0xffb347, accent: 0xff5b6e, kind: 'spinner', label: 'OPTIC SPIN' },
      { id: 'deck_stamper',  x:  0.50, y: 0,    z: -0.68, col: 0xff5b6e, accent: 0xffd280, kind: 'press',   label: 'DECK STAMP' },
      { id: 'synapse_loom',  x: -1.35, y: 2.34, z: -1.55, col: 0xc084fc, accent: 0x5cf2b0, kind: 'vat',     label: 'SYNAPSE' },
      { id: 'quantum_forge', x:  0.10, y: 2.34, z: -1.55, col: 0xfacc15, accent: 0x52d1ff, kind: 'reactor', label: 'QUANTUM', altIds: ['drone_foundry', 'singularity_core'] }
    ];

    this.bays = [];
    this.bayHitboxes = [];

    specs.forEach((sp, idx) => {
      const g = new THREE.Group();
      g.position.set(sp.x, sp.y, sp.z);

      const padBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.14, 0.86),
        new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.55, metalness: 0.15 })
      );
      padBase.position.y = 0.07;
      g.add(padBase);

      const padGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.80, 0.04, 0.90),
        new THREE.MeshBasicMaterial({ color: sp.col, transparent: true, opacity: 0.55 })
      );
      padGlow.position.y = 0.15;
      g.add(padGlow);

      const bodyGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        map: this.tex.machinePanel, color: 0x9fb2bd, roughness: 0.55, metalness: 0.25
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: sp.col, emissive: sp.col, emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.3
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.45
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: sp.accent, emissive: sp.accent, emissiveIntensity: 1.9
      });

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.68), bodyMat);
      chassis.position.y = 0.55;
      bodyGroup.add(chassis);

      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.11, 0.74), trimMat);
      roofTrim.position.y = 1.0;
      bodyGroup.add(roofTrim);

      let animPart = null;
      let animPart2 = null;

      if (sp.kind === 'welder') {
        const arm = new THREE.Group();
        arm.position.set(0, 1.04, 0.12);
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), trimMat);
        mast.position.y = 0.22;
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.42), glowMat);
        tip.position.set(0, 0.42, 0.22);
        arm.add(mast, tip);
        bodyGroup.add(arm);
        animPart = arm;
      } else if (sp.kind === 'laser') {
        const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.26), trimMat);
        gantry.position.set(0, 1.38, 0.1);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.52, 8), glowMat);
        beam.position.set(0, 1.12, 0.15);
        bodyGroup.add(gantry, beam);
        animPart = beam;
      } else if (sp.kind === 'spinner') {
        const spool = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 14), trimMat);
        spool.position.y = 1.32;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 8), glowMat);
        core.rotation.x = Math.PI / 2;
        core.position.y = 1.32;
        bodyGroup.add(spool, core);
        animPart = spool;
      } else if (sp.kind === 'press') {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.56, 0.14), bodyMat);
        frame.position.set(0, 1.32, -0.22);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.46), glowMat);
        head.position.set(0, 1.45, 0.06);
        bodyGroup.add(frame, head);
        animPart = head;
      } else if (sp.kind === 'vat') {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.62, 10),
          new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 1.35, transparent: true, opacity: 0.85 })
        );
        tube.position.y = 1.36;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.10, 10), bodyMat);
        cap.position.y = 1.68;
        bodyGroup.add(tube, cap);
        animPart = tube;
      } else {
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 18), trimMat);
        r1.position.y = 1.42;
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.045, 8, 16), glowMat);
        r2.position.y = 1.42;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), glowMat);
        orb.position.y = 1.42;
        bodyGroup.add(r1, r2, orb);
        animPart = r1;
        animPart2 = r2;
      }

      bodyGroup.scale.set(0.001, 0.001, 0.001);
      g.add(bodyGroup);

      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.80, 1.55, 0.88),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.8;
      hitMesh.userData = { machineId: sp.id };
      g.add(hitMesh);
      this.bayHitboxes.push(hitMesh);

      this.scene.add(g);
      this.bays.push({
        spec: sp, idx, group: g, bodyGroup, roofTrim, trimMat, goldMat, glowMat,
        animPart, animPart2, builtScale: 0, bounceTimer: 0
      });
    });
  }

  // ---- REDONE UNMISTAKABLE EGG-INC MEETS CYBERPUNK 3D HOVER-TRUCK LOADING DOCK! ----
  buildCargoShippingBay() {
    const dock = new THREE.Group();
    dock.position.set(1.42, 0, 0.35);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x4b5c66, roughness: 0.55, metalness: 0.35 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.5, metalness: 0.15 });

    const bayPad = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 1.48), hazardMat);
    bayPad.position.set(0.14, 0.03, 0);
    dock.add(bayPad);
    const padCenter = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.07, 1.18), new THREE.MeshStandardMaterial({ color: 0x263036, roughness: 0.8 }));
    padCenter.position.set(0.14, 0.035, 0);
    dock.add(padCenter);

    for (const pz of [-0.70, 0.70]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.55, 0.11), steelMat);
      post.position.set(-0.48, 1.275, pz);
      dock.add(post);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1.54), hazardMat);
    crossBeam.position.set(-0.48, 2.52, 0);
    dock.add(crossBeam);

    this.shipBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xffa822, emissiveIntensity: 2.3 })
    );
    this.shipBeacon.position.set(-0.48, 2.68, 0.64);
    dock.add(this.shipBeacon);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.46),
      new THREE.MeshBasicMaterial({ map: this.tex.signShip })
    );
    sign.position.set(0.06, 2.86, -0.35);
    dock.add(sign);

    // ---- CHUNKY 3D CYBERPUNK HOVER-FREIGHTER TRUCK (100% framed in portrait!) ----
    this.hoverTruck = new THREE.Group();
    this.hoverTruck.position.set(0.15, 0.24, 0);
    this.hoverTruck.scale.set(0.86, 0.86, 0.86);

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x3b6e6c, roughness: 0.45, metalness: 0.28 });
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xe6952e, roughness: 0.40, metalness: 0.25 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x263038, roughness: 0.55, metalness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x5cf2b0, emissive: 0x2cd4a3, emissiveIntensity: 1.5, roughness: 0.15 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff0b3 });
    const thrusterMat = new THREE.MeshStandardMaterial({ color: 0x52d1ff, emissive: 0x52d1ff, emissiveIntensity: 2.3 });

    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.92), darkMetal);
    bedFloor.position.set(-0.34, 0.32, 0);
    this.hoverTruck.add(bedFloor);

    for (const sz of [-0.44, 0.44]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.20, 0.06), chassisMat);
      rail.position.set(-0.34, 0.48, sz);
      this.hoverTruck.add(rail);
    }
    const backLip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.92), hazardMat);
    backLip.position.set(-0.80, 0.46, 0);
    this.hoverTruck.add(backLip);

    const cabLower = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 0.94), cabMat);
    cabLower.position.set(0.46, 0.52, 0);
    this.hoverTruck.add(cabLower);

    const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.86), chassisMat);
    cabUpper.position.set(0.42, 0.95, 0);
    this.hoverTruck.add(cabUpper);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.76), glassMat);
    windshield.position.set(0.68, 0.96, 0);
    windshield.rotation.z = 0.18;
    this.hoverTruck.add(windshield);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.90), glassMat);
    sideWin.position.set(0.42, 0.96, 0);
    this.hoverTruck.add(sideWin);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.96), hazardMat);
    frontBumper.position.set(0.80, 0.34, 0);
    this.hoverTruck.add(frontBumper);
    for (const hz of [-0.30, 0.30]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.18), headLightMat);
      hl.position.set(0.80, 0.54, hz);
      this.hoverTruck.add(hl);
    }

    this.truckThrusters = [];
    for (const [tx, tz] of [[-0.52, -0.44], [-0.52, 0.44], [0.48, -0.44], [0.48, 0.44]]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.16, 10), darkMetal);
      pod.position.set(tx, 0.18, tz);
      this.hoverTruck.add(pod);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.08, 10), thrusterMat);
      glow.position.set(tx, 0.09, tz);
      this.hoverTruck.add(glow);
      this.truckThrusters.push(glow);
    }

    this.truckCrates = [];
    const crateMat = new THREE.MeshStandardMaterial({ map: this.tex.crate, roughness: 0.55, metalness: 0.15 });
    const crateSlots = [
      [-0.52, 0.54, -0.20],
      [-0.52, 0.54,  0.20],
      [-0.14, 0.54, -0.20],
      [-0.14, 0.54,  0.20]
    ];
    crateSlots.forEach(([cx, cy, cz]) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.30, 0.34), crateMat);
      crate.position.set(cx, cy, cz);
      crate.visible = false;
      this.hoverTruck.add(crate);
      this.truckCrates.push(crate);
    });

    dock.add(this.hoverTruck);
    this.truckState = 'docked';
    this.truckTimer = 0;

    this.scene.add(dock);
    this.shipBayGroup = dock;
  }

  // ---- FOREGROUND WORKBENCH + PROMINENT BIG 3D MECHANICAL OVERCLOCK LEVER ----
  buildForegroundWorkbench() {
    this.benchGroup = new THREE.Group();
    this.benchGroup.position.set(0, 0, 6.2);

    const deskMat = new THREE.MeshStandardMaterial({ map: this.tex.desk, roughness: 0.72, metalness: 0.2 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b5961, roughness: 0.5, metalness: 0.35 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd49a45, roughness: 0.35, metalness: 0.5 });

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.24, 1.75), deskMat);
    deskTop.position.set(0, 0.94, 0);
    this.benchGroup.add(deskTop);

    const deskFront = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.95, 1.55), trimMat);
    deskFront.position.set(0, 0.42, 0.05);
    this.benchGroup.add(deskFront);

    const deskEdge = new THREE.Mesh(new THREE.BoxGeometry(6.84, 0.08, 0.12), brassMat);
    deskEdge.position.set(0, 1.04, 0.85);
    this.benchGroup.add(deskEdge);

    // ---- LEFT EDGE OF WORKBENCH: COZY 3D CRT TERMINAL + CASSETTE PLAYER + MUG ----
    const crtGroup = new THREE.Group();
    crtGroup.position.set(-0.84, 1.06, -0.06);
    crtGroup.rotation.y = 0.28;

    const crtCaseMat = new THREE.MeshStandardMaterial({ color: 0x4f5c61, roughness: 0.6, metalness: 0.22 });
    const crtHousing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.54), crtCaseMat);
    crtHousing.position.y = 0.28;
    crtGroup.add(crtHousing);

    const crtBezel = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.46, 0.08), new THREE.MeshStandardMaterial({ color: 0x262f33, roughness: 0.7 }));
    crtBezel.position.set(0, 0.29, 0.25);
    crtGroup.add(crtBezel);

    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.38),
      new THREE.MeshBasicMaterial({ map: this.tex.crtScreen })
    );
    crtScreen.position.set(0, 0.29, 0.30);
    crtGroup.add(crtScreen);

    const crtLed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0x5cf2b0 }));
    crtLed.position.set(0.22, 0.08, 0.28);
    crtGroup.add(crtLed);

    this.crtHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.66, 0.62),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.crtHitbox.position.y = 0.32;
    crtGroup.add(this.crtHitbox);
    this.benchGroup.add(crtGroup);

    const cass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.22), new THREE.MeshStandardMaterial({ color: 0x39444a, roughness: 0.6 }));
    cass.position.set(-0.78, 1.11, 0.46);
    cass.rotation.y = 0.20;
    this.benchGroup.add(cass);
    this.cassSpool1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
    this.cassSpool1.position.set(-0.83, 1.18, 0.46);
    this.cassSpool2 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
    this.cassSpool2.position.set(-0.72, 1.18, 0.46);
    this.benchGroup.add(this.cassSpool1, this.cassSpool2);

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.075, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0xd97736, roughness: 0.45 })
    );
    mug.position.set(-0.46, 1.14, 0.44);
    this.benchGroup.add(mug);

    // ---- PROMINENT CENTER-RIGHT FOREGROUND: MASSIVE 3D MECHANICAL OVERCLOCK LEVER! ----
    const leverRig = new THREE.Group();
    leverRig.position.set(0.28, 1.06, 0.10);
    leverRig.rotation.y = -0.06;
    leverRig.scale.set(1.24, 1.24, 1.24);

    const boxMat = new THREE.MeshStandardMaterial({ color: 0x3f4e57, roughness: 0.46, metalness: 0.38 });
    const leverBox = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.36, 0.86), boxMat);
    leverBox.position.y = 0.18;
    leverRig.add(leverBox);

    const topPlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.07, 0.90),
      new THREE.MeshStandardMaterial({ map: this.tex.hazard, roughness: 0.48, metalness: 0.15 })
    );
    topPlate.position.y = 0.37;
    leverRig.add(topPlate);

    const slotCut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.66), new THREE.MeshBasicMaterial({ color: 0x090d10 }));
    slotCut.position.set(0.10, 0.38, 0);
    leverRig.add(slotCut);

    const plateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.80, 0.28),
      new THREE.MeshBasicMaterial({ map: this.tex.leverPlate })
    );
    plateMesh.position.set(0, 0.19, 0.44);
    leverRig.add(plateMesh);

    this.leverLeds = [];
    for (let i = 0; i < 8; i++) {
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x203038, emissive: 0x5cf2b0, emissiveIntensity: 0.08, roughness: 0.28
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.068), ledMat);
      led.position.set(-0.28, 0.43, 0.28 - i * 0.082);
      leverRig.add(led);
      this.leverLeds.push(ledMat);
    }

    this.leverPivot = new THREE.Group();
    this.leverPivot.position.set(0.10, 0.30, 0.0);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.30, 12), brassMat);
    drum.rotation.z = Math.PI / 2;
    this.leverPivot.add(drum);

    const shaftMat = new THREE.MeshStandardMaterial({ color: 0xd5e3eb, roughness: 0.24, metalness: 0.55 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.80, 10), shaftMat);
    shaft.position.y = 0.40;
    this.leverPivot.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.10, 10), brassMat);
    collar.position.y = 0.72;
    this.leverPivot.add(collar);

    this.leverGripMat = new THREE.MeshStandardMaterial({
      color: 0xe63547, emissive: 0x8a1120, emissiveIntensity: 0.72, roughness: 0.28, metalness: 0.2
    });
    const gripBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.66, 14), this.leverGripMat);
    gripBar.rotation.z = Math.PI / 2;
    gripBar.position.y = 0.82;
    this.leverPivot.add(gripBar);

    for (const gx of [-0.34, 0.34]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.08, 12), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(gx, 0.82, 0);
      this.leverPivot.add(cap);
    }

    this.leverTipGlow = new THREE.MeshStandardMaterial({
      color: 0xffe082, emissive: 0xffb347, emissiveIntensity: 1.8
    });
    const tipStrip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.07), this.leverTipGlow);
    tipStrip.position.set(0, 0.92, 0.02);
    this.leverPivot.add(tipStrip);

    this.leverPivot.rotation.x = this.leverAngle;
    leverRig.add(this.leverPivot);

    this.leverHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 1.55, 1.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.leverHitbox.position.set(0.05, 0.68, 0.18);
    leverRig.add(this.leverHitbox);

    this.leverRig = leverRig;
    this.benchGroup.add(leverRig);
    this.scene.add(this.benchGroup);
  }

  buildUpgradeVisuals() {
    // 3D Overhead Robotic Loader Arms (appear when u_arms is bought)
    this.loaderArms = new THREE.Group();
    this.loaderArmNodes = [];
    const armMat = new THREE.MeshStandardMaterial({ color: 0x7c919c, roughness: 0.42, metalness: 0.38 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xb45309, emissiveIntensity: 0.9 });
    for (const ax of [-1.55, -0.35, 0.85]) {
      const pivot = new THREE.Group();
      pivot.position.set(ax, 4.45, 0.25);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.3, 0.11), armMat);
      shaft.position.y = -0.65;
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.20), gripMat);
      grip.position.y = -1.32;
      pivot.add(shaft, grip);
      this.loaderArms.add(pivot);
      this.loaderArmNodes.push(pivot);
    }
    this.loaderArms.visible = false;
    this.scene.add(this.loaderArms);

    // 3D Patrolling Bay Sky-Drones (appear when u_sky_drones or drone_foundry owned)
    this.bayDrones = [];
    for (let i = 0; i < 2; i++) {
      const dg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.28), armMat);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.30), new THREE.MeshBasicMaterial({ color: 0x5cf2b0 }));
      dg.add(body, glow);
      dg.position.set(i === 0 ? -1.5 : 1.0, 3.2 + i * 0.4, -0.2);
      dg.visible = false;
      this.scene.add(dg);
      this.bayDrones.push({ group: dg, dir: i === 0 ? 1 : -1, spd: 1.5 + i * 0.45 });
    }
  }

  buildGoldenDrone() {
    this.goldenGroup = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 1.9, roughness: 0.25, metalness: 0.45
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xff4b6e });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.30, 0.52), goldMat);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.20), coreMat);
    core.position.z = 0.22;
    this.goldenGroup.add(body, core);

    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.goldenGroup.add(hitbox);
    this.goldenHitbox = hitbox;

    const rGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.035, 10);
    const rMat = new THREE.MeshBasicMaterial({ color: 0x52d1ff });
    for (const [rx, rz] of [[-0.46, -0.28], [0.46, -0.28], [-0.46, 0.28], [0.46, 0.28]]) {
      const r = new THREE.Mesh(rGeo, rMat);
      r.position.set(rx, 0.16, rz);
      this.goldenGroup.add(r);
    }

    const gLight = new THREE.PointLight(0xfacc15, 4.5, 8, 1.2);
    this.goldenGroup.add(gLight);
    this.goldenGroup.visible = false;
    this.scene.add(this.goldenGroup);
  }

  // ---- DIRECT 3D INTERACTION: PULL 3D LEVER, TAP 3D MACHINES, BLAST 3D DRONES, PAN ROOM ----
  bindInput() {
    const getNDC = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
    };

    this.canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      const { sx, sy } = getNDC(e);
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      // 1. Check Golden Glitch Drone in 3D sky first!
      if (this.engine.goldenDrone && this.goldenGroup.visible) {
        if (this.raycaster.intersectObject(this.goldenHitbox, true).length > 0) {
          this.blastGoldenDrone();
          return;
        }
      }

      // 2. Check BIG 3D Mechanical Overclock Lever on workbench!
      if (this.raycaster.intersectObject(this.leverHitbox, true).length > 0) {
        this.setLeverHeld(true);
        return;
      }

      // 3. Check 3D Desk CRT Monitor -> quick-open TECH Upgrades drawer!
      if (this.raycaster.intersectObject(this.crtHitbox, true).length > 0) {
        if (this.onOpenTab) this.onOpenTab('upgrades');
        return;
      }

      // 4. Otherwise prepare gentle pan or tap on 3D Machine Bay / workshop
      this.draggingPan = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartPan = this.panTarget;
      this._downPos = { sx, sy };
    });

    window.addEventListener('pointermove', e => {
      if (!this.draggingPan) return;
      const dx = e.clientX - this.dragStartX;
      if (Math.abs(dx) > 10) this.dragMoved = true;
      if (this.dragMoved) {
        this.panTarget = Math.max(-1.6, Math.min(1.6, this.dragStartPan - dx * 0.008));
      }
    });

    const endPointer = (e) => {
      if (this.holdingLever) {
        this.setLeverHeld(false);
      }
      if (this.draggingPan) {
        const wasClick = !this.dragMoved && this._downPos;
        this.draggingPan = false;
        if (wasClick && e && e.clientX !== undefined) {
          const { sx, sy } = getNDC(e);
          this.raycaster.setFromCamera(this.pointerNDC, this.camera);
          // Check if player tapped a 3D Machine Bay directly to buy/upgrade it!
          const bayHits = this.raycaster.intersectObjects(this.bayHitboxes, false);
          if (bayHits.length > 0) {
            const mId = bayHits[0].object.userData.machineId;
            if (this.engine.buyMachine(mId, 1)) {
              const bay = this.bays.find(b => b.spec.id === mId);
              if (bay) {
                bay.bounceTimer = 0.28;
                const pos = bay.group.position.clone().add(new THREE.Vector3(0, 1.1, 0));
                this.spawn3DSparks(pos, bay.spec.col, 12);
                const sp = this.projectToScreen(pos);
                this.spawnPopup(sp.x, sp.y - 12, `${bay.spec.label} +1!`, '#5cf2b0');
              }
              if (this.onInteract) this.onInteract(true);
              return;
            }
          }
          // Tapping empty workshop floor / belt still fires a snappy pulse!
          this.doPulse(sx, sy);
        }
      }
    };

    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    window.addEventListener('blur', () => this.setLeverHeld(false));
    this.canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  setLeverHeld(isHeld) {
    if (isHeld && !this.holdingLever) {
      this.holdingLever = true;
      this.leverTarget = 0.58; // Pull big 3D lever forward/down!
      this.holdAccum = 0;
      if (window.SFX) window.SFX.play('lever_pull');
      // Spark burst at the 3D lever electrical contacts!
      const leverWorld = new THREE.Vector3(0.45, 1.65, 6.2);
      this.spawn3DSparks(leverWorld, 0xffb347, 8);
      const sp = this.projectToScreen(new THREE.Vector3(0.45, 2.25, 6.0));
      this.doPulse(sp.x, sp.y - 14);
    } else if (!isHeld && this.holdingLever) {
      this.holdingLever = false;
      this.leverTarget = -0.46; // Spring back up with mechanical clack!
      if (window.SFX) window.SFX.play('lever_release');
    }
  }

  blastGoldenDrone() {
    const worldPos = this.goldenGroup.position.clone();
    const res = this.engine.hitGoldenDrone();
    if (!res) return;

    if (this.laserMesh) this.scene.remove(this.laserMesh);
    const start = new THREE.Vector3(0, 4.9, -2.0);
    const dir = new THREE.Vector3().subVectors(worldPos, start);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(0.05, 0.08, len, 6);
    geo.translate(0, len / 2, 0);
    geo.rotateX(Math.PI / 2);
    this.laserMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x5cf2b0 }));
    this.laserMesh.position.copy(start);
    this.laserMesh.lookAt(worldPos);
    this.scene.add(this.laserMesh);
    this.laserLife = 0.35;

    this.spawn3DSparks(worldPos, 0xfacc15, 18);
    this.spawn3DSparks(worldPos, 0xff5b6e, 10);
    const sp = this.projectToScreen(worldPos);
    this.spawnPopup(sp.x, Math.max(60, sp.y - 10), res.shortLabel, '#facc15');
    if (this.onInteract) this.onInteract(true);
  }

  doPulse(screenX, screenY) {
    const res = this.engine.tapFactory();
    const color = res.crit ? '#facc15' : '#5cf2b0';
    this.spawnPopup(screenX, Math.max(70, screenY - 8), `${res.crit ? '★' : '+'}₡${fmt(res.amount)}`, color);
    this.spawnBeltItem(null, res.crit);
    this.spawn3DSparks(new THREE.Vector3(-1.4 + Math.random() * 2.6, 1.25, 0.35), res.crit ? 0xfacc15 : 0xffb347, res.crit ? 9 : 4);
    if (this.onInteract) this.onInteract(false);
  }

  spawnBeltItem(machineId = null, isCrit = false) {
    if (this.beltItems.length >= 20) return;
    let id = machineId;
    if (!id) {
      const owned = MACHINES.filter(m => (this.engine.machines[m.id] || 0) > 0);
      const pick = owned.length > 0 ? owned[Math.floor(Math.random() * owned.length)] : MACHINES[0];
      id = pick.id;
    }
    const def = MACHINE_MAP[id] || MACHINES[0];
    const crit = isCrit || (Math.random() < this.engine.getCritChance());
    const colHex = crit ? 0xfacc15 : parseInt(def.color.replace('#', ''), 16);
    const mat = new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: crit ? 1.8 : 0.95,
      roughness: 0.35,
      metalness: 0.3
    });
    const geo = this.itemGeos[id] || this.itemGeos.scrap_bot;
    const mesh = new THREE.Mesh(geo, mat);

    const bayXMap = { scrap_bot: -1.85, wafer_etcher: -0.95, optic_spinner: -0.05, deck_stamper: 0.85, synapse_loom: -1.35, drone_foundry: 0.15, quantum_forge: 0.15, singularity_core: 0.15 };
    const startX = (bayXMap[id] ?? -1.85) + (Math.random() - 0.5) * 0.25;
    mesh.position.set(startX, 1.55, 0.35 + (Math.random() - 0.5) * 0.22);
    this.scene.add(mesh);
    this.beltItems.push({ mesh, id, crit, vy: 0, spin: (Math.random() - 0.5) * 2.5 });
  }

  spawn3DSparks(origin, colorHex, count = 8) {
    if (this.sparks.length > 90) return;
    const geo = new THREE.BoxGeometry(0.065, 0.065, 0.065);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 3.8,
        vy: 1.5 + Math.random() * 3.2,
        vz: (Math.random() - 0.5) * 2.8,
        life: 0.32 + Math.random() * 0.24
      });
    }
  }

  spawnPopup(x, y, text, color) {
    if (this.popups.length > 16) this.popups.shift();
    this.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  projectToScreen(vec3) {
    const v = vec3.clone().project(this.camera);
    const w = this.overlay.width;
    const h = this.overlay.height;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h
    };
  }

  updateDeskCRT() {
    const g = this.crtCtx;
    const eng = this.engine;
    g.fillStyle = '#0a1c17';
    g.fillRect(0, 0, 96, 64);
    // Subtle phosphor grid
    g.fillStyle = '#123028';
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 96, 1);
    for (let x = 0; x < 96; x += 12) g.fillRect(x, 0, 1, 64);

    // Header
    g.fillStyle = '#5cf2b0';
    g.font = 'bold 8px monospace';
    g.fillText('SECTOR-09 CRT', 5, 11);

    // Live rate
    g.fillStyle = '#ffb347';
    g.font = 'bold 10px monospace';
    g.fillText(`+${fmt(eng.getTotalCps())}/s`, 5, 25);

    // Animated oscilloscope waveform
    g.fillStyle = '#5cf2b0';
    const amp = 4 + (eng.combo - 1) * 4;
    for (let x = 4; x < 92; x += 3) {
      const y = 42 + Math.round(Math.sin(x * 0.16 + this.clock * 7) * Math.min(11, amp));
      g.fillRect(x, y, 2, 2);
    }

    const availUpg = UPGRADE_TREE.filter(u => eng.canBuyUpgrade(u.id)).length;
    g.fillStyle = availUpg > 0 ? '#facc15' : '#4fa88a';
    g.font = 'bold 7px monospace';
    g.fillText(availUpg > 0 ? 'TAP: TECH READY!' : 'TAP FOR TECH >>', 5, 59);
    this.tex.crtScreen.needsUpdate = true;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    if (this._lastW !== w || this._lastH !== h) {
      this._lastW = w;
      this._lastH = h;
      this.renderer.setSize(w, h, false);
      const aspect = w / h;
      this.camera.aspect = aspect;
      // Adapt FOV cleanly between narrow mobile portrait and wide desktop!
      this.camera.fov = aspect < 0.7 ? 56 : aspect < 1.1 ? 50 : 44;
      this.camera.updateProjectionMatrix();
      this.overlay.width = w;
      this.overlay.height = h;
    }
  }

  render(dt) {
    this.resize();
    this.clock += dt;
    const t = this.clock;
    const eng = this.engine;
    const frenzy = eng.frenzyTimer > 0;

    // Smooth horizontal camera pan + subtle living camera breathing
    this.panX += (this.panTarget - this.panX) * Math.min(1, dt * 8);
    const aspect = this.camera.aspect;
    const camZ = aspect < 0.7 ? 10.6 : 9.4;
    const camY = aspect < 0.7 ? 4.35 : 4.05;
    this.camera.position.set(this.panX * 0.55, camY + Math.sin(t * 0.9) * 0.025, camZ);
    this.camera.lookAt(this.panX, 1.92, 0);

    // Keep foreground workbench subtly centered with camera pan so the 3D lever is always in thumb reach!
    this.benchGroup.position.x = this.panX * 0.55;

    // Smooth physical 3D Overclock Lever animation!
    this.leverAngle += (this.leverTarget - this.leverAngle) * Math.min(1, dt * 16);
    this.leverPivot.rotation.x = this.leverAngle;
    const pullAmt = Math.max(0, (this.leverAngle + 0.46) / 1.04);
    this.leverGripMat.emissive.setHex(this.holdingLever ? 0xff4b6e : 0x6b101a);
    this.leverGripMat.emissiveIntensity = this.holdingLever ? 1.55 : 0.45 + Math.sin(t * 3.5) * 0.15;
    this.leverTipGlow.emissive.setHex(this.holdingLever ? 0x5cf2b0 : 0xffb347);

    // Continuous lever hold pulsing
    if (this.holdingLever) {
      this.holdAccum += dt;
      if (this.holdAccum >= 0.16) {
        this.holdAccum -= 0.16;
        const sp = this.projectToScreen(new THREE.Vector3(this.benchGroup.position.x + 0.45, 2.05, 6.15));
        this.doPulse(sp.x + (Math.random() - 0.5) * 44, sp.y - 22);
      }
    }

    if (eng.didAutoPulseVisual) {
      eng.didAutoPulseVisual = false;
      this.spawnBeltItem();
    }

    // Update 8 Physical 3D Vacuum-Tube LEDs on the 3D Lever Console!
    const comboRatio = Math.min(1, (eng.combo - 1) / Math.max(0.1, eng.getMaxCombo() - 1));
    const litCount = Math.round(comboRatio * 8);
    for (let i = 0; i < this.leverLeds.length; i++) {
      const m = this.leverLeds[i];
      const on = i < litCount || (this.holdingLever && i === 0);
      const col = i >= 6 ? 0xff4b6e : i >= 3 ? 0xffb347 : 0x5cf2b0;
      m.color.setHex(on ? col : 0x202b30);
      m.emissive.setHex(col);
      m.emissiveIntensity = on ? 1.85 : 0.04;
    }

    // Dynamic warm workshop lights reacting to Overclock / Frenzy
    const hotCol = frenzy ? 0xff4b6e : comboRatio > 0.65 ? 0xff9e2c : 0xffb347;
    this.overclockLight.color.setHex(hotCol);
    this.overclockLight.intensity = frenzy ? 8.5 : 3.5 + comboRatio * 4.5 + pullAmt * 2.0;
    this.deskLight.intensity = 5.0 + pullAmt * 2.8;
    for (const bm of this.lampBulbs) {
      bm.emissive.setHex(hotCol);
      bm.emissiveIntensity = 1.9 + comboRatio * 1.2 + Math.sin(t * 14) * 0.08;
    }
    this.breakerLedMat.color.setHex(Math.sin(t * 4) > 0 ? 0x5cf2b0 : 0xffb347);

    // Spin cassette deck reels on workbench!
    this.cassSpool1.rotation.y += dt * 4.2;
    this.cassSpool2.rotation.y += dt * 4.2;

    // Refresh live desk CRT screen ~8 FPS
    this.crtAccum += dt;
    if (this.crtAccum >= 0.12) {
      this.crtAccum = 0;
      this.updateDeskCRT();
    }

    // Belt tier rail glow & scrolling pixel belt + spinning rollers
    const beltTier = eng.hasUpgrade('u_belt_2') ? 2 : eng.hasUpgrade('u_belt_1') ? 1 : 0;
    this.railMat.emissive.setHex(beltTier === 2 ? 0xfacc15 : beltTier === 1 ? 0x5cf2b0 : 0x23424a);
    this.railMat.emissiveIntensity = beltTier === 0 ? 0.35 : 1.15;

    const beltSpeed = (1.35 + beltTier * 0.5) * (1 + (eng.combo - 1) * 0.35) * (frenzy ? 1.75 : 1);
    this.tex.belt.offset.x -= beltSpeed * 0.38 * dt;
    for (const r of this.rollers) r.rotation.z -= beltSpeed * 2.4 * dt;

    // Spawn passive belt items
    const totalOwned = eng.getTotalMachines();
    if (totalOwned > 0) {
      const rate = Math.min(4.8, 0.7 + Math.log2(totalOwned + 1) * 0.8) * (frenzy ? 1.5 : 1);
      this.itemSpawnAccum += rate * dt;
      if (this.itemSpawnAccum >= 1) {
        this.itemSpawnAccum -= 1;
        this.spawnBeltItem();
      }
    }

    // Move 3D items down belt & sloped loading chute into the 3D Cyberpunk Hover-Truck flatbed!
    for (let i = this.beltItems.length - 1; i >= 0; i--) {
      const it = this.beltItems[i];
      if (it.mesh.position.x > 0.55) {
        // Slide smoothly down the angled loading chute into the truck bed!
        it.mesh.position.y = Math.max(0.75, it.mesh.position.y - 1.8 * dt);
      } else if (it.mesh.position.y > 1.16) {
        it.vy -= 9.0 * dt;
        it.mesh.position.y = Math.max(1.16, it.mesh.position.y + it.vy * dt);
      }
      it.mesh.position.x += beltSpeed * 0.92 * dt;
      it.mesh.rotation.y += it.spin * dt;
      if (it.mesh.position.x >= 1.05) {
        this.scene.remove(it.mesh);
        it.mesh.material.dispose();
        this.beltItems.splice(i, 1);

        this.shipLight.intensity = 9.0;
        this.spawn3DSparks(new THREE.Vector3(1.10, 0.85, 0.35), it.crit ? 0xfacc15 : 0x5cf2b0, it.crit ? 7 : 3);

        if (this.truckState === 'docked') {
          this.shipCrateCount = Math.min(4, this.shipCrateCount + 1);
          for (let c = 0; c < this.truckCrates.length; c++) {
            this.truckCrates[c].visible = c < this.shipCrateCount;
          }
          // Subtle suspension bounce as each crate drops onto the Hover-Truck bed!
          this.hoverTruck.position.y = 0.16;
          if (this.shipCrateCount >= 4) {
            this.truckState = 'departing';
            this.truckTimer = 0;
            const tp = this.projectToScreen(new THREE.Vector3(1.65, 1.85, 0.35));
            this.spawnPopup(tp.x, tp.y, 'SHIPPED! ₡', '#5cf2b0');
          }
        }
      }
    }

    // Animate Loading Dock Beacon & 3D Cyberpunk Hover-Truck (Egg, Inc. style freight dispatch!)
    this.shipLight.intensity = Math.max(4.4, this.shipLight.intensity - dt * 10);
    this.shipBeacon.rotation.y += dt * 6;
    const thrustPulse = 0.85 + Math.sin(t * 24) * 0.2;
    for (const th of this.truckThrusters) {
      th.scale.y = this.truckState === 'departing' ? 2.4 * thrustPulse : thrustPulse;
    }

    if (this.truckState === 'docked') {
      // Gentle hover bobbing while loading crates
      const targetY = 0.24 + Math.sin(t * 4.2) * 0.03;
      this.hoverTruck.position.y += (targetY - this.hoverTruck.position.y) * Math.min(1, dt * 10);
      this.hoverTruck.position.x += (0.15 - this.hoverTruck.position.x) * Math.min(1, dt * 8);
      this.hoverTruck.rotation.z *= 0.9;
    } else if (this.truckState === 'departing') {
      this.truckTimer += dt;
      // Lift up & rocket smoothly right/up out of the loading bay!
      const accel = Math.pow(this.truckTimer * 1.9, 2.0);
      this.hoverTruck.position.x = 0.15 + accel * 2.2;
      this.hoverTruck.position.y = 0.24 + Math.min(2.8, this.truckTimer * 0.8 + accel * 0.45);
      this.hoverTruck.rotation.z = 0.14 * Math.min(1, this.truckTimer * 2.5);
      if (this.hoverTruck.position.x > 6.5) {
        this.truckState = 'arriving';
        this.shipCrateCount = 0;
        for (const cr of this.truckCrates) cr.visible = false;
        this.hoverTruck.position.set(5.2, 1.3, 0);
        this.hoverTruck.rotation.z = -0.10;
      }
    } else if (this.truckState === 'arriving') {
      // Fresh empty Hover-Truck smoothly glides back into the Loading Dock!
      this.hoverTruck.position.x += (0.15 - this.hoverTruck.position.x) * Math.min(1, dt * 3.8);
      this.hoverTruck.position.y += (0.24 - this.hoverTruck.position.y) * Math.min(1, dt * 3.8);
      this.hoverTruck.rotation.z *= 0.9;
      if (Math.abs(this.hoverTruck.position.x - 0.15) < 0.06) {
        this.hoverTruck.position.set(0.15, 0.24, 0);
        this.hoverTruck.rotation.z = 0;
        this.truckState = 'docked';
      }
    }

    // Animate 3D Machines (spring build-in, tap bounce, Lv.25 gold trim)
    for (const bay of this.bays) {
      let count = eng.machines[bay.spec.id] || 0;
      if (bay.spec.altIds) {
        for (const aid of bay.spec.altIds) count += (eng.machines[aid] || 0);
      }
      const targetS = count > 0 ? 1 : 0.001;
      bay.builtScale += (targetS - bay.builtScale) * Math.min(1, dt * 8);

      let bounce = 1;
      if (bay.bounceTimer > 0) {
        bay.bounceTimer = Math.max(0, bay.bounceTimer - dt);
        bounce = 1 + Math.sin((bay.bounceTimer / 0.28) * Math.PI) * 0.16;
      }
      const s = Math.max(0.001, bay.builtScale) * bounce;
      bay.bodyGroup.scale.set(s, s, s);
      bay.bodyGroup.visible = bay.builtScale > 0.02;

      if (count > 0) {
        bay.roofTrim.material = count >= 25 ? bay.goldMat : bay.trimMat;
        const spd = 1 + (eng.combo - 1) * 0.45;
        if (bay.spec.kind === 'welder') {
          bay.animPart.rotation.x = 0.28 + Math.sin(t * 5.2 * spd) * 0.32;
        } else if (bay.spec.kind === 'laser') {
          bay.animPart.position.x = Math.sin(t * 4.5 * spd) * 0.20;
        } else if (bay.spec.kind === 'spinner') {
          bay.animPart.rotation.z += dt * 4.5 * spd;
        } else if (bay.spec.kind === 'press') {
          bay.animPart.position.y = 1.24 + Math.abs(Math.sin(t * 4.2 * spd)) * 0.24;
        } else if (bay.spec.kind === 'vat') {
          bay.animPart.scale.y = 0.94 + Math.sin(t * 3.5) * 0.08;
        } else {
          bay.animPart.rotation.y += dt * 2.6 * spd;
          bay.animPart.rotation.x += dt * 1.4 * spd;
          bay.animPart2.rotation.z -= dt * 3.2 * spd;
        }
      }
    }

    // Upgrade Visuals (Loader Arms & Patrolling Sky-Drones)
    const hasArms = eng.hasUpgrade('u_arms');
    this.loaderArms.visible = hasArms;
    if (hasArms) {
      this.loaderArmNodes.forEach((p, i) => {
        p.rotation.z = Math.sin(t * 2.5 + i * 1.8) * 0.34;
      });
    }
    const hasDrones = eng.hasUpgrade('u_sky_drones') || (eng.machines.drone_foundry || 0) > 0;
    this.bayDrones.forEach((bd, i) => {
      bd.group.visible = hasDrones;
      if (hasDrones) {
        bd.group.position.x += bd.dir * bd.spd * dt;
        bd.group.position.y = 3.25 + i * 0.35 + Math.sin(t * 5 + i) * 0.08;
        if (bd.group.position.x > 2.3) bd.dir = -1;
        if (bd.group.position.x < -2.3) bd.dir = 1;
      }
    });

    // Animate Sky-Shuttles & Rain outside blast window
    for (const car of this.skyCars) {
      car.mesh.position.x += car.dir * car.speed * dt;
      if (car.mesh.position.x > 8) car.mesh.position.x = -8;
      if (car.mesh.position.x < -8) car.mesh.position.x = 8;
    }
    const rp = this.rainPoints.geometry.attributes.position.array;
    for (let i = 0; i < rp.length; i += 3) {
      rp[i + 1] -= dt * 5.8;
      rp[i] -= dt * 0.45;
      if (rp[i + 1] < 2.2) {
        rp[i + 1] = 6.2;
        rp[i] = (Math.random() - 0.5) * 13;
      }
    }
    this.rainPoints.geometry.attributes.position.needsUpdate = true;

    // Golden Glitch Drone outside/inside upper workshop
    if (eng.goldenDrone) {
      const gd = eng.goldenDrone;
      this.goldenGroup.visible = true;
      this.goldenGroup.position.set(
        -2.5 + gd.x * 5.0,
        3.15 + Math.sin(t * 5.5) * 0.25,
        -0.5
      );
      this.goldenGroup.rotation.y = Math.sin(t * 2.5) * 0.3;
    } else {
      this.goldenGroup.visible = false;
    }

    // Laser beam decay
    if (this.laserLife > 0 && this.laserMesh) {
      this.laserLife -= dt;
      if (this.laserLife <= 0) {
        this.scene.remove(this.laserMesh);
        this.laserMesh.geometry.dispose();
        this.laserMesh.material.dispose();
        this.laserMesh = null;
      }
    }

    // 3D Spark particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy -= 9.5 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      const sc = Math.max(0.01, sp.life * 2.2);
      sp.mesh.scale.set(sc, sc, sc);
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        this.sparks.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.renderOverlay(dt);
  }

  renderOverlay(dt) {
    const ctx = this.octx;
    const w = this.overlay.width;
    const h = this.overlay.height;
    ctx.clearRect(0, 0, w, h);

    const eng = this.engine;

    // 1. Crisp Diegetic 3D Floating Machine Tags (shows Lv + quick-buy price right above owned/next machines!)
    ctx.textAlign = 'center';
    for (const bay of this.bays) {
      const count = eng.machines[bay.spec.id] || 0;
      const cost = eng.getBulkCost(bay.spec.id, 1);
      const canAfford = eng.credits >= cost;
      const isVisibleTag = count > 0 || canAfford || bay.spec.id === 'scrap_bot';
      if (!isVisibleTag) continue;

      const worldPos = bay.group.position.clone().add(new THREE.Vector3(0, count > 0 ? 1.85 : 0.75, 0));
      const p = this.projectToScreen(worldPos);
      if (p.x < 24 || p.x > w - 24 || p.y < 60 || p.y > h - 140) continue;

      const label = count > 0 ? `Lv.${count}` : bay.spec.label;
      const sub = canAfford ? `+1 ₡${fmt(cost)}` : `₡${fmt(cost)}`;

      ctx.fillStyle = canAfford ? 'rgba(13, 36, 29, 0.88)' : 'rgba(18, 25, 30, 0.74)';
      ctx.strokeStyle = canAfford ? '#5cf2b0' : 'rgba(143, 163, 173, 0.4)';
      ctx.lineWidth = canAfford ? 1.5 : 1;
      const bw = 64, bh = 24;
      ctx.fillRect(p.x - bw / 2, p.y - bh / 2, bw, bh);
      ctx.strokeRect(p.x - bw / 2, p.y - bh / 2, bw, bh);

      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = count > 0 ? '#e6f1f5' : '#ffb347';
      ctx.fillText(label, p.x, p.y - 1);
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = canAfford ? '#5cf2b0' : '#8fa3ad';
      ctx.fillText(sub, p.x, p.y + 9);
    }

    // 2. Crisp Diegetic Floating Prompt right by the BIG PROMINENT 3D Overclock Lever!
    const leverPos = this.projectToScreen(new THREE.Vector3(this.benchGroup.position.x + 0.28, 2.38, 6.18));
    if (leverPos.y > 100 && leverPos.y < h - 70) {
      const pulse = 0.5 + 0.5 * Math.sin(this.clock * 6);
      const isTutStep0 = eng.tutorialStep === 0;
      const comboTxt = `${eng.combo.toFixed(1)}×`;
      const mainTxt = this.holdingLever
        ? `⚡ OVERCLOCK ${comboTxt}!`
        : (isTutStep0 ? '▼ GRAB & HOLD 3D LEVER ▼' : `▼ HOLD LEVER (${comboTxt})`);

      ctx.font = 'bold 11px monospace';
      const tw = Math.max(134, ctx.measureText(mainTxt).width + 18);
      const bx = Math.min(w - tw / 2 - 8, Math.max(tw / 2 + 8, leverPos.x));
      const by = leverPos.y - (this.holdingLever ? 12 : 22 + pulse * 4);

      ctx.fillStyle = this.holdingLever ? 'rgba(110, 18, 32, 0.94)' : 'rgba(20, 27, 32, 0.90)';
      ctx.strokeStyle = this.holdingLever ? '#ff5b6e' : (isTutStep0 ? '#facc15' : '#ffb347');
      ctx.lineWidth = isTutStep0 ? 2.4 : 1.8;
      ctx.fillRect(bx - tw / 2, by - 12, tw, 24);
      ctx.strokeRect(bx - tw / 2, by - 12, tw, 24);

      ctx.fillStyle = this.holdingLever ? '#ffdf8e' : (isTutStep0 ? '#facc15' : '#ffe6b3');
      ctx.fillText(mainTxt, bx, by + 4);
    }

    // 3. Golden Glitch Drone targeting reticle in 3D sky!
    if (eng.goldenDrone && this.goldenGroup.visible) {
      const p = this.projectToScreen(this.goldenGroup.position);
      const pulse = 18 + Math.sin(this.clock * 12) * 3;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0f161b';
      ctx.fillRect(p.x - 40, p.y - pulse - 18, 80, 14);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('TAP DRONE!', p.x, p.y - pulse - 8);
    }

    // 4. Floating +₡ credit popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= dt * 44;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.4);
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = '#090e12';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
  }
}

window.DioramaRenderer = DioramaRenderer;
