// =========================================================================
// AMBIENCE ENGINE — Procedural Environmental Soundscapes (Web Audio API)
// Independent code-only environmental layers tailored per cut across 2:18:
//   - High-altitude alpine & sky wind (stereo modulated pink noise)
//   - Living Hyrule meadow breeze, songbirds & 0:13 distant horse whinny
//   - 0:22 Deku Forest Korok-style wooden percussion & rustling leaves
//   - Gorge waterfall roar, echoing sanctuary droplets & 1:15 tavern murmur
//   - 1:49 Zora-inspired water surface / underwater resonant shimmer
//   - Calamity fire crackle, volcanic magma rumble, and storm gusts
// =========================================================================

export class AmbienceEngine {
  constructor(ctx, outputBus, reverbNode, noiseBuf, pinkBuf) {
    this.ctx = ctx;
    this.noiseBuf = noiseBuf;
    this.pinkBuf = pinkBuf;

    this.bus = ctx.createGain();
    this.bus.gain.value = 0.56;
    this.bus.connect(outputBus);

    this.revSend = ctx.createGain();
    this.revSend.gain.value = 0.32;
    this.bus.connect(this.revSend);
    if (reverbNode) this.revSend.connect(reverbNode);

    this.curCut = '';
    this.wasBlackout = false;
    this.activeProfile = { wind: 0.24, water: 0.08, rumble: 0.03 };
    this.lastBirdStep = -1;
    this.lastDripStep = -1;
    this.lastCrackleStep = -1;
    this.lastTimedIdx = -1;
    this.prevT = -0.1;

    // --- 1. Wind / Open-Air Bed ---
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuf;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 360;
    this.windFilter.Q.value = 1.5;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0001;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.bus);
    windSrc.start();

    // --- 2. Waterfall & Flowing Stream Bed ---
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = pinkBuf;
    waterSrc.loop = true;
    this.waterFilter = ctx.createBiquadFilter();
    this.waterFilter.type = 'lowpass';
    this.waterFilter.frequency.value = 1250;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0.0001;
    waterSrc.connect(this.waterFilter);
    this.waterFilter.connect(this.waterGain);
    this.waterGain.connect(this.bus);
    waterSrc.start();

    // --- 3. Deep Cavern / Volcanic / Storm Rumble Bed ---
    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = pinkBuf;
    rumbleSrc.loop = true;
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 135;
    this.rumbleGain = ctx.createGain();
    this.rumbleGain.gain.value = 0.0001;
    rumbleSrc.connect(rumbleLp);
    rumbleLp.connect(this.rumbleGain);
    this.rumbleGain.connect(this.bus);
    rumbleSrc.start();

    // --- 4. Scene-Specific Timed Environmental Layers (strictly ascending `t`) ---
    this.timedEvents = [
      { t: 13.0,  fn: () => this._horseWhinny(0.24) },                  // 0:13 Hyrule plains horse whinny
      { t: 22.0,  fn: () => this._korokWoodPattern(0.20) },             // 0:22 Deku Forest Korok wooden taps & maraca
      { t: 74.8,  fn: () => this._tavernMurmur(4.2, 0.24) },            // 1:15 Warm medieval tavern crowd murmur
      { t: 109.0, fn: () => this._waterSurfaceResonance(3.8, 0.28) },   // 1:49 Zora underwater / surface echo shimmer
    ];
  }

  setVolume(v) {
    this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  onSeek(t = 0) {
    this.curCut = '';
    this.wasBlackout = false;
    this.lastBirdStep = -1;
    this.lastDripStep = -1;
    this.lastCrackleStep = -1;
    this.prevT = t - 0.02;
    this.lastTimedIdx = this.timedEvents.findIndex((e) => e.t >= t) - 1;
    if (this.lastTimedIdx === -2) this.lastTimedIdx = this.timedEvents.length - 1;
  }

  // 0:13 Distant Horse Whinny (modulated formant sweep + breathy snort)
  _horseWhinny(amp = 0.24) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const dur = 1.35;

    const src = ctx.createOscillator();
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(520, t0);
    src.frequency.exponentialRampToValueAtTime(1060, t0 + 0.16);
    src.frequency.exponentialRampToValueAtTime(640, t0 + 0.72);
    src.frequency.exponentialRampToValueAtTime(340, t0 + dur);

    // Rapid vocal throat tremolo (~17 Hz)
    const trem = ctx.createOscillator();
    trem.frequency.setValueAtTime(19, t0);
    trem.frequency.linearRampToValueAtTime(13, t0 + dur);
    const tremG = ctx.createGain();
    tremG.gain.value = 58;
    trem.connect(tremG);
    tremG.connect(src.frequency);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(1350, t0);
    f1.frequency.exponentialRampToValueAtTime(680, t0 + dur);
    f1.Q.value = 3.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(amp * 0.55, t0 + 0.65);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);

    const dest = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (dest) {
      dest.pan.value = -0.32;
      src.connect(f1); f1.connect(g); g.connect(dest); dest.connect(this.bus);
    } else {
      src.connect(f1); f1.connect(g); g.connect(this.bus);
    }

    // Breathy muzzle exhale at tail
    const breath = ctx.createBufferSource();
    breath.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 2.0;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t0 + 0.12);
    bg.gain.linearRampToValueAtTime(amp * 0.28, t0 + 0.25);
    bg.gain.exponentialRampToValueAtTime(0.0003, t0 + dur);
    breath.connect(bp); bp.connect(bg); bg.connect(dest || this.bus);

    src.start(t0); trem.start(t0); breath.start(t0 + 0.1, 0.3, dur);
    src.stop(t0 + dur + 0.05); trem.stop(t0 + dur + 0.05);
  }

  // 0:22 Korok-style Forest Wooden Percussion & Leaf-Maraca Chimes
  _korokWoodPattern(amp = 0.20) {
    const ctx = this.ctx, baseT = ctx.currentTime;
    const taps = [
      { dt: 0.00, freq: 780,  pan: -0.45, w: 0.9 },
      { dt: 0.22, freq: 1040, pan:  0.35, w: 0.85 },
      { dt: 0.42, freq: 1320, pan: -0.18, w: 1.0 },
      { dt: 0.78, freq: 920,  pan:  0.48, w: 0.8 },
      { dt: 1.02, freq: 1180, pan: -0.35, w: 0.9 },
      { dt: 1.24, freq: 1560, pan:  0.22, w: 0.95 },
      { dt: 1.66, freq: 1040, pan: -0.25, w: 0.8 },
      { dt: 1.90, freq: 1380, pan:  0.40, w: 0.9 },
    ];

    taps.forEach((tap, idx) => {
      const t0 = baseT + tap.dt;
      // Resonant hollow woodblock body (pinged bandpass + fast sine knock)
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(tap.freq * 1.06, t0);
      o.frequency.exponentialRampToValueAtTime(tap.freq, t0 + 0.018);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp * tap.w * 0.55, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.14);

      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = tap.pan;
        o.connect(g); g.connect(pan); pan.connect(this.bus);
      } else {
        o.connect(g); g.connect(this.bus);
      }
      o.start(t0); o.stop(t0 + 0.16);

      // Dry leaf-shaker rattle on alternating taps
      if (idx % 2 === 0) {
        const sh = ctx.createBufferSource();
        sh.buffer = this.noiseBuf;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 3800 + (idx % 3) * 550;
        hp.Q.value = 3.0;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.0001, t0);
        sg.gain.linearRampToValueAtTime(amp * 0.34, t0 + 0.015);
        sg.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.095);
        sh.connect(hp); hp.connect(sg); sg.connect(pan || this.bus);
        sh.start(t0, Math.random() * 2.0, 0.12);
      }
    });
  }

  // 1:15 Warm Medieval Tavern Murmur & Wooden Hearth Ambience
  _tavernMurmur(dur = 4.2, amp = 0.24) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const masterG = ctx.createGain();
    masterG.gain.setValueAtTime(0.0001, t0);
    masterG.gain.linearRampToValueAtTime(amp, t0 + 0.75);
    masterG.gain.setValueAtTime(amp * 0.92, t0 + dur - 0.95);
    masterG.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    masterG.connect(this.bus);

    // 3 overlapping speech-formant murmur bands modulated at organic speech cadences
    [
      { freq: 340,  q: 2.6, lfoHz: 2.3, pan: -0.45, w: 0.52 },
      { freq: 760,  q: 3.1, lfoHz: 3.1, pan:  0.40, w: 0.44 },
      { freq: 1420, q: 3.6, lfoHz: 1.9, pan: -0.10, w: 0.26 },
    ].forEach((band, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkBuf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = band.freq;
      bp.Q.value = band.q;

      const mod = ctx.createOscillator();
      mod.frequency.value = band.lfoHz;
      const modG = ctx.createGain();
      modG.gain.value = band.freq * 0.18;
      mod.connect(modG);
      modG.connect(bp.frequency);

      const g = ctx.createGain();
      g.gain.value = band.w;

      src.connect(bp); bp.connect(g);
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = band.pan;
        g.connect(p); p.connect(masterG);
      } else {
        g.connect(masterG);
      }

      src.start(t0, idx * 0.9);
      mod.start(t0);
      src.stop(t0 + dur + 0.08);
      mod.stop(t0 + dur + 0.08);
    });

    // Subtle wooden mug clink / hearth settle
    [0.9, 2.35].forEach((dt, i) => {
      const ct = t0 + dt;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = i === 0 ? 520 : 610;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, ct);
      cg.gain.linearRampToValueAtTime(amp * 0.14, ct + 0.006);
      cg.gain.exponentialRampToValueAtTime(0.0003, ct + 0.11);
      o.connect(cg); cg.connect(masterG);
      o.start(ct); o.stop(ct + 0.13);
    });
  }

  // 1:49 Zora Domain Underwater / Water-Surface Resonant Echo
  _waterSurfaceResonance(dur = 3.8, amp = 0.28) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const masterG = ctx.createGain();
    masterG.gain.setValueAtTime(0.0001, t0);
    masterG.gain.linearRampToValueAtTime(amp, t0 + 0.55);
    masterG.gain.setValueAtTime(amp * 0.88, t0 + dur - 0.8);
    masterG.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    masterG.connect(this.bus);

    // Undulating submerged resonant water sweep
    const src = ctx.createBufferSource();
    src.buffer = this.pinkBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, t0);
    bp.frequency.exponentialRampToValueAtTime(980, t0 + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(360, t0 + dur);
    bp.Q.value = 4.2;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1.6;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 160;
    lfo.connect(lfoG);
    lfoG.connect(bp.frequency);

    src.connect(bp); bp.connect(masterG);
    src.start(t0, 0.5); lfo.start(t0);
    src.stop(t0 + dur + 0.08); lfo.stop(t0 + dur + 0.08);

    // Rising resonant water-surface bubbles & shimmer droplets
    [0.25, 0.72, 1.18, 1.75, 2.24, 2.82].forEach((dt, i) => {
      const bt = t0 + dt;
      const fStart = 440 + (i % 4) * 145;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(fStart, bt);
      o.frequency.exponentialRampToValueAtTime(fStart * 1.95, bt + 0.095);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, bt);
      bg.gain.linearRampToValueAtTime(amp * 0.24, bt + 0.014);
      bg.gain.exponentialRampToValueAtTime(0.0003, bt + 0.22);
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = ((i % 2 === 0 ? -1 : 1) * (0.25 + (i % 3) * 0.18));
        o.connect(bg); bg.connect(p); p.connect(this.bus);
      } else {
        o.connect(bg); bg.connect(this.bus);
      }
      o.start(bt); o.stop(bt + 0.25);
    });
  }

  // Procedural forest songbird chirp (FM sine sweep)
  _birdChirp(baseFreq = 2600, amp = 0.032) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(baseFreq, t0);
    o.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, t0 + 0.055);
    o.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, t0 + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.16);

    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = (Math.random() * 1.4 - 0.7);
      o.connect(g); g.connect(pan); pan.connect(this.bus);
    } else {
      o.connect(g); g.connect(this.bus);
    }
    o.start(t0); o.stop(t0 + 0.18);
  }

  // Echoing sanctuary water droplet
  _waterDrip(freq = 1220, amp = 0.05) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t0);
    o.frequency.exponentialRampToValueAtTime(freq * 1.48, t0 + 0.04);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.22);
    o.connect(g); g.connect(this.bus);
    o.start(t0); o.stop(t0 + 0.25);
  }

  // Calamity fire / magma ember crackle
  _fireCrackle(amp = 0.055) {
    const ctx = this.ctx, t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 2400;
    bp.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.045);
    src.connect(bp); bp.connect(g); g.connect(this.bus);
    src.start(t0, Math.random() * 2.5, 0.06);
  }

  update(t, cutKey) {
    const now = this.ctx.currentTime;

    // Modulate wind sweep naturally
    const windBase = (cutKey === 'crag' || cutKey === 'sky') ? 520 : 340;
    this.windFilter.frequency.setTargetAtTime(windBase + Math.sin(t * 0.48) * 130, now, 0.35);

    if (cutKey !== this.curCut) {
      this.curCut = cutKey;
      const profiles = {
        alpine:    { wind: 0.42, water: 0.02, rumble: 0.14 },
        hyrule:    { wind: 0.24, water: 0.08, rumble: 0.03 },
        deku:      { wind: 0.12, water: 0.22, rumble: 0.04 },
        waterfall: { wind: 0.14, water: 0.48, rumble: 0.18 },
        bloodmoon: { wind: 0.28, water: 0.02, rumble: 0.34 },
        ruins:     { wind: 0.22, water: 0.02, rumble: 0.32 },
        hero:      { wind: 0.36, water: 0.03, rumble: 0.06 },
        badlands:  { wind: 0.20, water: 0.16, rumble: 0.12 },
        lava:      { wind: 0.18, water: 0.04, rumble: 0.44 },
        shrine:    { wind: 0.06, water: 0.36, rumble: 0.14 },
        crag:      { wind: 0.46, water: 0.04, rumble: 0.38 },
        sky:       { wind: 0.44, water: 0.12, rumble: 0.12 },
        title:     { wind: 0.18, water: 0.02, rumble: 0.16 },
        tome:      { wind: 0.04, water: 0.01, rumble: 0.16 },
        sanctum:   { wind: 0.05, water: 0.02, rumble: 0.06 },
        tribes:    { wind: 0.28, water: 0.05, rumble: 0.18 },
        battle:    { wind: 0.24, water: 0.02, rumble: 0.14 },
      };
      const p = profiles[cutKey] || profiles.hyrule;
      this.activeProfile = p;
      this.windGain.gain.setTargetAtTime(p.wind, now, 0.55);
      this.waterGain.gain.setTargetAtTime(p.water, now, 0.55);
      this.rumbleGain.gain.setTargetAtTime(p.rumble, now, 0.55);
    }

    // Duck ambience cleanly during all 4 theatrical blackout pauses & restore immediately on exit
    const inBlackout =
      (t >= 43.8 && t < 45.2) ||
      (t >= 50.4 && t < 52.6) ||
      (t >= 60.6 && t < 63.6) ||
      (t >= 119.3 && t < 122.5);
    if (inBlackout) {
      if (!this.wasBlackout) {
        this.wasBlackout = true;
        this.windGain.gain.setTargetAtTime(0.03, now, 0.10);
        this.waterGain.gain.setTargetAtTime(0.01, now, 0.10);
        this.rumbleGain.gain.setTargetAtTime(0.05, now, 0.10);
      }
    } else if (this.wasBlackout) {
      this.wasBlackout = false;
      const p = this.activeProfile;
      this.windGain.gain.setTargetAtTime(p.wind, now, 0.28);
      this.waterGain.gain.setTargetAtTime(p.water, now, 0.28);
      this.rumbleGain.gain.setTargetAtTime(p.rumble, now, 0.28);
    }

    // Gentle fade on 2:16.6 - 2:18.0 end slate
    if (t > 136.6) {
      const fade = Math.max(0.01, (138.0 - t) / 1.4);
      this.windGain.gain.setTargetAtTime(0.18 * fade, now, 0.15);
      this.rumbleGain.gain.setTargetAtTime(0.16 * fade, now, 0.15);
    }

    // Trigger scene-specific timed environmental layers (0:13, 0:22, 1:15, 1:49)
    for (let i = this.lastTimedIdx + 1; i < this.timedEvents.length; i++) {
      const ev = this.timedEvents[i];
      if (ev.t <= t && ev.t > this.prevT - 0.18) {
        ev.fn();
        this.lastTimedIdx = i;
      } else if (ev.t > t) {
        break;
      }
    }

    // Procedural environmental micro-events (suppressed during theatrical blackouts)
    if (!inBlackout && (cutKey === 'hyrule' || cutKey === 'deku')) {
      const bStep = Math.floor(t / 1.9);
      if (bStep !== this.lastBirdStep) {
        this.lastBirdStep = bStep;
        const freqs = [2450, 2980, 3250, 2680];
        this._birdChirp(freqs[bStep % freqs.length], 0.032);
        if (bStep % 2 === 0) {
          setTimeout(() => {
            if (this.ctx.state === 'running') this._birdChirp(freqs[(bStep + 1) % freqs.length] * 1.08, 0.022);
          }, 190);
        }
      }
    }

    if (cutKey === 'shrine' || cutKey === 'badlands' || cutKey === 'waterfall') {
      const dStep = Math.floor(t / 1.45);
      if (dStep !== this.lastDripStep) {
        this.lastDripStep = dStep;
        this._waterDrip(1120 + (dStep % 4) * 190, cutKey === 'shrine' ? 0.055 : 0.035);
      }
    }

    if (!inBlackout && (cutKey === 'ruins' || cutKey === 'lava' || cutKey === 'bloodmoon')) {
      const cStep = Math.floor(t / 0.32);
      if (cStep !== this.lastCrackleStep) {
        this.lastCrackleStep = cStep;
        if ((cStep * 7) % 3 !== 0) {
          this._fireCrackle(cutKey === 'ruins' ? 0.06 : 0.045);
        }
      }
    }

    this.prevT = t;
  }
}
