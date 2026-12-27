// =========================================================================
// DIALOGUE ENGINE — Code-Only Narrator Voice & Subtitle Master Clock (2:17)
// Faithfully reproduces the 14 narrative lines of the 2:17 reference trailer:
//   - Primary intelligible speech: Web Speech API (deep baritone narrator)
//   - Code-only Web Audio Klatt-style formant narrator layer:
//       * Adds subtle cathedral sub-chest resonance behind speechSynthesis
//       * Automatically speaks full syllabic formant prosody as a 100% Web Audio
//         fallback whenever speechSynthesis is unavailable
//   - Drives automatic BGM ducking (-5.5 dB) during every spoken line
// =========================================================================

export const TRAILER_DIALOGUE = [
  { id: 0,  t0: 19.5, t1: 22.8, en: 'The world...', ja: '我々が知る　この世界は──', pitch: 0.56, rate: 0.76, f0: 96 },
  { id: 1,  t0: 24.4, t1: 28.0, en: 'as we know it...', ja: '今　変わりつつある', pitch: 0.54, rate: 0.76, f0: 92 },
  { id: 2,  t0: 33.2, t1: 36.2, en: 'is changing.', ja: 'すべてが　変わりゆく──', pitch: 0.50, rate: 0.74, f0: 86 },
  { id: 3,  t0: 38.0, t1: 40.6, en: 'A great evil...', ja: '大いなる邪悪が──', pitch: 0.48, rate: 0.75, f0: 84 },
  { id: 4,  t0: 41.0, t1: 44.2, en: 'rises from the deep.', ja: '深淵より　目覚める', pitch: 0.46, rate: 0.74, f0: 82 },
  { id: 5,  t0: 45.2, t1: 49.8, en: 'Soon, all that we know...', ja: 'やがて　我々の知るすべては──', pitch: 0.48, rate: 0.75, f0: 84 },
  { id: 6,  t0: 50.8, t1: 53.6, en: 'will be lost.', ja: '失われてしまうだろう', pitch: 0.44, rate: 0.72, f0: 78 },
  { id: 7,  t0: 60.8, t1: 64.2, en: 'But there is still hope.', ja: 'されど──希望は残されている', pitch: 0.58, rate: 0.78, f0: 98 },
  { id: 8,  t0: 75.8, t1: 79.4, en: 'Legend tells of the Triforce...', ja: '伝説に語り継がれし“トライフォース”', pitch: 0.56, rate: 0.80, f0: 95 },
  { id: 9,  t0: 79.8, t1: 84.0, en: 'an ancient symbol of the three great virtues.', ja: '三つの大いなる美徳を象る　古の聖三角', pitch: 0.55, rate: 0.82, f0: 94 },
  { id: 10, t0: 85.0, t1: 87.6, en: 'Wisdom...', ja: '「知恵」', pitch: 0.56, rate: 0.74, f0: 96 },
  { id: 11, t0: 88.6, t1: 91.0, en: 'Power...', ja: '「力」', pitch: 0.48, rate: 0.74, f0: 86 },
  { id: 12, t0: 92.0, t1: 94.8, en: 'and Courage.', ja: 'そして──「勇気」', pitch: 0.58, rate: 0.76, f0: 98 },
  { id: 13, t0: 119.6, t1: 122.4, en: 'And so it begins.', ja: 'そして──物語は始まる', pitch: 0.46, rate: 0.72, f0: 82 },
];

export class DialogueEngine {
  constructor(ctx, outputBus, reverbNode, pinkBuf, onDuckChange) {
    this.ctx = ctx;
    this.pinkBuf = pinkBuf;
    this.onDuckChange = onDuckChange || (() => {});

    this.bus = ctx.createGain();
    this.bus.gain.value = 0.90;
    this.bus.connect(outputBus);
    if (reverbNode) {
      const revSend = ctx.createGain();
      revSend.gain.value = 0.42;
      this.bus.connect(revSend);
      revSend.connect(reverbNode);
    }

    this.enabled = true;
    this.volume = 0.90;
    this.lang = 'en'; // 'en' matches reference English narrator, 'ja' optional
    this.lastSpokenIdx = -1;
    this.prevT = -0.1;
    this.isDucked = false;
    this.selectedVoice = null;

    this._initVoices();
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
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
        this.selectedVoice =
          voices.find((v) => /^ja/i.test(v.lang) && /Ichiro|Keita|Otoya|Male/i.test(v.name)) ||
          voices.find((v) => /^ja/i.test(v.lang)) ||
          voices[0];
      }
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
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
  // Acts as subtle cinematic chest-resonance behind Web Speech API,
  // or full syllabic speech prosody fallback when speechSynthesis has no voice.
  _synthFormantSpeech(line, fullMode = false) {
    const ctx = this.ctx;
    const text = line.en.toLowerCase();
    const dur = Math.max(1.2, line.t1 - line.t0 - 0.35);
    const vowelTable = {
      a: [730, 1090, 2440],
      e: [530, 1840, 2480],
      i: [300, 2250, 2950],
      o: [500, 880, 2400],
      u: [350, 870, 2240],
    };

    // Extract vowel sequence for syllabic prosody
    const syllables = [];
    for (const ch of text) {
      if (vowelTable[ch]) syllables.push(vowelTable[ch]);
    }
    if (!syllables.length) syllables.push(vowelTable.o);

    const t0 = ctx.currentTime + 0.04;
    const amp = fullMode ? 0.24 : 0.048;

    // Glottal buzz (baritone sawtooth + sub-chest sine)
    const glottis = ctx.createOscillator();
    glottis.type = 'sawtooth';
    glottis.frequency.setValueAtTime(line.f0 * 1.06, t0);
    glottis.frequency.exponentialRampToValueAtTime(line.f0 * 0.86, t0 + dur);

    const chest = ctx.createOscillator();
    chest.type = 'sine';
    chest.frequency.setValueAtTime(line.f0, t0);
    chest.frequency.exponentialRampToValueAtTime(line.f0 * 0.84, t0 + dur);

    // Parallel F1/F2/F3 formant filter bank
    const mix = ctx.createGain();
    mix.gain.setValueAtTime(0.0001, t0);

    const stepDur = dur / syllables.length;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5.0;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 6.5;
    const f3 = ctx.createBiquadFilter(); f3.type = 'bandpass'; f3.Q.value = 8.0;

    syllables.forEach((v, idx) => {
      const ts = t0 + idx * stepDur;
      f1.frequency.setTargetAtTime(v[0], ts, 0.03);
      f2.frequency.setTargetAtTime(v[1], ts, 0.03);
      f3.frequency.setTargetAtTime(v[2], ts, 0.03);
      mix.gain.setTargetAtTime(amp, ts, 0.035);
      mix.gain.setTargetAtTime(amp * 0.25, ts + stepDur * 0.72, 0.03);
    });
    mix.gain.setTargetAtTime(0.0001, t0 + dur, 0.08);

    const g1 = ctx.createGain(); g1.gain.value = 0.60;
    const g2 = ctx.createGain(); g2.gain.value = 0.32;
    const g3 = ctx.createGain(); g3.gain.value = 0.12;
    const chestG = ctx.createGain(); chestG.gain.value = fullMode ? 0.22 : 0.45;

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
      aspHp.frequency.value = 2600;
      aspHp.Q.value = 1.8;
      const aspG = ctx.createGain();
      aspG.gain.value = fullMode ? 0.08 : 0.025;
      asp.connect(aspHp); aspHp.connect(aspG); aspG.connect(mix);
      asp.start(t0, Math.random() * 2, dur + 0.15);
    }

    mix.connect(this.bus);
    glottis.start(t0); chest.start(t0);
    glottis.stop(t0 + dur + 0.2); chest.stop(t0 + dur + 0.2);
  }

  _speakLine(line) {
    if (!this.enabled) return;

    let usedWebSpeech = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(this.lang === 'en' ? line.en : line.ja);
        u.lang = this.lang === 'en' ? 'en-GB' : 'ja-JP';
        if (this.selectedVoice) u.voice = this.selectedVoice;
        u.pitch = line.pitch;
        u.rate = line.rate;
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
      if (t >= d.t0 - 0.15 && t <= d.t1 + 0.15) {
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
      if (d.t0 <= t && d.t0 > this.prevT - 0.20) {
        this._speakLine(d);
        this.lastSpokenIdx = i;
      } else if (d.t0 > t) {
        break;
      }
    }

    this.prevT = t;
  }
}
