// =========================================================================
// AMBIENCE ENGINE — Procedural Environmental Soundscapes (Web Audio API)
// Independent code-only environmental layers tailored per cut across 2:17:
//   - High-altitude alpine & sky wind (stereo modulated pink noise)
//   - Living Hyrule meadow breeze & procedural songbirds
//   - Gorge waterfall roar, bubbling brook, and echoing sanctuary droplets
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
    this.revSend.gain.value = 0.30;
    this.bus.connect(this.revSend);
    if (reverbNode) this.revSend.connect(reverbNode);

    this.curCut = '';
    this.lastBirdStep = -1;
    this.lastDripStep = -1;
    this.lastCrackleStep = -1;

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
  }

  setVolume(v) {
    this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  onSeek() {
    this.curCut = '';
    this.lastBirdStep = -1;
    this.lastDripStep = -1;
    this.lastCrackleStep = -1;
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
      };
      const p = profiles[cutKey] || profiles.hyrule;
      this.windGain.gain.setTargetAtTime(p.wind, now, 0.55);
      this.waterGain.gain.setTargetAtTime(p.water, now, 0.55);
      this.rumbleGain.gain.setTargetAtTime(p.rumble, now, 0.55);
    }

    // Quiet ambience slightly during dramatic pre-finale silence (1:59 - 2:02.5)
    if (t >= 119.0 && t < 122.4) {
      this.windGain.gain.setTargetAtTime(0.08, now, 0.12);
      this.rumbleGain.gain.setTargetAtTime(0.06, now, 0.12);
    }

    // Procedural environmental micro-events
    if (cutKey === 'hyrule' || cutKey === 'deku') {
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

    if (cutKey === 'ruins' || cutKey === 'lava' || cutKey === 'bloodmoon') {
      const cStep = Math.floor(t / 0.32);
      if (cStep !== this.lastCrackleStep) {
        this.lastCrackleStep = cStep;
        if ((cStep * 7) % 3 !== 0) {
          this._fireCrackle(cutKey === 'ruins' ? 0.06 : 0.045);
        }
      }
    }
  }
}
