// ============================================================================
// NEONFORGE — Procedural audio (no sample files)
// ============================================================================
class SoundSynth {
  constructor() {
    this.enabled = true;
    try { this.enabled = localStorage.getItem('neonforge_sound') !== 'off'; } catch (_) {}
    this.lastPlayed = {};
    this.ctx = null;
    this.ambStarted = false;
    this.ambGain = null;
    this.noiseBuf = null;
  }
  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      // 'ambient' lets the player's own podcast keep going, and obeys the silent switch
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (_) {}
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      MUSIC.attach(this.ctx);
      // Effects sit in front of the music; the limiter catches pile-ups in big fights
      this.bus = this.ctx.createGain(); this.bus.gain.value = 1.5;
      const lim = this.ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.15;
      this.bus.connect(lim); lim.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ctx && !this.ambStarted) this.startAmbience();
    if (this.ctx) MUSIC.play();
  }
  ensureNoiseBuf() {
    if (this.noiseBuf || !this.ctx) return this.noiseBuf;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.02) * 0.55;
    }
    this.noiseBuf = buf;
    return buf;
  }
  startAmbience() {
    if (!this.ctx || this.ambStarted) return;
    this.ambStarted = true;
    try {
      const master = this.ctx.createGain();
      master.gain.value = this.enabled ? 0.24 : 0.0001;
      master.connect(this.ctx.destination);
      this.ambGain = master;

      // 1. Soft filtered rain-on-window pink noise
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = this.ensureNoiseBuf();
      rainSrc.loop = true;
      const rainFilt = this.ctx.createBiquadFilter();
      rainFilt.type = 'bandpass';
      rainFilt.frequency.value = 980;
      rainFilt.Q.value = 0.65;
      const rainGain = this.ctx.createGain();
      rainGain.gain.value = 0.012 + 0.073 * (this.rain ?? 1); this.rainGain = rainGain;
      rainSrc.connect(rainFilt);
      rainFilt.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();

      // 2. Warm distant Lower-Levels generator hum (56 Hz + subtle 112 Hz harmonic)
      const hum = this.ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = this.humHz(); this.hum = hum;
      const humGain = this.ctx.createGain();
      humGain.gain.value = 0.055;
      hum.connect(humGain);
      humGain.connect(master);
      hum.start();

      const sub = this.ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.value = this.humHz() * 2; this.humSub = sub;
      const subFilt = this.ctx.createBiquadFilter();
      subFilt.type = 'lowpass';
      subFilt.frequency.value = 190;
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.024;
      sub.connect(subFilt);
      subFilt.connect(subGain);
      subGain.connect(master);
      sub.start();
    } catch (_) {}
  }
  // The generators hum in the key of the district's music
  humHz() { const m = MUSIC_ROOTS[(this.place || 0) % MUSIC_ROOTS.length]; return 440 * Math.pow(2, ((m > 40 ? m - 12 : m) - 69) / 12); }
  // Rain is only heard where it rains
  setPlace(d, rain) {
    this.place = d; this.rain = rain;
    if (this.hum) { const t = this.ctx.currentTime; this.hum.frequency.setTargetAtTime(this.humHz(), t, 0.6); this.humSub.frequency.setTargetAtTime(this.humHz() * 2, t, 0.6); }
    MUSIC.go(d);
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(0.012 + 0.073 * rain, this.ctx.currentTime, 0.8);
  }
  toggle() {
    this.enabled = !this.enabled;
    try { localStorage.setItem('neonforge_sound', this.enabled ? 'on' : 'off'); } catch (_) {}
    if (this.ambGain && this.ctx) {
      this.ambGain.gain.setTargetAtTime(this.enabled ? 0.24 : 0.0001, this.ctx.currentTime, 0.08);
    }
    return this.enabled;
  }
  play(kind) {
    if (!this.enabled || !this.unlocked || document.hidden) return;
    // Frequent sounds are rate-limited so a busy factory never turns into noise.
    const gap = { shot: 90, shot_heavy: 90, shot_plasma: 110, shot_rail: 130, kill: 110, tap: 60, buy: 45 }[kind] || 0;
    const wall = performance.now();
    if (gap && wall - (this.lastPlayed[kind] || 0) < gap) return;
    this.lastPlayed[kind] = wall;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = (type, f1, f2, dur, vol = 0.07, delay = 0) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, now + delay);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + delay + dur);
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      o.connect(g);
      g.connect(this.bus);
      o.start(now + delay);
      o.stop(now + delay + dur);
    };
    const noiseBurst = (dur, freq = 1400, vol = 0.08, delay = 0) => {
      const buf = this.ensureNoiseBuf();
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(freq, now + delay);
      filt.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 0.28), now + delay + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.bus);
      src.start(now + delay);
      src.stop(now + delay + dur);
    };

    if (kind === 'tap') {
      osc('triangle', 210, 340, 0.05, 0.045);
      osc('square', 110, 82, 0.035, 0.02);
    } else if (kind === 'switch') {
      osc('square', 320, 140, 0.045, 0.065);
      osc('triangle', 540, 380, 0.035, 0.04, 0.02);
    } else if (kind === 'lever_pull') {
      osc('sawtooth', 145, 48, 0.14, 0.09);
      osc('square', 84, 56, 0.10, 0.065, 0.025);
      osc('triangle', 260, 420, 0.08, 0.04, 0.045);
    } else if (kind === 'lever_release') {
      osc('triangle', 200, 115, 0.08, 0.05);
      osc('square', 120, 175, 0.04, 0.025, 0.025);
    } else if (kind === 'steam_vent') {
      // Pressurized pneumatic steam hiss + deep bass thump + golden chime!
      noiseBurst(0.42, 2200, 0.16, 0);
      osc('sawtooth', 130, 42, 0.22, 0.11, 0);
      osc('triangle', 523, 784, 0.14, 0.065, 0.06);
      osc('triangle', 784, 1046, 0.18, 0.055, 0.14);
    } else if (kind === 'overheat') {
      noiseBurst(0.32, 1600, 0.12, 0);
      osc('sawtooth', 320, 180, 0.16, 0.07, 0);
      osc('sawtooth', 260, 140, 0.18, 0.07, 0.18);
    } else if (kind === 'truck_pay') {
      osc('triangle', 587, 587, 0.06, 0.04, 0);
      osc('triangle', 880, 900, 0.11, 0.045, 0.05);
    } else if (kind === 'radio_call') {
      noiseBurst(0.08, 1900, 0.06, 0);
      osc('square', 920, 920, 0.07, 0.05, 0.06);
      osc('square', 1180, 1180, 0.09, 0.05, 0.16);
      noiseBurst(0.06, 1700, 0.045, 0.25);
    } else if (kind === 'shift_clear') {
      [261.6, 329.6, 392.0, 523.2, 659.2].forEach((f, i) => osc('triangle', f, f * 1.006, 0.26, 0.065, i * 0.07));
      osc('sawtooth', 130.8, 130.8, 0.36, 0.055, 0.04);
    } else if (kind === 'crit') {
      osc('square', 460, 920, 0.09, 0.06);
      osc('triangle', 680, 1180, 0.11, 0.045, 0.035);
    } else if (kind === 'buy') {
      osc('square', 280, 410, 0.065, 0.055);
      osc('square', 410, 590, 0.08, 0.045, 0.045);
    } else if (kind === 'upgrade') {
      osc('triangle', 340, 460, 0.09, 0.06);
      osc('triangle', 460, 580, 0.09, 0.06, 0.075);
      osc('triangle', 580, 720, 0.14, 0.07, 0.15);
    } else if (kind === 'milestone' || kind === 'medal') {
      [440, 554, 659, 880].forEach((f, i) => osc('square', f, f * 1.01, 0.13, 0.055, i * 0.065));
    } else if (kind === 'shot') {
      osc('square', 880 + Math.random() * 120, 240, 0.045, 0.012);
    } else if (kind === 'shot_heavy') {
      osc('square', 620 + Math.random() * 90, 150, 0.06, 0.015);
    } else if (kind === 'shot_plasma') {
      osc('triangle', 420 + Math.random() * 60, 1250, 0.09, 0.022);
    } else if (kind === 'shot_rail') {
      osc('sawtooth', 1700, 90, 0.12, 0.013);
      noiseBurst(0.07, 2600, 0.016);
    } else if (kind === 'kill') {
      noiseBurst(0.12, 900, 0.045);
      osc('square', 200, 60, 0.09, 0.02);
    } else if (kind === 'boss_down') {
      noiseBurst(0.5, 700, 0.16);
      osc('sawtooth', 180, 36, 0.45, 0.09);
      [392, 523, 659, 784].forEach((f, i) => osc('triangle', f, f, 0.18, 0.05, 0.12 + i * 0.07));
    } else if (kind === 'breach') {
      noiseBurst(0.45, 500, 0.15);
      osc('sawtooth', 300, 90, 0.35, 0.08);
      [2100, 2900, 1700, 2500].forEach((f, i) => osc('triangle', f, f * 0.6, 0.09, 0.03, 0.03 + i * 0.05));   // glass
      for (let i = 0; i < 3; i++) { osc('square', 330, 330, 0.26, 0.022, 0.6 + i * 0.8); osc('square', 247, 247, 0.3, 0.022, 0.92 + i * 0.8); }   // siren
    } else if (kind === 'shield_up') {
      osc('triangle', 220, 880, 0.3, 0.05);
      osc('sine', 1320, 1320, 0.25, 0.03, 0.22);
    } else if (kind === 'power_off') {
      osc('sine', 120, 48, 0.12, 0.13);
      noiseBurst(0.05, 700, 0.07);
      osc('sawtooth', 240, 60, 0.18, 0.025, 0.02);
    } else if (kind === 'collapse') {
      noiseBurst(0.9, 420, 0.17);
      osc('sawtooth', 90, 28, 0.8, 0.09);
    } else if (kind === 'rise') {
      osc('sawtooth', 55, 220, 0.7, 0.05);
      [220, 277, 330, 440, 554, 659].forEach((f, i) => osc('triangle', f, f * 1.01, 0.32, 0.055, 0.3 + i * 0.09));
    } else if (kind === 'built') {
      osc('sine', 70, 38, 0.3, 0.2);
      noiseBurst(0.25, 500, 0.12);
      [330, 440, 554, 740].forEach((f, i) => osc('triangle', f, f, 0.16, 0.05, 0.12 + i * 0.06));
    } else if (kind === 'drone' || kind === 'golden') {
      osc('sawtooth', 760, 200, 0.15, 0.075);
      osc('square', 520, 1080, 0.13, 0.055, 0.055);
    } else if (kind === 'reboot') {
      osc('sawtooth', 220, 30, 1.1, 0.07);
      osc('triangle', 660, 110, 0.9, 0.05);
    }
  }
}
window.SFX = new SoundSynth();
// Phones only allow audio after a touch.
const wantAudio = () => SFX.enabled || MUSIC.on;
const unlockAudio = () => { SFX.unlocked = true; if (wantAudio()) SFX.init(); };
window.addEventListener('pointerdown', unlockAudio, { passive: true });
window.addEventListener('keydown', unlockAudio);
document.addEventListener('visibilitychange', () => {
  if (!SFX.ctx) return;
  if (document.hidden) SFX.ctx.suspend().catch(() => {}); else if (wantAudio()) SFX.ctx.resume().catch(() => {});
});
