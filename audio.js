// =========================================================================
// CINEMATIC ORCHESTRAL WEB AUDIO API TRAILER SCORE + FOLEY SFX
// =========================================================================
export class TrailerAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.lastStep = -1;
    this.lastHoof = -1;
    this.curShot = 0;
    this.master = null;
    this.padOscs = [];
    this.padFilter = null;
    this.noise = null;
  }

  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 5.5;
      this.master = ctx.createGain();
      this.master.gain.value = 0.78;
      comp.connect(this.master);
      this.master.connect(ctx.destination);

      // Cathedral / concert hall impulse response
      const len = Math.floor(ctx.sampleRate * 3.2);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.3);
        }
      }
      const rev = ctx.createConvolver();
      rev.buffer = ir;
      const revG = ctx.createGain();
      revG.gain.value = 0.46;
      rev.connect(revG);
      revG.connect(comp);

      this.bgm = ctx.createGain();
      this.bgm.gain.value = 0.46;
      this.bgm.connect(comp);
      this.bgm.connect(rev);

      this.sfx = ctx.createGain();
      this.sfx.gain.value = 0.82;
      this.sfx.connect(comp);
      this.sfx.connect(rev);

      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      this.noise = nb;

      // Lush 6-voice orchestral string ensemble pad
      this.padFilter = ctx.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 580;
      this.padFilter.Q.value = 1.2;
      this.padFilter.connect(this.bgm);

      [38, 50, 57, 62, 65, 69].forEach((m, i) => {
        const o = ctx.createOscillator();
        o.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        o.frequency.value = this._hz(m);
        o.detune.value = (i - 2.5) * 6.5;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.11 : 0.068;
        o.connect(g);
        g.connect(this.padFilter);
        o.start();
        this.padOscs.push(o);
      });
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.78, this.ctx.currentTime, 0.1);
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    return false;
  }

  toggle() {
    return this.enabled ? this.disable() : this.enable();
  }

  _hz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  _braam(notes = [38, 45, 50], amp = 0.3, dur = 2.8) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(120, t0);
    f.frequency.exponentialRampToValueAtTime(1950, t0 + 0.16);
    f.frequency.exponentialRampToValueAtTime(180, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    f.connect(g);
    g.connect(this.sfx);
    notes.forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = this._hz(m);
      o.detune.value = (i - 1) * 11;
      o.connect(f);
      o.start(t0);
      o.stop(t0 + dur + 0.12);
    });
  }

  _horn(midi, amp = 0.16, dur = 1.6, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(320, t0);
    f.frequency.linearRampToValueAtTime(1450, t0 + 0.28);
    f.frequency.exponentialRampToValueAtTime(620, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.14);
    g.gain.setValueAtTime(amp * 0.85, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    f.connect(g);
    g.connect(this.bgm);
    [-6, 6].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = this._hz(midi);
      o.detune.value = det;
      o.connect(f);
      o.start(t0);
      o.stop(t0 + dur + 0.08);
    });
  }

  _timpani(amp = 0.44, pitch = 118) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(pitch, t0);
    o.frequency.exponentialRampToValueAtTime(40, t0 + 0.22);
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
    o.connect(g);
    g.connect(this.bgm);
    o.start(t0);
    o.stop(t0 + 0.9);
  }

  _harp(m, amp = 0.12, dur = 2.4) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = this._hz(m);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(this.bgm);
    o.start(t0);
    o.stop(t0 + dur + 0.06);
  }

  _swordUnsheathe() {
    const ctx = this.ctx, t0 = ctx.currentTime;
    // Metallic shimmer + bandpass scrape
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 14;
    bp.frequency.setValueAtTime(1800, t0);
    bp.frequency.exponentialRampToValueAtTime(5400, t0 + 0.55);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, t0);
    ng.gain.linearRampToValueAtTime(0.26, t0 + 0.12);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
    src.connect(bp); bp.connect(ng); ng.connect(this.sfx);
    src.start(t0); src.stop(t0 + 0.9);

    [2637, 3951, 5274].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t0 + 0.06);
      o.frequency.exponentialRampToValueAtTime(freq * 1.015, t0 + 1.4);
      g.gain.setValueAtTime(0.001, t0 + 0.06);
      g.gain.linearRampToValueAtTime(0.08 / (i + 1), t0 + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.6);
      o.connect(g); g.connect(this.sfx);
      o.start(t0 + 0.06); o.stop(t0 + 1.7);
    });
  }

  _hoofBeat(amp = 0.12) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 260 + Math.random() * 140;
    lp.Q.value = 2.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
    src.connect(lp); lp.connect(g); g.connect(this.sfx);
    src.start(t0); src.stop(t0 + 0.1);
  }

  update(t, shotId, playing) {
    if (!this.enabled || !this.ctx || !playing) return;
    const now = this.ctx.currentTime;
    if (shotId !== this.curShot) {
      this.curShot = shotId;
      const chords = {
        1: [38, 50, 57, 62, 69, 74],
        2: [43, 50, 55, 59, 62, 67],
        3: [38, 45, 50, 57, 62, 65],
        4: [36, 42, 48, 54, 60, 63],
        5: [33, 39, 45, 51, 57, 60],
        6: [38, 45, 50, 53, 57, 62],
        7: [43, 50, 55, 59, 67, 71],
        8: [46, 53, 58, 62, 65, 70],
        9: [38, 45, 50, 54, 57, 62],
        10: [50, 57, 62, 66, 69, 74],
        11: [36, 43, 48, 51, 55, 60],
        12: [38, 45, 50, 57, 62, 65],
        13: [38, 50, 54, 57, 62, 69],
      };
      const ch = chords[shotId] || chords[1];
      this.padOscs.forEach((o, i) => o.frequency.setTargetAtTime(this._hz(ch[i]), now, 0.42));
      this.padFilter.frequency.setTargetAtTime(
        shotId === 8 || shotId === 10 || shotId === 13 ? 2200 : (shotId === 4 || shotId === 5 ? 380 : 960),
        now, 0.45,
      );

      // Iconic cinematic shot transitions & heroic French horn motifs
      if (shotId === 2) {
        this._horn(55, 0.14, 1.5, 0.2);
        this._horn(62, 0.16, 2.2, 1.5);
      }
      if (shotId === 4 || shotId === 5 || shotId === 12) this._braam([33, 40, 45], 0.36, 3.0);
      if (shotId === 7) {
        this._horn(55, 0.14, 1.2, 0.1);
        this._horn(62, 0.16, 1.4, 1.1);
        this._horn(67, 0.18, 2.4, 2.3);
      }
      if (shotId === 8) {
        [62, 66, 69, 74, 78, 81].forEach((n, idx) => setTimeout(() => { if (this.enabled) this._harp(n, 0.14, 2.8); }, idx * 140));
        this._horn(58, 0.16, 2.6, 0.8);
      }
      if (shotId === 10) {
        this._swordUnsheathe();
        this._braam([38, 45, 50, 54], 0.34, 3.0);
        this._horn(62, 0.18, 1.8, 0.45);
        this._horn(69, 0.2, 2.6, 1.8);
      }
      if (shotId === 13) {
        this._braam([38, 45, 50, 54], 0.38, 3.8);
        this._horn(62, 0.16, 1.5, 0.6);
        this._horn(69, 0.18, 1.8, 1.8);
        this._horn(74, 0.2, 3.6, 3.2);
      }
    }

    // Rhythmic harp & orchestral percussion pulse
    const stepDur = shotId >= 7 && shotId <= 12 ? 0.42 : 0.88;
    const step = Math.floor(t / stepDur);
    if (step !== this.lastStep) {
      this.lastStep = step;
      if (shotId === 1 || shotId === 3 || shotId === 6 || shotId === 7 || shotId === 8) {
        const notes = shotId === 8 ? [62, 66, 69, 74] : (shotId === 6 ? [62, 65, 69, 74] : [62, 69, 65, 74]);
        this._harp(notes[step % 4], 0.085, 2.2);
      }
      if (shotId === 4 || shotId === 9 || shotId === 10 || shotId === 11 || shotId === 12) {
        this._timpani(shotId === 10 || shotId === 12 ? 0.44 : 0.28, step % 2 === 0 ? 118 : 96);
      }
    }

    // Galloping hoofbeats in Hyrule Field & Lake Crossing
    if (shotId === 2 || shotId === 7) {
      const hoofStep = Math.floor(t / 0.17);
      if (hoofStep !== this.lastHoof) {
        this.lastHoof = hoofStep;
        if (hoofStep % 4 !== 3) this._hoofBeat(hoofStep % 4 === 0 ? 0.11 : 0.07);
      }
    }
  }
}
