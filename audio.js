// =========================================================================
// CINEMATIC ORCHESTRA + CATHEDRAL FORMANT CHOIR + HARP + AMBIENCE (Web Audio)
// Vowel-formant choir pad, cello/viola body resonance, concert harp,
// noble French horn, pitched timpani, and natural environmental beds.
// =========================================================================

export class TrailerAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.curCut = -1;
    this.lastStep = -1;
    this.lastDrip = -1;
    this.prevT = -0.01;

    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.ambBus = null;
    this.noiseBuf = null;
    this.pinkBuf = null;

    this.strings = [];
    this.choirVoices = [];
    this.strFilter = null;
    this.strGain = null;
    this.choirGain = null;

    this.windGain = null;
    this.windFilter = null;
    this.waterGain = null;
  }

  _hz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      const masterEq = ctx.createBiquadFilter();
      masterEq.type = 'lowshelf';
      masterEq.frequency.value = 105;
      masterEq.gain.value = 3.0;

      const highWarmth = ctx.createBiquadFilter();
      highWarmth.type = 'highshelf';
      highWarmth.frequency.value = 4800;
      highWarmth.gain.value = -2.5;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 22;
      comp.ratio.value = 4.0;
      comp.attack.value = 0.012;
      comp.release.value = 0.28;

      this.master = ctx.createGain();
      this.master.gain.value = 0.85;
      masterEq.connect(highWarmth);
      highWarmth.connect(comp);
      comp.connect(this.master);
      this.master.connect(ctx.destination);

      // Lush 4.2s Cathedral / Concert-Hall Convolution Reverb
      const irLen = Math.floor(ctx.sampleRate * 4.2);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp1 = 0, lp2 = 0;
        for (let i = 0; i < irLen; i++) {
          const tNorm = i / irLen;
          const preDelay = i < ctx.sampleRate * 0.028 ? (i / (ctx.sampleRate * 0.028)) : 1.0;
          const env = Math.pow(1 - tNorm, 2.8) * preDelay;
          const w = (Math.random() * 2 - 1) * env;
          lp1 = lp1 * 0.72 + w * 0.28;
          lp2 = lp2 * 0.65 + lp1 * 0.35;
          d[i] = lp2;
        }
      }
      const reverb = ctx.createConvolver();
      reverb.buffer = ir;
      const revGain = ctx.createGain();
      revGain.gain.value = 0.62;
      reverb.connect(revGain);
      revGain.connect(masterEq);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.72;
      this.musicBus.connect(masterEq);
      this.musicBus.connect(reverb);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.82;
      this.sfxBus.connect(masterEq);
      this.sfxBus.connect(reverb);

      this.ambBus = ctx.createGain();
      this.ambBus.gain.value = 0.50;
      this.ambBus.connect(masterEq);

      // White & Pink noise buffers (4s seamless)
      const nLen = ctx.sampleRate * 4;
      this.noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      this.pinkBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const wn = this.noiseBuf.getChannelData(0);
      const pn = this.pinkBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < nLen; i++) {
        const white = Math.random() * 2 - 1;
        wn[i] = white;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        pn[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }

      // --- 1. Formant-Filtered Warm Cello & Viola Section (Zero harsh saw buzz!) ---
      this.strFilter = ctx.createBiquadFilter();
      this.strFilter.type = 'lowpass';
      this.strFilter.frequency.value = 540;
      this.strFilter.Q.value = 0.55;

      const celloWood1 = ctx.createBiquadFilter();
      celloWood1.type = 'peaking';
      celloWood1.frequency.value = 235;
      celloWood1.Q.value = 1.6;
      celloWood1.gain.value = 4.5;

      const celloWood2 = ctx.createBiquadFilter();
      celloWood2.type = 'peaking';
      celloWood2.frequency.value = 520;
      celloWood2.Q.value = 1.8;
      celloWood2.gain.value = 3.0;

      this.strGain = ctx.createGain();
      this.strGain.gain.value = 0.001;
      this.strFilter.connect(celloWood1);
      celloWood1.connect(celloWood2);
      celloWood2.connect(this.strGain);
      this.strGain.connect(this.musicBus);

      const vib = ctx.createOscillator();
      vib.frequency.value = 4.8;
      const vibG = ctx.createGain();
      vibG.gain.value = 5.0;
      vib.connect(vibG);
      vib.start();

      const initChord = [43, 50, 55, 59, 62];
      initChord.forEach((m, i) => {
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        if (pan) {
          pan.pan.value = (i - 2) * 0.36;
          pan.connect(this.strFilter);
        }
        const dest = pan || this.strFilter;
        const trio = [];
        [-9, 0, 9].forEach((det, j) => {
          const o = ctx.createOscillator();
          o.type = j === 1 ? 'triangle' : 'sawtooth';
          o.frequency.value = this._hz(m);
          o.detune.value = det;
          vibG.connect(o.detune);
          const vg = ctx.createGain();
          vg.gain.value = i === 0 ? 0.048 : 0.030;
          o.connect(vg);
          vg.connect(dest);
          o.start();
          trio.push(o);
        });
        this.strings.push(trio);
      });

      // --- 2. Cathedral Vowel-Formant Choir ("Ahh / Ohh" parallel formant bank!) ---
      const choirMix = ctx.createGain();
      choirMix.gain.value = 1.0;
      this.choirGain = ctx.createGain();
      this.choirGain.gain.value = 0.001;

      // Parallel vowel formants ("Oh/Ah" blend: 520 Hz, 920 Hz, 2450 Hz)
      [
        [520, 4.5, 0.55],
        [920, 5.5, 0.38],
        [2450, 7.0, 0.10],
      ].forEach(([freq, q, weight]) => {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = q;
        const fg = ctx.createGain();
        fg.gain.value = weight;
        choirMix.connect(bp);
        bp.connect(fg);
        fg.connect(this.choirGain);
      });
      this.choirGain.connect(reverb);
      const choirDirect = ctx.createGain();
      choirDirect.gain.value = 0.32;
      this.choirGain.connect(choirDirect);
      choirDirect.connect(masterEq);

      [55, 59, 62, 67].forEach((m, i) => {
        const pair = [];
        [-11, 11].forEach((det) => {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = this._hz(m);
          o.detune.value = det + i * 1.5;
          vibG.connect(o.detune);
          const g = ctx.createGain();
          g.gain.value = 0.085;
          o.connect(g);
          g.connect(choirMix);
          o.start();
          pair.push(o);
        });
        this.choirVoices.push(pair);
      });

      // Breath air layer into choir formants for realistic human vocal texture
      const breathSrc = ctx.createBufferSource();
      breathSrc.buffer = this.pinkBuf;
      breathSrc.loop = true;
      const breathGain = ctx.createGain();
      breathGain.gain.value = 0.06;
      breathSrc.connect(breathGain);
      breathGain.connect(choirMix);
      breathSrc.start();

      // --- 3. Open-Air Wind & Sanctuary Water Ambience Beds ---
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.pinkBuf;
      windSrc.loop = true;
      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 380;
      this.windFilter.Q.value = 1.6;
      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0.001;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.ambBus);
      windSrc.start();

      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = this.pinkBuf;
      waterSrc.loop = true;
      const waterLp = ctx.createBiquadFilter();
      waterLp.type = 'lowpass';
      waterLp.frequency.value = 1150;
      this.waterGain = ctx.createGain();
      this.waterGain.gain.value = 0.001;
      waterSrc.connect(waterLp);
      waterLp.connect(this.waterGain);
      this.waterGain.connect(this.ambBus);
      waterSrc.start();
    }

    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.08);
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
    return false;
  }

  toggle() {
    return this.enabled ? this.disable() : this.enable();
  }

  setPlaying(playing) {
    if (!this.ctx) return;
    if (!playing && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (playing && this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  onSeek(t) {
    this.curCut = -1;
    this.lastStep = -1;
    this.lastDrip = -1;
    this.prevT = t - 0.01;
  }

  // --- Felt-Hammer Concert Grand Piano ---
  _piano(midi, amp = 0.17, dur = 3.6, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3400, f0 * 5.2), t0);
    lp.frequency.exponentialRampToValueAtTime(Math.max(380, f0 * 1.4), t0 + dur * 0.8);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(amp, t0 + 0.010);
    out.gain.exponentialRampToValueAtTime(amp * 0.34, t0 + 0.48);
    out.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    lp.connect(out);
    out.connect(this.musicBus);

    [[1, 1.0, 'triangle'], [2, 0.24, 'sine'], [3, 0.07, 'sine']].forEach(([mult, weight, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f0 * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(weight, t0);
      g.gain.exponentialRampToValueAtTime(weight * 0.1, t0 + dur / mult);
      o.connect(g); g.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Plucked Concert Harp ---
  _harp(midi, amp = 0.13, dur = 2.8, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(f0 * 4.0, t0);
    f.frequency.exponentialRampToValueAtTime(f0 * 1.2, t0 + dur * 0.75);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    f.connect(g); g.connect(this.musicBus);

    [[1, 0.85, 'triangle'], [2, 0.28, 'sine']].forEach(([m, w, tp]) => {
      const o = ctx.createOscillator();
      o.type = tp;
      o.frequency.value = f0 * m;
      const vg = ctx.createGain();
      vg.gain.value = w;
      o.connect(vg); vg.connect(f);
      o.start(t0); o.stop(t0 + dur + 0.05);
    });
  }

  // --- Warm Formant French Horn ---
  _horn(midi, amp = 0.15, dur = 2.4, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, t0);
    lp.frequency.exponentialRampToValueAtTime(980, t0 + 0.28);
    lp.frequency.exponentialRampToValueAtTime(440, t0 + dur);
    lp.Q.value = 1.2;

    const bell = ctx.createBiquadFilter();
    bell.type = 'peaking';
    bell.frequency.value = 480;
    bell.gain.value = 3.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.18);
    g.gain.setValueAtTime(amp * 0.82, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
    lp.connect(bell);
    bell.connect(g);
    g.connect(this.musicBus);

    [-6, 0, 6].forEach((det, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 1 ? 'triangle' : 'sawtooth';
      o.frequency.value = this._hz(midi);
      o.detune.value = det;
      o.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Pitched Concert Timpani ---
  _timpani(midi = 38, amp = 0.34, dur = 1.8, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0 * 1.14, t0);
    o.frequency.exponentialRampToValueAtTime(f0, t0 + 0.10);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(this.musicBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  // --- Resonant Sanctuary Water Droplet ---
  _drip(freq = 1280, amp = 0.055) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 1.45, t0 + 0.045);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.22);
    o.connect(g); g.connect(this.sfxBus);
    o.start(t0); o.stop(t0 + 0.25);
  }

  update(t, cutKey, playing) {
    this.setPlaying(playing);
    if (!this.enabled || !this.ctx || !playing || this.ctx.state !== 'running') return;

    if (t < this.prevT - 0.5) {
      this.onSeek(t);
    }

    const now = this.ctx.currentTime;
    this.windFilter.frequency.setTargetAtTime(340 + Math.sin(t * 0.42) * 120, now, 0.35);

    if (cutKey !== this.curCut) {
      this.curCut = cutKey;

      // Tailored harmonic voicings for all 13 chronological 3D cuts
      const stringChords = {
        alpine:    [38, 45, 50, 57, 64], // Cut 01: Dsus2/A open soaring alpine dawn
        hyrule:    [43, 50, 55, 59, 62], // Cut 02: Gmaj7 noble Hyrule Kingdom vista
        deku:      [38, 45, 52, 57, 64], // Cut 03: Dadd9 mysterious emerald Deku grove
        waterfall: [40, 47, 52, 56, 63], // Cut 04: Emaj9 lush gorge waterfall & riders
        bloodmoon: [36, 43, 48, 51, 55], // Cut 05: Cm(b9) ominous crimson Blood Moon
        ruins:     [33, 40, 45, 48, 52], // Cut 06: Am9 tragic smoldering castle ruins
        hero:      [41, 48, 53, 57, 64], // Cut 07: Fmaj9 dawn hope & hooded traveler
        badlands:  [38, 45, 50, 56, 62], // Cut 08: Dmaj7(#11) mystical bioluminescent grotto
        lava:      [34, 41, 46, 49, 53], // Cut 09: Bbm(b9) volcanic Demon King throne
        shrine:    [36, 43, 50, 55, 60], // Cut 10: Csus2 flooded subterranean water sanctuary
        crag:      [35, 42, 47, 50, 56], // Cut 11: Bm(b6) stormy twilight beast crag
        sky:       [46, 53, 58, 62, 69], // Cut 12: Bbmaj9 soaring golden sky islands
        title:     [43, 50, 55, 62, 67], // Cut 13: G5/Gmaj triumphant forged title finale!
      };
      const choirChords = {
        alpine:    [57, 62, 66, 69],
        hyrule:    [55, 59, 62, 67],
        deku:      [52, 57, 61, 64],
        waterfall: [56, 59, 64, 68],
        bloodmoon: [48, 51, 55, 61],
        ruins:     [52, 57, 60, 64],
        hero:      [57, 60, 64, 69],
        badlands:  [54, 57, 62, 66],
        lava:      [46, 49, 53, 59],
        shrine:    [55, 60, 64, 67],
        crag:      [47, 50, 54, 59],
        sky:       [58, 62, 65, 70],
        title:     [59, 62, 67, 74],
      };

      const sc = stringChords[cutKey] || stringChords.hyrule;
      this.strings.forEach((trio, i) => {
        const hz = this._hz(sc[i]);
        trio.forEach((o) => o.frequency.setTargetAtTime(hz, now, 0.65));
      });

      const cc = choirChords[cutKey] || choirChords.hyrule;
      this.choirVoices.forEach((pair, i) => {
        const hz = this._hz(cc[i]);
        pair.forEach((o) => o.frequency.setTargetAtTime(hz, now, 0.70));
      });

      const isEpic = cutKey === 'sky' || cutKey === 'bloodmoon' || cutKey === 'lava' || cutKey === 'crag' || cutKey === 'title';
      const isBright = cutKey === 'alpine' || cutKey === 'hyrule' || cutKey === 'hero' || cutKey === 'sky' || cutKey === 'waterfall' || cutKey === 'title';
      const isDark = cutKey === 'bloodmoon' || cutKey === 'lava' || cutKey === 'crag';
      this.strGain.gain.setTargetAtTime(cutKey === 'title' ? 0.66 : isEpic ? 0.58 : 0.48, now, 0.6);
      this.strFilter.frequency.setTargetAtTime(cutKey === 'title' ? 880 : isBright ? 760 : isDark ? 420 : 520, now, 0.6);
      this.choirGain.gain.setTargetAtTime(
        cutKey === 'title' ? 0.58
          : (cutKey === 'shrine' || cutKey === 'sky' || cutKey === 'bloodmoon' || cutKey === 'lava') ? 0.48
          : 0.30,
        now,
        0.7
      );

      this.windGain.gain.setTargetAtTime(
        (cutKey === 'alpine' || cutKey === 'sky' || cutKey === 'crag' || cutKey === 'hero') ? 0.38
          : (cutKey === 'hyrule' || cutKey === 'bloodmoon' || cutKey === 'ruins' || cutKey === 'lava' || cutKey === 'badlands') ? 0.22
          : 0.05,
        now,
        0.5
      );
      this.waterGain.gain.setTargetAtTime(
        cutKey === 'waterfall' ? 0.44
          : cutKey === 'shrine' ? 0.36
          : (cutKey === 'deku' || cutKey === 'badlands') ? 0.14
          : 0.02,
        now,
        0.5
      );

      // Cut entrance orchestral & dramatic cues
      if (cutKey === 'alpine') {
        this._timpani(38, 0.28, 2.6);
        [62, 69, 74, 76, 81].forEach((n, idx) => this._harp(n, 0.11, 3.4, idx * 0.16));
        this._horn(57, 0.15, 2.2, 0.6);
        this._horn(62, 0.17, 2.8, 2.4);
      } else if (cutKey === 'hyrule') {
        this._timpani(43, 0.30, 2.2);
        [55, 62, 67, 71, 74].forEach((n, idx) => this._harp(n, 0.12, 3.0, idx * 0.14));
        this._horn(55, 0.14, 1.4, 0.4);
        this._horn(62, 0.17, 2.6, 1.7);
      } else if (cutKey === 'deku') {
        [64, 69, 74, 76, 81].forEach((n, idx) => this._harp(n, 0.11, 3.2, idx * 0.18));
        this._piano(76, 0.16, 3.8, 0.8);
        this._piano(74, 0.14, 3.6, 2.2);
      } else if (cutKey === 'waterfall') {
        this._timpani(40, 0.26, 2.0);
        [59, 64, 68, 71, 76].forEach((n, idx) => this._harp(n, 0.12, 2.8, idx * 0.12));
        this._horn(59, 0.14, 1.8, 0.5);
        this._horn(64, 0.16, 2.4, 2.1);
      } else if (cutKey === 'bloodmoon') {
        this._timpani(36, 0.42, 2.6);
        this._timpani(36, 0.34, 2.2, 1.8);
        this._horn(48, 0.18, 2.8, 0.3);
        this._horn(49, 0.17, 3.0, 2.6);
      } else if (cutKey === 'ruins') {
        this._timpani(33, 0.32, 2.8);
        this._piano(69, 0.15, 4.0, 0.4);
        this._piano(64, 0.14, 3.8, 1.7);
        this._piano(60, 0.15, 4.2, 3.1);
      } else if (cutKey === 'hero') {
        this._timpani(41, 0.28, 2.2);
        this._horn(53, 0.15, 1.8, 0.3);
        this._horn(60, 0.18, 2.6, 1.9);
        [65, 69, 72, 76, 81].forEach((n, idx) => this._harp(n, 0.12, 3.2, idx * 0.15));
      } else if (cutKey === 'badlands') {
        [62, 66, 69, 74, 78, 81].forEach((n, idx) => this._harp(n, 0.11, 3.4, idx * 0.14));
        this._piano(78, 0.14, 3.6, 1.1);
      } else if (cutKey === 'lava') {
        this._timpani(34, 0.46, 2.8);
        this._timpani(34, 0.38, 2.4, 1.4);
        this._horn(46, 0.20, 3.2, 0.2);
        this._horn(47, 0.18, 3.2, 2.4);
      } else if (cutKey === 'shrine') {
        this._timpani(36, 0.26, 2.4);
        [60, 67, 72, 74, 79].forEach((n, idx) => this._harp(n, 0.12, 3.4, idx * 0.15));
      } else if (cutKey === 'crag') {
        this._timpani(35, 0.44, 2.5);
        this._timpani(42, 0.34, 2.2, 1.5);
        this._horn(47, 0.19, 2.4, 0.3);
        this._horn(50, 0.18, 2.6, 2.2);
      } else if (cutKey === 'sky') {
        this._timpani(46, 0.36, 2.5);
        this._horn(58, 0.15, 1.4, 0.2);
        this._horn(65, 0.18, 1.6, 1.5);
        this._horn(70, 0.20, 3.4, 3.0);
        [70, 74, 77, 82, 86].forEach((n, idx) => this._harp(n, 0.13, 3.5, 3.1 + idx * 0.13));
      } else if (cutKey === 'title') {
        // Grand heroic theatrical brass + timpani + golden harp climax!
        this._timpani(43, 0.48, 3.2);
        this._timpani(38, 0.36, 2.6, 1.8);
        this._timpani(43, 0.46, 3.8, 3.4);
        this._horn(55, 0.18, 1.6, 0.2);
        this._horn(62, 0.21, 1.9, 1.6);
        this._horn(67, 0.24, 4.2, 3.3);
        [67, 71, 74, 79, 83, 86].forEach((n, idx) => this._harp(n, 0.14, 4.0, 3.4 + idx * 0.12));
      }
    }

    // Gentle melodic piano & harp droplets synced across each 9s cut
    const step = Math.floor(t / 1.15);
    if (step !== this.lastStep) {
      this.lastStep = step;
      const motifs = {
        alpine:    [74, 76, 81, 76, 74, 69],
        hyrule:    [74, 79, 83, 79, 74, 71],
        deku:      [81, 76, 74, 81, 85, 76],
        waterfall: [76, 80, 83, 80, 76, 71],
        bloodmoon: [67, 68, 63, 60, 67, 61],
        ruins:     [69, 64, 60, 64, 67, 60],
        hero:      [72, 76, 81, 79, 76, 72],
        badlands:  [74, 78, 81, 86, 81, 78],
        lava:      [65, 66, 61, 58, 65, 61],
        shrine:    [79, 84, 74, 86, 79, 72],
        crag:      [71, 74, 78, 74, 71, 67],
        sky:       [82, 86, 89, 86, 81, 86],
        title:     [79, 83, 86, 91, 86, 79],
      };
      const seq = motifs[cutKey] || motifs.hyrule;
      const darkSoft = cutKey === 'bloodmoon' || cutKey === 'lava' || cutKey === 'crag';
      if (step % 2 === 0) {
        this._piano(seq[step % seq.length], darkSoft ? 0.09 : 0.11, 3.4);
      } else {
        this._harp(seq[(step + 2) % seq.length], darkSoft ? 0.07 : 0.09, 2.8);
      }
    }

    if (cutKey === 'shrine' || cutKey === 'waterfall' || cutKey === 'badlands') {
      const drip = Math.floor(t / 1.55);
      if (drip !== this.lastDrip) {
        this.lastDrip = drip;
        this._drip(1150 + (drip % 4) * 180, cutKey === 'shrine' ? 0.05 : 0.035);
      }
    }

    this.prevT = t;
  }
}
