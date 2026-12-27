// =========================================================================
// MASTER TRAILER AUDIO MIXER (2:17 / 137.0s — 4-Stem Code-Only Architecture)
// Coordinates four independently engineered code-only audio stems:
//   1. BGM      (audio_bgm.js)      — Full 2:17 orchestral & choir score
//   2. Ambience (audio_ambience.js) — Per-cut procedural natural soundscapes
//   3. SFX      (audio_sfx.js)      — Timeline-synced cinematic hits & foley
//   4. Dialogue (audio_dialogue.js) — 14-line narrator voice + BGM ducking
// =========================================================================

import { BgmEngine } from './audio_bgm.js?v=6.0';
import { AmbienceEngine } from './audio_ambience.js?v=6.0';
import { SfxEngine } from './audio_sfx.js?v=6.0';
import { DialogueEngine, TRAILER_DIALOGUE } from './audio_dialogue.js?v=6.0';

export { TRAILER_DIALOGUE };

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

    this.stems = {
      bgm:      { enabled: true, volume: 0.78 },
      ambience: { enabled: true, volume: 0.56 },
      sfx:      { enabled: true, volume: 0.86 },
      dialogue: { enabled: true, volume: 0.92 },
    };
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
      highWarmth.frequency.value = 5000;
      highWarmth.gain.value = -2.0;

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

      // Shared 4.2s Cathedral / Concert-Hall Convolution Reverb
      const irLen = Math.floor(ctx.sampleRate * 4.2);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp1 = 0, lp2 = 0;
        for (let i = 0; i < irLen; i++) {
          const tNorm = i / irLen;
          const preDelay = i < ctx.sampleRate * 0.026 ? (i / (ctx.sampleRate * 0.026)) : 1.0;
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
      revGain.gain.value = 0.58;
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
      this.bgm = new BgmEngine(ctx, masterEq, reverb, this.pinkBuf);
      this.ambience = new AmbienceEngine(ctx, masterEq, reverb, this.noiseBuf, this.pinkBuf);
      this.sfx = new SfxEngine(ctx, masterEq, reverb, this.noiseBuf, this.pinkBuf);
      this.dialogue = new DialogueEngine(ctx, masterEq, reverb, this.pinkBuf, (ducked) => {
        if (this.bgm) this.bgm.setDucking(ducked);
      });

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

  getStemStates() {
    return {
      bgm: this.stems.bgm.enabled,
      ambience: this.stems.ambience.enabled,
      sfx: this.stems.sfx.enabled,
      dialogue: this.stems.dialogue.enabled,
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
