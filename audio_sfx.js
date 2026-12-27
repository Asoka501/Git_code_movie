// =========================================================================
// SFX ENGINE — Cinematic Trailer Foley & Impact Sound Effects (Web Audio API)
// Synchronized 1-to-1 with the 2:18 (138.0s) reference trailer hits:
//   - Sub-booms, eagle/hawk valley cry, distant thunder, horse gallop
//   - 0:53-0:59 rapid heavy strikes, wood-splinter crashes & calamity explosions
//   - Triforce sacred resonance chimes, lightning crack, monster roar
//   - 1:55 bow string draw & Doppler arrow whoosh
//   - 2:03-2:05 high-speed multi-hit sword duel flurry & forged title ring
// =========================================================================

export class SfxEngine {
  constructor(ctx, outputBus, reverbNode, noiseBuf, pinkBuf) {
    this.ctx = ctx;
    this.noiseBuf = noiseBuf;
    this.pinkBuf = pinkBuf;

    this.bus = ctx.createGain();
    this.bus.gain.value = 0.86;
    this.bus.connect(outputBus);
    if (reverbNode) this.bus.connect(reverbNode);

    this.lastEventIdx = -1;
    this.prevT = -0.1;

    // Deterministic timeline of cinematic SFX cues across 2:18 (strictly ascending `t`)
    this.events = [
      { t: 0.25,   fn: () => this._subBoom(52, 0.55, 2.8) },                 // Opening cinema thump
      { t: 6.4,    fn: () => this._eagleCry(0.14) },                         // Alpine valley eagle cry
      { t: 13.0,   fn: () => this._horseGallop(6, 0.14) },                   // Distant Hyrule plains riders
      { t: 28.0,   fn: () => this._thunder(0.32, 3.2) },                     // Gathering storm before shift
      { t: 28.9,   fn: () => this._horseGallop(8, 0.22) },                   // Waterfall gorge three riders (0:28-0:30)
      { t: 30.85,  fn: () => this._subBoom(44, 0.74, 2.6) },                 // Blood Moon shift impact ("is changing")
      { t: 36.4,   fn: () => this._subBoom(42, 0.62, 2.2) },                 // Blood moon pulse
      { t: 43.4,   fn: () => this._subBoom(38, 0.80, 3.0) },                 // Massive impact after "rises from the deep"
      { t: 48.2,   fn: () => this._riser(3.6, 0.36) },                       // 3.6s tension riser into "will be lost"
      { t: 52.8,   fn: () => { this._swordClash(0.46); this._explosion(0.68, 2.6); } }, // Calamity strike 1
      { t: 53.5,   fn: () => { this._heavyImpact(0.56); this._woodShatter(0.48); } },   // 0:53.5 rapid strike + wood splinter
      { t: 54.4,   fn: () => this._swordClash(0.42) },                                  // Metallic clash 2
      { t: 55.0,   fn: () => { this._heavyImpact(0.54); this._woodShatter(0.52); } },   // 0:55.0 timber crash
      { t: 55.8,   fn: () => { this._swordClash(0.44); this._explosion(0.60, 2.2); } }, // Calamity explosion 2
      { t: 56.7,   fn: () => { this._woodShatter(0.50); this._heavyImpact(0.48); } },   // 0:56.7 heavy wood smash
      { t: 57.6,   fn: () => this._subBoom(40, 0.62, 2.4) },                            // Ruin collapse boom
      { t: 58.6,   fn: () => { this._heavyImpact(0.52); this._woodShatter(0.44); } },   // 0:58.6 final barricade smash
      { t: 62.6,   fn: () => this._holyShimmer(0.18, 2.4) },                 // Dawn hope shimmer
      { t: 74.0,   fn: () => this._subBoom(48, 0.56, 2.0) },                 // Legend swell hit
      { t: 84.9,   fn: () => { this._subBoom(45, 0.64, 2.2); this._holyShimmer(0.20, 2.0); } }, // Wisdom hit
      { t: 88.5,   fn: () => { this._subBoom(42, 0.68, 2.2); this._swordClash(0.28); } },       // Power hit
      { t: 91.9,   fn: () => { this._subBoom(46, 0.74, 2.6); this._swordUnsheathe(0.36); } },   // Courage sword draw!
      { t: 97.2,   fn: () => this._swordClash(0.38) },                       // Battle clash
      { t: 101.8,  fn: () => this._horseGallop(8, 0.24) },                   // Charging cavalry
      { t: 105.4,  fn: () => { this._lightning(0.54); this._beastRoar(0.48, 2.4); } }, // Crag lightning + beast roar!
      { t: 109.3,  fn: () => this._holyShimmer(0.22, 2.2) },                 // Zora's Domain crystalline water shimmer
      { t: 115.25, fn: () => this._bowDrawAndLoose(0.48) },                  // 1:55 Zelda bow draw & arrow whistle!
      { t: 116.2,  fn: () => this._riser(3.0, 0.40) },                       // Climactic sky riser into silence cut
      { t: 118.45, fn: () => { this._lightning(0.52); this._beastRoar(0.46, 1.4); } }, // 1:58 Beast flash lightning & roar
      { t: 119.25, fn: () => this._subBoom(36, 0.74, 1.8) },                 // Sudden drop impact -> 1:59 blackout silence
      { t: 121.6,  fn: () => this._reverseWhoosh(0.95, 0.46) },              // Reverse whoosh into finale
      { t: 122.5,  fn: () => { this._explosion(0.82, 3.0); this._warHorn(0.42, 3.2); this._swordClash(0.42); } }, // "And so it begins" -> FINALE LAUNCH!
      { t: 123.1,  fn: () => this._rapidSwordFlurry(0.44) },                 // 2:03-2:05 High-speed Link vs Dark Knight sword flurry!
      { t: 126.05, fn: () => this._forgedRing(0.32, 3.6) },                  // Golden 3D Title metallic ring (2:06)
      { t: 134.0,  fn: () => { this._subBoom(40, 0.84, 3.6); this._forgedRing(0.32, 3.6); } }, // Final emblem slam!
    ];
  }

  setVolume(v) {
    this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  onSeek(t) {
    this.prevT = t - 0.02;
    this.lastEventIdx = this.events.findIndex((e) => e.t >= t) - 1;
    if (this.lastEventIdx === -2) this.lastEventIdx = this.events.length - 1;
  }

  // Deep cinematic sub-bass impact boom
  _subBoom(startHz = 48, amp = 0.65, dur = 2.4) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(startHz * 2.1, t0);
    o.frequency.exponentialRampToValueAtTime(startHz * 0.62, t0 + dur * 0.65);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    const nSrc = ctx.createBufferSource();
    nSrc.buffer = this.pinkBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t0);
    lp.frequency.exponentialRampToValueAtTime(75, t0 + 0.45);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.48, t0);
    ng.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.55);

    o.connect(g); g.connect(this.bus);
    nSrc.connect(lp); lp.connect(ng); ng.connect(this.bus);
    o.start(t0); o.stop(t0 + dur + 0.05);
    nSrc.start(t0, 0, 0.6);
  }

  // 0:53-0:59 Heavy Blunt Strike / Door-Breach Impact
  _heavyImpact(amp = 0.54) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(145, t0);
    o.frequency.exponentialRampToValueAtTime(42, t0 + 0.26);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.36);
    o.connect(g); g.connect(this.bus);
    o.start(t0); o.stop(t0 + 0.40);

    const n = ctx.createBufferSource();
    n.buffer = this.pinkBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, t0);
    bp.frequency.exponentialRampToValueAtTime(140, t0 + 0.28);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.72, t0);
    ng.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.32);
    n.connect(bp); bp.connect(ng); ng.connect(this.bus);
    n.start(t0, Math.random() * 1.5, 0.36);
  }

  // 0:53-0:59 Splintering Wood / Timber Shatter Burst
  _woodShatter(amp = 0.48) {
    const ctx = this.ctx, baseT = ctx.currentTime;
    const cracks = [
      { dt: 0.00,  freq: 920,  dur: 0.075, w: 1.0,  pan: -0.35 },
      { dt: 0.032, freq: 1680, dur: 0.060, w: 0.85, pan:  0.25 },
      { dt: 0.068, freq: 640,  dur: 0.095, w: 0.92, pan:  0.42 },
      { dt: 0.115, freq: 2350, dur: 0.050, w: 0.72, pan: -0.22 },
      { dt: 0.165, freq: 1240, dur: 0.080, w: 0.65, pan:  0.15 },
      { dt: 0.225, freq: 1920, dur: 0.065, w: 0.50, pan: -0.40 },
    ];

    cracks.forEach((c) => {
      const t0 = baseT + c.dt;
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(c.freq, t0);
      bp.frequency.exponentialRampToValueAtTime(c.freq * 0.55, t0 + c.dur);
      bp.Q.value = 3.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp * c.w, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + c.dur);

      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = c.pan;
        n.connect(bp); bp.connect(g); g.connect(p); p.connect(this.bus);
      } else {
        n.connect(bp); bp.connect(g); g.connect(this.bus);
      }
      n.start(t0, Math.random() * 2.5, c.dur + 0.02);
    });
  }

  // 1:55 Bow Timber Draw + Twang Release + Doppler Arrow Whistle
  _bowDrawAndLoose(amp = 0.46) {
    const ctx = this.ctx, t0 = ctx.currentTime;

    // 1. Bow limb tension creak (0.0s - 0.68s)
    const creak = ctx.createOscillator();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(112, t0);
    creak.frequency.exponentialRampToValueAtTime(215, t0 + 0.65);
    const creakBp = ctx.createBiquadFilter();
    creakBp.type = 'bandpass';
    creakBp.frequency.setValueAtTime(420, t0);
    creakBp.frequency.exponentialRampToValueAtTime(860, t0 + 0.65);
    creakBp.Q.value = 5.5;
    const creakG = ctx.createGain();
    creakG.gain.setValueAtTime(0.0001, t0);
    creakG.gain.linearRampToValueAtTime(amp * 0.28, t0 + 0.14);
    creakG.gain.linearRampToValueAtTime(amp * 0.36, t0 + 0.62);
    creakG.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.70);
    creak.connect(creakBp); creakBp.connect(creakG); creakG.connect(this.bus);
    creak.start(t0); creak.stop(t0 + 0.72);

    // 2. Bowstring snap / twang at t0 + 0.70s (1:55.2)
    const tLoose = t0 + 0.70;
    const twang = ctx.createOscillator();
    twang.type = 'triangle';
    twang.frequency.setValueAtTime(340, tLoose);
    twang.frequency.exponentialRampToValueAtTime(148, tLoose + 0.24);
    const twangG = ctx.createGain();
    twangG.gain.setValueAtTime(0.0001, tLoose);
    twangG.gain.linearRampToValueAtTime(amp * 0.72, tLoose + 0.005);
    twangG.gain.exponentialRampToValueAtTime(0.0004, tLoose + 0.28);
    twang.connect(twangG); twangG.connect(this.bus);
    twang.start(tLoose); twang.stop(tLoose + 0.30);

    // 3. High-velocity Doppler arrow whoosh sweeping left -> right
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3600, tLoose + 0.01);
    bp.frequency.exponentialRampToValueAtTime(760, tLoose + 0.42);
    bp.Q.value = 3.4;

    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, tLoose);
    wg.gain.linearRampToValueAtTime(amp * 0.92, tLoose + 0.045);
    wg.gain.exponentialRampToValueAtTime(0.0003, tLoose + 0.46);

    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(-0.65, tLoose);
      pan.pan.linearRampToValueAtTime(0.75, tLoose + 0.40);
      whoosh.connect(bp); bp.connect(wg); wg.connect(pan); pan.connect(this.bus);
    } else {
      whoosh.connect(bp); bp.connect(wg); wg.connect(this.bus);
    }
    whoosh.start(tLoose, 0.4, 0.50);
  }

  // Metallic sword clash (inharmonic FM partials + steel scrape + optional delay/pan/pitch)
  _swordClash(amp = 0.40, delay = 0, panVal = 0, pitchScale = 1.0) {
    const ctx = this.ctx, t0 = ctx.currentTime + delay;
    const base = (1150 + Math.random() * 240) * pitchScale;

    const dest = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (dest) {
      dest.pan.value = panVal;
      dest.connect(this.bus);
    }
    const out = dest || this.bus;

    [1.0, 2.32, 3.87, 5.41, 7.12].forEach((ratio, idx) => {
      const o = ctx.createOscillator();
      o.type = idx % 2 === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(base * ratio, t0);
      o.frequency.exponentialRampToValueAtTime(base * ratio * 0.985, t0 + 0.85);
      const g = ctx.createGain();
      const w = amp * (0.34 / (idx + 1));
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(w, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.55 + idx * 0.12);
      o.connect(g); g.connect(out);
      o.start(t0); o.stop(t0 + 1.25);
    });

    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 4600 * pitchScale;
    hp.Q.value = 2.0;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.55, t0);
    ng.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.13);
    n.connect(hp); hp.connect(ng); ng.connect(out);
    n.start(t0, Math.random() * 1.5, 0.16);
  }

  // 2:03-2:05 High-Speed Multi-Hit Sword Duel Flurry (7 rapid stereo steel clashes)
  _rapidSwordFlurry(amp = 0.44) {
    const hits = [
      { dt: 0.00, pan: -0.45, pitch: 1.06, w: 0.92 },
      { dt: 0.22, pan:  0.40, pitch: 0.94, w: 0.86 },
      { dt: 0.40, pan: -0.25, pitch: 1.14, w: 0.96 },
      { dt: 0.68, pan:  0.52, pitch: 0.88, w: 0.90 },
      { dt: 0.86, pan: -0.50, pitch: 1.20, w: 1.00 },
      { dt: 1.16, pan:  0.28, pitch: 0.98, w: 0.94 },
      { dt: 1.48, pan:  0.00, pitch: 1.08, w: 1.08 },
    ];
    hits.forEach((h) => {
      this._swordClash(amp * h.w, h.dt, h.pan, h.pitch);
    });

    // Steel blade slide / spark grind on final parry lock
    const ctx = this.ctx, tSlide = ctx.currentTime + 1.52;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, tSlide);
    bp.frequency.exponentialRampToValueAtTime(7400, tSlide + 0.42);
    bp.Q.value = 7.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, tSlide);
    g.gain.linearRampToValueAtTime(amp * 0.50, tSlide + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0004, tSlide + 0.52);
    n.connect(bp); bp.connect(g); g.connect(this.bus);
    n.start(tSlide, 0.3, 0.56);
  }

  // Crisp steel sword unsheathe shimmer
  _swordUnsheathe(amp = 0.34) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, t0);
    bp.frequency.exponentialRampToValueAtTime(6200, t0 + 0.55);
    bp.Q.value = 6.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.85);
    n.connect(bp); bp.connect(g); g.connect(this.bus);
    n.start(t0, 0.2, 0.9);
    this._forgedRing(amp * 0.55, 1.8);
  }

  // Forged golden metal chime / emblem shimmer
  _forgedRing(amp = 0.28, dur = 3.2) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    [880, 1318.5, 2217.5, 3520].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp / (idx + 1.2), t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0003, t0 + dur / (1 + idx * 0.25));
      o.connect(g); g.connect(this.bus);
      o.start(t0); o.stop(t0 + dur + 0.1);
    });
  }

  // Calamity explosion & debris roar
  _explosion(amp = 0.72, dur = 2.6) {
    this._subBoom(44, amp, dur);
    const ctx = this.ctx, t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.pinkBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, t0);
    lp.frequency.exponentialRampToValueAtTime(110, t0 + dur * 0.85);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp * 0.78, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    n.connect(lp); lp.connect(g); g.connect(this.bus);
    n.start(t0, 0, dur + 0.05);
  }

  // Upward cinematic tension riser
  _riser(dur = 3.4, amp = 0.36) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(180, t0);
    bp.frequency.exponentialRampToValueAtTime(3400, t0 + dur);
    bp.Q.value = 3.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, t0);
    g.gain.exponentialRampToValueAtTime(amp, t0 + dur * 0.94);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    n.connect(bp); bp.connect(g); g.connect(this.bus);
    n.start(t0, 0, dur + 0.05);

    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t0);
    o.frequency.exponentialRampToValueAtTime(440, t0 + dur);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0005, t0);
    og.gain.exponentialRampToValueAtTime(amp * 0.32, t0 + dur * 0.95);
    og.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    o.connect(og); og.connect(bp);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  // Reverse whoosh suction right before finale hit
  _reverseWhoosh(dur = 0.95, amp = 0.46) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.pinkBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(220, t0);
    bp.frequency.exponentialRampToValueAtTime(2600, t0 + dur);
    bp.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.exponentialRampToValueAtTime(amp, t0 + dur * 0.95);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    n.connect(bp); bp.connect(g); g.connect(this.bus);
    n.start(t0, 0.3, dur + 0.05);
  }

  // Distant eagle / hawk screech
  _eagleCry(amp = 0.14) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(2650, t0);
    o.frequency.exponentialRampToValueAtTime(1680, t0 + 0.95);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2200;
    bp.Q.value = 4.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0003, t0 + 1.05);
    o.connect(bp); bp.connect(g); g.connect(this.bus);
    o.start(t0); o.stop(t0 + 1.1);
  }

  // Rhythmic horse hooves gallop burst
  _horseGallop(steps = 8, amp = 0.22) {
    const ctx = this.ctx;
    const offsets = [0, 0.11, 0.24, 0.44, 0.55, 0.68, 0.88, 0.99];
    for (let i = 0; i < Math.min(steps, offsets.length); i++) {
      const t0 = ctx.currentTime + offsets[i];
      const n = ctx.createBufferSource();
      n.buffer = this.pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 340 + (i % 3) * 90;
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp * (0.7 + (i % 2) * 0.3), t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.075);
      n.connect(bp); bp.connect(g); g.connect(this.bus);
      n.start(t0, Math.random() * 2, 0.09);
    }
  }

  // Rolling thunder & sharp lightning crack
  _thunder(amp = 0.34, dur = 3.0) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.pinkBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, t0);
    lp.frequency.exponentialRampToValueAtTime(65, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    n.connect(lp); lp.connect(g); g.connect(this.bus);
    n.start(t0, 0, dur + 0.05);
  }

  _lightning(amp = 0.50) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.16);
    n.connect(hp); hp.connect(g); g.connect(this.bus);
    n.start(t0, 0, 0.2);
    this._thunder(amp * 0.85, 2.8);
  }

  // Horned twilight beast low-formant roar
  _beastRoar(amp = 0.45, dur = 2.3) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(118, t0);
    o.frequency.exponentialRampToValueAtTime(62, t0 + dur);

    const mod = ctx.createOscillator();
    mod.frequency.value = 26;
    const modG = ctx.createGain();
    modG.gain.value = 34;
    mod.connect(modG); modG.connect(o.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, t0);
    bp.frequency.exponentialRampToValueAtTime(220, t0 + dur);
    bp.Q.value = 2.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

    o.connect(bp); bp.connect(g); g.connect(this.bus);
    o.start(t0); mod.start(t0);
    o.stop(t0 + dur + 0.05); mod.stop(t0 + dur + 0.05);
  }

  // Heroic battle war-horn blast
  _warHorn(amp = 0.42, dur = 3.0) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, t0);
    lp.frequency.exponentialRampToValueAtTime(1350, t0 + 0.22);
    lp.frequency.exponentialRampToValueAtTime(420, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    lp.connect(g); g.connect(this.bus);

    [174.61, 261.63, 349.23].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 1 ? 'triangle' : 'sawtooth';
      o.frequency.value = f;
      o.connect(lp);
      o.start(t0); o.stop(t0 + dur + 0.05);
    });
  }

  // Sacred golden shimmer (Triforce / Hope)
  _holyShimmer(amp = 0.18, dur = 2.2) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    [1046.5, 1318.5, 1568.0, 2093.0].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + idx * 0.06);
      g.gain.linearRampToValueAtTime(amp * 0.45, t0 + idx * 0.06 + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0003, t0 + dur);
      o.connect(g); g.connect(this.bus);
      o.start(t0 + idx * 0.06); o.stop(t0 + dur + 0.08);
    });
  }

  update(t) {
    for (let i = this.lastEventIdx + 1; i < this.events.length; i++) {
      const ev = this.events[i];
      if (ev.t <= t && ev.t > this.prevT - 0.15) {
        ev.fn();
        this.lastEventIdx = i;
      } else if (ev.t > t) {
        break;
      }
    }
    this.prevT = t;
  }
}
