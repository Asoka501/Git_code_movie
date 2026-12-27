// =========================================================================
// DIALOGUE ENGINE — Code-Only Narrator Voice & Subtitle Master Clock (2:18)
// Faithfully reproduces the 15 narrative lines & Japanese official subtitles
// of the 2:18 reference trailer:
//   - Selectable voice modes:
//       * 'en'      : English baritone narrator (Web Speech API) + chest resonance
//       * 'ja'      : Japanese narrator (Web Speech API) + chest resonance
//       * 'formant' : 100% Web Audio Klatt-style formant voice (OS-independent,
//                     routed directly into Early Reflections & Cathedral Reverb)
//   - Drives automatic BGM ducking (-5.5 dB) during every spoken line
// =========================================================================

export const TRAILER_DIALOGUE = [
  { id: 0,  t0: 19.6,  t1: 23.0,  en: 'The world...', ja: '我々の知る', pitch: 0.56, rate: 0.76, f0: 96 },
  { id: 1,  t0: 24.4,  t1: 27.8,  en: 'as we know it...', ja: '世界は', pitch: 0.54, rate: 0.76, f0: 92 },
  { id: 2,  t0: 33.4,  t1: 36.6,  en: 'is changing.', ja: '変わりゆく', pitch: 0.50, rate: 0.74, f0: 86 },
  { id: 3,  t0: 38.0,  t1: 40.6,  en: 'A great evil...', ja: '邪悪なるものが', pitch: 0.48, rate: 0.75, f0: 84 },
  { id: 4,  t0: 41.0,  t1: 44.2,  en: 'rises from the deep.', ja: '目を覚まし', pitch: 0.46, rate: 0.74, f0: 82 },
  { id: 5,  t0: 45.0,  t1: 46.8,  en: 'Soon,', ja: 'そして', pitch: 0.49, rate: 0.78, f0: 85 },
  { id: 6,  t0: 47.0,  t1: 50.2,  en: 'all that we know...', ja: 'すべてが', pitch: 0.47, rate: 0.75, f0: 83 },
  { id: 7,  t0: 50.8,  t1: 53.8,  en: 'will be lost.', ja: '失われるだろう', pitch: 0.44, rate: 0.72, f0: 78 },
  { id: 8,  t0: 61.0,  t1: 64.6,  en: 'But there is still hope.', ja: 'だが 希望は消えない', pitch: 0.58, rate: 0.78, f0: 98 },
  { id: 9,  t0: 76.6,  t1: 79.8,  en: 'Legend tells of the Triforce...', ja: '伝説の聖三角 “トライフォース”', pitch: 0.56, rate: 0.80, f0: 95 },
  { id: 10, t0: 80.0,  t1: 84.4,  en: 'an ancient symbol of the three great virtues.', ja: '三つの力を象徴する 神の遺物', pitch: 0.55, rate: 0.82, f0: 94 },
  { id: 11, t0: 85.0,  t1: 87.8,  en: 'Wisdom...', ja: '“知恵”', pitch: 0.56, rate: 0.74, f0: 96 },
  { id: 12, t0: 88.8,  t1: 91.2,  en: 'Power...', ja: '“力”', pitch: 0.48, rate: 0.74, f0: 86 },
  { id: 13, t0: 92.0,  t1: 95.0,  en: 'and Courage.', ja: 'そして “勇気”', pitch: 0.58, rate: 0.76, f0: 98 },
  { id: 14, t0: 119.8, t1: 122.4, en: 'And so it begins.', ja: '時は来た', pitch: 0.46, rate: 0.72, f0: 82 },
];

export const VOICE_MODES = ['en', 'ja', 'formant'];

export class DialogueEngine {
  constructor(ctx, outputBus, reverbNode, pinkBuf, onDuckChange) {
    this.ctx = ctx;
    this.pinkBuf = pinkBuf;
    this.onDuckChange = onDuckChange || (() => {});

    this.bus = ctx.createGain();
    this.bus.gain.value = 0.92;
    this.bus.connect(outputBus);
    if (reverbNode) {
      const revSend = ctx.createGain();
      revSend.gain.value = 0.48;
      this.bus.connect(revSend);
      revSend.connect(reverbNode);
    }

    this.enabled = true;
    this.volume = 0.92;
    this.voiceMode = 'en'; // 'en' | 'ja' | 'formant'
    this.lang = 'en';
    this.lastSpokenIdx = -1;
    this.prevT = -0.1;
    this.isDucked = false;
    this.selectedVoice = null;

    this._initVoices();
  }

  _pickVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;
    if (this.lang === 'en') {
      const preferred = [
        'Google UK English Male',
        'Daniel',
        'Arthur',
        'Microsoft George',
        'Microsoft Ryan',
        'Microsoft David',
        'Alex',
        'Fred',
      ];
      this.selectedVoice =
        preferred.map((name) => voices.find((v) => v.name.includes(name))).find(Boolean) ||
        voices.find((v) => /^en[-_]GB/i.test(v.lang)) ||
        voices.find((v) => /^en/i.test(v.lang)) ||
        voices[0];
    } else {
      const preferredJa = [
        'Microsoft Keita',
        'Microsoft Ichiro',
        'Otoya',
        'Google 日本語',
        'Kyoko',
      ];
      this.selectedVoice =
        preferredJa.map((name) => voices.find((v) => v.name.includes(name))).find(Boolean) ||
        voices.find((v) => /^ja/i.test(v.lang) && /Ichiro|Keita|Otoya|Male/i.test(v.name)) ||
        voices.find((v) => /^ja/i.test(v.lang)) ||
        voices[0];
    }
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this._pickVoice();
    window.speechSynthesis.onvoiceschanged = () => this._pickVoice();
  }

  setVoiceMode(mode) {
    if (!VOICE_MODES.includes(mode)) return this.voiceMode;
    this.voiceMode = mode;
    this.lang = mode === 'ja' ? 'ja' : 'en';
    this._pickVoice();
    this.cancel();
    return this.voiceMode;
  }

  cycleVoiceMode() {
    const idx = VOICE_MODES.indexOf(this.voiceMode);
    const next = VOICE_MODES[(idx + 1) % VOICE_MODES.length];
    return this.setVoiceMode(next);
  }

  getVoiceMode() {
    return this.voiceMode;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    this.bus.gain.setTargetAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime, 0.04);
    if (!this.enabled) {
      this.cancel();
    }
  }

  setVolume(v) {
    this.volume = v;
    if (this.enabled) {
      this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  cancel() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (this.isDucked) {
      this.isDucked = false;
      this.onDuckChange(false);
    }
  }

  onSeek(t) {
    this.cancel();
    this.prevT = t - 0.02;
    this.lastSpokenIdx = TRAILER_DIALOGUE.findIndex((d) => d.t0 >= t) - 1;
    if (this.lastSpokenIdx === -2) this.lastSpokenIdx = TRAILER_DIALOGUE.length - 1;
  }

  // Pure Web Audio Klatt-style vowel-formant vocal-tract synthesizer
  // Acts as subtle cathedral chest-resonance behind Web Speech API,
  // or full OS-independent baritone formant prosody in 'formant' mode / fallback.
  _synthFormantSpeech(line, fullMode = false) {
    const ctx = this.ctx;
    const text = line.en.toLowerCase();
    const rawDur = line.t1 - line.t0;
    const dur = Math.min(3.8, Math.max(0.65, rawDur - 0.22));
    const vowelTable = {
      a: [710, 1080, 2420],
      e: [520, 1820, 2460],
      i: [295, 2220, 2920],
      o: [490, 860, 2380],
      u: [340, 850, 2220],
    };

    const syllables = [];
    for (const ch of text) {
      if (vowelTable[ch]) syllables.push(vowelTable[ch]);
    }
    if (!syllables.length) syllables.push(vowelTable.o);

    const t0 = ctx.currentTime + 0.03;
    const amp = fullMode ? 0.30 : 0.052;

    // Glottal pulse (baritone sawtooth + slight vibrato + sub-chest sine)
    const glottis = ctx.createOscillator();
    glottis.type = 'sawtooth';
    glottis.frequency.setValueAtTime(line.f0 * 1.07, t0);
    glottis.frequency.exponentialRampToValueAtTime(line.f0 * 0.96, t0 + dur * 0.55);
    glottis.frequency.exponentialRampToValueAtTime(line.f0 * 0.84, t0 + dur);

    const vib = ctx.createOscillator();
    vib.frequency.value = 4.6;
    const vibG = ctx.createGain();
    vibG.gain.value = fullMode ? 2.4 : 1.1;
    vib.connect(vibG);
    vibG.connect(glottis.frequency);

    const chest = ctx.createOscillator();
    chest.type = 'sine';
    chest.frequency.setValueAtTime(line.f0, t0);
    chest.frequency.exponentialRampToValueAtTime(line.f0 * 0.84, t0 + dur);

    // Parallel F1/F2/F3 formant filter bank
    const mix = ctx.createGain();
    mix.gain.setValueAtTime(0.0001, t0);

    const stepDur = dur / syllables.length;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = fullMode ? 5.6 : 4.8;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = fullMode ? 7.2 : 6.2;
    const f3 = ctx.createBiquadFilter(); f3.type = 'bandpass'; f3.Q.value = 8.4;

    // Warm vocal body shelf
    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'lowshelf';
    bodyEq.frequency.value = 220;
    bodyEq.gain.value = fullMode ? 4.0 : 2.5;

    syllables.forEach((v, idx) => {
      const ts = t0 + idx * stepDur;
      const accent = idx === 0 || idx === syllables.length - 1 ? 1.08 : 0.92;
      f1.frequency.setTargetAtTime(v[0], ts, 0.028);
      f2.frequency.setTargetAtTime(v[1], ts, 0.028);
      f3.frequency.setTargetAtTime(v[2], ts, 0.028);
      mix.gain.setTargetAtTime(amp * accent, ts, 0.03);
      mix.gain.setTargetAtTime(amp * 0.24, ts + stepDur * 0.72, 0.028);
    });
    mix.gain.setTargetAtTime(0.0001, t0 + dur, 0.08);

    const g1 = ctx.createGain(); g1.gain.value = 0.62;
    const g2 = ctx.createGain(); g2.gain.value = 0.34;
    const g3 = ctx.createGain(); g3.gain.value = 0.14;
    const chestG = ctx.createGain(); chestG.gain.value = fullMode ? 0.28 : 0.45;

    glottis.connect(f1); glottis.connect(f2); glottis.connect(f3);
    f1.connect(g1); g1.connect(mix);
    f2.connect(g2); g2.connect(mix);
    f3.connect(g3); g3.connect(mix);
    chest.connect(chestG); chestG.connect(mix);

    if (this.pinkBuf) {
      const asp = ctx.createBufferSource();
      asp.buffer = this.pinkBuf;
      const aspHp = ctx.createBiquadFilter();
      aspHp.type = 'bandpass';
      aspHp.frequency.value = 2500;
      aspHp.Q.value = 1.9;
      const aspG = ctx.createGain();
      aspG.gain.value = fullMode ? 0.095 : 0.025;
      asp.connect(aspHp); aspHp.connect(aspG); aspG.connect(mix);
      asp.start(t0, Math.random() * 2, dur + 0.15);
    }

    mix.connect(bodyEq);
    bodyEq.connect(this.bus);
    glottis.start(t0); chest.start(t0); vib.start(t0);
    glottis.stop(t0 + dur + 0.22); chest.stop(t0 + dur + 0.22); vib.stop(t0 + dur + 0.22);
  }

  _speakLine(line) {
    if (!this.enabled) return;

    // Pure Web Audio formant mode (zero OS/browser voice variance, full reverb routing)
    if (this.voiceMode === 'formant') {
      this._synthFormantSpeech(line, true);
      return;
    }

    let usedWebSpeech = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const isJa = this.voiceMode === 'ja';
        const u = new SpeechSynthesisUtterance(isJa ? line.ja : line.en);
        u.lang = isJa ? 'ja-JP' : 'en-GB';
        if (this.selectedVoice) u.voice = this.selectedVoice;
        u.pitch = isJa ? Math.min(0.86, line.pitch + 0.24) : line.pitch;
        u.rate = isJa ? Math.min(0.95, line.rate + 0.12) : line.rate;
        u.volume = Math.min(1, Math.max(0, this.volume));
        window.speechSynthesis.speak(u);
        usedWebSpeech = true;
      } catch (_) {
        usedWebSpeech = false;
      }
    }

    // Add cathedral baritone sub-resonance (or full formant fallback if Web Speech unavailable)
    this._synthFormantSpeech(line, !usedWebSpeech);
  }

  update(t, playing) {
    if (!playing || !this.enabled) {
      if (this.isDucked) {
        this.isDucked = false;
        this.onDuckChange(false);
      }
      return;
    }

    // Determine if currently inside a spoken dialogue window -> duck BGM
    let activeLine = null;
    for (const d of TRAILER_DIALOGUE) {
      if (t >= d.t0 - 0.12 && t <= d.t1 + 0.12) {
        activeLine = d;
        break;
      }
    }
    const shouldDuck = Boolean(activeLine);
    if (shouldDuck !== this.isDucked) {
      this.isDucked = shouldDuck;
      this.onDuckChange(shouldDuck);
    }

    // Trigger speech on crossing t0
    for (let i = this.lastSpokenIdx + 1; i < TRAILER_DIALOGUE.length; i++) {
      const d = TRAILER_DIALOGUE[i];
      if (d.t0 <= t && d.t0 > this.prevT - 0.18) {
        this._speakLine(d);
        this.lastSpokenIdx = i;
      } else if (d.t0 > t) {
        break;
      }
    }

    this.prevT = t;
  }
}
