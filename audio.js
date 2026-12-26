// =========================================================================
// CINEMATIC TRAILER ORCHESTRA + PIANO + AMBIENCE + FOLEY (100% Web Audio)
// Zero buzzy raw synths: warm formant-filtered strings, crystalline piano,
// layered taiko drums, sub-drops, natural wind/waterfall/fire ambience.
// =========================================================================

export class TrailerAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.curShot = -1;
    this.lastBeat = -1;
    this.lastSub = -1;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.ambBus = null;
    this.noiseBuf = null;
    this.pinkBuf = null;
    this.strings = [];
    this.strFilter = null;
    this.strGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.waterGain = null;
    this.droneGain = null;
    this.droneOscs = [];
  }

  _hz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      // Mastering chain: gentle warm low-shelf -> compressor -> master gain
      const masterEq = ctx.createBiquadFilter();
      masterEq.type = 'lowshelf';
      masterEq.frequency.value = 110;
      masterEq.gain.value = 3.5;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 22;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.008;
      comp.release.value = 0.24;

      this.master = ctx.createGain();
      this.master.gain.value = 0.85;
      masterEq.connect(comp);
      comp.connect(this.master);
      this.master.connect(ctx.destination);

      // Lush 3.6s concert-hall convolution reverb (damped high frequencies)
      const irLen = Math.floor(ctx.sampleRate * 3.6);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const env = Math.pow(1 - i / irLen, 2.6);
          const w = (Math.random() * 2 - 1) * env;
          lp = lp * 0.62 + w * 0.38; // Warm hall damping
          d[i] = lp;
        }
      }
      const reverb = ctx.createConvolver();
      reverb.buffer = ir;
      const revGain = ctx.createGain();
      revGain.gain.value = 0.52;
      reverb.connect(revGain);
      revGain.connect(masterEq);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.72;
      this.musicBus.connect(masterEq);
      this.musicBus.connect(reverb);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.85;
      this.sfxBus.connect(masterEq);
      this.sfxBus.connect(reverb);

      this.ambBus = ctx.createGain();
      this.ambBus.gain.value = 0.55;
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

      // --- 1. Warm Orchestral String Ensemble (with LFO vibrato & warm lowpass) ---
      this.strFilter = ctx.createBiquadFilter();
      this.strFilter.type = 'lowpass';
      this.strFilter.frequency.value = 620;
      this.strFilter.Q.value = 0.7;

      const strBody = ctx.createBiquadFilter();
      strBody.type = 'peaking';
      strBody.frequency.value = 280;
      strBody.gain.value = 4.0;

      this.strGain = ctx.createGain();
      this.strGain.gain.value = 0.001;
      this.strFilter.connect(strBody);
      strBody.connect(this.strGain);
      this.strGain.connect(this.musicBus);

      // Vibrato LFO for natural bowed strings
      const vib = ctx.createOscillator();
      vib.frequency.value = 5.1;
      const vibG = ctx.createGain();
      vibG.gain.value = 4.5;
      vib.connect(vibG);
      vib.start();

      // 5-voice ensemble (each voice = pair of soft-detuned oscillators + stereo pan)
      const initChord = [38, 50, 57, 62, 65];
      initChord.forEach((m, i) => {
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        if (pan) {
          pan.pan.value = (i - 2) * 0.34;
          pan.connect(this.strFilter);
        }
        const dest = pan || this.strFilter;
        const pair = [];
        [-7, 7].forEach((det, j) => {
          const o = ctx.createOscillator();
          o.type = j === 0 ? 'sawtooth' : 'triangle';
          o.frequency.value = this._hz(m);
          o.detune.value = det;
          vibG.connect(o.detune);
          const vg = ctx.createGain();
          vg.gain.value = i === 0 ? 0.075 : 0.048;
          o.connect(vg);
          vg.connect(dest);
          o.start();
          pair.push(o);
        });
        this.strings.push(pair);
      });

      // --- 2. Natural Wind & Waterfall Ambience Beds ---
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.pinkBuf;
      windSrc.loop = true;
      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 420;
      this.windFilter.Q.value = 1.8;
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
      waterLp.frequency.value = 1400;
      this.waterGain = ctx.createGain();
      this.waterGain.gain.value = 0.001;
      waterSrc.connect(waterLp);
      waterLp.connect(this.waterGain);
      this.waterGain.connect(this.ambBus);
      waterSrc.start();

      // --- 3. Sub-Bass Dark Drone (for Blood Moon / Prophecy / Shrine) ---
      this.droneGain = ctx.createGain();
      this.droneGain.gain.value = 0.001;
      const dLp = ctx.createBiquadFilter();
      dLp.type = 'lowpass';
      dLp.frequency.value = 145;
      this.droneGain.connect(dLp);
      dLp.connect(this.musicBus);
      [26, 33].forEach((m, i) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : 'sawtooth';
        o.frequency.value = this._hz(m);
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.24 : 0.06;
        o.connect(g);
        g.connect(this.droneGain);
        o.start();
        this.droneOscs.push(o);
      });
    }

    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 0.12);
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

  // --- Crystalline Cinematic Piano (BotW / Zelda Movie Trailer style) ---
  _piano(midi, amp = 0.19, dur = 3.2, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(amp, t0 + 0.008);
    out.gain.exponentialRampToValueAtTime(amp * 0.32, t0 + 0.45);
    out.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    out.connect(this.musicBus);

    // Fundamental + 2nd + 3rd harmonic with natural piano inharmonic decay
    [[1, 1.0, 'triangle'], [2, 0.28, 'sine'], [3, 0.09, 'sine']].forEach(([mult, weight, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f0 * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(weight, t0);
      g.gain.exponentialRampToValueAtTime(weight * 0.12, t0 + dur / mult);
      o.connect(g); g.connect(out);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });

    // Subtle soft felt hammer click
    const hSrc = ctx.createBufferSource();
    hSrc.buffer = this.noiseBuf;
    const hBp = ctx.createBiquadFilter();
    hBp.type = 'bandpass'; hBp.frequency.value = Math.min(4200, f0 * 3.5); hBp.Q.value = 3;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(amp * 0.16, t0);
    hg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.025);
    hSrc.connect(hBp); hBp.connect(hg); hg.connect(this.musicBus);
    hSrc.start(t0); hSrc.stop(t0 + 0.03);
  }

  // --- Noble French Horn Solo / Section ---
  _horn(midi, amp = 0.17, dur = 2.0, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(260, t0);
    f.frequency.exponentialRampToValueAtTime(1180, t0 + 0.24);
    f.frequency.exponentialRampToValueAtTime(520, t0 + dur);
    f.Q.value = 1.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.16);
    g.gain.setValueAtTime(amp * 0.84, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    f.connect(g); g.connect(this.musicBus);

    [-5, 5].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = this._hz(midi);
      o.detune.value = det;
      o.connect(f);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Cinema Taiko / Epic Trailer Drum Hit (3-layer body + leather + sub) ---
  _taiko(amp = 0.5, pitch = 92, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    // Sub punch body
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(pitch * 1.4, t0);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.45, t0 + 0.28);
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.95);
    o.connect(g); g.connect(this.sfxBus);
    o.start(t0); o.stop(t0 + 1.0);

    // Drum skin slap transient
    const src = ctx.createBufferSource();
    src.buffer = this.pinkBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 260; bp.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.72, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    src.connect(bp); bp.connect(ng); ng.connect(this.sfxBus);
    src.start(t0); src.stop(t0 + 0.18);
  }

  // --- Hollywood Trailer Sub-Drop & Brass BRAAAM ---
  _braam(notes = [38, 45, 50], amp = 0.24, dur = 3.2) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    // Deep cinematic sub-drop
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(74, t0);
    sub.frequency.exponentialRampToValueAtTime(30, t0 + 1.8);
    sg.gain.setValueAtTime(0.001, t0);
    sg.gain.linearRampToValueAtTime(amp * 1.35, t0 + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    sub.connect(sg); sg.connect(this.sfxBus);
    sub.start(t0); sub.stop(t0 + dur + 0.1);

    // Warm dark brass swell
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(140, t0);
    f.frequency.exponentialRampToValueAtTime(1050, t0 + 0.22);
    f.frequency.exponentialRampToValueAtTime(180, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    f.connect(g); g.connect(this.sfxBus);

    notes.forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = this._hz(m);
      o.detune.value = (i - 1) * 10;
      o.connect(f);
      o.start(t0); o.stop(t0 + dur + 0.1);
    });
  }

  // --- Crisp Spiccato String Ostinato (for Act 2/3 momentum) ---
  _spiccato(midi, amp = 0.09) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = this._hz(midi);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 1250;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    o.connect(f); f.connect(g); g.connect(this.musicBus);
    o.start(t0); o.stop(t0 + 0.25);
  }

  // --- Metallic Sword Unsheathe / Ring ---
  _swordRing() {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 16;
    bp.frequency.setValueAtTime(1700, t0);
    bp.frequency.exponentialRampToValueAtTime(5200, t0 + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.22, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.72);
    src.connect(bp); bp.connect(g); g.connect(this.sfxBus);
    src.start(t0); src.stop(t0 + 0.75);
  }

  update(t, shotId, playing) {
    if (!this.enabled || !this.ctx || !playing) return;
    const now = this.ctx.currentTime;

    // Gentle wind pitch breathing
    this.windFilter.frequency.setTargetAtTime(360 + Math.sin(t * 0.45) * 140, now, 0.3);

    if (shotId !== this.curShot) {
      this.curShot = shotId;
      // Rich cinematic harmonic progression per shot
      const chords = {
        1:  [38, 50, 57, 62, 69], // Dm9 / open fifths (Alpine awe)
        2:  [43, 50, 55, 59, 62], // G major heroic vista (Hyrule Castle)
        3:  [38, 45, 50, 57, 64], // Dsus2 mysterious forest
        4:  [41, 48, 53, 57, 64], // Fmaj7 lush waterfall
        5:  [36, 42, 48, 51, 57], // Diminished Blood Moon dread
        6:  [33, 40, 45, 48, 52], // Am dark prophecy
        7:  [38, 45, 50, 57, 62], // Hope awakening
        8:  [46, 53, 58, 62, 65], // Bbmaj7 Triforce legend
        9:  [38, 45, 50, 53, 57], // Dm dramatic Wisdom & Power
        10: [36, 43, 48, 55, 62], // Csus2 cyan shrine mystery
        11: [43, 50, 55, 62, 67], // G5 heroic cliff silhouette
        12: [46, 53, 58, 65, 70], // Bb5 soaring sky islands
        13: [38, 50, 54, 57, 62], // D major triumphant Zelda finale
      };
      const ch = chords[shotId] || chords[1];
      this.strings.forEach((pair, i) => {
        const hz = this._hz(ch[i]);
        pair.forEach((o) => o.frequency.setTargetAtTime(hz, now, 0.55));
      });

      // Dynamic string warmth & volume per act
      const isSilentPause = (shotId === 7 && t < 63.0) || (shotId === 13 && t < 123.5);
      const strVol = isSilentPause ? 0.02 : (shotId >= 8 ? 0.62 : (shotId === 1 ? 0.28 : 0.44));
      const strCut = shotId === 2 || shotId === 12 || shotId === 13 ? 1350 : (shotId === 5 || shotId === 6 ? 420 : 780);
      this.strGain.gain.setTargetAtTime(strVol, now, 0.6);
      this.strFilter.frequency.setTargetAtTime(strCut, now, 0.6);

      // Ambience crossfades (wind / waterfall / dark sub-drone)
      this.windGain.gain.setTargetAtTime(shotId === 1 || shotId === 2 || shotId === 11 || shotId === 12 ? 0.36 : 0.06, now, 0.5);
      this.waterGain.gain.setTargetAtTime(shotId === 4 ? 0.52 : 0.001, now, 0.4);
      this.droneGain.gain.setTargetAtTime(shotId === 5 || shotId === 6 || shotId === 10 ? 0.42 : 0.001, now, 0.5);

      // Iconic musical entrances & trailer hits
      if (shotId === 2) {
        this._taiko(0.42, 88);
        this._horn(55, 0.16, 1.8, 0.15);
        this._horn(62, 0.18, 2.4, 1.6);
      }
      if (shotId === 5) {
        this._braam([33, 39, 45], 0.28, 3.4);
        this._taiko(0.55, 76);
      }
      if (shotId === 6) {
        this._braam([33, 40, 45], 0.24, 3.0);
      }
      if (shotId === 7) {
        // Crystalline single piano motif on "だが 希望は消えない"
        this._piano(74, 0.22, 3.8, 0.3);
        this._piano(69, 0.18, 3.6, 1.5);
        this._piano(65, 0.18, 3.6, 2.7);
        this._piano(69, 0.20, 4.0, 3.8);
      }
      if (shotId === 8) {
        this._taiko(0.52, 86);
        this._horn(58, 0.17, 1.6, 0.2);
        this._horn(65, 0.19, 2.2, 1.6);
      }
      if (shotId === 9) {
        this._braam([38, 45, 50], 0.26, 2.8);
        this._taiko(0.55, 84);
      }
      if (shotId === 11) {
        this._swordRing();
        this._taiko(0.58, 82);
        this._horn(67, 0.20, 2.4, 0.2);
      }
      if (shotId === 12) {
        this._braam([34, 41, 46, 53], 0.26, 3.2);
        this._horn(65, 0.19, 1.6, 0.2);
        this._horn(70, 0.22, 2.8, 1.7);
      }
    }

    // Special cue: THIS APRIL hit at 1:07 (67.1s) & Title Logo grand finale at 2:03.5 (123.5s)
    const cueStep = Math.floor(t * 2);
    if (cueStep !== this.lastSub) {
      this.lastSub = cueStep;
      if (Math.abs(t - 67.2) < 0.35) {
        this._braam([38, 45, 50], 0.28, 3.2);
        this._taiko(0.6, 78);
      }
      if (Math.abs(t - 123.5) < 0.35) {
        this.strGain.gain.setTargetAtTime(0.75, now, 0.35);
        this.strFilter.frequency.setTargetAtTime(1650, now, 0.4);
        this._braam([38, 45, 50, 54], 0.32, 4.2);
        this._taiko(0.65, 76);
        this._horn(62, 0.19, 1.6, 0.3);
        this._horn(69, 0.21, 1.8, 1.6);
        this._horn(74, 0.23, 3.8, 3.2);
        this._piano(86, 0.16, 4.5, 4.2);
      }
    }

    // Beat-synced piano sparkles, spiccato strings & epic taiko pulse
    const beatDur = shotId >= 8 && shotId <= 12 ? 0.36 : 0.78;
    const beat = Math.floor(t / beatDur);
    if (beat !== this.lastBeat) {
      this.lastBeat = beat;
      // Delicate Zelda-like piano drops in calm / forest / waterfall scenes
      if (shotId === 1 || shotId === 3 || shotId === 4 || shotId === 10) {
        const notes = shotId === 10 ? [72, 79, 74, 84] : [74, 81, 77, 86, 76, 81];
        if (beat % 2 === 0) this._piano(notes[beat % notes.length], 0.13, 3.2);
      }
      // Driving spiccato strings & taiko percussion in Act 2 & Act 3 climax
      if (shotId === 8 || shotId === 9 || shotId === 11 || shotId === 12) {
        const ost = shotId === 12 ? [58, 62, 65, 62] : [50, 53, 57, 53];
        this._spiccato(ost[beat % 4], 0.075);
        if (beat % 4 === 0) this._taiko(0.46, 86);
        else if (beat % 4 === 2) this._taiko(0.30, 108);
      }
      // Heartbeat drum in dark prophecy
      if (shotId === 6 && beat % 3 === 0) {
        this._taiko(0.32, 72);
      }
    }
  }
}
