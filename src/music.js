// ============================================================================
// NEONFORGE — Music. Written by the game as it plays: no recordings, no loops.
// Each district has its own key, tempo, chords and band. The arrangement moves
// through sections so an hour of play never sits on one eight-bar loop, and it
// answers the game: Overdrive opens it up, a boss brings a pulse, a broken
// shield muffles everything.
// ============================================================================
const SCALE = {
  minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10]
};
// root = MIDI note of the bass. prog = scale degree per bar. Drum strings are
// sixteenths: x = hit, o = soft hit. form = order of eight-bar sections:
// a = pads and arpeggio, b = bass and drums join, c = melody on top, d = breath.
const TRACKS = [
  { name: 'Rain on the Loading Bay', bpm: 82, root: 38, scale: 'minor', prog: [0, 0, 5, 5, 2, 2, 6, 6], form: 'abbcbcda', pad: 'saw', bass: 'pluck', arp: 'tri', lead: 'soft', arpP: 'x..x..x...x..x..', bassP: 'x.....x...x.....', kick: 'x.........x.....', snare: '........x.......', hat: '..o...o...o...oo' },
  { name: 'Lanterns, 2 a.m.', bpm: 94, root: 45, scale: 'minor', prog: [0, 6, 5, 6, 0, 2, 5, 4], form: 'abcbcdbc', pad: 'reed', bass: 'round', arp: 'koto', lead: 'koto', penta: true, arpP: 'x.xx.x.xx.x.xx.x', bassP: 'x..x....x..x..x.', kick: 'x.....o.x.......', snare: '....o.......o..o', hat: 'o.oxo.oxo.oxo.ox' },
  { name: 'Glass, Reflected', bpm: 102, root: 42, scale: 'lydian', prog: [0, 0, 4, 4, 5, 5, 1, 1], form: 'abcbdbcb', pad: 'glass', bass: 'round', arp: 'bell', lead: 'bell', arpP: 'x..x..x..x..x.x.', bassP: 'x..x..x...x.....', kick: 'x...x...x...x...', snare: '....o.......o...', hat: '..x...x...x...xo' },
  { name: 'Countdown', bpm: 78, root: 40, scale: 'dorian', prog: [0, 0, 0, 3, 0, 0, 6, 3], form: 'aabcdbca', pad: 'glass', bass: 'sub', arp: 'tri', lead: 'soft', arpP: 'x.x.x.x.x.x.x.x.', bassP: 'x...........x...', kick: 'x.......x.o.....', snare: '........o.......', hat: '....o.......o...' },
  { name: 'Penthouse Drive', bpm: 112, root: 36, scale: 'minor', prog: [0, 0, 5, 5, 2, 2, 6, 4], form: 'bcbcdbcb', pad: 'saw', bass: 'octave', arp: 'square', lead: 'saw', arpP: 'x.x.xx.x.x.xx.x.', bassP: 'x.xxx.xxx.xxx.xx', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' },
  { name: 'Compliance', bpm: 92, root: 37, scale: 'phrygian', prog: [0, 0, 1, 0, 0, 0, 6, 1], form: 'abbcdbbc', pad: 'reed', bass: 'grit', arp: 'square', lead: 'reed', arpP: 'x...x..x...x..x.', bassP: 'x.xx..x.x.xx....', kick: 'x..x....x..x....', snare: '....x.......x.o.', hat: 'o.o.o.o.o.o.o.o.' },
  { name: 'Drip Dub', bpm: 72, root: 43, scale: 'dorian', prog: [0, 0, 3, 3, 0, 0, 4, 3], form: 'abbdcbbd', pad: 'organ', bass: 'sub', arp: 'drip', lead: 'soft', stab: '....x.......x...', arpP: '.....x.....x..x.', bassP: 'x..x..x.....x.x.', kick: 'x.........x.....', snare: '........x......o', hat: 'x.o.x.o.x.o.x.oo' },
  { name: 'Event Horizon', bpm: 64, root: 38, scale: 'lydian', prog: [0, 0, 1, 1, 5, 5, 4, 1], form: 'aacdabcd', pad: 'glass', bass: 'sub', arp: 'bell', lead: 'bell', arpP: 'x.....x.....x...', bassP: 'x...............', kick: 'x...............', snare: '................', hat: '........o.......' }
];
const MUSIC_ROOTS = TRACKS.map(t => t.root);
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

class Music {
  constructor() {
    this.on = true; try { this.on = localStorage.getItem('neonforge_music') !== 'off'; } catch (_) {}
    this.ctx = null; this.track = 0; this.step = 0; this.energy = 0; this.boss = 0; this.hush = 0; this.timer = null;
  }
  // The wiring: instruments -> tone filter -> glue -> speakers, with an echo on the side
  attach(ctx, out = ctx.destination) {
    if (this.ctx) return; this.ctx = ctx;
    const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.master = gain(0.0001); this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 9000; this.tone.Q.value = 0.4;
    this.glue = ctx.createDynamicsCompressor(); this.glue.threshold.value = -20; this.glue.ratio.value = 3; this.glue.attack.value = 0.012; this.glue.release.value = 0.22;
    this.tone.connect(this.glue); this.glue.connect(this.master); this.master.connect(out);
    this.duck = gain(1); this.duck.connect(this.tone);                       // pads and bass dip under the kick
    this.send = gain(1); const dl = this.dl = ctx.createDelay(1.5), dr = this.dr = ctx.createDelay(1.5), fb = gain(0.42), damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2400;
    const pan = v => { if (!ctx.createStereoPanner) return gain(1); const p = ctx.createStereoPanner(); p.pan.value = v; return p; }, pl = pan(-0.65), pr = pan(0.65), wet = gain(0.5);
    this.send.connect(dl); dl.connect(pl); dl.connect(dr); dr.connect(pr); dr.connect(damp); damp.connect(fb); fb.connect(dl); pl.connect(wet); pr.connect(wet); wet.connect(this.tone);
    const n = Math.floor(ctx.sampleRate * 0.5), b = this.noise = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = seeded(7); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
    this.load(this.track);
  }
  load(i) {
    this.track = i % TRACKS.length; const T = this.T = TRACKS[this.track]; this.sixteenth = 60 / T.bpm / 4; this.step = 0; this.riff = null; this.swing = [0.12, 0.16, 0, 0, 0, 0.06, 0.2, 0][this.track];
    if (this.ctx) { const t = this.ctx.currentTime; this.dl.delayTime.setValueAtTime(this.sixteenth * 3, t); this.dr.delayTime.setValueAtTime(this.sixteenth * 3, t); this.next = t + 0.12; }
  }
  fade(v, secs) { if (!this.ctx) return; const g = this.master.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(Math.max(0.0001, v), t, secs / 3); }
  level() { return LEVEL * (this.T.gain || 1); }
  play() { if (!this.on || !this.ctx || this.timer) return; this.next = Math.max(this.next || 0, this.ctx.currentTime + 0.08); this.fade(this.level(), 2.5); this.timer = setInterval(() => this.pump(), 90); }
  stop() { clearInterval(this.timer); this.timer = null; this.fade(0, 0.5); }
  toggle() { this.on = !this.on; try { localStorage.setItem('neonforge_music', this.on ? 'on' : 'off'); } catch (_) {} if (this.on) this.play(); else this.stop(); return this.on; }
  // Another district: let the last bar ring out, then start its own tune
  go(i, wait = 1.1) {
    i %= TRACKS.length; if (!this.ctx || !this.timer) { this.leaving = false; this.load(i); return; } if (i === this.track && !this.leaving) return;
    this.leaving = true; this.fade(0, 0.8); clearTimeout(this.moving); this.moving = setTimeout(() => { this.leaving = false; this.load(i); if (this.timer) this.fade(this.level(), 2); }, wait * 1000);
  }
  hold() { this.leaving = true; clearTimeout(this.moving); this.fade(0, 1.4); }     // the reboot takes the power out
  // Called by the game a few times a second
  mood({ energy = 0, boss = 0, hush = 0 }) {
    this.energy = energy; this.boss = boss;
    const f = hush ? 340 : 5200 + energy * 9000; if (this.ctx && f !== this.lastTone) { this.lastTone = f; this.tone.frequency.setTargetAtTime(f, this.ctx.currentTime, hush ? 0.08 : 0.7); } this.hush = hush;
  }
  pump(until) {
    if (!this.ctx || (this.leaving && !until)) return;
    const now = this.ctx.currentTime, end = until ?? now + 0.32; if (this.next < now - 0.2) this.next = now + 0.05;      // came back from sleep
    while (this.next < end) { this.tick(this.step, this.next + (this.step % 2 ? this.swing * this.sixteenth : 0)); this.step++; this.next += this.sixteenth; }
  }
  pitch(deg, oct = 0) { const s = SCALE[this.T.scale]; return this.T.root + 12 * (oct + Math.floor(deg / 7)) + s[((deg % 7) + 7) % 7]; }
  tick(n, t) {
    const T = this.T, s = n % 16, bar = Math.floor(n / 16), sec = Math.floor(bar / 8), part = T.form[sec % T.form.length], root = T.prog[bar % 8], six = this.sixteenth, late = bar % 8 === 7;
    const hit = (p, i = s) => (p[i] === 'x' ? 1 : p[i] === 'o' ? 0.5 : 0), full = part === 'b' || part === 'c', quiet = this.hush;
    if (s === 0) this.pad(t, root, six * 16, part === 'd' ? 1.15 : 1);
    if (T.stab && full && hit(T.stab)) for (const d of [0, 2, 4]) this.voice('organ', midi(this.pitch(root + d, 2)), t, 0.16, 0.05, { echo: 0.9 });
    if ((full || (part === 'd' && s === 0)) && hit(T.bassP)) this.bass(t, root, s, part === 'd' ? six * 12 : six * (T.bass === 'sub' ? 3.4 : T.bass === 'round' ? 2.4 : 1.6), hit(T.bassP));
    if (hit(T.arpP) && (part !== 'd' || s % 8 === 0)) {
      const up = [0, 2, 4, 7, 9, 7, 4, 2], q = Math.floor(n / 2) % 8, turn = Math.floor(bar / 2) % 3, d = up[(q + turn * 2) % 8], at = root + d > 12 ? root + d - 7 : root + d;
      this.voice(T.arp, midi(this.tame(at, 2)), t, six * 2.2, 0.082 * (part === 'a' ? 1.1 : 0.85) * (s % 4 ? 0.8 : 1), { echo: 0.45, pan: ((q % 4) - 1.5) * 0.3 });
    }
    if (part === 'c') this.melody(n, t, bar, sec, root);
    if (full && !quiet) {
      if (hit(T.kick)) this.kick(t, hit(T.kick)); if (hit(T.snare)) this.snare(t, hit(T.snare)); if (hit(T.hat)) this.hat(t, hit(T.hat), s % 8 === 6);
      if (late && s > 11 && s % 2 === 0) this.snare(t, 0.35 + (s - 12) * 0.08);                                  // a small fill into the next section
    } else if (part === 'a' && sec % T.form.length > 0 && !quiet && hit(T.hat)) this.hat(t, 0.4 * hit(T.hat));
    if (this.energy > 0.6 && !quiet) { if (s % 2) this.hat(t, 0.55); if (s % 4 === 0 && !hit(T.kick)) this.kick(t, 0.6); }
    if (this.boss && !quiet) { if (s % 4 === 0) this.voice('grit', midi(this.pitch(0, 0)), t, six * 1.5, 0.085, {}); if (s === 8 || s === 14) this.kick(t, 0.7); if (s === 0 && bar % 2 === 0) this.voice('reed', midi(this.pitch(1, 1)), t, six * 14, 0.035, { soft: 0.4 }); }
  }
  // Pentatonic districts drop the two notes that would sound Western
  tame(deg, oct) { if (this.T.penta) { const d = ((deg % 7) + 7) % 7; if (d === 1) deg -= 1; else if (d === 5) deg -= 1; } return this.pitch(deg, oct); }
  // Two-bar phrases in an A A' B A' shape, so there is a tune to remember
  melody(n, t, bar, sec, root) {
    const key = this.track * 1000 + Math.floor(sec / 2); if (this.riffKey !== key) { this.riffKey = key; this.riff = this.compose(seeded(key * 97 + 5)); }
    const phrase = [0, 1, 2, 1][Math.floor((bar % 8) / 2)], at = n % 32, note = this.riff[phrase].find(o => o.at === at); if (!note) return;
    let deg = note.deg; if (note.strong) { const c = [0, 2, 4, 7, 9].map(x => root + x), near = c.reduce((a, b) => (Math.abs(b - deg) < Math.abs(a - deg) ? b : a)); deg = near; }
    if (deg > 11) deg -= 7;
    this.voice(this.T.lead, midi(this.tame(deg, 2)), t, note.len * this.sixteenth, 0.108, { echo: 0.6, lead: true });
  }
  compose(r) {
    const RH = [[0, 6, 10, 16, 22, 26], [0, 4, 6, 12, 16, 20, 22], [0, 8, 14, 16, 24], [2, 6, 8, 14, 18, 22, 24], [0, 3, 6, 12, 16, 19, 22]], pick = a => a[Math.floor(r() * a.length)];
    const make = (rh, from) => { let d = from; return rh.map((at, i) => { d += pick([-2, -1, -1, 1, 1, 2, 0]); d = Math.max(2, Math.min(11, d)); return { at, deg: d, len: Math.min(6, ((rh[i + 1] ?? 32) - at) * 0.92), strong: at % 8 === 0 }; }); };
    const a = make(pick(RH), 7), a2 = a.map(o => ({ ...o })), end = make(pick(RH), 6); a2.slice(-2).forEach((o, i) => { o.deg = i ? 7 : o.deg + 1; o.strong = !!i; }); a2[a2.length - 1].len = 7; return [a, a2, end.map(o => ({ ...o, deg: o.deg + 1 }))];
  }

  // ---- Instruments ----------------------------------------------------------
  env(g, t, a, hold, rel, v) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, hold) + rel); }
  osc(type, f, t, end, to, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; }
  pad(t, root, dur, vol) {
    const c = this.ctx, k = this.T.pad, f = c.createBiquadFilter(), g = c.createGain(), end = t + dur + 1.3; f.type = 'lowpass'; f.Q.value = 0.6; const top = { saw: 950, glass: 2600, reed: 760, organ: 1100 }[k];
    f.frequency.setValueAtTime(top * 0.55, t); f.frequency.linearRampToValueAtTime(top * (1 + this.energy * 0.8), t + dur * 0.5); f.frequency.linearRampToValueAtTime(top * 0.55, end);
    this.env(g, t, dur * 0.22, dur * 0.88, 1.2, vol * { saw: 0.062, glass: 0.072, reed: 0.064, organ: 0.080 }[k]); f.connect(g); g.connect(this.duck); const e = c.createGain(); e.gain.value = 0.35; g.connect(e); e.connect(this.send);
    const ty = { saw: 'sawtooth', glass: 'triangle', reed: 'sawtooth', organ: 'triangle' }[k];
    [0, 4, 7 + 2, 7 + 6].slice(0, k === 'organ' ? 3 : 4).forEach((d, i) => { const hz = midi(this.tame(root + d, 1)); this.osc(ty, hz, t, end, f, i % 2 ? 7 : -7); if (k !== 'organ' && i < 3) this.osc(ty, hz, t, end, f, i % 2 ? -5 : 6); });
  }
  bass(t, root, s, dur, v) {
    const k = this.T.bass, oct = k === 'octave' && s % 4 === 2 ? 1 : 0, c = this.ctx; let m = this.pitch(root, oct); if (m > this.T.root + 9 + oct * 12) m -= 12; const hz = midi(m), g = c.createGain(), f = c.createBiquadFilter(), end = t + dur + 0.12;
    f.type = 'lowpass'; f.Q.value = k === 'grit' ? 5 : k === 'octave' ? 3 : 1.2; const top = { pluck: 900, round: 420, sub: 260, octave: 1500, grit: 1100 }[k]; f.frequency.setValueAtTime(top, t); f.frequency.exponentialRampToValueAtTime(Math.max(90, top * 0.25), t + dur);
    this.env(g, t, 0.008, dur * 0.6, dur * 0.4 + 0.08, v * { pluck: 0.13, round: 0.105, sub: 0.12, octave: 0.10, grit: 0.085 }[k]); f.connect(g); g.connect(this.duck);
    this.osc(k === 'round' || k === 'sub' ? 'triangle' : 'sawtooth', hz, t, end, f); if (k !== 'octave') this.osc('sine', hz, t, end, g);
    // Phone speakers cannot play the lowest octave, so hint at it one octave up
    const h = c.createGain(); h.gain.value = 0.22; h.connect(f); this.osc('square', hz * 2, t, end, h);
  }
  voice(k, hz, t, dur, vol, { echo = 0, pan = 0, soft = 0, lead = false } = {}) {
    const c = this.ctx, g = c.createGain(); let out = g; if (pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = pan; g.connect(out); } out.connect(this.tone);
    if (echo) { const e = c.createGain(); e.gain.value = echo; g.connect(e); e.connect(this.send); }
    if (k === 'tri') { this.env(g, t, 0.006, 0.03, dur, vol * 1.5); this.osc('triangle', hz, t, t + dur + 0.08, g); }
    else if (k === 'koto') { this.env(g, t, 0.003, 0.01, dur * 1.5 + 0.18, vol * 1.5); const o = this.osc('triangle', hz, t, t + dur * 1.5 + 0.25, g); o.frequency.setValueAtTime(hz * 1.022, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.05); const h = c.createGain(); h.connect(g); this.env(h, t, 0.002, 0.004, 0.09, 0.5); this.osc('square', hz * 2, t, t + 0.12, h); }
    else if (k === 'bell') { this.env(g, t, 0.003, 0.01, dur * 2 + 0.7, vol * 1.35); const end = t + dur * 2 + 0.8, o = this.osc('sine', hz, t, end, g), mg = c.createGain(); mg.gain.setValueAtTime(hz * 1.6, t); mg.gain.exponentialRampToValueAtTime(hz * 0.02 + 0.01, t + 0.35); mg.connect(o.frequency); this.osc('sine', hz * 3.01, t, end, mg); }
    else if (k === 'drip') { this.env(g, t, 0.003, 0.01, 0.16, vol * 1.9); const o = this.osc('sine', hz, t, t + 0.2, g); o.frequency.setValueAtTime(hz * 0.6, t); o.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.07); }
    else if (k === 'organ') { this.env(g, t, 0.006, dur * 0.7, 0.07, vol); this.osc('triangle', hz, t, t + dur + 0.1, g); this.osc('sine', hz * 2, t, t + dur + 0.1, g); }
    else {
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = k === 'grit' ? 6 : 1.5; f.connect(g); const end = t + dur + 0.3, top = { square: 1700, soft: 1500, saw: 2600, reed: 1300, grit: 700 }[k] || 1600;
      f.frequency.setValueAtTime(top, t); f.frequency.exponentialRampToValueAtTime(top * 0.45, t + dur + 0.1);
      this.env(g, t, soft || (lead ? 0.03 : 0.006), lead ? dur * 0.7 : dur * 0.3, lead ? 0.28 : dur * 0.7, vol * { square: 0.62, soft: 1.25, saw: 0.72, reed: 0.75, grit: 1 }[k]);
      const ty = k === 'square' ? 'square' : k === 'soft' ? 'triangle' : 'sawtooth', o = this.osc(ty, hz, t, end, f), o2 = k === 'square' ? null : this.osc(k === 'soft' ? 'square' : ty, hz, t, end, k === 'soft' ? (() => { const q = c.createGain(); q.gain.value = 0.16; q.connect(f); return q; })() : f, 9);
      if (lead && dur > 0.3) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.1; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(11, t + 0.4); l.connect(lg); for (const q of [o, o2]) if (q) lg.connect(q.detune); l.start(t); l.stop(end); }
    }
  }
  kick(t, v) {
    const g = this.ctx.createGain(); this.env(g, t, 0.003, 0.03, 0.2, 0.25 * v); g.connect(this.tone); const o = this.osc('sine', 130, t, t + 0.26, g); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.1);
    const d = this.duck.gain; d.setValueAtTime(1, t); d.linearRampToValueAtTime(1 - 0.35 * v, t + 0.012); d.linearRampToValueAtTime(1, t + 0.2);
  }
  hiss(t, dur, type, hz, q, vol) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = hz; f.Q.value = q; this.env(g, t, 0.002, 0.004, dur, vol); s.connect(f); f.connect(g); g.connect(this.tone); s.start(t, (t * 7.3) % 0.2, dur + 0.05); return g; }
  snare(t, v) { const g = this.hiss(t, 0.17, 'bandpass', 1900, 0.7, 0.16 * v); if (this.track === 4) { const e = this.ctx.createGain(); e.gain.value = 0.5; g.connect(e); e.connect(this.send); } const b = this.ctx.createGain(); this.env(b, t, 0.002, 0.01, 0.09, 0.10 * v); b.connect(this.tone); const o = this.osc('triangle', 210, t, t + 0.12, b); o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); }
  hat(t, v, open) { this.hiss(t, open ? 0.12 : 0.035, 'highpass', 7600, 0.5, 0.045 * v); }
}
const LEVEL = 0.3;
window.MUSIC = new Music();
