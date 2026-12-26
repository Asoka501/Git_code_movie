/**
 * Real-Time Web Audio API Orchestral / Hybrid Soundtrack & SFX Engine
 * Synced 1:1 with dialogue_master.json (full 347.0s / 5m47s, 100% pure code).
 */

function midiToHz(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

const SCENE_CHORDS = {
  1: [38, 50, 57, 62, 65], // Dm mystery
  2: [46, 53, 58, 62, 65], // Bb heroic
  3: [38, 44, 50, 56],     // Dim crisis
  4: [36, 42, 48, 54],     // Void tension
  5: [41, 48, 53, 57],     // F melancholic
  6: [43, 50, 55, 58],     // Gm march
  7: [48, 55, 60, 64],     // C battle drive
  8: [33, 39, 45, 51],     // Void king throne
  9: [50, 57, 62, 66, 69], // D major triumph
  10: [50, 57, 62, 66, 74],// D major dawn
};

const SCENE_CUTOFF = {
  1: 540, 2: 1450, 3: 680, 4: 480, 5: 620,
  6: 1200, 7: 1850, 8: 620, 9: 2400, 10: 1550,
};

export class MovieAudioEngine {
  constructor(master) {
    this.master = master;
    this.ctx = null;
    this.enabled = false;
    this.volume = 0.72;
    this.curSceneId = 0;
    this.lastBeatIdx = -1;
    this.firedImpacts = new Set();
    this.lastTime = -1;
    this.padOscs = [];
    this.padFilter = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.masterGain = null;
    this.reverb = null;
    this.noiseBuffer = null;
  }

  _buildImpulse(ctx, dur = 2.0, decay = 2.6) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  _buildNoise(ctx, dur = 1.5) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.28;
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.55;

      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._buildImpulse(this.ctx, 2.2, 2.4);
      const revSend = this.ctx.createGain();
      revSend.gain.value = 0.30;

      this.bgmGain.connect(comp);
      this.bgmGain.connect(revSend);
      this.sfxGain.connect(comp);
      this.sfxGain.connect(revSend);
      revSend.connect(this.reverb);
      this.reverb.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._buildNoise(this.ctx, 1.8);

      // Continuous harmonic pad bank (5 oscillators)
      this.padFilter = this.ctx.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 640;
      this.padFilter.Q.value = 1.2;
      this.padFilter.connect(this.bgmGain);

      const initNotes = SCENE_CHORDS[1];
      for (let i = 0; i < 5; i++) {
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = midiToHz(initNotes[i % initNotes.length]);
        osc.detune.value = (i - 2) * 5.5;
        og.gain.value = 0.08;
        osc.connect(og);
        og.connect(this.padFilter);
        osc.start();
        this.padOscs.push({ osc, gain: og });
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = true;
    if (this.masterGain) this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    return this.enabled;
  }

  disable() {
    this.enabled = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.08);
    }
    return this.enabled;
  }

  toggle() {
    return this.enabled ? this.disable() : this.enable();
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  _playTaiko(amp = 0.32, fStart = 128, fEnd = 42) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, t0);
    osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + 0.14);
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(t0);
    osc.stop(t0 + 0.44);
  }

  _playPiano(midi, amp = 0.12, dur = 1.6) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToHz(midi), t0);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  _playSubBoom(amp = 0.6, dur = 1.8) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, t0);
    osc.frequency.exponentialRampToValueAtTime(28, t0 + 0.85);
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);

    // Filtered explosion rumble
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, t0);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.42, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.85);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t0);
    noise.stop(t0 + dur);
  }

  _playClash(amp = 0.36) {
    const t0 = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
    noise.connect(hp);
    hp.connect(g);
    g.connect(this.sfxGain);
    noise.start(t0);
    noise.stop(t0 + 0.3);

    this._playTaiko(0.28, 175, 55);
  }

  _playChime(midi = 74, amp = 0.16) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), t0);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 2.4);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + 2.5);
  }

  update(t, sceneMeta, playing) {
    if (!this.enabled || !this.ctx || !playing) return;

    // Reset fired impacts on rewind / seek
    if (this.lastTime < 0 || Math.abs(t - this.lastTime) > 1.2) {
      this.firedImpacts.clear();
      this.lastBeatIdx = -1;
    }
    this.lastTime = t;

    const sid = sceneMeta.id;
    const now = this.ctx.currentTime;

    // Transition harmonic pad smoothly on scene change
    if (sid !== this.curSceneId) {
      this.curSceneId = sid;
      const chord = SCENE_CHORDS[sid] || SCENE_CHORDS[1];
      this.padOscs.forEach((p, idx) => {
        p.osc.frequency.setTargetAtTime(midiToHz(chord[idx % chord.length]), now, 0.35);
      });
      this.padFilter.frequency.setTargetAtTime(SCENE_CUTOFF[sid] || 800, now, 0.45);
    }

    // Automatic -6.0 dB BGM ducking during dialogue subtitle lines
    const isSpeaking = this.master.lines.some((ln) => t >= ln.start_s && t <= ln.end_s);
    const targetBgm = isSpeaking ? 0.14 : 0.28; // ~ -6 dB during speech
    this.bgmGain.gain.setTargetAtTime(targetBgm, now, 0.12);

    // Beat-synced taiko & piano groove
    const beatDur = sid === 7 ? 0.24 : (sid === 2 || sid === 6 ? 0.36 : 0.85);
    const beatIdx = Math.floor(t / beatDur);
    if (beatIdx !== this.lastBeatIdx) {
      this.lastBeatIdx = beatIdx;
      if (sid === 2 || sid === 6 || sid === 7) {
        if (beatIdx % 2 === 0) this._playTaiko(beatIdx % 4 === 0 ? 0.32 : 0.20);
        const notes = sid === 7 ? [62, 69, 65, 74, 67, 72] : [62, 65, 69, 65];
        this._playPiano(notes[beatIdx % notes.length], 0.08, 0.35);
      } else if (sid === 1 || sid === 5 || sid === 10) {
        const notes = sid === 10 ? [74, 78, 81, 86] : [62, 65, 69, 64];
        if (beatIdx % 2 === 0) this._playPiano(notes[(beatIdx / 2) % notes.length], 0.11, 1.8);
      } else if (sid === 9 && beatIdx % 2 === 0) {
        this._playTaiko(0.28, 120, 44);
        this._playChime([74, 78, 81, 86][(beatIdx / 2) % 4], 0.09);
      }
    }

    // Impact SFX synced to dialogue_master.json
    for (const ti of this.master.impacts_s) {
      if (Math.abs(t - ti) < 0.18 && !this.firedImpacts.has(ti)) {
        this.firedImpacts.add(ti);
        if (ti === 105.6 || ti === 309.8 || ti === 316.2) {
          this._playSubBoom(0.75, 2.4);
          this._playChime(86, 0.18);
        } else if (ti === 281.0 || ti === 291.0) {
          this._playChime(86, 0.22);
          this._playSubBoom(0.45, 1.4);
        } else if (ti >= 194 && ti <= 234) {
          this._playClash(0.42);
        } else {
          this._playSubBoom(0.52, 1.2);
          this._playClash(0.28);
        }
      }
    }
  }
}
