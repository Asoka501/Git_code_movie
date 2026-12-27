// =========================================================================
// BGM ENGINE — 2:18 (138.0s) Cinematic Orchestral Score (Web Audio API)
// Structured from the 2:18 reference trailer arc:
//   0:00-0:08  Sub-bass pulse & ethereal high air pad (F / Bb)
//   0:08-0:30  Felt-hammer piano & concert harp pastoral theme (Bb major)
//   0:30-1:01  Dark shift: brass WaveShaper braaam, brooding strings, war drums
//   1:01-1:14  Silence drop -> crystalline solo piano hope motif -> string swell
//   1:14-1:35  Triforce legend fanfare: French horns, cathedral choir, brass hits
//   1:35-1:59  Driving bowed ostinato strings, 1:43 solo ocarina, rising climax
//   1:59-2:02.5 Dramatic silence drop ("And so it begins") + cymbal swell
//   2:02.5-2:18 Grand Heroic Main Theme Finale (counter-melody, low trombone,
//               cymbal rolls & monumental cadence)
// =========================================================================

export class BgmEngine {
  constructor(ctx, outputBus, reverbNode, pinkBuf, noiseBuf = null) {
    this.ctx = ctx;
    this.reverb = reverbNode;
    this.pinkBuf = pinkBuf;
    this.noiseBuf = noiseBuf || pinkBuf;

    // Warm asymmetric brass bell saturation curve (even + odd harmonics)
    this.brassCurve = this._makeBrassCurve(2.5);
    this.heavyBrassCurve = this._makeBrassCurve(3.4);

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

    // --- Continuous Layer 1: Warm Cello / Viola / Violin Ensemble + Rosin Bow Air ---
    this.strFilter = ctx.createBiquadFilter();
    this.strFilter.type = 'lowpass';
    this.strFilter.frequency.value = 480;
    this.strFilter.Q.value = 0.65;

    const wood1 = ctx.createBiquadFilter();
    wood1.type = 'peaking';
    wood1.frequency.value = 230;
    wood1.Q.value = 1.5;
    wood1.gain.value = 4.4;

    const wood2 = ctx.createBiquadFilter();
    wood2.type = 'peaking';
    wood2.frequency.value = 540;
    wood2.Q.value = 1.6;
    wood2.gain.value = 2.8;

    const bowAir = ctx.createBiquadFilter();
    bowAir.type = 'peaking';
    bowAir.frequency.value = 2350;
    bowAir.Q.value = 1.4;
    bowAir.gain.value = 1.8;

    this.strGain = ctx.createGain();
    this.strGain.gain.value = 0.0001;
    this.strFilter.connect(wood1);
    wood1.connect(wood2);
    wood2.connect(bowAir);
    bowAir.connect(this.strGain);
    this.strGain.connect(this.bus);

    // Subtle physical bow-rosin friction noise riding with the string ensemble
    this.rosinGain = ctx.createGain();
    this.rosinGain.gain.value = 0.0001;
    if (pinkBuf) {
      const rosinSrc = ctx.createBufferSource();
      rosinSrc.buffer = pinkBuf;
      rosinSrc.loop = true;
      const rosinBp = ctx.createBiquadFilter();
      rosinBp.type = 'bandpass';
      rosinBp.frequency.value = 2150;
      rosinBp.Q.value = 2.2;
      rosinSrc.connect(rosinBp);
      rosinBp.connect(this.rosinGain);
      this.rosinGain.connect(this.bus);
      rosinSrc.start();
    }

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

    // --- 2:18 (138.0s) Musical Sections matching the reference trailer ---
    this.sections = [
      // 0: 0:00 - 0:08 Opening Sub-Pulse & Ethereal Pad (F / Bb)
      { t0: 0, t1: 8, str: [41, 48, 53, 58, 65], choir: [53, 58, 65, 69], sub: 29, strG: 0.24, strF: 440, choirG: 0.16, subG: 0.22, mode: 'intro' },
      // 1: 0:08 - 0:20 Pastoral Piano & Harp (Bb major / F major)
      { t0: 8, t1: 20, str: [46, 53, 58, 62, 65], choir: [58, 62, 65, 70], sub: 34, strG: 0.34, strF: 680, choirG: 0.14, subG: 0.04, mode: 'pastoral' },
      // 2: 0:20 - 0:30 Whispering World ("The world as we know it")
      { t0: 20, t1: 30.8, str: [43, 50, 55, 58, 65], choir: [55, 58, 62, 67], sub: 31, strG: 0.36, strF: 580, choirG: 0.20, subG: 0.12, mode: 'mystery' },
      // 3: 0:30 - 0:38 Dark Shift ("is changing") - Bb minor / B dim tension
      { t0: 30.8, t1: 38, str: [34, 41, 46, 49, 53], choir: [46, 49, 53, 58], sub: 34, strG: 0.50, strF: 430, choirG: 0.28, subG: 0.26, mode: 'dark_shift' },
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
      // 9: 1:35 - 1:47 Driving Battle Ostinato I (G minor / D minor + 1:43 Ocarina)
      { t0: 95, t1: 107, str: [38, 45, 50, 57, 62], choir: [57, 62, 65, 69], sub: 38, strG: 0.66, strF: 940, choirG: 0.52, subG: 0.22, mode: 'battle1' },
      // 10: 1:47 - 1:59 Rising Climax Surge (D -> F -> G -> A)
      { t0: 107, t1: 119.25, str: [38, 45, 50, 54, 62], choir: [57, 62, 66, 69], sub: 38, strG: 0.72, strF: 1080, choirG: 0.58, subG: 0.26, mode: 'climax' },
      // 11: 1:59 - 2:02.5 Dramatic Silence Drop ("And so it begins")
      { t0: 119.25, t1: 122.5, str: [38, 45, 50, 53, 57], choir: [50, 53, 57, 62], sub: 26, strG: 0.04, strF: 260, choirG: 0.02, subG: 0.08, mode: 'silence' },
      // 12: 2:02.5 - 2:18 Grand Heroic Title Finale (F major / Bb / C / Eb / F)
      { t0: 122.5, t1: 138.5, str: [41, 48, 53, 57, 65], choir: [57, 60, 65, 72], sub: 29, strG: 0.78, strF: 1280, choirG: 0.64, subG: 0.28, mode: 'finale' },
    ];

    // --- Timed Heroic Score Events (strictly ascending `t` across 2:18) ---
    this.scoreEvents = [
      // Pastoral Piano & Harp (0:08 - 0:28)
      { t: 8.4, fn: () => { this._piano(65, 0.16, 3.8); this._piano(70, 0.14, 3.6, 0.55); this._piano(69, 0.15, 3.6, 1.15); } },
      { t: 10.6, fn: () => { this._piano(65, 0.15, 3.8); [58, 62, 65, 70, 74].forEach((n, i) => this._harp(n, 0.09, 2.8, i * 0.13)); } },
      { t: 13.8, fn: () => { this._piano(74, 0.14, 3.5); this._piano(70, 0.13, 3.4, 0.7); this._piano(69, 0.13, 3.8, 1.4); } },
      { t: 16.8, fn: () => { this._piano(65, 0.15, 3.8); this._piano(60, 0.13, 3.5, 0.6); [53, 57, 60, 65, 69].forEach((n, i) => this._harp(n, 0.085, 2.8, 0.2 + i * 0.14)); } },
      { t: 22.0, fn: () => { this._piano(70, 0.14, 3.6); this._piano(65, 0.13, 3.6, 0.8); this._harp(74, 0.10, 3.0, 1.4); } },
      { t: 26.2, fn: () => { this._piano(67, 0.13, 3.6); this._piano(65, 0.12, 3.6, 0.9); } },

      // Dark Brass Braaams & Brooding Horns (0:30 - 0:58)
      { t: 30.8, fn: () => { this._braaam(34, 0.34, 3.2); this._trombone(46, 0.20, 2.8, 0.08); this._timpani(34, 0.42, 2.4); } },
      { t: 36.4, fn: () => { this._braaam(38, 0.30, 2.8); this._timpani(38, 0.36, 2.2); } },
      { t: 40.5, fn: () => { this._horn(47, 0.19, 2.8); this._horn(50, 0.17, 2.6, 1.4); } },
      { t: 43.6, fn: () => { this._braaam(35, 0.38, 3.0); this._trombone(47, 0.22, 2.8); this._timpani(35, 0.46, 2.6); } },
      { t: 48.0, fn: () => { this._horn(49, 0.20, 3.0); this._timpani(37, 0.38, 2.2); } },
      { t: 52.8, fn: () => { this._braaam(37, 0.40, 3.2); this._trombone(49, 0.22, 3.0); this._timpani(37, 0.48, 2.8); } },

      // Crystalline Solo Piano "Hope" Motif (1:03 - 1:13)
      { t: 63.0, fn: () => { this._piano(67, 0.18, 4.2); this._piano(62, 0.14, 4.0, 0.75); this._piano(70, 0.16, 4.2, 1.5); } },
      { t: 65.8, fn: () => { this._piano(69, 0.17, 4.0); this._piano(67, 0.15, 3.8, 0.75); this._piano(74, 0.18, 4.4, 1.5); } },
      { t: 68.8, fn: () => {
        [55, 62, 67, 71, 74, 79].forEach((n, i) => this._harp(n, 0.11, 3.4, i * 0.11));
        this._horn(55, 0.16, 2.6, 0.5);
        this._horn(62, 0.19, 3.2, 1.8);
      } },

      // Triforce Legend Fanfare & Virtues (1:14 - 1:35)
      { t: 74.0, fn: () => { this._timpani(38, 0.42, 2.4); this._horn(62, 0.21, 2.2); this._horn(65, 0.20, 2.4, 1.4); } },
      { t: 78.2, fn: () => { this._horn(67, 0.22, 2.4); this._horn(69, 0.23, 2.8, 1.4); [62, 67, 70, 74, 79].forEach((n, i) => this._harp(n, 0.11, 3.0, i * 0.1)); } },
      { t: 84.8, fn: () => { this._timpani(36, 0.46, 2.6); this._braaam(36, 0.28, 2.2); this._horn(60, 0.22, 2.4); } }, // Wisdom
      { t: 88.4, fn: () => { this._timpani(43, 0.46, 2.6); this._braaam(43, 0.28, 2.2); this._trombone(43, 0.22, 2.4); this._horn(62, 0.23, 2.4); } }, // Power
      { t: 91.8, fn: () => { this._timpani(38, 0.50, 3.0); this._horn(66, 0.25, 3.2); this._horn(69, 0.24, 3.4, 0.35); [62, 66, 69, 74, 78].forEach((n, i) => this._harp(n, 0.12, 3.2, i * 0.09)); } }, // Courage

      // Driving Battle & Iconic 1:43 Solo Ocarina Motif (1:35 - 1:58)
      { t: 96.0, fn: () => { this._horn(62, 0.22, 1.8); this._horn(67, 0.23, 1.8, 1.4); this._horn(69, 0.24, 2.4, 2.8); } },
      { t: 101.2, fn: () => { this._horn(70, 0.20, 1.5); } },
      // 1:43 (103.0s - 105.6s): Pure crystalline solo ocarina melody (Link's Ocarina moment)
      { t: 103.0, fn: () => {
        this._ocarina(81, 0.26, 0.72, 0.00); // A5
        this._ocarina(77, 0.25, 0.58, 0.62); // F5
        this._ocarina(74, 0.24, 0.56, 1.12); // D5
        this._ocarina(76, 0.24, 0.48, 1.62); // E5
        this._ocarina(77, 0.27, 1.05, 2.02); // F5 (luminous sustain)
      } },
      { t: 108.0, fn: () => { this._horn(69, 0.25, 2.2); this._horn(74, 0.27, 2.8, 1.6); this._braaam(38, 0.32, 2.8); this._trombone(50, 0.22, 2.6); } },
      { t: 114.0, fn: () => { this._horn(74, 0.27, 2.0); this._horn(76, 0.28, 2.2, 1.5); this._horn(78, 0.29, 2.6, 2.8); } },

      // Pre-Finale Suspended Cymbal Swell (2:01.0 -> 2:02.6 launch)
      { t: 121.0, fn: () => { this._cymbalRoll(1.65, 0.30, 0, true); } },

      // Grand Heroic Main Theme Finale (2:02.5 - 2:18.0)
      { t: 122.6, fn: () => {
        this._timpani(41, 0.56, 3.2);
        this._braaam(29, 0.38, 3.4);
        this._trombone(41, 0.28, 3.4, 0.04); // Bass Trombone F2
        this._trombone(48, 0.24, 3.2, 0.08); // Tenor Trombone C3
        this._horn(65, 0.26, 2.0, 0.1);
        this._horn(60, 0.22, 1.2, 1.5);
        this._horn(65, 0.26, 1.8, 2.4);
        [65, 69, 72, 77, 81, 84].forEach((n, i) => this._harp(n, 0.13, 3.6, 0.2 + i * 0.1));
      } },
      // 2:06.4: Heroic Title Melody + Counter-Melody + Low Trombone Drive
      { t: 126.4, fn: () => {
        this._timpani(41, 0.52, 2.8);
        this._trombone(41, 0.27, 1.6, 0.0);  // F2
        this._trombone(46, 0.29, 2.6, 1.8);  // Bb2 heroic bass lift
        // Main brass melody
        this._horn(65, 0.25, 1.0);
        this._horn(67, 0.25, 1.0, 0.8);
        this._horn(69, 0.26, 1.2, 1.6);
        this._horn(70, 0.28, 2.6, 2.4);
        // Soaring upper counter-melody + heroic low-brass octave unison reinforcement
        this._trombone(53, 0.22, 1.4, 0.0);
        this._trombone(58, 0.24, 2.4, 2.4);
        this._horn(72, 0.19, 1.3, 0.4);
        this._horn(74, 0.20, 1.4, 1.5);
        this._horn(77, 0.22, 2.4, 2.4);
      } },
      // 2:10.4: Noble Eb / C Progression + Counter-Melody + Pre-Cadence Cymbal Roll
      { t: 130.4, fn: () => {
        this._timpani(36, 0.52, 2.8);
        this._trombone(36, 0.28, 2.2, 0.0);  // C2
        this._trombone(39, 0.29, 2.4, 1.5);  // Eb2 epic modal shift
        this._horn(72, 0.28, 2.2);
        this._horn(75, 0.27, 2.0, 1.6);
        // Counter-melody climbing toward final F5 peak
        this._horn(79, 0.18, 1.6, 0.5);
        this._horn(82, 0.19, 1.8, 1.8);
        [60, 67, 72, 75, 79, 84].forEach((n, i) => this._harp(n, 0.13, 3.4, i * 0.09));
      } },
      // 2:12.2: Dramatic Cymbal Roll building into the 2:14.0 Emblem Slam Cadence
      { t: 132.2, fn: () => { this._cymbalRoll(1.85, 0.34, 0, true); } },
      // 2:14.0: Monumental Final Cadence (F Major Tutti + Low Trombone Octaves + Descant)
      { t: 134.0, fn: () => {
        this._timpani(41, 0.58, 4.0);
        this._timpani(29, 0.48, 4.2, 0.12);
        this._braaam(29, 0.42, 4.0);
        this._trombone(29, 0.30, 4.0, 0.04); // Contrabass Trombone F1
        this._trombone(41, 0.28, 4.0, 0.06); // Bass Trombone F2
        this._trombone(48, 0.24, 3.8, 0.08); // Tenor C3
        this._horn(65, 0.28, 4.0);
        this._horn(72, 0.28, 4.0);
        this._horn(77, 0.26, 4.0);
        this._horn(81, 0.18, 3.8, 0.15);     // Radiant A5 major-3rd descant
        [65, 69, 72, 77, 81, 84, 89].forEach((n, i) => this._harp(n, 0.14, 4.4, i * 0.08));
      } },
    ];
  }

  _hz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _makeBrassCurve(drive = 2.6) {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      // Soft asymmetric saturation: natural brass flare on positive peaks
      const shaped = Math.tanh((x + 0.07 * x * x) * drive);
      curve[i] = shaped / Math.tanh(drive);
    }
    return curve;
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

  // --- Pure Ceramic / Woodwind Ocarina (1:43 Iconic Solo Phrase) ---
  _ocarina(midi, amp = 0.24, dur = 0.8, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.linearRampToValueAtTime(amp, t0 + 0.055);
    out.gain.setValueAtTime(amp * 0.92, t0 + Math.max(0.08, dur * 0.72));
    out.gain.exponentialRampToValueAtTime(0.0004, t0 + dur + 0.14);

    // Gentle acoustic chamber warmth
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(4800, f0 * 3.4);
    lp.connect(out);
    out.connect(this.bus);

    // Delayed natural breath vibrato
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.3;
    const vibG = ctx.createGain();
    vibG.gain.setValueAtTime(0.0001, t0);
    vibG.gain.linearRampToValueAtTime(14, t0 + Math.min(0.28, dur * 0.45));
    vib.connect(vibG);

    // Fundamental pure sine + delicate vessel overtones
    [
      [1, 1.0, 'sine'],
      [2, 0.095, 'triangle'],
      [3, 0.026, 'sine'],
    ].forEach(([mult, weight, type]) => {
      const o = ctx.createOscillator();
      o.type = type;
      // Soft breath pitch-in from slightly flat
      o.frequency.setValueAtTime(f0 * mult * 0.992, t0);
      o.frequency.exponentialRampToValueAtTime(f0 * mult, t0 + 0.045);
      vibG.connect(o.detune);
      const vg = ctx.createGain();
      vg.gain.value = weight;
      o.connect(vg);
      vg.connect(lp);
      o.start(t0);
      o.stop(t0 + dur + 0.20);
    });

    // Delicate fipple-hole air chiff on breath attack
    if (this.pinkBuf) {
      const air = ctx.createBufferSource();
      air.buffer = this.pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(4200, f0 * 2.6);
      bp.Q.value = 5.5;
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.0001, t0);
      ag.gain.linearRampToValueAtTime(amp * 0.22, t0 + 0.022);
      ag.gain.exponentialRampToValueAtTime(amp * 0.035, t0 + 0.14);
      ag.gain.exponentialRampToValueAtTime(0.0002, t0 + dur);
      air.connect(bp); bp.connect(ag); ag.connect(out);
      air.start(t0, Math.random() * 2.0, dur + 0.16);
    }

    vib.start(t0);
    vib.stop(t0 + dur + 0.20);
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

  // --- Noble French Horn (WaveShaper brass bell saturation + lip attack) ---
  _horn(midi, amp = 0.20, dur = 2.4, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);

    const preDrive = ctx.createGain();
    preDrive.gain.value = 0.62;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.brassCurve;
    shaper.oversample = '2x';

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t0);
    lp.frequency.exponentialRampToValueAtTime(1480, t0 + 0.20);
    lp.frequency.exponentialRampToValueAtTime(520, t0 + dur);
    lp.Q.value = 1.3;

    const bell = ctx.createBiquadFilter();
    bell.type = 'peaking';
    bell.frequency.value = 520;
    bell.Q.value = 1.4;
    bell.gain.value = 4.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.14);
    g.gain.setValueAtTime(amp * 0.85, t0 + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    preDrive.connect(shaper);
    shaper.connect(lp);
    lp.connect(bell);
    bell.connect(g);
    g.connect(this.bus);

    [-6, 0, 6].forEach((det, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 1 ? 'triangle' : 'sawtooth';
      o.frequency.value = f0;
      // Subtle brass lip scoop into pitch
      o.detune.setValueAtTime(det - 14, t0);
      o.detune.linearRampToValueAtTime(det, t0 + 0.055);
      o.connect(preDrive);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Low Bass / Tenor Trombone Section (WaveShaper brass growl) ---
  _trombone(midi = 41, amp = 0.26, dur = 2.8, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);

    const preDrive = ctx.createGain();
    preDrive.gain.value = 0.78;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.heavyBrassCurve;
    shaper.oversample = '2x';

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(190, t0);
    lp.frequency.exponentialRampToValueAtTime(980, t0 + 0.16);
    lp.frequency.exponentialRampToValueAtTime(340, t0 + dur);
    lp.Q.value = 1.6;

    const formant = ctx.createBiquadFilter();
    formant.type = 'peaking';
    formant.frequency.value = 390;
    formant.Q.value = 1.5;
    formant.gain.value = 4.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.09);
    g.gain.setValueAtTime(amp * 0.82, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    preDrive.connect(shaper);
    shaper.connect(lp);
    lp.connect(formant);
    formant.connect(g);
    g.connect(this.bus);

    [-8, 0, 8].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      o.detune.setValueAtTime(det - 10, t0);
      o.detune.linearRampToValueAtTime(det, t0 + 0.05);
      o.connect(preDrive);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Cinematic Trailer Low-Brass Braaam (WaveShaper saturated) ---
  _braaam(midi = 34, amp = 0.34, dur = 3.0, delay = 0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const f0 = this._hz(midi);

    const preDrive = ctx.createGain();
    preDrive.gain.value = 0.72;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.heavyBrassCurve;
    shaper.oversample = '2x';

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(180, t0);
    lp.frequency.exponentialRampToValueAtTime(840, t0 + 0.22);
    lp.frequency.exponentialRampToValueAtTime(195, t0 + dur);
    lp.Q.value = 2.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.08);
    g.gain.setValueAtTime(amp * 0.78, t0 + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    preDrive.connect(shaper);
    shaper.connect(lp);
    lp.connect(g);
    g.connect(this.bus);

    [-10, 0, 10, 1200].forEach((det, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 3 ? 'triangle' : 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      o.connect(preDrive);
      o.start(t0); o.stop(t0 + dur + 0.08);
    });
  }

  // --- Orchestral Suspended Cymbal Roll & Crash ---
  _cymbalRoll(dur = 1.8, amp = 0.30, delay = 0, withCrash = true) {
    if (!this.noiseBuf) return;
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const totalDur = dur + (withCrash ? 2.4 : 0.4);

    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2600;

    // Metallic cymbal plate resonances
    const sum = ctx.createGain();
    [3400, 5600, 8600].forEach((freq, i) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = 2.6 + i * 0.8;
      const g = ctx.createGain();
      g.gain.value = 0.55 / (i + 1);
      hp.connect(bp);
      bp.connect(g);
      g.connect(sum);
    });

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0004, t0);
    env.gain.exponentialRampToValueAtTime(amp * 0.72, t0 + dur * 0.92);
    if (withCrash) {
      env.gain.linearRampToValueAtTime(amp * 1.25, t0 + dur);
      env.gain.exponentialRampToValueAtTime(amp * 0.32, t0 + dur + 0.45);
      env.gain.exponentialRampToValueAtTime(0.0004, t0 + totalDur);
    } else {
      env.gain.exponentialRampToValueAtTime(0.0004, t0 + totalDur);
    }

    n.connect(hp);
    sum.connect(env);
    env.connect(this.bus);
    n.start(t0);
    n.stop(t0 + totalDur + 0.05);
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

  // --- Driving Bowed Spiccato String Pulse (with physical rosin bow-attack transient) ---
  _ostinato(midi, amp = 0.11, dur = 0.24) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const f0 = this._hz(midi);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1750, t0);
    lp.frequency.exponentialRampToValueAtTime(440, t0 + dur);

    const body = ctx.createBiquadFilter();
    body.type = 'peaking';
    body.frequency.value = 340;
    body.Q.value = 1.6;
    body.gain.value = 3.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
    lp.connect(body); body.connect(g); g.connect(this.bus);

    [-7, 7].forEach((det) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f0;
      o.detune.value = det;
      o.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.04);
    });

    // Physical bow-hair rosin scratch transient (first 26ms of each staccato stroke)
    if (this.noiseBuf) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2500;
      bp.Q.value = 2.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t0);
      ng.gain.linearRampToValueAtTime(amp * 0.26, t0 + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.028);
      n.connect(bp); bp.connect(ng); ng.connect(this.bus);
      n.start(t0, Math.random() * 2.5, 0.04);
    }
  }

  update(t) {
    const now = this.ctx.currentTime;

    // 1. Update harmonic section (Strings, Rosin Air, Choir, Sub-Bass)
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
        // Staggered orchestral legato portamento (cellos anchor first, violins bloom smoothly)
        const voiceTau = sec.mode === 'silence' ? 0.08 : tau * (0.78 + i * 0.14);
        trio.forEach((o) => o.frequency.setTargetAtTime(hz, now, voiceTau));
      });
      this.choirVoices.forEach((pair, i) => {
        const hz = this._hz(sec.choir[i]);
        pair.forEach((o) => o.frequency.setTargetAtTime(hz, now, tau));
      });
      this.subOsc.frequency.setTargetAtTime(this._hz(sec.sub), now, tau);
      this.subOsc2.frequency.setTargetAtTime(this._hz(sec.sub + 12), now, tau);

      this.strGain.gain.setTargetAtTime(sec.strG, now, tau);
      this.rosinGain.gain.setTargetAtTime(sec.strG * 0.055, now, tau);
      this.strFilter.frequency.setTargetAtTime(sec.strF, now, tau);
      this.choirGain.gain.setTargetAtTime(sec.choirG, now, tau);
      this.subGain.gain.setTargetAtTime(sec.subG, now, tau);
    }

    // Gentle fade out on the very last 1.4s of 2:18 (end-slate tail)
    if (t > 136.6) {
      const fade = Math.max(0.001, (138.0 - t) / 1.4);
      this.strGain.gain.setTargetAtTime(sec.strG * fade, now, 0.16);
      this.rosinGain.gain.setTargetAtTime(sec.strG * 0.055 * fade, now, 0.16);
      this.choirGain.gain.setTargetAtTime(sec.choirG * fade, now, 0.16);
      this.subGain.gain.setTargetAtTime(sec.subG * fade, now, 0.16);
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
    //    (briefly breathes during 1:43.0-105.6 so the solo ocarina shines clearly)
    const inOcarinaSpot = t >= 102.9 && t <= 105.8;
    if ((t >= 94.0 && t < 118.8) || (t >= 122.6 && t < 134.2)) {
      const stepDur = t >= 122.6 ? 0.26 : (t >= 107.0 ? 0.24 : 0.28);
      const beatIdx = Math.floor(t / stepDur);
      if (beatIdx !== this.lastBeatIdx) {
        this.lastBeatIdx = beatIdx;
        const patBattle = [50, 50, 57, 50, 53, 50, 55, 57];
        const patFinale = [53, 53, 60, 53, 57, 53, 60, 65];
        const pat = t >= 122.6 ? patFinale : patBattle;
        const accent = beatIdx % 4 === 0;
        const spotScale = inOcarinaSpot ? 0.42 : 1.0;
        this._ostinato(pat[beatIdx % pat.length], (accent ? 0.13 : 0.08) * spotScale, stepDur * 0.85);
        if (accent && !inOcarinaSpot) {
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
