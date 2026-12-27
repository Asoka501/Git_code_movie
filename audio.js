// =========================================================================
// MASTER TRAILER AUDIO MIXER (2:18 / 138.0s — 4-Stem Code-Only Architecture)
// Coordinates four independently engineered code-only audio stems:
//   1. BGM      (audio_bgm.js)      — Full 2:18 orchestral, ocarina & choir score
//   2. Ambience (audio_ambience.js) — Per-cut & timed environmental soundscapes
//   3. SFX      (audio_sfx.js)      — Timeline-synced cinematic hits & foley
//   4. Dialogue (audio_dialogue.js) — 15-line narrator (EN / JA / Formant) + ducking
// Shared Space: Multi-Tap Stereo Early Reflections + 4.2s Cathedral Reverb
// =========================================================================

import { BgmEngine } from './audio_bgm.js?v=10.0';
import { AmbienceEngine } from './audio_ambience.js?v=10.0';
import { SfxEngine } from './audio_sfx.js?v=10.0';
import { DialogueEngine, TRAILER_DIALOGUE, VOICE_MODES } from './audio_dialogue.js?v=10.0';

export { TRAILER_DIALOGUE, VOICE_MODES };

export class TrailerAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.prevT = -0.05;

    this.master = null;
    this.noiseBuf = null;
    this.pinkBuf = null;

    // 4 independent stems
    this.bgm = null;
    this.ambience = null;
    this.sfx = null;
    this.dialogue = null;
    this.dialogueMode = 'en';

    this.stems = {
      bgm:      { enabled: true, volume: 0.78 },
      ambience: { enabled: true, volume: 0.56 },
      sfx:      { enabled: true, volume: 0.86 },
      dialogue: { enabled: true, volume: 0.92 },
    };
  }

  _buildEarlyReflections(ctx, inputNode, outputNode) {
    // 8-tap asymmetric stereo concert-hall early reflections (11ms - 68ms)
    const taps = [
      { time: 0.011, gain: 0.24, pan: -0.62, lp: 4600 },
      { time: 0.016, gain: 0.21, pan:  0.58, lp: 4400 },
      { time: 0.023, gain: 0.18, pan: -0.42, lp: 3900 },
      { time: 0.031, gain: 0.16, pan:  0.76, lp: 3500 },
      { time: 0.039, gain: 0.14, pan: -0.78, lp: 3100 },
      { time: 0.048, gain: 0.12, pan:  0.34, lp: 2800 },
      { time: 0.057, gain: 0.10, pan: -0.28, lp: 2500 },
      { time: 0.068, gain: 0.09, pan:  0.52, lp: 2200 },
    ];
    const erMix = ctx.createGain();
    erMix.gain.value = 0.42;
    erMix.connect(outputNode);

    taps.forEach((tap) => {
      const delay = ctx.createDelay(0.12);
      delay.delayTime.value = tap.time;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = tap.lp;
      const g = ctx.createGain();
      g.gain.value = tap.gain;

      inputNode.connect(delay);
      delay.connect(lp);
      lp.connect(g);

      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = tap.pan;
        g.connect(p);
        p.connect(erMix);
      } else {
        g.connect(erMix);
      }
    });
  }

  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      // Master Cinema EQ + Bus Limiter/Compressor
      const masterEq = ctx.createBiquadFilter();
      masterEq.type = 'lowshelf';
      masterEq.frequency.value = 100;
      masterEq.gain.value = 2.8;

      const highWarmth = ctx.createBiquadFilter();
      highWarmth.type = 'highshelf';
      highWarmth.frequency.value = 5200;
      highWarmth.gain.value = -1.8;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 20;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.010;
      comp.release.value = 0.25;

      this.master = ctx.createGain();
      this.master.gain.value = 0.88;
      masterEq.connect(highWarmth);
      highWarmth.connect(comp);
      comp.connect(this.master);
      this.master.connect(ctx.destination);

      // Shared Spatial Bus: Multi-Tap Early Reflections + 4.2s Cathedral Late Reverb
      const spatialSend = ctx.createGain();
      spatialSend.gain.value = 1.0;
      this._buildEarlyReflections(ctx, spatialSend, masterEq);

      const irLen = Math.floor(ctx.sampleRate * 4.2);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp1 = 0, lp2 = 0;
        const preSamples = Math.floor(ctx.sampleRate * (0.032 + ch * 0.004));
        for (let i = 0; i < irLen; i++) {
          const tNorm = i / irLen;
          const preDelay = i < preSamples ? (i / preSamples) : 1.0;
          const env = Math.pow(1 - tNorm, 2.75) * preDelay;
          const w = (Math.random() * 2 - 1) * env;
          lp1 = lp1 * 0.72 + w * 0.28;
          lp2 = lp2 * 0.65 + lp1 * 0.35;
          d[i] = lp2;
        }
      }
      const reverb = ctx.createConvolver();
      reverb.buffer = ir;
      const revGain = ctx.createGain();
      revGain.gain.value = 0.54;
      spatialSend.connect(reverb);
      reverb.connect(revGain);
      revGain.connect(masterEq);

      // Shared 4s seamless White & Pink noise buffers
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

      // Instantiate the 4 independent code-only stems
      this.bgm = new BgmEngine(ctx, masterEq, spatialSend, this.pinkBuf, this.noiseBuf);
      this.ambience = new AmbienceEngine(ctx, masterEq, spatialSend, this.noiseBuf, this.pinkBuf);
      this.sfx = new SfxEngine(ctx, masterEq, spatialSend, this.noiseBuf, this.pinkBuf);
      this.dialogue = new DialogueEngine(ctx, masterEq, spatialSend, this.pinkBuf, (ducked) => {
        if (this.bgm) this.bgm.setDucking(ducked);
      });
      this.dialogue.setVoiceMode(this.dialogueMode);

      this._applyAllStems();
    }

    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.enabled = true;
    this.master.gain.setTargetAtTime(0.88, this.ctx.currentTime, 0.08);
    return true;
  }

  disable() {
    this.enabled = false;
    if (this.dialogue) this.dialogue.cancel();
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
    }
    return false;
  }

  toggle() {
    return this.enabled ? this.disable() : this.enable();
  }

  setStemEnabled(name, on) {
    if (!this.stems[name]) return false;
    this.stems[name].enabled = Boolean(on);
    this._applyStem(name);
    return this.stems[name].enabled;
  }

  toggleStem(name) {
    if (!this.stems[name]) return false;
    return this.setStemEnabled(name, !this.stems[name].enabled);
  }

  setDialogueMode(mode) {
    if (!VOICE_MODES.includes(mode)) return this.dialogueMode;
    this.dialogueMode = mode;
    if (this.dialogue) this.dialogue.setVoiceMode(mode);
    return this.dialogueMode;
  }

  cycleDialogueMode() {
    const idx = VOICE_MODES.indexOf(this.dialogueMode);
    const next = VOICE_MODES[(idx + 1) % VOICE_MODES.length];
    return this.setDialogueMode(next);
  }

  getDialogueMode() {
    return this.dialogue ? this.dialogue.getVoiceMode() : this.dialogueMode;
  }

  getStemStates() {
    return {
      bgm: this.stems.bgm.enabled,
      ambience: this.stems.ambience.enabled,
      sfx: this.stems.sfx.enabled,
      dialogue: this.stems.dialogue.enabled,
      dialogueMode: this.getDialogueMode(),
    };
  }

  _applyStem(name) {
    const st = this.stems[name];
    if (!st || !this.ctx) return;
    const v = st.enabled ? st.volume : 0;
    if (name === 'bgm' && this.bgm) this.bgm.setVolume(v);
    if (name === 'ambience' && this.ambience) this.ambience.setVolume(v);
    if (name === 'sfx' && this.sfx) this.sfx.setVolume(v);
    if (name === 'dialogue' && this.dialogue) {
      this.dialogue.setVolume(st.volume);
      this.dialogue.setEnabled(st.enabled);
    }
  }

  _applyAllStems() {
    Object.keys(this.stems).forEach((k) => this._applyStem(k));
  }

  setPlaying(playing) {
    if (!this.ctx) return;
    if (!playing) {
      if (this.dialogue) this.dialogue.cancel();
      if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    } else if (playing && this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  onSeek(t) {
    this.prevT = t - 0.02;
    if (this.bgm) this.bgm.onSeek(t);
    if (this.ambience) this.ambience.onSeek(t);
    if (this.sfx) this.sfx.onSeek(t);
    if (this.dialogue) this.dialogue.onSeek(t);
  }

  update(t, cutKey, playing) {
    this.setPlaying(playing);
    if (!this.enabled || !this.ctx || !playing || this.ctx.state !== 'running') return;

    if (t < this.prevT - 0.5) {
      this.onSeek(t);
    }

    if (this.bgm) this.bgm.update(t, cutKey);
    if (this.ambience) this.ambience.update(t, cutKey);
    if (this.sfx) this.sfx.update(t, cutKey);
    if (this.dialogue) this.dialogue.update(t, playing);

    this.prevT = t;
  }
}
