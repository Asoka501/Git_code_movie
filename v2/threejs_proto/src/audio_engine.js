/**
 * Real-Time Web Audio API Cinematic Hybrid Orchestral BGM,
 * Hyper-Punchy SFX & 9-Character Web Speech API Voice Engine (v3.5)
 * Synced 1:1 with dialogue_master.json (full 347.0s / 5m47s, 100% pure code).
 *
 * Features:
 * - Multi-bus studio mix (pad / brass / perc / lead / sfxDrive) + stereo hall reverb + ping-pong delay
 * - Mastering chain: soft saturation -> 3-band EQ -> compressor/limiter
 * - Full 4-bar chord progressions across all 10 scenes
 * - Real-time FM metallic sword clashes, overdriven sub-drops, laser beams,
 *   electric crackles, roaring flames, crackling debris & whip-pan whooshes
 * - Real-time Japanese narration & 9 distinct character voices via Web Speech API
 *   (automatic rate-fit, cancel-on-seek/pause, distinct pitch/rate/voice selection)
 * - Automatic -6.0 dB BGM ducking during dialogue
 */

function midiToHz(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// 9 character voice profiles mapped to dialogue_master.json voice_profile
const VOICE_PROFILES = {
  narrator_deep:    { pitch: 0.80, rate: 1.04, vol: 1.00, preferGender: 'male' },
  hino_hotblooded:  { pitch: 1.08, rate: 1.24, vol: 0.98, preferGender: 'male' },
  pofu_fairy:       { pitch: 1.54, rate: 1.18, vol: 0.95, preferGender: 'female' },
  luna_priestess:   { pitch: 1.24, rate: 1.06, vol: 0.94, preferGender: 'female' },
  gald_knight:      { pitch: 0.76, rate: 1.02, vol: 0.98, preferGender: 'male' },
  announcer_bright: { pitch: 1.16, rate: 1.32, vol: 0.98, preferGender: 'male' },
  raika_lightning:  { pitch: 1.20, rate: 1.28, vol: 0.96, preferGender: 'female' },
  null_voidking:    { pitch: 0.60, rate: 0.92, vol: 1.00, preferGender: 'male' },
  garm_general:     { pitch: 0.68, rate: 0.96, vol: 0.98, preferGender: 'male' },
};

// 4-bar chord progressions per scene (MIDI note numbers)
const SCENE_PROGRESSIONS = {
  1: {
    bpm: 74,
    chords: [
      [38, 50, 57, 62, 65],
      [34, 46, 53, 58, 62],
      [36, 48, 55, 60, 64],
      [33, 45, 52, 55, 61],
    ],
    arp: [62, 69, 65, 74, 72, 69, 65, 64],
    cutoff: 640,
    intensity: 0.36,
    mode: 'ambient',
  },
  2: {
    bpm: 132,
    chords: [
      [34, 46, 53, 58, 62],
      [41, 48, 53, 57, 60],
      [31, 43, 50, 55, 58],
      [39, 46, 51, 55, 58],
    ],
    arp: [62, 65, 70, 74, 70, 65, 69, 72],
    cutoff: 1750,
    intensity: 0.74,
    mode: 'battle',
  },
  3: {
    bpm: 88,
    chords: [
      [38, 50, 56, 62, 65],
      [40, 46, 52, 58, 64],
      [31, 43, 50, 55, 58],
      [33, 45, 52, 56, 61],
    ],
    arp: [62, 65, 64, 61, 58, 62, 64, 69],
    cutoff: 800,
    intensity: 0.58,
    mode: 'tension',
  },
  4: {
    bpm: 96,
    chords: [
      [36, 42, 48, 54, 60],
      [32, 44, 48, 54, 60],
      [31, 43, 47, 53, 59],
      [36, 42, 48, 54, 63],
    ],
    arp: [60, 63, 66, 63, 59, 62, 65, 68],
    cutoff: 560,
    intensity: 0.88,
    mode: 'cataclysm',
  },
  5: {
    bpm: 68,
    chords: [
      [41, 48, 53, 57, 60],
      [38, 45, 50, 53, 57],
      [34, 46, 50, 53, 58],
      [36, 48, 53, 55, 60],
    ],
    arp: [65, 69, 72, 69, 64, 67, 72, 67],
    cutoff: 700,
    intensity: 0.30,
    mode: 'ambient',
  },
  6: {
    bpm: 118,
    chords: [
      [31, 43, 50, 55, 58],
      [39, 46, 51, 55, 58],
      [34, 46, 53, 58, 62],
      [41, 48, 53, 57, 60],
    ],
    arp: [67, 70, 74, 70, 65, 69, 72, 69],
    cutoff: 1500,
    intensity: 0.70,
    mode: 'march',
  },
  7: {
    bpm: 146,
    chords: [
      [38, 50, 57, 62, 65],
      [34, 46, 53, 58, 62],
      [41, 48, 53, 57, 60],
      [36, 48, 55, 60, 64],
    ],
    arp: [62, 69, 65, 74, 67, 72, 69, 76],
    cutoff: 2400,
    intensity: 0.96,
    mode: 'climax_battle',
  },
  8: {
    bpm: 84,
    chords: [
      [33, 45, 51, 57, 60],
      [30, 42, 48, 54, 60],
      [29, 41, 48, 53, 56],
      [28, 40, 47, 52, 56],
    ],
    arp: [57, 60, 63, 60, 56, 59, 64, 68],
    cutoff: 760,
    intensity: 0.70,
    mode: 'throne',
  },
  9: {
    bpm: 138,
    chords: [
      [38, 50, 57, 62, 66],
      [37, 49, 57, 61, 64],
      [35, 47, 54, 59, 62],
      [31, 43, 50, 55, 59],
    ],
    arp: [74, 78, 81, 86, 81, 78, 74, 81],
    cutoff: 2950,
    intensity: 1.0,
    mode: 'finale',
  },
  10: {
    bpm: 72,
    chords: [
      [38, 50, 54, 61, 64],
      [43, 50, 54, 59, 62],
      [35, 47, 54, 57, 62],
      [33, 45, 52, 54, 61],
    ],
    arp: [74, 78, 81, 85, 81, 78, 74, 76],
    cutoff: 1700,
    intensity: 0.42,
    mode: 'dawn',
  },
};

function makeSoftClipCurve(amount = 1.6) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return curve;
}

export class MovieAudioEngine {
  constructor(master) {
    this.master = master;
    this.ctx = null;
    this.enabled = false;
    this.voiceEnabled = true;
    this.volume = 0.80;
    this.curSceneId = 0;
    this.curBarIdx = -1;
    this.lastStepIdx = -1;
    this.lastTime = -1;
    this.firedImpacts = new Set();
    this.firedCutins = new Set();
    this.spokenLines = new Set();
    this.jaVoices = [];
    this.maleVoices = [];
    this.femaleVoices = [];

    // Audio nodes
    this.masterGain = null;
    this.bgmBus = null;
    this.padBus = null;
    this.brassBus = null;
    this.percBus = null;
    this.leadBus = null;
    this.sfxBus = null;
    this.sfxDriveBus = null;
    this.reverb = null;
    this.delayL = null;
    this.delayR = null;
    this.padFilter = null;
    this.padLfo = null;
    this.padOscs = [];
    this.subDrone = null;
    this.subDroneGain = null;
    this.noiseBuffer = null;
    this.warmNoiseBuffer = null;

    this._initSpeechVoices();
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const load = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      this.jaVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('ja'));
      // Heuristic split for male / female Japanese voices across macOS / Windows / Chrome
      this.maleVoices = this.jaVoices.filter((v) => /otoya|ichiro|keita|hattori|daichi|male/i.test(v.name));
      this.femaleVoices = this.jaVoices.filter((v) => /kyoko|ayumi|haruka|nanami|o-ren|mizuki|female/i.test(v.name));
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }

  _pickVoice(profile) {
    if (!this.jaVoices.length) return null;
    if (profile.preferGender === 'male' && this.maleVoices.length) return this.maleVoices[0];
    if (profile.preferGender === 'female' && this.femaleVoices.length) return this.femaleVoices[0];
    return this.jaVoices[0];
  }

  _cancelSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  _speakLine(ln) {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const prof = VOICE_PROFILES[ln.voice_profile] || VOICE_PROFILES.narrator_deep;
    const cleanText = String(ln.text || '').replace(/[『』「」]/g, '');
    if (!cleanText.trim()) return;

    // Cancel any previous line so fast dialogue never piles up
    try { synth.cancel(); } catch (_) {}

    const utt = new SpeechSynthesisUtterance(cleanText);
    utt.lang = 'ja-JP';
    const voice = this._pickVoice(prof);
    if (voice) utt.voice = voice;

    // Auto-fit speech rate slightly so long lines complete before the next line starts
    const slotDur = Math.max(1.2, (ln.end_s || 0) - (ln.start_s || 0));
    const charsPerSec = cleanText.length / slotDur;
    const speedBoost = charsPerSec > 9.5 ? Math.min(0.42, (charsPerSec - 9.5) * 0.045) : 0;

    utt.pitch = prof.pitch;
    utt.rate = Math.min(1.65, prof.rate + speedBoost);
    utt.volume = Math.max(0, Math.min(1, prof.vol * this.volume));
    try { synth.speak(utt); } catch (_) {}
  }

  _buildHallImpulse(ctx, dur = 3.1, decay = 2.35) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const attack = Math.min(1, i / (ctx.sampleRate * 0.018));
        const white = Math.random() * 2 - 1;
        prev = prev * 0.44 + white * 0.56;
        data[i] = prev * env * attack;
      }
    }
    return buf;
  }

  _buildNoise(ctx, dur = 2.2, pink = false) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    if (!pink) {
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.14;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  enable() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;

      // Mastering chain: soft saturation -> 3-band EQ -> compressor -> masterGain -> out
      const saturator = ctx.createWaveShaper();
      saturator.curve = makeSoftClipCurve(1.65);
      saturator.oversample = '2x';

      const eqLow = ctx.createBiquadFilter();
      eqLow.type = 'lowshelf';
      eqLow.frequency.value = 84;
      eqLow.gain.value = 3.8;

      const eqMid = ctx.createBiquadFilter();
      eqMid.type = 'peaking';
      eqMid.frequency.value = 360;
      eqMid.Q.value = 1.1;
      eqMid.gain.value = -1.8;

      const eqHigh = ctx.createBiquadFilter();
      eqHigh.type = 'highshelf';
      eqHigh.frequency.value = 6800;
      eqHigh.gain.value = 2.8;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -11;
      comp.knee.value = 9;
      comp.ratio.value = 7.0;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.volume;

      saturator.connect(eqLow);
      eqLow.connect(eqMid);
      eqMid.connect(eqHigh);
      eqHigh.connect(comp);
      comp.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      // Stereo hall reverb
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this._buildHallImpulse(ctx, 3.1, 2.35);
      const revReturn = ctx.createGain();
      revReturn.gain.value = 0.42;
      this.reverb.connect(revReturn);
      revReturn.connect(saturator);

      // Stereo ping-pong delay
      this.delayL = ctx.createDelay(1.0);
      this.delayR = ctx.createDelay(1.0);
      this.delayL.delayTime.value = 0.30;
      this.delayR.delayTime.value = 0.45;
      const dlFb = ctx.createGain();
      const drFb = ctx.createGain();
      dlFb.gain.value = 0.34;
      drFb.gain.value = 0.30;
      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 2400;
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.value = -0.68;
      panR.pan.value = 0.68;
      const dReturn = ctx.createGain();
      dReturn.gain.value = 0.24;

      this.delayL.connect(dFilter);
      dFilter.connect(dlFb);
      dlFb.connect(this.delayR);
      this.delayR.connect(drFb);
      drFb.connect(this.delayL);
      this.delayL.connect(panL);
      this.delayR.connect(panR);
      panL.connect(dReturn);
      panR.connect(dReturn);
      dReturn.connect(saturator);
      dReturn.connect(this.reverb);

      // Musical sub-buses
      this.bgmBus = ctx.createGain();
      this.bgmBus.gain.value = 0.36;
      this.bgmBus.connect(saturator);

      this.padBus = ctx.createGain();
      this.padBus.gain.value = 0.60;
      this.padBus.connect(this.bgmBus);
      const padRevSend = ctx.createGain();
      padRevSend.gain.value = 0.65;
      this.padBus.connect(padRevSend);
      padRevSend.connect(this.reverb);

      this.brassBus = ctx.createGain();
      this.brassBus.gain.value = 0.72;
      this.brassBus.connect(this.bgmBus);
      const brassRevSend = ctx.createGain();
      brassRevSend.gain.value = 0.45;
      this.brassBus.connect(brassRevSend);
      brassRevSend.connect(this.reverb);

      this.percBus = ctx.createGain();
      this.percBus.gain.value = 0.90;
      this.percBus.connect(this.bgmBus);
      const percRevSend = ctx.createGain();
      percRevSend.gain.value = 0.22;
      this.percBus.connect(percRevSend);
      percRevSend.connect(this.reverb);

      this.leadBus = ctx.createGain();
      this.leadBus.gain.value = 0.56;
      this.leadBus.connect(this.bgmBus);
      const leadDelaySend = ctx.createGain();
      leadDelaySend.gain.value = 0.50;
      this.leadBus.connect(leadDelaySend);
      leadDelaySend.connect(this.delayL);
      const leadRevSend = ctx.createGain();
      leadRevSend.gain.value = 0.46;
      this.leadBus.connect(leadRevSend);
      leadRevSend.connect(this.reverb);

      // Clean SFX bus (bypasses BGM ducking)
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.92;
      this.sfxBus.connect(saturator);
      const sfxRevSend = ctx.createGain();
      sfxRevSend.gain.value = 0.36;
      this.sfxBus.connect(sfxRevSend);
      sfxRevSend.connect(this.reverb);

      // Overdriven SFX punch bus (aggressive crunch for explosions, lasers, slashes)
      const sfxDist = ctx.createWaveShaper();
      sfxDist.curve = makeSoftClipCurve(3.4);
      sfxDist.oversample = '2x';
      this.sfxDriveBus = ctx.createGain();
      this.sfxDriveBus.gain.value = 0.76;
      this.sfxDriveBus.connect(sfxDist);
      sfxDist.connect(this.sfxBus);

      // Noise buffers
      this.noiseBuffer = this._buildNoise(ctx, 2.2, false);
      this.warmNoiseBuffer = this._buildNoise(ctx, 2.2, true);

      // Continuous stereo string/choir pad bank (6 detuned oscillators + breath LFO)
      this.padFilter = ctx.createBiquadFilter();
      this.padFilter.type = 'lowpass';
      this.padFilter.frequency.value = 640;
      this.padFilter.Q.value = 1.4;
      this.padFilter.connect(this.padBus);

      this.padLfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      this.padLfo.type = 'sine';
      this.padLfo.frequency.value = 0.25;
      lfoGain.gain.value = 120;
      this.padLfo.connect(lfoGain);
      lfoGain.connect(this.padFilter.frequency);
      this.padLfo.start();

      const initChord = SCENE_PROGRESSIONS[1].chords[0];
      const pans = [-0.74, -0.42, -0.15, 0.15, 0.42, 0.74];
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        const pan = ctx.createStereoPanner();
        osc.type = i < 2 ? 'sawtooth' : (i < 4 ? 'triangle' : 'sawtooth');
        const note = initChord[i % initChord.length] + (i === 5 ? 12 : 0);
        osc.frequency.value = midiToHz(note);
        osc.detune.value = (i - 2.5) * 6.8;
        og.gain.value = i === 0 ? 0.11 : (i === 5 ? 0.055 : 0.085);
        pan.pan.value = pans[i];
        osc.connect(og);
        og.connect(pan);
        pan.connect(this.padFilter);
        osc.start();
        this.padOscs.push({ osc, gain: og });
      }

      // Deep sub-bass drone
      this.subDrone = ctx.createOscillator();
      this.subDrone.type = 'sine';
      this.subDrone.frequency.value = midiToHz(initChord[0] - 12);
      this.subDroneGain = ctx.createGain();
      this.subDroneGain.gain.value = 0.14;
      this.subDrone.connect(this.subDroneGain);
      this.subDroneGain.connect(this.padBus);
      this.subDrone.start();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.enabled = true;
    this.spokenLines.clear();
    this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.07);
    return this.enabled;
  }

  disable() {
    this.enabled = false;
    this._cancelSpeech();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.06);
    }
    return this.enabled;
  }

  toggle() {
    return this.enabled ? this.disable() : this.enable();
  }

  toggleVoice() {
    this.voiceEnabled = !this.voiceEnabled;
    if (!this.voiceEnabled) this._cancelSpeech();
    return this.voiceEnabled;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  // ---- ORCHESTRAL INSTRUMENTS ----

  _playOdaiko(amp = 0.48, fStart = 138, fEnd = 34, dur = 0.58) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, t0);
    osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + 0.13);
    g.gain.setValueAtTime(amp, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.percBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(fStart * 0.5, t0);
    sub.frequency.exponentialRampToValueAtTime(26, t0 + 0.18);
    sg.gain.setValueAtTime(amp * 0.50, t0);
    sg.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.8);
    sub.connect(sg);
    sg.connect(this.percBus);
    sub.start(t0);
    sub.stop(t0 + dur);

    // Punchy bachi stick slap
    const n = ctx.createBufferSource();
    n.buffer = this.warmNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 720;
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.34, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.06);
    n.connect(bp);
    bp.connect(ng);
    ng.connect(this.percBus);
    n.start(t0);
    n.stop(t0 + 0.08);
  }

  _playSnare(amp = 0.25) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1950;
    hp.Q.value = 0.85;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
    n.connect(hp);
    hp.connect(ng);
    ng.connect(this.percBus);
    n.start(t0);
    n.stop(t0 + 0.15);

    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220, t0);
    body.frequency.exponentialRampToValueAtTime(108, t0 + 0.065);
    bg.gain.setValueAtTime(amp * 0.58, t0);
    bg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
    body.connect(bg);
    bg.connect(this.percBus);
    body.start(t0);
    body.stop(t0 + 0.11);
  }

  _playCymbalCrash(amp = 0.24, dur = 2.2) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    n.connect(hp);
    hp.connect(g);
    g.connect(this.percBus);
    n.start(t0);
    n.stop(t0 + dur + 0.05);
  }

  _playOstinato(midi, amp = 0.20, dur = 0.19) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(midiToHz(midi), t0);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(1100, t0);
    f.frequency.exponentialRampToValueAtTime(220, t0 + dur);
    f.Q.value = 2.4;
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.brassBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  _playBrassBraam(midiNotes, amp = 0.28, dur = 1.8, peakHz = 1650) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(150, t0);
    filter.frequency.exponentialRampToValueAtTime(peakHz, t0 + 0.16);
    filter.frequency.exponentialRampToValueAtTime(220, t0 + dur);
    filter.Q.value = 2.8;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.001, t0);
    bus.gain.linearRampToValueAtTime(amp, t0 + 0.08);
    bus.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    filter.connect(bus);
    bus.connect(this.brassBus);

    midiNotes.forEach((m, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToHz(m), t0);
      osc.detune.value = (i - (midiNotes.length - 1) / 2) * 10.5;
      osc.connect(filter);
      osc.start(t0);
      osc.stop(t0 + dur + 0.08);
    });
  }

  _playPiano(midi, amp = 0.14, dur = 1.4, pan = 0) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    panner.connect(g);
    g.connect(this.leadBus);

    const f = midiToHz(midi);
    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(f, t0);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 2, t0);
    const o2g = ctx.createGain();
    o2g.gain.value = 0.25;
    o1.connect(panner);
    o2.connect(o2g);
    o2g.connect(panner);
    o1.start(t0);
    o2.start(t0);
    o1.stop(t0 + dur + 0.05);
    o2.stop(t0 + dur + 0.05);
  }

  _playBell(midi = 86, amp = 0.14, dur = 2.6, pan = 0) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    panner.connect(g);
    g.connect(this.leadBus);

    const f = midiToHz(midi);
    [1, 2.0, 2.76].forEach((ratio, idx) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * ratio, t0);
      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 1.0 : (idx === 1 ? 0.36 : 0.20);
      o.connect(og);
      og.connect(panner);
      o.start(t0);
      o.stop(t0 + dur + 0.06);
    });
  }

  // ---- HYPER-PUNCHY, VISCERAL SFX ENGINE ----

  _playHyperBoom(amp = 0.90, dur = 2.2) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    // 1. Chest-hitting sub drop
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, t0);
    sub.frequency.exponentialRampToValueAtTime(22, t0 + 0.85);
    sg.gain.setValueAtTime(amp, t0);
    sg.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    sub.connect(sg);
    sg.connect(this.sfxBus);
    sub.start(t0);
    sub.stop(t0 + dur + 0.05);

    // 2. Overdriven mid-bass crunch
    const crunch = ctx.createOscillator();
    const clp = ctx.createBiquadFilter();
    const cg = ctx.createGain();
    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(98, t0);
    crunch.frequency.exponentialRampToValueAtTime(28, t0 + 0.72);
    clp.type = 'lowpass';
    clp.frequency.setValueAtTime(860, t0);
    clp.frequency.exponentialRampToValueAtTime(110, t0 + 0.85);
    cg.gain.setValueAtTime(amp * 0.55, t0);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.68);
    crunch.connect(clp);
    clp.connect(cg);
    cg.connect(this.sfxDriveBus);
    crunch.start(t0);
    crunch.stop(t0 + dur * 0.72);

    // 3. Sharp whip-crack transient (makes impacts feel huge!)
    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const chp = ctx.createBiquadFilter();
    chp.type = 'highpass';
    chp.frequency.value = 3200;
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(amp * 0.85, t0);
    kg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.035);
    crack.connect(chp);
    chp.connect(kg);
    kg.connect(this.sfxDriveBus);
    crack.start(t0);
    crack.stop(t0 + 0.05);

    // 4. Rolling explosion rumble tail
    const rumble = ctx.createBufferSource();
    rumble.buffer = this.warmNoiseBuffer;
    const rlp = ctx.createBiquadFilter();
    rlp.type = 'lowpass';
    rlp.frequency.setValueAtTime(620, t0);
    rlp.frequency.exponentialRampToValueAtTime(85, t0 + dur * 0.92);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(amp * 0.65, t0);
    rg.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.95);
    rumble.connect(rlp);
    rlp.connect(rg);
    rg.connect(this.sfxBus);
    rumble.start(t0);
    rumble.stop(t0 + dur);

    // 5. Stereo debris crackles
    for (let i = 0; i < 4; i++) {
      const delay = 0.08 + i * 0.17 + Math.random() * 0.09;
      const d = ctx.createBufferSource();
      d.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900 + Math.random() * 2400;
      bp.Q.value = 1.8;
      const pan = ctx.createStereoPanner();
      pan.pan.value = (i % 2 === 0 ? -1 : 1) * (0.35 + Math.random() * 0.45);
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(amp * 0.24, t0 + delay);
      dg.gain.exponentialRampToValueAtTime(0.001, t0 + delay + 0.14);
      d.connect(bp);
      bp.connect(dg);
      dg.connect(pan);
      pan.connect(this.sfxBus);
      d.start(t0 + delay);
      d.stop(t0 + delay + 0.16);
    }
  }

  _playFMClash(amp = 0.58) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    // Sharp metallic FM ring (inharmonic ratio for real steel ring!)
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const car = ctx.createOscillator();
    const cg = ctx.createGain();
    mod.type = 'square';
    mod.frequency.setValueAtTime(1420, t0);
    modGain.gain.setValueAtTime(1600, t0);
    modGain.gain.exponentialRampToValueAtTime(40, t0 + 0.16);
    car.type = 'sine';
    car.frequency.setValueAtTime(880, t0);
    car.frequency.exponentialRampToValueAtTime(420, t0 + 0.28);
    cg.gain.setValueAtTime(amp * 0.62, t0);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.30);
    mod.connect(modGain);
    modGain.connect(car.frequency);
    car.connect(cg);
    cg.connect(this.sfxDriveBus);
    mod.start(t0);
    car.start(t0);
    mod.stop(t0 + 0.32);
    car.stop(t0 + 0.32);

    // High-speed blade slash air sweep
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6400, t0);
    bp.frequency.exponentialRampToValueAtTime(820, t0 + 0.22);
    bp.Q.value = 1.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(amp * 0.85, t0);
    ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
    n.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxDriveBus);
    n.start(t0);
    n.stop(t0 + 0.26);

    // Tight impact slap
    this._playOdaiko(0.40, 230, 48, 0.28);
  }

  _playElectricZap(amp = 0.65) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    // High-voltage pitch whip
    const whip = ctx.createOscillator();
    const wg = ctx.createGain();
    whip.type = 'sawtooth';
    whip.frequency.setValueAtTime(3200, t0);
    whip.frequency.exponentialRampToValueAtTime(110, t0 + 0.14);
    wg.gain.setValueAtTime(amp * 0.58, t0);
    wg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
    whip.connect(wg);
    wg.connect(this.sfxDriveBus);
    whip.start(t0);
    whip.stop(t0 + 0.18);

    // Rapid staccato lightning crackles
    [0, 0.045, 0.095, 0.155].forEach((offset, idx) => {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2800 + idx * 900;
      const pan = ctx.createStereoPanner();
      pan.pan.value = idx % 2 === 0 ? -0.6 : 0.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(amp * (0.65 - idx * 0.11), t0 + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + offset + 0.055);
      n.connect(hp);
      hp.connect(g);
      g.connect(pan);
      pan.connect(this.sfxDriveBus);
      n.start(t0 + offset);
      n.stop(t0 + offset + 0.07);
    });

    this._playHyperBoom(0.60, 1.2);
  }

  _playLaserBeam(amp = 0.78, dur = 2.6) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    // FM plasma beam core
    const mod = ctx.createOscillator();
    const mg = ctx.createGain();
    const car = ctx.createOscillator();
    const cg = ctx.createGain();
    mod.type = 'sawtooth';
    mod.frequency.setValueAtTime(420, t0);
    mod.frequency.exponentialRampToValueAtTime(65, t0 + dur);
    mg.gain.setValueAtTime(900, t0);
    mg.gain.exponentialRampToValueAtTime(140, t0 + dur);
    car.type = 'sawtooth';
    car.frequency.setValueAtTime(1350, t0);
    car.frequency.exponentialRampToValueAtTime(185, t0 + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(4400, t0);
    lp.frequency.exponentialRampToValueAtTime(520, t0 + dur);
    cg.gain.setValueAtTime(0.001, t0);
    cg.gain.linearRampToValueAtTime(amp * 0.62, t0 + 0.04);
    cg.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    mod.connect(mg);
    mg.connect(car.frequency);
    car.connect(lp);
    lp.connect(cg);
    cg.connect(this.sfxDriveBus);
    mod.start(t0);
    car.start(t0);
    mod.stop(t0 + dur + 0.05);
    car.stop(t0 + dur + 0.05);

    this._playHyperBoom(amp * 1.15, dur + 0.4);
  }

  _playRiser(dur = 2.4, amp = 0.36) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(220, t0);
    bp.frequency.exponentialRampToValueAtTime(4600, t0 + dur);
    bp.Q.value = 3.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.exponentialRampToValueAtTime(amp, t0 + dur * 0.96);
    g.gain.linearRampToValueAtTime(0.001, t0 + dur + 0.04);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.sfxDriveBus);
    n.start(t0);
    n.stop(t0 + dur + 0.06);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t0);
    osc.frequency.exponentialRampToValueAtTime(1040, t0 + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, t0);
    lp.frequency.exponentialRampToValueAtTime(3800, t0 + dur);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.001, t0);
    og.gain.exponentialRampToValueAtTime(amp * 0.55, t0 + dur * 0.95);
    og.gain.linearRampToValueAtTime(0.001, t0 + dur + 0.05);
    osc.connect(lp);
    lp.connect(og);
    og.connect(this.sfxDriveBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.07);
  }

  _playWhoosh(amp = 0.28, dur = 0.65) {
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = this.warmNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(160, t0);
    bp.frequency.exponentialRampToValueAtTime(2400, t0 + dur * 0.52);
    bp.frequency.exponentialRampToValueAtTime(240, t0 + dur);
    bp.Q.value = 1.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(amp, t0 + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.sfxDriveBus);
    n.start(t0);
    n.stop(t0 + dur + 0.05);
  }

  _playCutinSFX(charKey) {
    if (charKey === 'hino') {
      // 爆炎拳: overdriven flame roar + molten explosion
      this._playWhoosh(0.58, 0.95);
      this._playHyperBoom(0.84, 1.6);
      this._playBrassBraam([38, 45, 50], 0.34, 1.2, 2100);
    } else if (charKey === 'luna') {
      // 月光の祈り: shimmering stereo crystal cascade + warm sweep
      this._playWhoosh(0.28, 0.8);
      [74, 78, 81, 86, 90, 93].forEach((m, i) => {
        setTimeout(() => {
          if (this.enabled && this.ctx) this._playBell(m, 0.16, 2.4, (i - 2.5) * 0.28);
        }, i * 55);
      });
    } else if (charKey === 'gald') {
      // 断空斬: brutal FM steel slash + shockwave boom
      this._playFMClash(0.76);
      this._playHyperBoom(0.72, 1.3);
    } else if (charKey === 'raika') {
      // 迅雷一閃: violent thunderbolt crackle + snap
      this._playElectricZap(0.82);
    } else if (charKey === 'pofu') {
      // スターライト・ポフ: sparkling stardust explosion
      this._playWhoosh(0.42, 0.72);
      [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => {
        setTimeout(() => {
          if (this.enabled && this.ctx) this._playBell(m, 0.15, 2.0, (i % 2 === 0 ? -0.55 : 0.55));
        }, i * 44);
      });
      this._playHyperBoom(0.52, 1.0);
    }
  }

  _playBeamFinale() {
    this._playLaserBeam(0.92, 2.8);
    this._playCymbalCrash(0.36, 3.0);
    this._playBrassBraam([38, 45, 50, 54, 57], 0.42, 2.5, 2600);
    [74, 78, 81, 86, 90].forEach((m, i) => {
      setTimeout(() => {
        if (this.enabled && this.ctx) this._playBell(m, 0.17, 3.0, (i - 2) * 0.32);
      }, i * 80);
    });
  }

  _applyChord(chord, now, cutoff, glide = 0.26) {
    this.padOscs.forEach((p, i) => {
      const n = chord[i % chord.length] + (i === 5 ? 12 : 0);
      p.osc.frequency.setTargetAtTime(midiToHz(n), now, glide);
    });
    if (this.subDrone) {
      this.subDrone.frequency.setTargetAtTime(midiToHz(chord[0] - 12), now, glide * 1.1);
    }
    this.padFilter.frequency.setTargetAtTime(cutoff, now, 0.35);
  }

  update(t, sceneMeta, playing) {
    if (!this.enabled || !this.ctx) return;
    if (!playing) {
      if (this._wasPlaying) { this._cancelSpeech(); this._wasPlaying = false; }
      return;
    }
    this._wasPlaying = true;

    // Reset fired markers & cancel active speech on rewind / seek
    if (this.lastTime < 0 || Math.abs(t - this.lastTime) > 1.2) {
      this.firedImpacts.clear();
      this.firedCutins.clear();
      this.spokenLines.clear();
      this.lastStepIdx = -1;
      this.curBarIdx = -1;
      this._cancelSpeech();
    }
    this.lastTime = t;

    const sid = sceneMeta.id;
    const prof = SCENE_PROGRESSIONS[sid] || SCENE_PROGRESSIONS[1];
    const now = this.ctx.currentTime;

    // Scene transition handling
    if (sid !== this.curSceneId) {
      const prev = this.curSceneId;
      this.curSceneId = sid;
      this.curBarIdx = -1;
      this._applyChord(prof.chords[0], now, prof.cutoff, 0.32);
      if (prev > 0) {
        this._playWhoosh(0.28, 0.72);
        if (sid === 2 || sid === 7 || sid === 9) this._playCymbalCrash(0.24, 2.2);
        if (sid === 4 || sid === 8) this._playBrassBraam(prof.chords[0].slice(0, 3), 0.30, 1.8, 1300);
      }
    }

    // Trigger real-time Japanese narration & character-specific voices
    let isSpeaking = false;
    for (const ln of this.master.lines) {
      if (t >= ln.start_s && t <= ln.end_s) {
        isSpeaking = true;
        if (!this.spokenLines.has(ln.id) && Math.abs(t - ln.start_s) < 0.85) {
          this.spokenLines.add(ln.id);
          this._speakLine(ln);
        }
      }
    }

    // Automatic -6.0 dB BGM ducking during dialogue subtitle lines
    const baseBgm = 0.32 + prof.intensity * 0.14;
    const targetBgm = isSpeaking ? baseBgm * 0.44 : baseBgm;
    this.bgmBus.gain.setTargetAtTime(targetBgm, now, 0.10);

    // Sub-drone weight per scene
    if (this.subDroneGain) {
      const subAmp = sid === 4 || sid === 8 ? 0.25 : (sid === 7 || sid === 9 ? 0.20 : 0.13);
      this.subDroneGain.gain.setTargetAtTime(subAmp, now, 0.24);
    }

    // 8th-note rhythmic clock locked to scene BPM
    const stepDur = 60 / prof.bpm / 2;
    const stepIdx = Math.floor(t / stepDur);
    if (stepIdx !== this.lastStepIdx) {
      this.lastStepIdx = stepIdx;
      const barIdx = Math.floor(stepIdx / 8) % prof.chords.length;
      const stepInBar = stepIdx % 8;
      const chord = prof.chords[barIdx];

      if (barIdx !== this.curBarIdx) {
        this.curBarIdx = barIdx;
        this._applyChord(chord, now, prof.cutoff, 0.22);

        if (prof.mode === 'tension' && barIdx % 2 === 0) {
          this._playBrassBraam(chord.slice(0, 3), 0.22, 1.5, 1050);
        } else if (prof.mode === 'cataclysm' || prof.mode === 'throne') {
          this._playBrassBraam(chord.slice(0, 3), 0.30, 1.9, 1400);
          this._playOdaiko(0.46, 128, 32, 0.65);
        } else if (prof.mode === 'climax_battle' && barIdx % 2 === 0) {
          this._playBrassBraam(chord.slice(0, 4), 0.28, 1.4, 1950);
          this._playCymbalCrash(0.18, 1.7);
        } else if (prof.mode === 'finale') {
          this._playBrassBraam(chord.slice(0, 4), 0.32, 1.6, 2250);
          this._playCymbalCrash(0.22, 2.0);
        }
      }

      const pan = ((stepInBar % 4) - 1.5) * 0.38;
      if (prof.mode === 'ambient' || prof.mode === 'dawn') {
        if (stepInBar === 0 || stepInBar === 4) {
          this._playPiano(prof.arp[(barIdx * 2 + stepInBar / 4) % prof.arp.length], 0.13, 2.2, pan);
        }
        if (prof.mode === 'dawn' && stepInBar === 2) {
          this._playBell(prof.arp[(barIdx + 2) % prof.arp.length] + 12, 0.09, 2.6, -pan);
        }
      } else if (prof.mode === 'tension' || prof.mode === 'throne') {
        if (stepInBar === 0) this._playOdaiko(0.40, 120, 34, 0.55);
        if (stepInBar === 6) this._playOdaiko(0.26, 132, 42, 0.36);
        if (stepInBar % 2 === 0) this._playOstinato(chord[0] + (stepInBar === 4 ? 12 : 0), 0.14, 0.24);
        if (stepInBar === 0 || stepInBar === 4) {
          this._playPiano(prof.arp[(barIdx + stepInBar) % prof.arp.length], 0.10, 1.3, pan);
        }
      } else if (prof.mode === 'cataclysm') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) {
          this._playOdaiko(stepInBar === 0 ? 0.52 : 0.36, 142, 28, 0.52);
        }
        this._playOstinato(chord[0], 0.18, 0.18);
      } else if (prof.mode === 'battle' || prof.mode === 'march') {
        if (stepInBar === 0 || stepInBar === 4) this._playOdaiko(0.42, 134, 36, 0.44);
        if (stepInBar === 2 || stepInBar === 6) this._playSnare(0.21);
        this._playOstinato(chord[0] + (stepInBar % 2 === 1 ? 12 : 0), 0.18, 0.17);
        if (stepInBar % 2 === 0) {
          this._playPiano(prof.arp[(barIdx * 2 + stepInBar) % prof.arp.length], 0.10, 0.42, pan);
        }
      } else if (prof.mode === 'climax_battle' || prof.mode === 'finale') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) this._playOdaiko(stepInBar === 0 ? 0.50 : 0.34, 142, 34, 0.44);
        if (stepInBar === 2 || stepInBar === 4 || stepInBar === 6) this._playSnare(stepInBar === 4 ? 0.26 : 0.17);
        this._playOstinato(chord[0] + (stepInBar % 2 === 1 ? 12 : 0), 0.21, 0.16);
        this._playPiano(prof.arp[stepInBar % prof.arp.length], 0.10, 0.34, pan);
        if (prof.mode === 'finale' && stepInBar % 4 === 0) {
          this._playBell(prof.arp[(stepInBar + barIdx) % prof.arp.length], 0.12, 2.2, -pan);
        }
      }
    }

    // Character ultimate cut-in SFX
    if (Array.isArray(this.master.cutins)) {
      for (const ci of this.master.cutins) {
        if (Math.abs(t - ci.start_s) < 0.18 && !this.firedCutins.has(ci.start_s)) {
          this.firedCutins.add(ci.start_s);
          this._playCutinSFX(ci.character);
        }
      }
    }

    // Hyper-punchy impact SFX synced to all 26 impacts_s
    for (const ti of this.master.impacts_s) {
      if (Math.abs(t - ti) < 0.18 && !this.firedImpacts.has(ti)) {
        this.firedImpacts.add(ti);
        if (ti === 309.8 || ti === 316.2) {
          this._playBeamFinale();
        } else if (ti === 105.6 || ti === 102.0) {
          this._playHyperBoom(0.95, 2.8);
          this._playCymbalCrash(0.32, 2.6);
          this._playBrassBraam([36, 42, 48], 0.40, 2.2, 1800);
        } else if (ti === 281.0 || ti === 291.0) {
          this._playRiser(2.2, 0.38);
          this._playBell(86, 0.20, 2.8, 0);
        } else if (ti === 262.2) {
          this._playHyperBoom(0.84, 2.2);
          this._playBrassBraam([33, 39, 45], 0.38, 2.0, 1450);
        } else if (ti === 325.0) {
          this._playBell(74, 0.18, 3.0, -0.35);
          this._playBell(81, 0.16, 3.0, 0.35);
          this._playBell(86, 0.16, 3.2, 0);
        } else if (ti >= 194 && ti <= 239.5) {
          this._playFMClash(0.66);
        } else if (ti === 15.0) {
          this._playBrassBraam([38, 45, 50], 0.28, 1.8, 1450);
          this._playBell(74, 0.14, 2.4, 0);
        } else {
          this._playHyperBoom(0.64, 1.4);
          this._playFMClash(0.46);
        }
      }
    }
  }
}
