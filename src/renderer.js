// ============================================================================
// NEONFORGE — World renderer
//
// Draws the tower at real pixel-art resolution, then scales it up by a whole
// number of device pixels. Reads the engine; never changes it, except for the
// three things a player can touch in the world: trucks, couriers and floors.
// ============================================================================
import * as THREE from '../vendor/three.module.min.js';
import {
  TOWER, drawText, textWidth, makeUniforms, makeWorldMaterial, makeStreetMaterial, makeSky, makeGlowMaterial,
  makeShieldMaterial, makeRain, makeBlurMaterial, makeCompositeMaterial, Kit
} from './pixelkit.js';
import {
  SLAB, SLOTS, UNIT_LEVELS, MACHINE_MODELS, ITEM_MODELS, ROOM, ENEMY_MODELS, kitGeo, buildFloor, buildDock, buildShaft,
  buildRoof, buildSign, buildSentryBase, buildGun, buildHalo, barrelLayout, gunSpots, gunScale, ammoColor, buildCourier, buildTruck, buildPedestrian, buildWorker
} from './models.js';
import { PLACES, paintPlace, buildStreet, makeAir } from './places.js';

const { W, D, H, GH } = TOWER;
const K = 18;                                   // art pixels per world unit
const PITCH = 13 * Math.PI / 180, CP = Math.cos(PITCH), SP = Math.sin(PITCH);
const V_MIN = -1.75;                            // lowest thing worth seeing: the far kerb
const DOCK_X = [-3.2, 0, 3.2];
const DOME = { x: 5.7, y: 3.9 };
const GUNS = 7, LOCKDOWN = 4, REBUILD = 1.3;
const LIFT_X = W / 2 + 0.72;
const v2 = (y, z) => y * CP - z * SP;           // world height on screen, in units
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - Math.pow(1 - t, 3);

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color();

// Thin wrapper: refill an InstancedMesh from scratch every frame
const CEIL_Y = H - SLAB;

class Batch {
  constructor(geo, mat, max, coloured = false) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.max = max; this.n = 0;
    if (coloured) { for (let i = 0; i < max; i++) this.mesh.setColorAt(i, tmpC.set('#fff')); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  }
  begin() { this.n = 0; }
  add(x, y, z, { s = 1, sx = s, sy = s, sz = s, rx = 0, ry = 0, rz = 0, color = null, gain = 1 } = {}) {
    if (this.n >= this.max) return;
    tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz)), tmpS.set(sx, sy, sz));
    this.mesh.setMatrixAt(this.n, tmpM);
    if (color !== null) { tmpC.set(color).multiplyScalar(gain); this.mesh.setColorAt(this.n, tmpC); }
    this.n++;
  }
  end() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export class TowerRenderer {
  constructor(canvas, overlay, engine, hooks = {}) {
    this.canvas = canvas; this.overlay = overlay; this.octx = overlay.getContext('2d');
    this.engine = engine; this.hooks = hooks;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;   // the composite pass does its own grading
    this.gl.setPixelRatio(1);
    this.gl.autoClear = false;
    this.gl.info.autoReset = false;

    this.scene = new THREE.Scene();
    this.world = new THREE.Group(); this.scene.add(this.world);
    this.cam = new THREE.OrthographicCamera(-5, 5, 5, -5, 1, 101);
    this.U = makeUniforms();
    this.mat = makeWorldMaterial(this.U);
    this.t = 0; this.shake = 0; this.hurt = 0; this.flash = 0; this.surge = 0; this.beltT = 0; this.hitGlow = 0;
    this.insets = { top: 0, bottom: 0, left: 0, right: 0 };
    this.insetNow = null;
    this.scroll = 0; this.scrollTarget = null; this.velocity = 0; this.follow = true; this.held = false;
    this.floors = new Map(); this.floorOrder = [];
    this.floats = []; this.parts = []; this.shots = []; this.lights = [];
    this.textCache = new Map();
    this.enemyPos = new Map();

    this.buildWorld();
    this.buildPost();
    this.syncFloors(true);
    this.applyDistrict(true);
    this.bindInput();
    this.resize();
    this.scroll = this.maxScroll();
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
  }

  // ==== Scene ================================================================
  buildWorld() {
    const add = (geo, parent = this.world, mat = this.mat) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
    this.sky = makeSky(); this.scene.add(this.sky.mesh);

    const sg = new THREE.PlaneGeometry(80, 18); sg.rotateX(-Math.PI / 2); sg.translate(0, 0, 7.1);
    this.streetU = Object.assign({ uRefl: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uReflOn: { value: 1 }, uGround: { value: 0 }, uWet: { value: 1 } }, this.U);
    this.street = new THREE.Mesh(sg, makeStreetMaterial(this.streetU)); this.street.frustumCulled = false;
    this.scene.add(this.street);
    this.streetSet = add(new THREE.BufferGeometry()); this.streetSet.frustumCulled = false;
    this.dock = add(kitGeo(buildDock));
    add(kitGeo(buildShaft, GH)).position.y = SLAB;

    this.roof = new THREE.Group(); this.world.add(this.roof);
    add(kitGeo(buildRoof, 'NEONFORGE'), this.roof);
    this.sign = add(kitGeo(buildSign, 'NEONFORGE'), this.roof);
    this.turretBase = add(new THREE.BufferGeometry(), this.roof);
    this.gunSet = new Batch(new THREE.BufferGeometry(), this.mat, GUNS); this.roof.add(this.gunSet.mesh);
    this.halo = add(kitGeo(buildHalo), this.roof); this.halo.visible = false;
    this.guns = Array.from({ length: GUNS }, () => ({ aim: 0, recoil: 0, pop: 1, barrel: 0 })); this.turn = 0; this.dome = 1;
    this.setSentry(this.engine.getSentryLook());
    this.cables = add(kitGeo(k => { for (const x of [-3.5, 3.5]) k.box(x, 0, 0, 0.06, 14, 0.06, '#8794c4'); }), this.world); this.cables.visible = false;

    const B = (fn, max, coloured, ...a) => { const b = new Batch(kitGeo(fn, ...a), this.mat, max, coloured); this.world.add(b.mesh); return b; };
    this.workers = B(buildWorker, 1);
    this.enemies = {}; for (const id in ENEMY_MODELS) this.enemies[id] = B(ENEMY_MODELS[id], id === 'boss' ? 3 : 16, true);
    this.courier = B(buildCourier, 1);
    this.peds = B(buildPedestrian, 7, true);
    this.trucks = ['#5a6ea8', '#4f8a84', '#8a6a9c'].map(c => B(buildTruck, 1, false, c));
    this.traffic = B(k => k.box(0, 0.3, 0, 1.7, 0.4, 0.8, '#ffffff').box(-0.1, 0.7, 0, 0.9, 0.3, 0.7, '#8fd8ff', { e: 0.35 }).box(0.86, 0.42, 0, 0.04, 0.12, 0.7, '#fff3c0', { e: 2.4 }).box(-0.86, 0.42, 0, 0.04, 0.12, 0.7, '#ff3b5c', { e: 2 }).box(0, 0.2, 0, 1.4, 0.08, 0.6, '#5de0ff', { e: 1.2 }), 3, true);
    this.bits = B(k => k.box(0, -0.5, 0, 1, 1, 1, '#ffffff', { e: 1 }), 360, true);
    this.cars = B(k => k.box(0, 0, 0, 0.72, 0.08, 0.72, '#c3cbe8'), 24);
    this.liftItems = {}; this.dockItems = {};

    this.shield = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), makeShieldMaterial());
    this.shield.scale.set(DOME.x, DOME.y, 3.2); this.scene.add(this.shield);
    const glowGeo = new THREE.PlaneGeometry(2, 2);
    this.glow = new Batch(glowGeo, makeGlowMaterial(), 90, true); this.scene.add(this.glow.mesh);
    this.rain = makeRain(420, 34, 34); this.scene.add(this.rain);
    this.air = makeAir(260, 34, 34); this.scene.add(this.air);

    this.truckState = DOCK_X.map((x, i) => ({ phase: 'load', t: 6 + i * 4, x, z: 3.95 }));
    this.pedState = Array.from({ length: 7 }, (_, i) => ({ x: -12 + i * 4.1, v: (i % 2 ? 1 : -1) * (0.5 + (i * 37 % 10) / 22), z: 2.2 + (i % 3) * 0.22, c: ['#ff4f8a', '#35e8d0', '#ffc04a', '#8a7cff'][i % 4] }));
    this.trafficState = Array.from({ length: 3 }, (_, i) => ({ x: -30 + i * 23, v: 6 + i * 1.7, c: ['#6a5a9c', '#a84a5e', '#3f7a8a'][i] }));
    this.dockQueue = [];
  }

  makeFloor(machine, idx) {
    const id = machine.id, model = MACHINE_MODELS[id];
    const g = new THREE.Group(); this.world.add(g);
    const shell = new THREE.Mesh(kitGeo((k) => { buildFloor(k, id, machine.color, idx); buildShaft(k, H); }), this.mat); g.add(shell);
    const stat = new THREE.InstancedMesh(kitGeo(k => model.stat(k, machine.color)), this.mat, SLOTS.length);
    const move = new THREE.InstancedMesh(kitGeo(k => model.move(k, machine.color)), this.mat, SLOTS.length);
    const items = new THREE.InstancedMesh(kitGeo(k => ITEM_MODELS[id](k, machine.color)), this.mat, 40);
    const crew = new Batch(kitGeo(buildWorker, id), this.mat, 4); g.add(crew.mesh);
    for (const m of [stat, move, items]) { m.frustumCulled = false; g.add(m); }
    return { id, machine, idx, g, stat, move, items, crew, units: 0, y: 0, drop: 0, landed: true, born: this.t, pop: SLOTS.map(() => 1), press: 0, gone: false };
  }

  // Keep the building in step with what the player owns
  syncFloors(instant = false) {
    const owned = MACHINES.filter(m => (this.engine.machines[m.id] || 0) > 0);
    for (const m of owned) {
      if (this.floors.has(m.id)) continue;
      const f = this.makeFloor(m, MACHINES.indexOf(m));
      f.units = this.unitCount(m.id);
      if (!instant) { f.drop = 7; f.landed = false; this.follow = true; }
      this.floors.set(m.id, f);
    }
    for (const [id, f] of this.floors) {
      if (owned.some(m => m.id === id)) continue;
      this.burst(0, f.y + 1.2, 1.5, 26, f.machine.color, 6); this.dropFloor(id, f);
    }
    this.floorOrder = owned.map(m => this.floors.get(m.id));
    this.floorOrder.forEach((f, slot) => { f.slot = slot; f.ty = GH + slot * H; if (instant || f.y === 0) f.y = f.ty; });
    this.roofTarget = GH + this.floorOrder.length * H;
    if (instant || this.roofY === undefined) this.roofY = this.roofTarget;
  }
  dropFloor(id, f) {
    f.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    this.world.remove(f.g); this.floors.delete(id);
  }
  unitCount(id) { const n = this.engine.machines[id] || 0; return UNIT_LEVELS.filter(l => n >= l).length; }

  applyDistrict(instant) {
    const d = this.palKey = this.engine.district % PLACES.length;
    this.palTarget = PLACES[d].pal.map(c => new THREE.Color(c));
    if (instant || !this.pal) { this.pal = this.palTarget.map(c => c.clone()); this.sink = 0; if (this.place !== d) this.setPlace(d); }
  }
  // Swap the skyline, sky, weather and street for another district's
  setPlace(d) {
    const p = PLACES[d], s = this.sky.u, tex = paintPlace(d), old = this.streetSet.geometry; this.place = d;
    [s.uA, s.uB, s.uC].forEach((u, i) => { if (u.value) u.value.dispose(); u.value = tex[i]; });
    s.uKind.value = d; s.uFog.value = p.fog; s.uBeams.value = p.beams;
    this.streetSet.geometry = kitGeo(buildStreet, d); old.dispose(); this.streetU.uGround.value = p.ground; this.streetU.uWet.value = p.rain;
    this.rain.material.uniforms.uAmt.value = p.rain; this.rain.visible = p.rain > 0; this.air.material.uniforms.uKind.value = p.air; this.air.visible = p.air > 0;
    SFX.setPlace(d, p.rain);
  }
  // Travelling: the old city and its moon sink out of sight, the new ones rise
  stepPlace(dt) {
    const to = this.cine && this.cine.phase === 'dark' ? this.place : this.engine.district % PLACES.length;
    if (to !== this.place) { this.sink = Math.min(1, (this.sink || 0) + dt * 1.9); if (this.sink >= 1 && !this.ghost) this.setPlace(to); }
    else if (this.sink > 0) this.sink = Math.max(0, this.sink - dt * 0.75);
    const k = this.sink || 0; this.sky.u.uSink.value = this.place === to ? k * k * k : k * k;
  }

  // ==== Post-processing ======================================================
  buildPost() {
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.fsMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fsMesh.frustumCulled = false;
    this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsMesh);
    this.blur = makeBlurMaterial(); this.comp = makeCompositeMaterial();
  }
  resize() {
    const cw = Math.max(1, this.canvas.parentElement.clientWidth), ch = Math.max(1, this.canvas.parentElement.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    // How many world units should span the free part of the screen
    const freeW = cw - this.insets.left - this.insets.right;
    const wide = freeW / ch;
    const units = wide < 0.62 ? 12.9 : wide < 1 ? 17.5 : 21;
    let css = freeW / (units * K);
    if (ch / (css * K) < 13) css = ch / (13 * K);            // short landscape phones: fit the height instead
    const S = Math.max(Math.ceil(1.25 * dpr), Math.round(css * dpr));            // device pixels per art pixel, always whole
    this.px = S / dpr;
    this.aw = Math.ceil(cw / this.px); this.ah = Math.ceil(ch / this.px);
    for (const c of [this.canvas, this.overlay]) { c.style.width = this.aw * this.px + 'px'; c.style.height = this.ah * this.px + 'px'; }
    this.gl.setSize(this.aw, this.ah, false);
    this.overlay.width = this.aw; this.overlay.height = this.ah;
    for (const r of [this.rt, this.refl, this.b1a, this.b1b, this.b2a, this.b2b]) if (r) { if (r.depthTexture) r.depthTexture.dispose(); r.dispose(); }
    const T = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
    this.rt = T(this.aw, this.ah, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rt.depthTexture = new THREE.DepthTexture(this.aw, this.ah, THREE.UnsignedIntType);
    this.refl = T(this.aw, this.ah, { depthBuffer: true });
    const w2 = this.aw >> 1, h2 = this.ah >> 1, w4 = this.aw >> 3, h4 = this.ah >> 3;
    this.b1a = T(w2, h2); this.b1b = T(w2, h2); this.b2a = T(w4, h4); this.b2b = T(w4, h4);
    this.streetU.uRefl.value = this.refl.texture; this.streetU.uRes.value.set(this.aw, this.ah);
    this.sky.u.uRes.value.set(this.aw, this.ah); this.sky.u.uMoon.value.z = clamp(Math.round(this.aw * 0.13), 26, 52);
    const c = this.comp.uniforms; c.uRes.value.set(this.aw, this.ah); c.uRange.value = 100;
    c.uS.value = this.rt.texture; c.uZ.value = this.rt.depthTexture; c.uB1.value = this.b1a.texture; c.uB2.value = this.b2a.texture;
    const hw = this.aw / K / 2, hh = this.ah / K / 2;
    Object.assign(this.cam, { left: -hw, right: hw, top: hh, bottom: -hh }); this.cam.updateProjectionMatrix();
  }
  pass(mat, target) { this.fsMesh.material = mat; this.gl.setRenderTarget(target); this.gl.render(this.fsScene, this.fsCam); }

  // ==== Camera + input =======================================================
  setInsets(i) {
    const changed = i.left !== this.insets.left || i.right !== this.insets.right;
    this.insets = { ...i };
    if (!this.insetNow) this.insetNow = { ...i };
    if (changed) { this.insetNow.left = i.left; this.insetNow.right = i.right; this.resize(); }
  }
  visibleUnits() { const i = this.insetNow || this.insets; return Math.max(5, (this.ah * this.px - i.top - i.bottom) / this.px / K); }
  // Open sky kept above the dome, so raids are always fought on screen
  skyRoom() { return clamp((this.visibleUnits() - 9) * 0.5, 1.2, 4.4); }
  maxScroll() { return Math.max(0, v2(this.roofY + DOME.y + this.skyRoom(), 0) - V_MIN - this.visibleUnits()); }
  focusTop() { this.scrollTarget = this.maxScroll(); this.follow = true; }
  focusStreet() { this.scrollTarget = 0; this.follow = false; }
  focusFloor(id) {
    const f = this.floors.get(id); if (!f) return this.focusTop();
    this.follow = false;
    this.scrollTarget = clamp(v2(f.ty + 1, 0) - V_MIN - this.visibleUnits() / 2, 0, this.maxScroll());
  }
  bindInput() {
    const el = this.canvas.parentElement;
    let id = null, startY = 0, lastY = 0, moved = 0, lastT = 0, sx = 0;
    el.addEventListener('pointerdown', e => {
      if (id !== null || (e.target !== this.canvas && e.target !== this.overlay && e.target !== el)) return;
      id = e.pointerId; startY = lastY = e.clientY; sx = e.clientX; moved = 0; lastT = performance.now(); this.velocity = 0; this.scrollTarget = null;
      try { el.setPointerCapture(id); } catch (_) {}
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dy = e.clientY - lastY, now = performance.now();
      moved = Math.max(moved, Math.abs(e.clientY - startY) + Math.abs(e.clientX - sx));
      if (moved > 7) {
        const du = dy / this.px / K;
        this.scroll = clamp(this.scroll + du, 0, this.maxScroll());
        this.velocity = lerp(this.velocity, du / Math.max(0.004, (now - lastT) / 1000), 0.4);
        this.held = true; this.follow = false;   // the finger is in charge until it lifts
      }
      lastY = e.clientY; lastT = now;
    });
    const up = e => {
      if (e.pointerId !== id) return; id = null;
      if (performance.now() - lastT > 90) this.velocity = 0;
      if (this.held) { this.held = false; this.follow = this.scroll > this.maxScroll() - 0.6; }
      if (moved <= 7 && e.type === 'pointerup') { this.velocity = 0; this.tap(e.clientX, e.clientY); }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); this.scrollTarget = null; this.scroll = clamp(this.scroll - e.deltaY / this.px / K, 0, this.maxScroll()); this.follow = this.scroll > this.maxScroll() - 0.6; }, { passive: false });
  }
  // World point -> art pixel, origin top left
  project(x, y, z) { return { x: this.aw / 2 + this.offX + x * K, y: this.ah / 2 - (v2(y, z) - this.camV) * K }; }
  tap(cx, cy) {
    const r = this.canvas.getBoundingClientRect(), x = (cx - r.left) / this.px, y = (cy - r.top) / this.px;
    if (this.courierAt) {
      const p = this.project(...this.courierAt);
      if (Math.hypot(p.x - x, p.y - y) < 22) {
        const at = this.courierAt, res = this.engine.hitGoldenDrone();
        if (res) { this.burst(at[0], at[1], at[2], 34, '#ffd24a', 7); this.float(res.shortLabel, at[0], at[1], at[2], '#ffe08a', 1); if (this.hooks.haptic) this.hooks.haptic(20); }
        return;
      }
    }
    for (const f of this.floorOrder) {
      const p0 = this.project(-W / 2 - 0.2, f.y - SLAB, D / 2), p1 = this.project(W / 2 + 1.2, f.y + H - SLAB, D / 2);
      if (x > p0.x && x < p1.x && y < p0.y && y > p1.y) { f.press = 1; if (this.hooks.onFloor) this.hooks.onFloor(f.id); return; }
    }
    for (let i = 0; i < 3; i++) {
      const s = this.truckState[i], p = this.project(s.x, 0.7, s.z);
      if (s.phase === 'load' && Math.abs(p.x - x) < 24 && Math.abs(p.y - y) < 18) { s.t = Math.min(s.t, 0.01); return; }
    }
    const rp = this.project(0, this.roofY + 1.2, 0);
    if (Math.abs(rp.x - x) < 5.5 * K && Math.abs(rp.y - y) < 2.4 * K && this.hooks.onSentry) this.hooks.onSentry();
  }

  // ==== Effects ==============================================================
  burst(x, y, z, n, color, speed = 5, grav = 9) {
    for (let i = 0; i < n && this.parts.length < 200; i++) {
      const a = Math.random() * 6.28, v = speed * (0.3 + Math.random() * 0.8);
      this.parts.push({ x, y, z: z + Math.random() * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, g: grav, life: 0.45 + Math.random() * 0.5, age: 0, s: 0.07 + Math.random() * 0.12, c: Math.random() < 0.3 ? '#fff3c8' : color });
    }
  }
  light(x, y, z, r, color, gain, life) { this.lights.push({ x, y, z, r, color, gain, life, age: 0 }); if (this.lights.length > 6) this.lights.shift(); }
  float(text, x, y, z, color = '#ffe6b0', scale = 1) { if (this.floats.length > 14) this.floats.shift(); this.floats.push({ text, x, y, z, color, scale, age: 0 }); }
  buildingPop(id) { const f = this.floors.get(id); if (f) f.press = 1; }

  consumeFx() {
    for (const e of this.engine.fx.splice(0)) {
      if (this.cine && e.t !== 'breach') continue;   // the stage belongs to the reboot
      if (e.t === 'pulse') {
        const f = this.floorOrder[Math.floor(Math.random() * this.floorOrder.length)];
        if (f) {
          this.float('+' + fmt(e.amount), -3 + Math.random() * 6, f.y + 1.9, 1.8, e.crit ? '#ff6f9a' : '#ffe6b0', e.crit ? 2 : 1);
          if (e.crit) this.burst(0, f.y + 1.2, 1.6, 10, '#ff6f9a', 5);
        }
      } else if (e.t === 'shot') this.fireShot(e);
      else if (e.t === 'kill') {
        const p = this.enemyPos.get(e.id);
        if (p) {
          const big = e.type === 'boss';
          this.burst(p.x, p.y, 0.6, big ? 60 : 12, big ? '#ffb45a' : '#ff6a5a', big ? 9 : 5);
          this.light(p.x, p.y, 1, big ? 9 : 4, '#ff8a4a', big ? 5 : 2.4, big ? 0.7 : 0.3);
          this.shots.push({ boom: true, x: p.x, y: p.y, age: 0, life: big ? 0.5 : 0.22, r: big ? 3 : 1.1 });
          this.float('+' + fmt(e.pay), p.x, p.y, 1, '#9dffd2', big ? 2 : 1);
          this.enemyPos.delete(e.id);
        }
        SFX.play('kill');
      } else if (e.t === 'milestone') {
        const f = this.floors.get(e.machine);
        if (f) { this.float('×2 OUTPUT', 0, f.y + 1.6, 2, '#ffd24a', 2); this.burst(0, f.y + 1.2, 1.6, 30, f.machine.color, 7); this.light(0, f.y + 1.3, 2, 6, f.machine.color, 3, 0.7); f.press = 1.6; }
      } else if (e.t === 'breach') this.shatter();
      else if (e.t === 'push') { this.float('PUSHING ON', 0, this.roofY + 2.6, 2, '#ffd24a', 2); this.light(0, this.roofY + 1.5, 2, 8, '#ffd24a', 2.4, 0.6); }
      else if (e.t === 'overheat') { this.hurt = 0.5; }
      else if (e.t === 'reboot') { this.flash = 1.4; this.applyDistrict(false); }
      else if (e.t === 'upgrade') { this.flash = Math.max(this.flash, 0.25); for (const f of this.floorOrder) f.press = 1; }
    }
    if (this.engine.shakeRequest > 0) { this.shake = Math.max(this.shake, this.engine.shakeRequest); this.engine.shakeRequest = 0; }
  }
  fireShot(e) {
    const p = this.enemyPos.get(e.id); if (!p) return;
    // The guns take turns, so every one of them is seen to work
    const t = this.look.tiers, { xs, len } = barrelLayout(t), spots = gunSpots(t), i = this.turn = (this.turn + 1) % spots.length, G = this.guns[i], k = gunScale(t), ox = spots[i][0], oy = this.roofY + spots[i][1];
    G.aim = lerp(G.aim, Math.atan2(ox - p.x, p.y - oy), 0.85); G.recoil = 1;
    const a = Math.atan2(p.y - oy, p.x - ox), side = -xs[G.barrel = (G.barrel + 1) % xs.length] * k, far = (0.42 + len) * k;
    const mx = ox + Math.cos(a) * far - Math.sin(a) * side, my = oy + Math.sin(a) * far + Math.cos(a) * side, col = e.crit ? '#ff5a9a' : ammoColor(t);
    this.shots.push({ x: mx, y: my, tx: p.x, ty: p.y, age: 0, life: [0.13, 0.13, 0.17, 0.2][t.ammo], crit: e.crit, ammo: t.ammo, w: 0.09 + t.calibre * 0.012 + (e.crit ? 0.05 : 0), col });
    this.light(mx, my, 1.2, 3.2, col, 1.7 - t.ammo * 0.3, 0.12);
    this.burst(p.x, p.y, 0.7, (e.crit ? 6 : 2) + t.ammo, e.crit ? '#ff8ab8' : col, 4 + t.ammo);
    SFX.play(['shot', 'shot_heavy', 'shot_plasma', 'shot_rail'][t.ammo]);
  }
  drawShot(s, u) {
    const a = Math.atan2(s.ty - s.y, s.tx - s.x), x = lerp(s.x, s.tx, u), y = lerp(s.y, s.ty, u), k = s.crit ? 1.4 : 1;
    this.glow.add(s.x, s.y, 1.2, { s: (s.ammo > 1 ? 0.6 : 0.9 + s.w) * (1 - u) + 0.1, color: s.col, gain: s.ammo > 1 ? 0.6 : 1.1 });
    if (s.ammo === 3) { // a rail: the whole line lights up at once, then thins out
      const d = Math.hypot(s.tx - s.x, s.ty - s.y), cx = (s.x + s.tx) / 2, cy = (s.y + s.ty) / 2, f = 1 - u;
      this.bits.add(cx, cy + s.w * f * 0.9, 0.9, { sx: d, sy: s.w * 1.8 * f, sz: 0.1, rz: a, color: s.col, gain: 1.3 });
      this.bits.add(cx, cy + s.w * f * 0.4, 1.0, { sx: d, sy: s.w * 0.6 * f, sz: 0.1, rz: a, color: '#ffffff', gain: 1.5 });
      this.glow.add(s.tx, s.ty, 1.2, { s: 0.9 * f * k + 0.1, color: s.col, gain: 1 }); return;
    }
    if (s.ammo === 2) { // plasma: a fat slow ball with a wake
      this.glow.add(x, y, 1.2, { s: 0.7 * k, color: s.col, gain: 1.1 });
      this.bits.add(x, y + s.w, 0.95, { s: s.w * 2.1, rz: a, color: '#fff', gain: 2.4 });
      for (let i = 1; i < 4; i++) { const b = Math.max(0, u - i * 0.09); this.bits.add(lerp(s.x, s.tx, b), lerp(s.y, s.ty, b) + s.w, 0.9, { s: s.w * (2 - i * 0.45), rz: a, color: s.col, gain: 2 - i * 0.3 }); }
      return;
    }
    this.bits.add(x, y, 0.9, { sx: (s.ammo ? 1.35 : 1) * k, sy: s.w, sz: 0.1, rz: a, color: s.ammo && !s.crit ? '#ffe08a' : s.crit ? '#ff6fa8' : '#b0fff0', gain: 2.6 });
    if (s.ammo) this.glow.add(x, y, 1, { s: 0.45, color: s.col, gain: 0.8 });
  }

  // ==== The sentry grows as it is upgraded ====================================
  setSentry(look) {
    const old = this.look; this.look = look;
    if (old && old.sig === look.sig) return;
    this.turretBase.geometry.dispose(); this.gunSet.mesh.geometry.dispose();
    this.turretBase.geometry = kitGeo(buildSentryBase, look.tiers); this.gunSet.mesh.geometry = kitGeo(buildGun, look.tiers);
    if (!old || look.mark <= old.mark || this.cine) return;
    // New guns drop onto their mounts; any other upgrade makes the whole battery jump
    const c = ammoColor(look.tiers), spots = gunSpots(look.tiers), had = 1 + old.tiers.guns, added = spots.length - had;
    spots.forEach(([x, y], i) => { if (added > 0 && i < had) return; const G = this.guns[i]; G.pop = 0; G.fresh = added > 0; if (G.fresh) G.aim = 0; this.burst(x, this.roofY + y, 1.4, added > 0 ? 16 : 6, c, 5); if (G.fresh) this.light(x, this.roofY + y + 0.3, 1.8, 5, c, 2.8, 0.5); });
    this.float(added > 0 ? (spots.length === GUNS ? 'FULL BATTERY' : `GUN ${spots.length} MOUNTED`) : 'SENTRY MK ' + look.mark, 0, this.roofY + 2.4, 2, '#ffd24a', 2); SFX.play('built');
  }
  // The dome goes to pieces. Lockdown lights and the rebuild follow from en.lockdown.
  shatter() {
    this.hurt = 1; this.dome = 0; const y = this.roofY;
    for (let i = 0; i < 46; i++) {
      const a = Math.PI * (i + Math.random()) / 46, out = 0.5 + Math.random() * 0.5, dx = Math.cos(a), dy = Math.sin(a), v = 2 + Math.random() * 5;
      this.parts.push({ x: dx * DOME.x * (i % 3 ? 1 : out), y: y + dy * DOME.y * (i % 3 ? 1 : out), z: 1.2 + Math.random(), vx: dx * v, vy: dy * v + 1.5, g: 9, life: 0.9 + Math.random() * 0.8, age: 0, s: 0.28 + Math.random() * 0.42, thin: 0.5, rz: a, spin: (Math.random() - 0.5) * 16, c: i % 4 ? '#6ff0dc' : '#ffffff' });
    }
    this.burst(0, y + 1, 1, 34, '#ff3b5c', 8); this.light(0, y + 1.5, 2.4, 11, '#ff4a5c', 3.4, 0.9);
    this.shots.push({ boom: true, x: 0, y: y + 1.4, age: 0, life: 0.4, r: 3 });
  }

  // ==== Reboot: the tower dies floor by floor, folds, and rises again =========
  // The engine has already rebooted by now. This only holds the old building on
  // screen for a few seconds, so skipping it (or closing the tab) loses nothing.
  playReboot(info, done) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    this.cine = { t: 0, all: 0, phase: 'dark', off: 0, info, done }; this.scrollTarget = null; this.follow = false; this.velocity = 0;
    return true;
  }
  stepCine(dt) {
    const c = this.cine, n = this.floorOrder.length; if (!c) return; c.t += dt; c.all += dt;
    if (c.phase === 'dark') {
      const gap = clamp(1.6 / (n + 2), 0.14, 0.3), want = Math.min(n + 2, Math.floor((c.t - 0.25) / gap) + 1);
      while (c.off < want) this.powerOff(c.off++);
      if (c.off === n + 2 && c.t > 0.25 + gap * (n + 2) + 0.3) { c.phase = 'fold'; c.t = 0; SFX.play('collapse'); }
    } else if (c.phase === 'fold') {
      let y = GH;
      this.floorOrder.forEach((f, i) => {
        const u = clamp((c.t - i * 0.075) / 0.24, 0, 1), was = f.fold ?? 1; f.fold = Math.max(0.02, 1 - u * u); f.y = f.ty = y; y += H * f.fold;
        if (was > 0.02 && f.fold <= 0.02) { this.shake = Math.max(this.shake, 0.22); for (const s of [-1, 1]) this.burst(s * (W / 2 + 0.2), f.y + 0.2, 1.6, 9, '#8f86b8', 5, 2); }
      });
      this.roofY = this.roofTarget = y;
      if (c.t > n * 0.075 + 0.3) this.reborn();
    } else {
      this.U.uDark.value = c.t < 0.3 ? 0 : c.t < 0.5 ? GH - SLAB : 999;
      if (c.t > 2.5) this.endCine();
    }
  }
  powerOff(i) {
    const n = this.floorOrder.length, f = i > 0 && i <= n ? this.floorOrder[n - i] : null, y = i === 0 ? this.roofY - SLAB : f ? f.y - SLAB : -1;
    this.U.uDark.value = y;
    if (f) { f.dark = true; f.press = 0; }
    const at = Math.max(0.6, y + H * 0.8);
    for (const s of [-1, 1]) this.burst(s * 2.9, at, 1.5, 6, '#ffe6b0', 5);
    this.light(0, at, 2.4, 6, '#fff0d0', 2.6, 0.16); this.shake = Math.max(this.shake, 0.1);
    if (i === 0) { this.dome = 0; MUSIC.hold(); }
    this.scrollTarget = clamp(v2(y, 0) - V_MIN - this.visibleUnits() * 0.5, 0, this.maxScroll());
    SFX.play('power_off');
  }
  reborn() {
    const c = this.cine; c.phase = 'rise'; c.t = 0;
    for (const [id, f] of this.floors) this.dropFloor(id, f);
    this.floorOrder = []; this.roofY = this.roofTarget = GH; this.roofLift = 0; this.parts.length = 0;
    this.U.uDark.value = 0; this.flash = 1.1; this.shake = 0.35; this.applyDistrict(false); this.palRush = 1;
    this.scrollTarget = null; this.follow = true; this.syncFloors(); this.setSentry(this.engine.getSentryLook());
    SFX.play('rise'); MUSIC.go(this.engine.district, 0.7);
  }
  endCine() { const c = this.cine; this.cine = null; this.U.uDark.value = 999; this.palRush = 0; if (c && c.done) c.done(); }
  skipReboot() {
    if (!this.cine) return; if (this.cine.phase !== 'rise') this.reborn();
    for (const f of this.floorOrder) { f.landed = true; f.drop = 0; f.y = f.ty; }
    this.roofY = this.roofTarget; this.roofLift = 0; this.dome = 1; this.applyDistrict(true); this.endCine();
  }

  // ==== Frame ================================================================
  render(dt) {
    dt = Math.min(dt, 0.1); this.t += dt; const t = this.t, en = this.engine;
    const ghost = this.ghost = this.cine && this.cine.phase !== 'rise';   // showing a tower the engine no longer has
    if (!ghost && this.palKey !== en.district) this.applyDistrict(false);
    if (!ghost && this.floors.size !== MACHINES.filter(m => (en.machines[m.id] || 0) > 0).length) this.syncFloors();
    this.consumeFx();
    this.stepCine(dt);
    this.stepPlace(dt);
    this.stepCamera(dt);
    this.stepFloors(dt);
    this.stepRoof(dt);
    this.stepStreet(dt);
    this.stepParticles(dt);
    this.updateUniforms(dt);
    this.draw();
    this.drawOverlay(dt);
  }

  stepCamera(dt) {
    if (!this.insetNow) this.insetNow = { ...this.insets };
    const k = 1 - Math.exp(-dt * 11), before = this.maxScroll();
    for (const s of ['top', 'bottom']) this.insetNow[s] = Math.abs(this.insets[s] - this.insetNow[s]) < 0.5 ? this.insets[s] : lerp(this.insetNow[s], this.insets[s], k);
    const max = this.maxScroll();
    if (this.scrollTarget !== null) {
      if (this.follow) this.scrollTarget = max;
      this.scroll = lerp(this.scroll, this.scrollTarget, 1 - Math.exp(-dt * 6));
      if (Math.abs(this.scroll - this.scrollTarget) < 0.02) this.scrollTarget = null;
    } else if (this.held) { /* moved by the finger alone */ }
    else if (this.follow) this.scroll = Math.abs(max - before) > 0.001 ? this.scroll + (max - before) : lerp(this.scroll, max, 1 - Math.exp(-dt * 5));
    else if (Math.abs(this.velocity) > 0.05) { this.scroll += this.velocity * dt; this.velocity *= Math.exp(-dt * 4.5); }
    this.scroll = clamp(this.scroll, 0, max);

    const i = this.insetNow, botPx = i.bottom / this.px;
    // If everything fits, park the street at the bottom of the free area
    this.camV = Math.round((V_MIN + this.scroll + (this.ah / 2 - botPx) / K) * K) / K;
    this.offX = Math.round((i.left - i.right) / 2 / this.px - 0.55 * K);
    let sx = 0, sy = 0;
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); const m = Math.min(3, this.shake * 14); sx = Math.round((Math.random() - 0.5) * m * 2); sy = Math.round((Math.random() - 0.5) * m * 2); }
    const dist = 50, vy = this.camV + sy / K, vx = -(this.offX + sx) / K;
    this.cam.position.set(vx, vy * CP + dist * SP, -vy * SP + dist * CP);
    this.cam.rotation.set(-PITCH, 0, 0);
    this.cam.updateMatrixWorld();
    this.sky.u.uBase.value = Math.round(botPx + (v2(0, -1.8) - V_MIN) * K);
    this.sky.u.uScroll.value = this.scroll * K;
    this.sky.u.uMoon.value.x = (this.aw / 2 + (i.left - i.right) / 2 / this.px + this.aw * 0.24) / this.aw;
    this.sky.u.uMoon.value.y = clamp(1 - (i.top / this.px + this.sky.u.uMoon.value.z * 1.12 + 4) / this.ah, 0.5, 0.94);
    this.rain.material.uniforms.uY.value = this.air.material.uniforms.uY.value = this.camV - 17;
  }

  stepFloors(dt) {
    const t = this.t, en = this.engine;
    const cine = this.cine, ghost = cine && cine.phase !== 'rise', fold = ghost && cine.phase === 'fold';
    this.beltT += dt * 0.95 * (ghost ? 1 - cine.off / (this.floorOrder.length + 2) : 1) * en.getBeltSpeedMult() * (1 + (en.combo - 1) * 0.5) * (en.frenzyTimer > 0 ? 1.6 : 1);
    this.workers.begin();
    let landing = null;
    this.floorOrder.forEach((f, slot) => {
      f.y = lerp(f.y, f.ty, 1 - Math.exp(-dt * 7));
      if (!f.landed) {
        landing = f; const age = t - f.born;
        f.drop = age < 0.35 ? 7 : Math.max(0, 7 * (1 - Math.pow((age - 0.35) / 0.75, 2)));
        if (f.drop <= 0) {
          f.landed = true; f.drop = 0; this.shake = Math.max(this.shake, 0.28);
          for (const x of [-4, -2, 0, 2, 4]) this.burst(x, f.ty - 0.2, 1.9, 9, '#ffc060', 5);
          this.light(0, f.ty, 3, 8, '#ffb45a', 3.4, 0.6); SFX.play('built');
          this.float(f.machine.name.toUpperCase(), 0, f.ty + 1.7, 2, '#ffe6b0', 2);
        }
      }
      f.press = Math.max(0, f.press - dt * 4);
      const bump = Math.sin(f.press * Math.PI) * 0.06;
      f.g.position.y = f.y + f.drop; f.g.scale.set(1, fold ? f.fold : 1 + bump, 1);
      const units = ghost ? f.units : this.unitCount(f.id);
      if (units > f.units) { for (let u = f.units; u < units; u++) { f.pop[u] = 0; this.burst(SLOTS[u], f.y + 0.9, 1, 14, f.machine.color, 5); } f.units = units; }
      const speed = 1 + (en.combo - 1) * 0.6 + (en.frenzyTimer > 0 ? 0.6 : 0);
      f.clock = (f.clock || slot * 1.3) + (f.dark ? 0 : dt * speed);
      for (let i = 0; i < units; i++) {
        f.pop[i] = Math.min(1, f.pop[i] + dt * 2.6);
        const s = f.pop[i] < 1 ? ease(f.pop[i]) * (1 + Math.sin(f.pop[i] * 3.14) * 0.25) : 1;
        tmpM.compose(tmpP.set(SLOTS[i], 0, -0.55), tmpQ.identity(), tmpS.set(s, s, s)); f.stat.setMatrixAt(i, tmpM);
        const p = MACHINE_MODELS[f.id].pose(f.clock, i);
        tmpM.compose(tmpP.set(SLOTS[i] + (p.x || 0) * s, (p.y || 0) * s, -0.55 + (p.z || 0)), tmpQ.setFromEuler(tmpE.set(p.rx || 0, p.ry || 0, p.rz || 0)), tmpS.set(s, s, s)); f.move.setMatrixAt(i, tmpM);
      }
      f.stat.count = f.move.count = units; f.stat.instanceMatrix.needsUpdate = f.move.instanceMatrix.needsUpdate = true;
      // Goods: denser as the line levels up
      const gap = [2.4, 1.6, 1.15, 0.85, 0.66][Math.max(0, units - 1)], span = W - 0.3, n = Math.min(40, Math.floor(span / gap));
      for (let i = 0; i < n; i++) {
        const x = -span / 2 + ((i * gap + this.beltT) % (n * gap)) * span / (n * gap);
        tmpM.makeTranslation(x, 0.4 + (((i * 7 + slot) % 5) === 0 ? 0.01 : 0), 1.02); f.items.setMatrixAt(i, tmpM);
      }
      f.items.count = n; f.items.instanceMatrix.needsUpdate = true;
      // Shift workers patrol the front of the floor
      const w = Math.min(3, 1 + Math.floor(units / 2)), glide = f.id === 'singularity_core'; f.crew.begin();
      for (let i = 0; i < w && f.landed && !f.dark; i++) {
        const per = 9 + i * 3.7 + slot, u = ((t + i * 5 + slot * 2.3) % per) / per, tri = u < 0.5 ? u * 2 : 2 - u * 2, pause = Math.sin(t * 0.8 + i + slot) > 0.55;
        const x = -3.6 + tri * 7.2;
        f.crew.add(x, glide ? 0.1 + Math.sin(t * 1.6 + i * 2) * 0.05 : pause ? 0 : Math.abs(Math.sin(t * 9 + i)) * 0.07, 1.62, { ry: pause ? 0 : (u < 0.5 ? 1 : -1) * 0.7 });
      }
      f.crew.end();
    });
    if (!fold) this.workers.add(-1.6 + Math.sin(t * 0.5) * 2.2, 0.14 + Math.abs(Math.sin(t * 8)) * 0.06, 1.5, { ry: Math.cos(t * 0.5) > 0 ? 0.7 : -0.7 });
    this.workers.end();

    const target = this.roofTarget + (landing ? 0.02 : 0);
    const lift = landing ? 7 + 0.0 : 0;
    if (!fold) this.roofY = lerp(this.roofY, target, 1 - Math.exp(-dt * (this.roofY > target ? 3 : 9)));
    this.roofLift = landing ? landing.drop : lerp(this.roofLift || 0, 0, 1);
    this.roof.position.y = this.roofY + (landing ? this.roofLift : 0);
    this.cables.visible = !!landing; if (landing) this.cables.position.y = this.roof.position.y;

    // Lift cars: goods from every floor ride down to the dock
    this.cars.begin();
    const order = this.floorOrder, top = this.roofY - 1.2, gap = 1.45, count = Math.min(24, Math.floor(top / gap));
    const need = new Map();
    for (let i = 0; i < count; i++) {
      const y = top - ((i * gap + this.beltT * 1.25) % (count * gap));
      this.cars.add(LIFT_X, y, 0);
      const from = order.filter(f => f.y > y - 0.6);
      if (from.length && !fold) { const f = from[(i * 5) % from.length]; (need.get(f.id) || need.set(f.id, []).get(f.id)).push([LIFT_X, y + 0.08, 0]); }
    }
    this.cars.end();
    // ...then along the sorting belt to the bays (moving left)
    if (order.length && !fold) for (let i = 0; i < 8; i++) {
      const x = 4.1 - ((i * 1.05 + this.beltT) % 8.4), f = order[(i * 3) % order.length];
      (need.get(f.id) || need.set(f.id, []).get(f.id)).push([x, 0.52, 0.85]);
    }
    for (const f of order) {
      if (!f.loose) { f.loose = new Batch(f.items.geometry, this.mat, 24); f.g.add(f.loose.mesh); }
      f.loose.begin(); const oy = f.g.position.y;
      for (const p of need.get(f.id) || []) f.loose.add(p[0], p[1] - oy, p[2]);
      f.loose.end();
    }
  }

  // Raiders swoop in from the edges of whatever the screen can show, then latch onto the dome
  enemyXY(e) {
    const a = e.lane * 1.18, big = e.type === 'boss' ? 0.55 : 0.12, u = clamp((e.d - 0.12) / 0.88, 0, 1);
    const side = Math.sin(a) / Math.sin(1.18), half = this.aw / 2 / K, off = this.offX / K;
    const edge = Math.min(15, side < 0 ? half + off : half - off) - (e.type === 'boss' ? 1.3 : 0.6);
    const x0 = Math.sin(a) * (DOME.x + big), y0 = Math.cos(a) * (DOME.y + big);
    const x1 = side * edge, wide = clamp((Math.abs(x1) - 7.5) / 7, 0, 1);
    const y1 = lerp(DOME.y + this.skyRoom() - (e.type === 'boss' ? 0.9 : 0.35), DOME.y * 0.75, wide), out = Math.max(0, u - 0.91) / 0.09 * 3;
    const swerve = Math.sin(u * 7 + e.phase) * u * (1 - u) * 2.4, wob = Math.sin(this.t * 2.2 + e.phase);
    const x = lerp(x0, x1, u) + swerve * (1 - Math.abs(side)) + wob * 0.12 + side * wide * out;
    return { x, y: (1 - wide) * out + this.roofY + 0.2 + lerp(y0, y1, u) + Math.cos(this.t * 2.9 + e.phase) * 0.1 };
  }

  stepRoof(dt) {
    const en = this.engine, t = this.t;
    for (const id in this.enemies) this.enemies[id].begin();
    this.zaps = [];
    let nearest = null; const live = new Set();
    if (!this.cine) for (const e of en.enemies) {
      const q = this.enemyXY(e); live.add(e.id); this.enemyPos.set(e.id, q);
      const s = e.type === 'boss' ? 1.15 : e.type === 'tank' ? 1.25 : 1.1;
      this.enemies[e.type].add(q.x, q.y, 0.7, { s, rz: Math.sin(t * 2 + e.phase) * 0.08 - Math.sin(e.lane) * 0.12, color: '#ffffff', gain: e.hit > 0 ? 5 : 1 });
      if (!nearest || e.d < nearest.d) nearest = e;
      if (e.latched && Math.sin(t * 13 + e.phase * 3) > -0.2) this.zaps.push(q);
    }
    for (const id in this.enemies) this.enemies[id].end();
    for (const id of this.enemyPos.keys()) if (!live.has(id)) this.enemyPos.delete(id);

    if ((this.lookIn = (this.lookIn || 0) - dt) <= 0) { this.lookIn = 0.25; if (!this.ghost) this.setSentry(en.getSentryLook()); }
    const tiers = this.look.tiers, down = en.lockdown > 0 || this.ghost;
    this.lock = nearest && !down && tiers.optics ? this.enemyPos.get(nearest.id) : null;
    // Each gun picks its own raider: close to the roof, and on its own side
    const size = gunScale(tiers); this.gunSet.begin();
    gunSpots(tiers).forEach(([x, y, z], i) => {
      const G = this.guns[i]; let want = Math.sin(t * 0.6 + i * 1.9) * 0.5 - x * 0.07, best = Infinity;
      if (down) want = x > 0 ? -2.2 : 2.2;
      else if (!this.cine) for (const e of en.enemies) { const p = this.enemyPos.get(e.id), score = e.d + Math.abs(p.x - x) * 0.09; if (score < best) { best = score; want = Math.atan2(x - p.x, p.y - this.roofY - y); } }
      G.aim = lerp(G.aim, want, 1 - Math.exp(-dt * (down ? 6 : 7))); G.recoil = Math.max(0, G.recoil - dt * 8); G.pop = Math.min(1, G.pop + dt * 2.4);
      const kick = G.recoil * 0.13, land = G.fresh ? Math.pow(1 - G.pop, 2) * 2.6 : 0, s = size * (1 + Math.sin(G.pop * Math.PI) * 0.25 * (1 - G.pop));
      this.gunSet.add(x + Math.sin(G.aim) * kick, y - Math.cos(G.aim) * kick + land, z, { s, rz: G.aim });
      if (!i && (this.halo.visible = tiers.halo > 0)) { this.halo.position.set(x, y + 0.04 + Math.sin(t * 1.3) * 0.05, z); this.halo.rotation.set(0.3, t * (down ? 0.2 : 0.9), Math.sin(t * 0.7) * 0.1); }
    });
    this.gunSet.end();
    if (en.lockdown > REBUILD && !this.cine && Math.random() < dt * 14) this.parts.push({ x: (Math.random() - 0.5) * 1.2, y: this.roof.position.y + 1, z: 1, vx: (Math.random() - 0.5) * 0.6, vy: 1.6 + Math.random(), g: -0.5, life: 1.1, age: 0, s: 0.24, c: '#4a4462' });

    // The dome: gone in a breach, then built back up from the parapet
    const su = this.shield.material.uniforms, frac = clamp(en.shield / Math.max(1, en.getShieldMax()), 0, 1), was = this.dome;
    if (this.ghost ? this.cine.off > 0 : this.cine ? this.cine.t < 1.2 : en.lockdown > REBUILD) this.dome = 0;
    else this.dome = Math.min(1, this.dome + dt / REBUILD);
    if (was < 1 && this.dome === 1) { this.light(0, this.roofY + 1.5, 2.4, 11, '#5de0c8', 2.6, 0.5); SFX.play('shield_up'); }
    this.shield.position.y = this.roof.position.y; this.shield.scale.y = DOME.y * ease(this.dome) + 0.01;
    this.shield.visible = this.dome > 0 && (this.dome === 1 || Math.sin(t * 34) > -0.4);
    su.uT.value = t; su.uOn.value = (0.55 + frac * 0.5) * (this.dome < 1 ? 0.8 : 1);
    if (this.dome < 1) su.uC.value.set('#4fe6c4');
    else if (frac < 0.5) su.uC.value.set('#ff3b5c').lerp(tmpC.set('#ffb03a'), frac * 2); else su.uC.value.set('#ffb03a').lerp(tmpC.set('#4fe6c4'), clamp(frac * 3 - 1.5, 0, 1));
    this.hitGlow = lerp(this.hitGlow, this.zaps.length ? 1 : 0, 1 - Math.exp(-dt * 10)); su.uHit.value = this.hitGlow;
    if (this.zaps.length) su.uHitDir.value.set(this.zaps[0].x / DOME.x, (this.zaps[0].y - this.roofY) / DOME.y, 0.3).normalize();

    this.courier.begin(); this.courierAt = null;
    if (en.goldenDrone && !this.cine) {
      const g = en.goldenDrone, half = this.aw / K / 2 - 1.2, span = clamp(half, 4, 9);
      const back = g.age > 14 ? 1 : 0, x = lerp(-span - 2.5, span + 2.5, clamp(g.x, 0, 1));
      const viewTop = this.camV + (this.ah / 2 - (this.insetNow.top / this.px)) / K, vy = viewTop - 3.2 + Math.sin(t * 1.4) * 0.8;
      this.courierAt = [x - this.offX / K * 0, vy / CP + 2.2 * SP / CP, 2.2]; if (back) this.courierAt[0] = x;
      this.courier.add(...this.courierAt, { s: 1.25, rz: Math.sin(t * 5) * 0.1, ry: Math.sin(t * 2) * 0.3 });
      if (Math.random() < dt * 22) this.parts.push({ x: this.courierAt[0], y: this.courierAt[1] - 0.2, z: 2, vx: -g.dir * 1.4, vy: -0.6, g: 1.5, life: 0.8, age: 0, s: 0.1, c: '#ffd24a' });
    }
    this.courier.end();
  }

  stepStreet(dt) {
    const en = this.engine, t = this.t;
    this.truckState.forEach((s, i) => {
      s.t -= dt;
      const b = this.trucks[i]; b.begin();
      let x = DOCK_X[i], z = 3.95, y = 0;
      if (s.phase === 'load') {
        y = Math.abs(Math.sin(t * 7 + i)) * 0.03;
        if (s.t <= 0) {
          const r = en.claimTruckDispatch(i);
          if (r.bonus > 0) { this.float('+₡' + fmt(r.bonus), x, 1.9, z, '#ffd24a', 1); if (this.hooks.onFreight) this.hooks.onFreight(r.bonus); }
          s.phase = 'leave'; s.t = 3;
        }
      } else if (s.phase === 'leave') {
        const u = 3 - s.t; x = DOCK_X[i] + Math.pow(u, 2.2) * 2.2; z = 3.95 + Math.min(1, u * 0.9) * 1.7;
        if (s.t <= 0) { s.phase = 'arrive'; s.t = 3 + i * 0.5; s.len = s.t; }
      } else {
        const u = clamp(1 - s.t / s.len, 0, 1), k = 1 - Math.pow(1 - u, 2.6); x = lerp(-26, DOCK_X[i], k); z = 5.65 - clamp((k - 0.82) / 0.18, 0, 1) * 1.7;
        if (s.t <= 0) { s.phase = 'load'; s.t = 11 + i * 2.3; }
      }
      s.x = x; s.z = z; b.add(x, y, z); b.end();
    });
    this.peds.begin();
    for (const p of this.pedState) { p.x += p.v * dt; if (Math.abs(p.x) > 15) p.x = -Math.sign(p.v) * 15; this.peds.add(p.x, Math.abs(Math.sin(t * 5 + p.x)) * 0.05, p.z, { s: 1.15, color: p.c, ry: p.v > 0 ? 0.5 : -0.5 }); }
    this.peds.end();
    this.traffic.begin();
    for (const c of this.trafficState) { c.x -= c.v * dt; if (c.x < -34) c.x = 34 + Math.random() * 20; this.traffic.add(c.x, 0.25 + Math.sin(t * 3 + c.v) * 0.05, 6.9, { ry: Math.PI, s: 1.15, color: c.c }); }
    this.traffic.end();
  }

  stepParticles(dt) {
    const t = this.t, en = this.engine;
    this.bits.begin(); this.glow.begin();
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.age += dt;
      if (p.age > p.life) { this.parts.splice(i, 1); continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.age / p.life, s = p.s * (0.4 + k * 0.6);
      if (p.thin) this.bits.add(p.x, p.y, p.z, { sx: s, sy: s * p.thin, sz: 0.05, rz: p.rz + p.age * p.spin, color: p.c, gain: 0.7 + k });
      else this.bits.add(p.x, p.y, p.z, { s, color: p.c, gain: 0.5 + k * 1.6 });
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.age += dt; const u = s.age / s.life;
      if (u >= 1) { this.shots.splice(i, 1); continue; }
      if (s.boom) { this.glow.add(s.x, s.y, 1, { s: s.r * (0.5 + u * 0.8), color: '#ff9a4a', gain: (1 - u) * 1.8 }); continue; }
      this.drawShot(s, u);
    }
    // Targeting laser, and at the top tier a reticle that closes on the raider
    if (this.lock) {
      const q = this.lock, y0 = this.roofY + gunSpots(this.look.tiers)[0][1], d = Math.hypot(q.x, q.y - y0), n = Math.min(26, Math.floor(d / 0.34));
      for (let i = 4; i < n; i++) { const u = (i + (t * 3) % 1) / n; this.bits.add(q.x * u, lerp(y0, q.y, u), 0.8, { s: 0.055, color: '#ff3b5c', gain: 1.6 }); }
      if (this.look.tiers.optics > 1) for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, r = 0.62 + Math.sin(t * 9) * 0.06; this.bits.add(q.x + sx * r, q.y + sy * r, 1.1, { sx: 0.2, sy: 0.056, sz: 0.05, color: '#ff5a6a', gain: 2.2 }); this.bits.add(q.x + sx * (r + 0.09), q.y + sy * (r - 0.05) + 0.1, 1.1, { sx: 0.056, sy: 0.2, sz: 0.05, color: '#ff5a6a', gain: 2.2 }); }
    }
    for (const q of this.zaps || []) {
      const dx = -q.x * 0.16, dy = (this.roofY - q.y) * 0.16;
      for (let k = 0; k < 4; k++) this.bits.add(q.x + dx * k * 0.45 + (Math.random() - 0.5) * 0.2, q.y - 0.3 + dy * k * 0.45 + (Math.random() - 0.5) * 0.2, 0.9, { s: 0.12, color: '#ff5a6a', gain: 2.4 });
      this.glow.add(q.x + dx, q.y + dy - 0.2, 1, { s: 0.8, color: '#ff3b5c', gain: 0.8 });
    }
    // Lamp halos and signage bloom
    const alarm = this.alarm > 0.5;
    for (const f of this.floorOrder) if (!f.dark) for (const x of [-2.9, 0, 2.9]) this.glow.add(x, f.g.position.y + H - SLAB - 0.34, 1.0, { sx: 1.5, sy: 0.8, color: alarm ? '#ff2a3c' : ROOM[f.id][2], gain: alarm ? 0.3 : 0.16 });
    for (const f of this.floorOrder) if (f.shown !== false && f.landed && !f.dark && !this.alarm) this.roomLife(f, t);
    if (en.goldenDrone && this.courierAt) this.glow.add(this.courierAt[0], this.courierAt[1], 2, { s: 1.7, color: '#ffc040', gain: 0.55 });
    for (const s of this.truckState) if (s.phase !== 'load') this.glow.add(s.x + 1.9, 0.4, s.z, { sx: 1.3, sy: 0.4, color: '#ffe6a0', gain: 0.5 });
    // Boiler: roof vents steam as pressure climbs, and roar on a vent
    const heat = en.boilerPsi / 100;
    if (Math.random() < dt * (3 + heat * 26)) this.parts.push({ x: -2.15 + Math.random() * 0.2, y: this.roof.position.y + 0.7, z: 0.1, vx: 0.4 + Math.random() * 0.5, vy: 1.4 + heat * 2.5, g: -0.4, life: 1.1, age: 0, s: 0.12 + heat * 0.12, c: heat > 0.62 ? '#ffb48a' : '#5a5f8c' });
    this.bits.end(); this.glow.end();
  }
  // What is in the air of each room. Everything here is a function of time, so
  // nothing is stored and a floor that is off screen costs nothing.
  roomLife(f, t) {
    const y = f.g.position.y, bit = (x, by, z, o) => this.bits.add(x, y + by, z, o), glow = (x, by, o) => this.glow.add(x, y + by, 0.6, o), cyc = (v, n) => ((v % n) + n) % n;
    const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    if (f.id === 'scrap_bot') { // a cutter throws sparks off the heap, then stops for breath
      const on = cyc(t, 3.4) < 2.1;
      if (on) { glow(-3.6, 1.0, { s: 0.55 + rnd(Math.floor(t * 20)) * 0.4, color: '#ffb45a', gain: 0.55 }); bit(-3.6, 1.0, 1.2, { s: 0.16, color: '#fff3c0', gain: 2.5 }); }
      for (let i = 0; i < 12; i++) { const u = cyc(t * 1.5 + i / 12, 1), born = cyc(t - u / 1.5, 3.4), k = Math.floor(t * 1.5 + i / 12) * 13 + i; if (born < 2.1) bit(-3.6 + (0.3 + rnd(k) * 1.7) * u, 1.0 + (0.5 + rnd(k + 5) * 1.1) * u - 2.3 * u * u, 1.45, { s: 0.09 * (1.2 - u), color: u < 0.4 ? '#ffe9a0' : '#ff7a2a', gain: 2.2 }); }
    } else if (f.id === 'wafer_etcher') { // inspection light sweeps the line
      const x = Math.sin(t * 0.7) * 3.9; bit(x, 1.15, 1.3, { sx: 0.06, sy: 1.6, sz: 0.04, color: '#8dffcf', gain: 1.3 }); glow(x, 0.7, { sx: 0.5, sy: 1.2, color: '#5dffc0', gain: 0.5 });
    } else if (f.id === 'optic_spinner') { // beams from the ceiling emitters rake the floor
      [[-3.1, '#ff5fb8'], [-0.88, '#5de0ff'], [0.88, '#ffd24a'], [3.1, '#ff5fb8']].forEach(([x, c], i) => {
        const a = Math.sin(t * (0.5 + i * 0.13) + i * 1.9) * 0.75, len = 1.62 / Math.cos(a), top = CEIL_Y - 0.45;
        bit(x + Math.sin(a) * len / 2, top - 0.81, 1.5, { sx: 0.05, sy: len, sz: 0.04, rz: a, color: c, gain: 1.5 }); glow(x + Math.sin(a) * len, top - 1.6, { s: 0.42, color: c, gain: 0.9 });
      });
    } else if (f.id === 'deck_stamper') { // the arcade's mirror ball
      const cols = ['#ff4a80', '#5de0ff', '#ffd24a', '#8dff9a'];
      for (let i = 0; i < 8; i++) { const u = cyc(t * 0.16 + i / 8, 1); bit(-4 + u * 8, 0.62 + Math.sin(u * 9 + i) * 0.35 + 0.5, -1.62, { sx: 0.24, sy: 0.24, sz: 0.03, color: cols[(i + Math.floor(t * 2)) % 4], gain: 0.9 }); }
      glow(-4.02, 0.95, { s: 0.7, color: '#5de0ff', gain: 0.35 + 0.15 * Math.sin(t * 7) }); glow(4.02, 0.95, { s: 0.7, color: '#ff8ac0', gain: 0.35 + 0.15 * Math.sin(t * 6) });
    } else if (f.id === 'synapse_loom') { // pollen that glows
      for (let i = 0; i < 12; i++) { const a = t * (0.22 + rnd(i) * 0.2) + i * 5; bit(-3.9 + i * 0.71 + Math.sin(a) * 0.5, 1.15 + Math.sin(a * 1.7 + i) * 0.75, 1.2 + Math.cos(a) * 0.4, { s: 0.085, color: i % 3 ? '#8dffd8' : '#ff9ae0', gain: 0.9 + 1.2 * Math.max(0, Math.sin(t * 1.3 + i * 2.1)) }); }
    } else if (f.id === 'drone_foundry') { // test flights down the room
      for (let i = 0; i < 2; i++) { const u = cyc(t * (0.11 + i * 0.03) + i * 0.47, 1), dir = i ? -1 : 1, x = dir * (-4 + u * 8), by = 1.32 + Math.sin(t * 2.4 + i * 3) * 0.1 + i * 0.22;
        bit(x, by, 1.35, { sx: 0.3, sy: 0.14, sz: 0.2, color: '#c3cbe8', gain: 0.7 }); for (const s of [-1, 1]) bit(x + s * 0.24, by + 0.1, 1.35, { sx: 0.24 * (0.5 + 0.5 * Math.abs(Math.sin(t * 30 + s))), sy: 0.045, sz: 0.06, color: '#8fd8ff', gain: 1 });
        const lit = Math.sin(t * 8 + i) > 0; bit(x + dir * 0.13, by, 1.46, { s: 0.07, color: lit ? '#ff5a4a' : '#5de0ff', gain: 2.2 }); glow(x, by - 0.5, { sx: 0.45, sy: 0.6, color: '#8fd8ff', gain: 0.3 }); }
    } else if (f.id === 'quantum_forge') { // embers and furnace glow
      for (const s of [-1, 1]) glow(s * 4.05, 1.0, { sx: 0.9, sy: 1.8, color: '#ff5a1a', gain: 0.5 + 0.12 * Math.sin(t * 5 + s) });
      for (let i = 0; i < 14; i++) { const u = cyc(t * (0.2 + rnd(i) * 0.16) + rnd(i + 9), 1), x = -4.1 + rnd(i + 3) * 8.2; bit(x + Math.sin(t * 1.7 + i) * 0.18, 0.2 + u * 2.1, 1.3, { s: 0.09 * (1.15 - u), color: u < 0.5 ? '#ffc04a' : '#ff5a2a', gain: 2.1 * (1 - u * 0.6) }); }
    } else if (f.id === 'singularity_core') { // loose things drift, and dust falls inward
      for (let i = 0; i < 5; i++) bit(-3.5 + i * 1.75 + Math.sin(t * 0.3 + i) * 0.14, 1.75 + Math.sin(t * 0.8 + i * 1.7) * 0.14, 1.3, { s: 0.15, rz: t * 0.6 + i, rx: t * 0.4, color: i % 2 ? '#caa24a' : '#8a6ad0', gain: 0.75 });
      for (let i = 0; i < 12; i++) { const c = -1.75 + (i % 3) * 1.75, u = cyc(t * 0.35 + i / 12, 1), r = (1 - u) * 1.05, a = i * 2.4 + u * 5; bit(c + Math.cos(a) * r, 1.05 + Math.sin(a) * r * 0.7, 0.5, { s: 0.06, color: '#ffe9ff', gain: 0.6 + u * 1.8 }); }
    }
  }
  steamBlast() {
    this.flash = Math.max(this.flash, 0.5);
    for (const f of this.floorOrder) { f.press = 1.4; for (const s of [-1, 1]) this.burst(s * (W / 2 + 0.3), f.y + 1.2, 1.4, 8, '#ffe0b0', 6, 1); }
    this.burst(-2.05, this.roofY + 0.8, 0.9, 40, '#fff0d8', 7, 2);
    this.light(0, this.roofY + 1, 2, 11, '#ffcf8a', 3, 0.6);
  }

  updateUniforms(dt) {
    const U = this.U, en = this.engine, t = this.t, k = 1 - Math.exp(-dt * (this.palRush ? 5 : 1.6));
    this.pal.forEach((c, i) => c.lerp(this.palTarget[i], k));
    const s = this.sky.u; s.uTopC.value.copy(this.pal[0]); s.uMidC.value.copy(this.pal[1]); s.uHorC.value.copy(this.pal[2]); s.uDeep.value.copy(this.pal[3]); s.uMoonC.value.copy(this.pal[4]);
    U.uSkyLight.value.copy(this.pal[5]); U.uStreetGlow.value.copy(this.pal[6]);
    // Distant lightning, rare and brief
    this.boltIn = (this.boltIn ?? 14) - dt; if (this.boltIn <= 0) { this.bolt = 1; this.boltIn = 16 + Math.random() * 26; if (PLACES[this.place].rain < 0.5) this.bolt = 0; }
    this.bolt = Math.max(0, (this.bolt || 0) - dt * 2.6); s.uFlash.value = this.bolt > 0 && Math.sin(this.bolt * 23) > -0.2 ? this.bolt * 0.35 : 0; s.uT.value = t;
    U.uT.value = t; U.uBelt.value = this.beltT; U.uTop.value = this.roof.position.y - SLAB - 0.02;
    this.surge = lerp(this.surge, en.frenzyTimer > 0 ? 1 : en.leverHeld ? 0.45 : 0, 1 - Math.exp(-dt * 6)); U.uSurge.value = this.surge;
    // Lockdown: the mains cut out, red emergency lights sweep up the tower, then
    // the power comes back floor by floor
    const down = en.lockdown > 0 && !this.cine, since = LOCKDOWN - en.lockdown; this.alarm = down && since > 0.45 && en.lockdown > 0.9 ? 1 : 0;
    U.uRoom.value[0].set(1.0, 0.56, 0.26, U.uDark.value < 0.5 ? 0 : 0.95);
    for (let i = 1; i < 10; i++) {
      const f = this.floorOrder[i - 1], r = U.uRoom.value[i];
      if (!f) { r.w = 0; continue; }
      const age = t - f.born, on = !f.landed ? 0.35 : age < 1.8 && this.t > 2.5 ? (Math.sin(age * 40) > 0 ? 1 : 0.3) : 1;
      tmpC.set(ROOM[f.id][2]); r.set(tmpC.r, tmpC.g, tmpC.b, on * (1 + this.surge * 0.35 + f.press * 0.25));
      if (f.dark) r.w = 0;
      else if (down && since <= 0.45) r.w *= Math.sin(t * 90 + i * 2) > 0.2 ? 1 : 0.12;
      else if (down && en.lockdown > 0.9 - i * 0.09) r.set(1, 0.1, 0.09, 0.35 + 0.75 * Math.max(0, Math.sin(t * 6 - i * 0.7)));
    }
    for (let i = 0; i < 6; i++) {
      const L = this.lights[i];
      if (!L) { U.uDL.value[i].w = 0; continue; }
      L.age += dt; const u = 1 - L.age / L.life; U.uDL.value[i].set(L.x, L.y, L.z, u > 0 ? L.r : 0); U.uDC.value[i].set(L.color).multiplyScalar(Math.max(0, u) * L.gain);
    }
    this.lights = this.lights.filter(L => L.age < L.life);
    // The band listens to the game, a few times a second
    if ((this.earIn = (this.earIn || 0) - dt) <= 0) { this.earIn = 0.25; MUSIC.mood({ energy: en.frenzyTimer > 0 ? 1 : en.leverHeld ? 0.35 : 0, boss: !this.cine && en.enemies.some(e => e.type === 'boss') ? 1 : 0, hush: down ? 1 : 0 }); }
    this.rain.material.uniforms.uT.value = this.air.material.uniforms.uT.value = t;
    this.hurt = Math.max(0, this.hurt - dt * 1.3); this.flash = Math.max(0, this.flash - dt * 1.8);
    const c = this.comp.uniforms; c.uT.value = t; c.uSurge.value = this.surge; c.uFlash.value = this.flash;
    c.uHurt.value = Math.max(this.hurt, down ? Math.min(1, en.lockdown) * (0.3 + 0.2 * Math.sin(t * 6)) : 0);
  }

  draw() {
    const g = this.gl; g.info.reset();
    const streetOn = v2(0, 2) > this.camV - this.ah / K / 2;
    this.street.visible = streetOn; this.streetU.uReflOn.value = streetOn ? 1 : 0;
    if (streetOn) {
      // Mirror pass: the same world, upside down, seen only through puddles
      const hide = [this.sky.mesh, this.street, this.shield, this.glow.mesh, this.rain, this.air], was = hide.map(o => o.visible);
      hide.forEach(o => { o.visible = false; });
      this.floorOrder.forEach((f, i) => { f.g.visible = i < 2; });
      this.world.scale.y = -1; this.U.uMirror.value = -1;
      g.setRenderTarget(this.refl); g.setClearColor(tmpC.copy(this.pal[2]).multiplyScalar(0.10), 1); g.clear(); g.render(this.scene, this.cam);
      this.world.scale.y = 1; this.U.uMirror.value = 1;
      this.floorOrder.forEach(f => { f.g.visible = true; }); hide.forEach((o, i) => { o.visible = was[i]; });
    }
    // Skip floors that are off screen
    const lo = this.camV - this.ah / K / 2 - 3.5, hi = this.camV + this.ah / K / 2 + 1;
    for (const f of this.floorOrder) f.shown = f.g.position.y * CP > lo && f.g.position.y * CP < hi;
    g.setRenderTarget(this.rt); g.setClearColor(0x000000, 1); g.clear(); g.render(this.scene, this.cam);

    const b = this.blur.uniforms, half = this.b1a, qt = this.b2a;
    b.uTh.value = 0.85; b.uS.value = this.rt.texture; b.uD.value.set(1 / half.width, 0); this.pass(this.blur, this.b1b);
    b.uTh.value = 0; b.uS.value = this.b1b.texture; b.uD.value.set(0, 1 / half.height); this.pass(this.blur, this.b1a);
    b.uS.value = this.b1a.texture; b.uD.value.set(1 / qt.width, 0); this.pass(this.blur, this.b2b);
    b.uS.value = this.b2b.texture; b.uD.value.set(0, 1 / qt.height); this.pass(this.blur, this.b2a);
    this.pass(this.comp, null);
  }

  // ==== Pixel overlay: floor plates, HP bars, floating numbers ================
  text(str, x, y, color, scale = 1, outline = '#0b0a14') {
    const key = str + color + scale + outline; let c = this.textCache.get(key);
    if (!c) {
      if (this.textCache.size > 260) this.textCache.clear();
      c = document.createElement('canvas'); c.width = (textWidth(str) + 2) * scale; c.height = 7 * scale;
      drawText(c.getContext('2d'), str, scale, scale, color, scale, outline); this.textCache.set(key, c);
    }
    this.octx.drawImage(c, Math.round(x - scale), Math.round(y - scale));
  }
  drawOverlay(dt) {
    const o = this.octx, en = this.engine; o.clearRect(0, 0, this.aw, this.ah);
    const c = this.cine, ghost = c && c.phase !== 'rise';
    for (const f of this.floorOrder) {
      if (ghost) continue;
      const l = this.project(-W / 2 + 0.05, f.g.position.y, D / 2 + 0.1), r = this.project(W / 2 - 0.05, 0, 0);
      const x0 = Math.round(l.x), x1 = Math.round(r.x), y = Math.round(l.y) + 1;
      if (y < -10 || y > this.ah + 10) continue;
      const n = en.machines[f.id] || 0, mi = en.getMachineMilestoneInfo(f.id), lv = 'LV ' + n;
      this.text(f.machine.short.toUpperCase(), x0 + 1, y, f.machine.color, 1, null);
      this.text(lv, x1 - textWidth(lv) - 1, y, '#ffe6b0', 1, null);
      const a = x0 + textWidth(f.machine.short) + 6, b = x1 - textWidth(lv) - 6, w = b - a;
      if (w > 10 && mi.next) {
        const cells = Math.floor(w / 4), on = Math.round(cells * clamp((n - mi.prev) / (mi.next - mi.prev), 0, 1));
        for (let i = 0; i < cells; i++) { o.fillStyle = i < on ? f.machine.color : '#15162c'; o.fillRect(a + i * 4, y + 1, 3, 3); }
      }
    }
    if (c) this.drawCine(o, c);
    // Roof plate: where you are, and how far the raid has come
    if (!c) {
    const rl = this.project(-W / 2 + 0.05, this.roof.position.y, D / 2 + 0.2), rr = this.project(W / 2 - 0.05, 0, 0), wv = 'WAVE ' + en.wave;
    this.text(en.getDistrict().name.toUpperCase(), rl.x + 1, Math.round(rl.y) + 1, '#ffb45a', 1, null);
    this.text(wv, rr.x - textWidth(wv) - 1, Math.round(rl.y) + 1, '#ff8aa8', 1, null);
    }
    for (const e of en.enemies) {
      const p = this.enemyPos.get(e.id); if (!p || (e.hp >= e.max && e.type !== 'boss')) continue;
      const q = this.project(p.x, p.y + (e.type === 'boss' ? 1.2 : e.type === 'tank' ? 0.75 : 0.5), 0.7), w = e.type === 'boss' ? 46 : 13, x = Math.round(q.x - w / 2), y = Math.round(q.y);
      o.fillStyle = '#0b0a14'; o.fillRect(x - 1, y - 1, w + 2, 4); o.fillStyle = '#4a1f38'; o.fillRect(x, y, w, 2);
      o.fillStyle = e.type === 'boss' ? '#ffb45a' : '#ff4f6e'; o.fillRect(x, y, Math.max(1, Math.round(w * clamp(e.hp / e.max, 0, 1))), 2);
    }
    this.truckState.forEach((s, i) => {
      if (s.phase !== 'load') return;
      const q = this.project(s.x - 0.3, 1.75, s.z), w = 22, x = Math.round(q.x - w / 2), y = Math.round(q.y), u = clamp(1 - s.t / (11 + i * 2.3), 0, 1);
      o.fillStyle = '#0b0a14'; o.fillRect(x - 1, y - 1, w + 2, 4); o.fillStyle = '#ffd24a'; o.fillRect(x, y, Math.round(w * u), 2);
    });
    if (this.courierAt) { const q = this.project(...this.courierAt); if (Math.sin(this.t * 7) > -0.3) this.text('TAP!', q.x - 7, q.y + 13, '#ffe08a', 1); }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; f.age += dt; const life = f.scale > 1 ? 1.5 : 1.0;
      if (f.age > life) { this.floats.splice(i, 1); continue; }
      if (c || (f.age > life * 0.8 && Math.floor(f.age * 30) % 2)) continue;
      const q = this.project(f.x, f.y, f.z), w = textWidth(f.text) * f.scale;
      this.text(f.text, clamp(q.x - w / 2, 2, this.aw - w - 2), q.y - ease(Math.min(1, f.age / 0.8)) * 16, f.color, f.scale);
    }
  }

  drawCine(o, c) {
    const mid = this.aw / 2 + this.offX, line = (s, y, col, k) => this.text(s, Math.round(mid - textWidth(s) * k / 2), Math.round(y), col, k);
    const fit = (s, want) => clamp(Math.floor((this.aw - 12) / textWidth(s)), 1, want), top = this.ah * 0.17;
    if (c.phase === 'rise') {
      if (c.t < 0.35) return;
      const name = c.info.name.toUpperCase(), k = fit(name, 3), n = Math.min(name.length, Math.floor((c.t - 0.35) * 26)), x = Math.round(mid - textWidth(name) * k / 2);
      this.text(name.slice(0, n), x, Math.round(top), '#ffd24a', k);
      if (c.t > 0.95) line(c.info.gain, top + k * 7 + 6, '#c9a4ff', fit(c.info.gain, 2));
    } else {
      const s = 'POWERING DOWN', k = fit(s, 2); if (c.all > 0.75) line(s.slice(0, Math.min(s.length, Math.floor((c.all - 0.75) * 24))), top, '#ff8aa8', k);
    }
    if (Math.sin(this.t * 6) > -0.4) line('TAP TO SKIP', this.ah - 16, '#8f88b8', 1);
  }

  // Shop pictures: the real models, photographed through the same pixel pipeline.
  // `list` is [[id, group], ...]; every group stands on y = 0.
  photograph(list, N, mid) {
    const px = new Uint8Array(N * N * 4), out = {}, U = this.U, c = this.comp.uniforms;
    const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    rt.depthTexture = new THREE.DepthTexture(N, N, THREE.UnsignedIntType);
    const flat = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }), black = new THREE.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
    const scene = new THREE.Scene(), half = N / K / 2, cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 101), vy = v2(GH + mid, 0);
    cam.position.set(0, vy * CP + 50 * SP, -vy * SP + 50 * CP); cam.rotation.set(-PITCH, 0, 0);
    const keep = [U.uTop.value, U.uRoom.value[1].clone(), U.uDark.value]; U.uTop.value = 99; U.uDark.value = 999; U.uRoom.value[1].set(1, 0.92, 0.84, 1.05); U.uBelt.value = 0;
    Object.assign(c.uRes.value, { x: N, y: N }); c.uS.value = rt.texture; c.uZ.value = rt.depthTexture; c.uB1.value = c.uB2.value = black; c.uCut.value = 1; c.uFlash.value = c.uHurt.value = c.uSurge.value = 0;
    for (const [id, g] of list) {
      g.position.y = GH; scene.add(g);
      this.gl.setRenderTarget(rt); this.gl.setClearColor(0, 1); this.gl.clear(); this.gl.render(scene, cam);
      this.pass(this.comp, flat);
      this.gl.readRenderTargetPixels(flat, 0, 0, N, N, px);
      const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N);
      for (let j = 0; j < N; j++) im.data.set(px.subarray((N - 1 - j) * N * 4, (N - j) * N * 4), j * N * 4);
      x.putImageData(im, 0, 0); out[id] = cv.toDataURL();
      scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    }
    U.uTop.value = keep[0]; U.uRoom.value[1].copy(keep[1]); U.uDark.value = keep[2]; c.uCut.value = 0;
    rt.depthTexture.dispose(); rt.dispose(); flat.dispose(); black.dispose(); this.resize();
    return out;
  }
  machineThumbs() {
    return this.photograph(MACHINES.map(m => {
      const mod = MACHINE_MODELS[m.id], g = new THREE.Group(), p = mod.pose(0.4, 0);
      const a = new THREE.Mesh(kitGeo(k => mod.stat(k, m.color)), this.mat), b = new THREE.Mesh(kitGeo(k => mod.move(k, m.color)), this.mat);
      b.position.set(p.x || 0, p.y || 0, p.z || 0); b.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); g.add(a, b);
      return [m.id, g];
    }), 42, 0.96);
  }
  sentryPhoto(look) {
    const g = new THREE.Group(), t = look.tiers, gun = kitGeo(buildGun, t), s = gunScale(t);
    g.add(new THREE.Mesh(kitGeo(buildSentryBase, t), this.mat));
    for (const [x, y, z] of gunSpots(t)) {
      const m = new THREE.Mesh(gun, this.mat); m.position.set(x, y, z); m.rotation.z = -0.1 - x * 0.12; m.scale.setScalar(s); g.add(m);
    }
    if (t.halo) { const [x, y, z] = gunSpots(t)[0], h = new THREE.Mesh(kitGeo(buildHalo), this.mat); h.position.set(x, y + 0.04, z); h.rotation.set(0.3, 0.4, 0.1); g.add(h); }
    return this.photograph([['s', g]], 176, 0.8).s;
  }

  dispose() { window.removeEventListener('resize', this.onResize); this.gl.dispose(); }
}
