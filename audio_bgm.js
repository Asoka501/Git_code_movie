// =========================================================================
// BGM ENGINE — 2:17 (137.0s) Cinematic Orchestral Score (Web Audio API)
// Structured from the 2:17 reference trailer arc:
//   0:00-0:08  Sub-bass pulse & ethereal high air pad (F / Bb)
//   0:08-0:30  Felt-hammer piano & concert harp pastoral theme (Bb major)
//   0:30-1:01  Dark shift: low brass braaam, brooding strings, war percussion
//   1:01-1:14  Silence drop -> crystalline solo piano hope motif -> string swell
//   1:14-1:35  Triforce legend fanfare: French horns, cathedral choir, brass hits
//   1:35-1:59  Driving ostinato strings, taiko/timpani, rising heroic climax
//   1:59-2:02.5 Dramatic silence drop ("And so it begins")
//   2:02.5-2:17 Grand Heroic Main Theme Finale (F major / D minor heroic cadence)
// =========================================================================

export class BgmEngine {
  constructor(ctx, outputBus, reverbNode, pinkBuf) {
    this.ctx = ctx;
    this.reverb = reverbNode;

    // Dedicated BGM bus with ducking gain stage (ducks smoothly during dialogue)
    this.duckGain = ctx.createGain();
    this.duckGain.gain.value = 1.0;

    this.bus = ctx.createGain();
    this.bus.gain.value = 0.78;
    this.bus.connect(this.duckGain);
    this.duckGain.connect(outputBus);
    if (reverbNode) this.duckGain.connect(reverbNode);

    this.curSection = -1;
    this.lastBeatIdx = -1;
    this.lastEventIdx = -1;
    this.prevT = -0.1;

    // --- Continuous Layer 1: Warm Cello / Viola / Violin Ensemble ---
    this.strFilter = ctx.createBiquadFilter();
    this.strFilter.type = 'lowpass';
    this.strFilter.frequency.value = 480;
    this.strFilter.Q.value = 0.6;

    const wood1 = ctx.createBiquadFilter();
    wood1.type = 'peaking';
    wood1.frequency.value = 230;
    wood1.Q.value = 1.5;
    wood1.gain.value = 4.2;

    const wood2 = ctx.createBiquadFilter();
    wood2.type = 'peaking';
    wood2.frequency.value = 540;
    wood2.Q.value = 1.6;
    wood2.gain.value = 2.6;

    this.strGain = ctx.createGain();
    this.strGain.gain.value = 0.0001;
    this.strFilter.connect(wood1);
    wood1.connect(wood2);
    wood2.connect(this.strGain);
    this.strGain.connect(this.bus);

    // Subtle ensemble vibrato LFO
    const vib = ctx.createOscillator();
    vib.frequency.value = 4.9;
    const vibG = ctx.createGain();
    vibG.gain.value = 5.5;
    vib.connect(vibG);
    vib.start();

    this.strings = [];
    const initStr = [41, 48, 53, 57, 65]; // F major open
    initStr.forEach((m, i) => {
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = (i - 2) * 0.35;
        pan.connect(this.strFilter);
      }
      const dest = pan || this.strFilter;
      const trio = [];
      [-8, 0, 8].forEach((det, j) => {
        const o = ctx.createOscillator();
        o.type = j === 1 ? 'triangle' : 'sawtooth';
        o.frequency.value = this._hz(m);
        o.detune.value = det;
        vibG.connect(o.detune);
        const vg = ctx.createGain();
        vg.gain.value = i === 0 ? 0.052 : 0.032;
        o.connect(vg);
        vg.connect(dest);
        o.start();
        trio.push(o);
      });
      this.strings.push(trio);
    });

    // --- Continuous Layer 2: Deep Sub-Bass Drone (Opening & Dark Acts) ---
    this.subOsc = ctx.createOscillator();
    this.subOsc.type = 'sine';
    this.subOsc.frequency.value = this._hz(29); // F1 (43.65 Hz)
    this.subOsc2 = ctx.createOscillator();
    this.subOsc2.type = 'triangle';
    this.subOsc2.frequency.value = this._hz(41); // F2
    const subLp = ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 140;
    this.subGain = ctx.createGain();
    this.subGain.gain.value = 0.0001;
    this.subOsc.connect(subLp);
    this.subOsc2.connect(subLp);
    subLp.connect(this.subGain);
    this.subGain.connect(this.bus);
    this.subOsc.start();
    this.subOsc2.start();

    // --- Continuous Layer 3: Cathedral Vowel-Formant Choir ("Ah / Oh") ---
    const choirMix = ctx.createGain();
    choirMix.gain.value = 1.0;
    this.choirGain = ctx.createGain();
    this.choirGain.gain.value = 0.0001;

    [
      [510, 4.4, 0.56],
      [940, 5.4, 0.38],
      [2480, 6.8, 0.11],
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
    this.choirGain.connect(this.bus);

    this.choirVoices = [];
    [53, 57, 60, 65].forEach((m, i) => {
      const pair = [];
      [-10, 10].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = this._hz(m);
        o.detune.value = det + i * 1.4;
        vibG.connect(o.detune);
        const g = ctx.createGain();
        g.gain.value = 0.082;
        o.connect(g);
        g.connect(choirMix);
        o.start();
        pair.push(o);
      });
      this.choirVoices.push(pair);
    });

    if (pinkBuf) {
      const breath = ctx.createBufferSource();
      breath.buffer = pinkBuf;
      breath.loop = true;
      const bg = ctx.createGain();
      bg.gain.value = 0.05;
      breath.connect(bg);
      bg.connect(choirMix);
      breath.start();
    }

    // --- 2:17 (137.0s) Musical Sections matching the reference trailer ---
    this.sections = [
      // 0: 0:00 - 0:08 Opening Sub-Pulse & Ethereal Pad (F / Bb)
      { t0: 0, t1: 8, str: [41, 48, 53, 58, 65], choir: [53, 58, 65, 69], sub: 29, strG: 0.24, strF: 440, choirG: 0.16, subG: 0.22, mode: 'intro' },
      // 1: 0:08 - 0:20 Pastoral Piano & Harp (Bb major / F major)
      { t0: 8, t1: 20, str: [46, 53, 58, 62, 65], choir: [58, 62, 65, 70], sub: 34, strG: 0.34, strF: 680, choirG: 0.14, subG: 0.04, mode: 'pastoral' },
      // 2: 0:20 - 0:30 Whispering World ("The world as we know it")
      { t0: 20, t1: 30, str: [43, 50, 55, 58, 65], choir: [55, 58, 62, 67], sub: 31, strG: 0.36, strF: 580, choirG: 0.20, subG: 0.12, mode: 'mystery' },
      // 3: 0:30 - 0:38 Dark Shift ("is changing") - Bb minor / B dim tension
      { t0: 30, t1: 38, str: [34, 41, 46, 49, 53], choir: [46, 49, 53, 58], sub: 34, strG: 0.50, strF: 430, choirG: 0.28, subG: 0.26, mode: 'dark_shift' },
      // 4: 0:38 - 0:48 Great Evil ("A great evil rises from the deep") - B minor / D
      { t0: 38, t1: 48, str: [35, 42, 47, 50, 54], choir: [47, 50, 54, 59], sub: 35, strG: 0.54, strF: 460, choirG: 0.36, subG: 0.28, mode: 'evil' },
      // 5: 0:48 - 1:01 Calamity & Ruin ("Soon all that we know will be lost")
      { t0: 48, t1: 61, str: [37, 44, 49, 52, 56], choir: [49, 52, 56, 61], sub: 37, strG: 0.56, strF: 520, choirG: 0.40, subG: 0.30, mode: 'calamity' },
      // 6: 1:01 - 1:14 Hope ("But there is still hope") - Crystalline Solo Piano -> Warm Swell
      { t0: 61, t1: 74, str: [43, 50, 55, 59, 62], choir: [55, 59, 62, 67], sub: 31, strG: 0.28, strF: 620, choirG: 0.20, subG: 0.06, mode: 'hope' },
      // 7: 1:14 - 1:24 Legend of the Triforce (G minor -> Eb -> F -> D)
      { t0: 74, t1: 84, str: [38, 45, 50, 53, 62], choir: [53, 57, 62, 65], sub: 38, strG: 0.56, strF: 780, choirG: 0.44, subG: 0.16, mode: 'legend' },
      // 8: 1:24 - 1:35 Three Great Virtues (Wisdom / Power / Courage)
      { t0: 84, t1: 95, str: [36, 43, 48, 51, 60], choir: [51, 55, 60, 67], sub: 36, strG: 0.62, strF: 840, choirG: 0.50, subG: 0.20, mode: 'virtues' },
      // 9: 1:35 - 1:47 Driving Battle Ostinato I (G minor / D minor)
      { t0: 95, t1: 107, str: [38, 45, 50, 57, 62], choir: [57, 62, 65, 69], sub: 38, strG: 0.66, strF: 940, choirG: 0.52, subG: 0.22, mode: 'battle1' },
      // 10: 1:47 - 1:59 Rising Climax Surge (D -> F -> G -> A)
      { t0: 107, t1: 119, str: [38, 45, 50, 54, 62], choir: [57, 62, 66, 69], sub: 38, strG: 0.72, strF: 1080, choirG: 0.58, subG: 0.26, mode: 'climax' },
      // 11: 1:59 - 2:02.5 Dramatic Silence Drop ("And so it begins")
      { t0: 119, t1: 122.5, str: [38, 45, 50, 53, 57], choir: [50, 53, 57, 62], sub: 26, strG: 0.04, strF: 260, choirG: 0.02, subG: 0.08, mode: 'silence' },
      // 12: 2:02.5 - 2:17 Grand Heroic Title Finale (F major / C / Eb / F)
      { t0: 122.5, t1: 137.5, str: [41, 48, 53, 57, 65], choir: [57, 60, 65, 72], sub: 29, strG: 0.78, strF: 1250, choirG: 0.64, subG: 0.28, mode: 'finale' },
    ];

    // --- Timed Heroic Score Events (exact melodic & orchestral cues across 2:17) ---
    this.scoreEvents = [
      // Pastoral Piano & Harp (0:08 - 0:28)
      { t: 8.4, fn: () => { this._piano(65, 0.16, 3.8); this._piano(70, 0.14, 3.6, 0.55); this._piano(69, 0.15, 3.6, 1.15); } },
      { t: 10.6, fn: () => { this._piano(65, 0.15, 3.8); [58, 62, 65, 70, 74].forEach((n, i) => this._harp(n, 0.09, 2.8, i * 0.13)); } },
      { t: 13.8, fn: () => { this._piano(74, 0.14, 3.5); this._piano(70, 0.13, 3.4, 0.7); this._piano(69, 0.13, 3.8, 1.4); } },
      { t: 16.8, fn: () => { this._piano(65, 0.15, 3.8); this._piano(60, 0.13, 3.5, 0.6); [53, 57, 60, 65, 69].forEach((n, i) => this._harp(n, 0.085, 2.8, 0.2 + i * 0.14)); } },
      { t: 22.0, fn: () => { this._piano(70, 0.14, 3.6); this._piano(65, 0.13, 3.6, 0.8); this._harp(74, 0.10, 3.0, 1.4); } },
      { t: 26.2, fn: () => { this._piano(67, 0.13, 3.6); this._piano(65, 0.12, 3.6, 0.9); } },

      // Dark Brass Braaams & Brooding Horns (0:30 - 0:58)
      { t: 30.2, fn: () => { this._braaam(34, 0.34, 3.2); this._timpani(34, 0.42, 2.4); } },
      { t: 36.4, fn: () => { this._braaam(38, 0.30, 2.8); this._timpani(38, 0.36, 2.2); } },
      { t: 40.5, fn: () => { this._horn(47, 0.18, 2.8); this._horn(50, 0.16, 2.6, 1.4); } },
      { t: 43.6, fn: () => { this._braaam(35, 0.38, 3.0); this._timpani(35, 0.46, 2.6); } },
      { t: 48.0, fn: () => { this._horn(49, 0.19, 3.0); this._timpani(37, 0.38, 2.2); } },
      { t: 52.8, fn: () => { this._braaam(37, 0.40, 3.2); this._timpani(37, 0.48, 2.8); } },

      // Crystalline Solo Piano "Hope" Motif (1:03 - 1:13)
      { t: 63.0, fn: () => { this._piano(67, 0.18, 4.2); this._piano(62, 0.14, 4.0, 0.75); this._piano(70, 0.16, 4.2, 1.5); } },
      { t: 65.8, fn: () => { this._piano(69, 0.17, 4.0); this._piano(67, 0.15, 3.8, 0.75); this._piano(74, 0.18, 4.4, 1.5); } },
      { t: 68.8, fn: () => {
        [55, 62, 67, 71, 74, 79].forEach((n, i) => this._harp(n, 0.11, 3.4, i * 0.11));
        this._horn(55, 0.15, 2.6, 0.5);
        this._horn(62, 0.18, 3.2, 1.8);
      } },

      // Triforce Legend Fanfare & Virtues (1:14 - 1:35)
      { t: 74.0, fn: () => { this._timpani(38, 0.42, 2.4); this._horn(62, 0.21, 2.2); this._horn(65, 0.20, 2.4, 1.4); } },
      { t: 78.2, fn: () => { this._horn(67, 0.22, 2.4); this._horn(69, 0.23, 2.8, 1.4); [62, 67, 70, 74, 79].forEach((n, i) => this._harp(n, 0.11, 3.0, i * 0.1)); } },
      { t: 84.8, fn: () => { this._timpani(36, 0.46, 2.6); this._braaam(36, 0.28, 2.2); this._horn(60, 0.22, 2.4); } }, // Wisdom
      { t: 88.4, fn: () => { this._timpani(43, 0.46, 2.6); this._braaam(43, 0.28, 2.2); this._horn(62, 0.23, 2.4); } }, // Power
      { t: 91.8, fn: () => { this._timpani(38, 0.50, 3.0); this._horn(66, 0.25, 3.2); this._horn(69, 0.24, 3.4, 0.35); [62, 66, 69, 74, 78].forEach((n, i) => this._harp(n, 0.12, 3.2, i * 0.09)); } }, // Courage

      // Driving Battle & Climax Brass Melodies (1:35 - 1:58)
      { t: 96.0, fn: () => { this._horn(62, 0.22, 1.8); this._horn(67, 0.23, 1.8, 1.4); this._horn(69, 0.24, 2.4, 2.8); } },
      { t: 102.0, fn: () => { this._horn(70, 0.24, 2.0); this._horn(69, 0.22, 1.8, 1.5); this._horn(65, 0.23, 2.4, 2.8); } },
      { t: 108.0, fn: () => { this._horn(69, 0.25, 2.2); this._horn(74, 0.27, 2.8, 1.6); this._braaam(38, 0.32, 2.8); } },
      { t: 114.0, fn: () => { this._horn(74, 0.27, 2.0); this._horn(76, 0.28, 2.2, 1.5); this._horn(78, 0.29, 2.6, 2.8); } },

      // Grand Heroic Main Theme Finale (2:02.5 - 2:17.0)
      { t: 122.6, fn: () => {
        this._timpani(41, 0.56, 3.2);
        this._braaam(29, 0.38, 3.4);
        this._horn(65, 0.26, 2.0, 0.1);
        this._horn(60, 0.22, 1.2, 1.5);
        this._horn(65, 0.26, 1.8, 2.4);
        [65, 69, 72, 77, 81, 84].forEach((n, i) => this._harp(n, 0.13, 3.6, 0.2 + i * 0.1));
      } },
      { t: 126.4, fn: () => {
        this._timpani(41, 0.52, 2.8);
        this._horn(65, 0.25, 1.0);
        this._horn(67, 0.25, 1.0, 0.8);
        this._horn(69, 0.26, 1.2, 1.6);
        this._horn(70, 0.28, 2.6, 2.4);
      } },
      { t: 130.4, fn: () => {
        this._timpani(36, 0.52, 2.8);
        this._horn(72, 0.28, 2.2);
        this._horn(75, 0.27, 2.0, 1.6);
        [60, 67, 72, 75, 79, 84].forEach((n, i) => this._harp(n, 0.13, 3.4, i * 0.09));
      } },
      { t: 134.0, fn: () => {
        // Monumental Final Cadence (F5 + F4 + C5 + Timpani Boom)
        this._timpani(41, 0.58, 3.8);
        this._timpani(29, 0.48, 4.0, 0.12);
        this._braaam(29, 0.42, 3.8);
        this._horn(65, 0.28, 3.8);
        this._horn(72, 0.28, 3.8);
        this._horn(77, 0.26, 3.8);
        [65, 69, 72, 77, 81, 84, 89].forEach((n, i) => this._harp(n, 0.14, 4.2, i * 0.08));
      } },
    ];
  }

  _hz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  setVolume(v) {
    this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  setDucking(ducked) {
    // Smooth -5.5 dB ducking when narrator speaks
    const target = ducked ? 0.52 : 1.0;
    this.duckGain.gain.setTargetAtTime(target, this.ctx.currentTime, ducked ? 0.12 : 0.35);
  }

  onSeek(t) {
    this.curSection = -1;
    this.lastBeatIdx = -1;
    this.prevT = t - 0.02;
    this.lastEventIdx = this.scoreEvents.findIndex((e) => e.t >= t) - 1;
    if (this.lastEventIdx === -2) this.lastEventIdx = this.scoreEvents.length - 1;
  }

  // --- Felt-Hammer Concert Grand Piano ---
  _piano(midi, amp = 0.16, dur = 3.6, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3600, f0 * 5.4), t0);
    lp.frequency.exponentialRampToValueAtTime(Math.max(360, f0 * 1.35), t0 + dur * 0.8);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(amp, t0 + 0.009);
    out.gain.exponentialRampToValueAtTime(amp * 0.32, t0 + 0.46);
    out.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    lp.connect(out);
    out.connect(this.bus);

    [[1, 1.0, 'triangle'], [2, 0.26, 'sine'], [3, 0.08, 'sine']].forEach(([mult, weight, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f0 * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(weight, t0);
      g.gain.exponentialRampToValueAtTime(weight * 0.08, t0 + dur / mult);
      o.connect(g); g.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Plucked Concert Harp ---
  _harp(midi, amp = 0.12, dur = 2.8, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(f0 * 4.2, t0);
    f.frequency.exponentialRampToValueAtTime(f0 * 1.2, t0 + dur * 0.75);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    f.connect(g); g.connect(this.bus);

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

  // --- Noble French Horn ---
  _horn(midi, amp = 0.20, dur = 2.4, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, t0);
    lp.frequency.exponentialRampToValueAtTime(1120, t0 + 0.24);
    lp.frequency.exponentialRampToValueAtTime(480, t0 + dur);
    lp.Q.value = 1.25;

    const bell = ctx.createBiquadFilter();
    bell.type = 'peaking';
    bell.frequency.value = 500;
    bell.gain.value = 3.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.16);
    g.gain.setValueAtTime(amp * 0.84, t0 + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    lp.connect(bell);
    bell.connect(g);
    g.connect(this.bus);

    [-6, 0, 6].forEach((det, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 1 ? 'triangle' : 'sawtooth';
      o.frequency.value = this._hz(midi);
      o.detune.value = det;
      o.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Cinematic Trailer Low-Brass Braaam ---
  _braaam(midi = 34, amp = 0.34, dur = 3.0, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(180, t0);
    lp.frequency.exponentialRampToValueAtTime(760, t0 + 0.22);
    lp.frequency.exponentialRampToValueAtTime(190, t0 + dur);
    lp.Q.value = 2.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.08);
    g.gain.setValueAtTime(amp * 0.78, t0 + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    lp.connect(g);
    g.connect(this.bus);

    [-10, 0, 10, 1200].forEach((det, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 3 ? 'triangle' : 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      o.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Pitched Concert Timpani / War Drum ---
  _timpani(midi = 38, amp = 0.42, dur = 1.9, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0 * 1.18, t0);
    o.frequency.exponentialRampToValueAtTime(f0, t0 + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(this.bus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  // --- Driving Staccato Spiccato String Pulse (Battle / Climax / Finale) ---
  _ostinato(midi, amp = 0.11, dur = 0.24) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const f0 = this._hz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, t0);
    lp.frequency.exponentialRampToValueAtTime(420, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
    lp.connect(g); g.connect(this.bus);

    [-7, 7].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      o.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.04);
    });
  }

  update(t) {
    const now = this.ctx.currentTime;

    // 1. Update harmonic section (Strings, Choir, Sub-Bass)
    let secIdx = this.sections.length - 1;
    for (let i = 0; i < this.sections.length; i++) {
      if (t >= this.sections[i].t0 && t < this.sections[i].t1) {
        secIdx = i;
        break;
      }
    }
    const sec = this.sections[secIdx];
    if (secIdx !== this.curSection) {
      this.curSection = secIdx;
      const tau = sec.mode === 'silence' ? 0.08 : 0.65;
      this.strings.forEach((trio, i) => {
        const hz = this._hz(sec.str[i]);
        trio.forEach((o) => o.frequency.setTargetAtTime(hz, now, tau));
      });
      this.choirVoices.forEach((pair, i) => {
        const hz = this._hz(sec.choir[i]);
        pair.forEach((o) => o.frequency.setTargetAtTime(hz, now, tau));
      });
      this.subOsc.frequency.setTargetAtTime(this._hz(sec.sub), now, tau);
      this.subOsc2.frequency.setTargetAtTime(this._hz(sec.sub + 12), now, tau);

      this.strGain.gain.setTargetAtTime(sec.strG, now, tau);
      this.strFilter.frequency.setTargetAtTime(sec.strF, now, tau);
      this.choirGain.gain.setTargetAtTime(sec.choirG, now, tau);
      this.subGain.gain.setTargetAtTime(sec.subG, now, tau);
    }

    // Gentle fade out on the very last 1.2s of 2:17
    if (t > 135.8) {
      const fade = Math.max(0.001, (137.0 - t) / 1.2);
      this.strGain.gain.setTargetAtTime(sec.strG * fade, now, 0.15);
      this.choirGain.gain.setTargetAtTime(sec.choirG * fade, now, 0.15);
      this.subGain.gain.setTargetAtTime(sec.subG * fade, now, 0.15);
    }

    // 2. Trigger timed melodic/orchestral score events
    for (let i = this.lastEventIdx + 1; i < this.scoreEvents.length; i++) {
      const ev = this.scoreEvents[i];
      if (ev.t <= t && ev.t > this.prevT - 0.15) {
        ev.fn();
        this.lastEventIdx = i;
      } else if (ev.t > t) {
        break;
      }
    }

    // 3. Rhythmic Driving Ostinato & War Drums during Battle / Climax / Finale
    if ((t >= 94.0 && t < 118.8) || (t >= 122.6 && t < 134.2)) {
      const stepDur = t >= 122.6 ? 0.26 : (t >= 107.0 ? 0.24 : 0.28);
      const beatIdx = Math.floor(t / stepDur);
      if (beatIdx !== this.lastBeatIdx) {
        this.lastBeatIdx = beatIdx;
        const patBattle = [50, 50, 57, 50, 53, 50, 55, 57];
        const patFinale = [53, 53, 60, 53, 57, 53, 60, 65];
        const pat = t >= 122.6 ? patFinale : patBattle;
        const accent = beatIdx % 4 === 0;
        this._ostinato(pat[beatIdx % pat.length], accent ? 0.13 : 0.08, stepDur * 0.85);
        if (accent) {
          this._timpani(t >= 122.6 ? 41 : 38, t >= 107.0 ? 0.36 : 0.28, 0.9);
        }
      }
    } else if (t >= 30.5 && t < 58.5) {
      // Slow ominous heartbeat timpani pulse in dark acts
      const beatIdx = Math.floor(t / 1.6);
      if (beatIdx !== this.lastBeatIdx) {
        this.lastBeatIdx = beatIdx;
        this._timpani(34 + (beatIdx % 2) * 3, 0.20, 1.4);
      }
    }

    this.prevT = t;
  }
}
