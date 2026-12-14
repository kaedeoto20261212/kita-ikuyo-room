// Synthesized battle BGM + SFX (2026-12-13, user request): an
// original upbeat rock loop and phase sound effects generated live
// with WebAudio — no audio files, no copyrighted music. The battle
// overlay owns one BattleAudio session; sound is governed by the
// room's master 語音 switch (localStorage "kita-voice", default
// on; unified 2026-12-13, small per-dialog toggles removed). The shared
// AudioContext is primed on the battle button tap (a user gesture)
// so playback is allowed when the cutscene mounts after the action
// returns.

const STORAGE_KEY = "kita-voice"; // master 語音 switch (2026-12-13 unified)

export function battleSoundEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

let sharedCtx: AudioContext | null = null;
function audioCtx(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const AC = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      sharedCtx = new AC();
    }
    if (sharedCtx.state === "suspended") void sharedCtx.resume();
    return sharedCtx;
  } catch {
    return null;
  }
}
/** Call from the battle button's click handler (user gesture). */
export function primeBattleAudio(): void {
  if (battleSoundEnabled()) audioCtx();
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Original 4-bar progression: Am – F – C – G (roots + chord tones).
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 45, tones: [57, 60, 64] }, // Am
  { root: 41, tones: [53, 57, 60] }, // F
  { root: 48, tones: [55, 60, 64] }, // C
  { root: 43, tones: [55, 59, 62] }, // G
];
const BPM = 140;
const STEP = 60 / BPM / 4; // 16th note

export class BattleAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private timer: number | null = null;
  private nextStepAt = 0;
  private step = 0;
  private noiseBuf: AudioBuffer | null = null;
  private stopped = false;

  start(): void {
    if (this.ctx) return;
    const ctx = audioCtx();
    if (!ctx) return;
    this.ctx = ctx;
    this.stopped = false;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(ctx.destination);
    this.bgmGain = ctx.createGain();
    this.bgmGain.gain.value = 0.34;
    this.bgmGain.connect(this.master);
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.step = 0;
    this.nextStepAt = ctx.currentTime + 0.06;
    this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  stop(fadeSec = 0.35): void {
    if (this.timer != null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(this.master.gain.value, t);
      this.master.gain.linearRampToValueAtTime(0, t + fadeSec);
      const master = this.master;
      window.setTimeout(() => master.disconnect(), fadeSec * 1000 + 80);
    }
    this.ctx = null;
    this.master = null;
    this.bgmGain = null;
    this.stopped = true;
  }

  // ---- BGM scheduler -------------------------------------------------
  private schedule(): void {
    if (!this.ctx || this.stopped) return;
    while (this.nextStepAt < this.ctx.currentTime + 0.22) {
      this.playStep(this.step, this.nextStepAt);
      this.nextStepAt += STEP;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(step: number, at: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = CHORDS[bar]!;
    if (s % 4 === 0) this.kick(at);
    if (s === 4 || s === 12) this.snare(at);
    if (s % 2 === 0) this.hat(at, s % 4 === 2);
    if (s % 2 === 0) {
      const bassLine = [0, 0, 12, 0, 0, 0, 7, 12];
      this.tone(chord.root + (bassLine[s / 2] ?? 0), at, STEP * 1.8, "triangle", 0.5, this.bgmGain);
    }
    // Sparse lead arpeggio over the chord tones.
    const arpSteps = [0, 3, 6, 8, 11, 14];
    const arpIdx = arpSteps.indexOf(s);
    if (arpIdx >= 0) {
      const note = (chord.tones[arpIdx % 3] ?? 60) + 12 + (arpIdx >= 3 ? 0 : 0);
      this.tone(note, at, STEP * 2.4, "sawtooth", 0.11, this.bgmGain, 2600);
    }
    // Power-chord stab on bar starts.
    if (s === 0) {
      for (const t of chord.tones) this.tone(t, at, STEP * 6, "square", 0.05, this.bgmGain, 1800);
    }
  }

  // ---- primitives ----------------------------------------------------
  private tone(
    midi: number, at: number, dur: number, type: OscillatorType,
    vol: number, dest: GainNode | null, cutoff?: number,
  ): void {
    if (!this.ctx || !dest) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    let node: AudioNode = osc;
    if (cutoff) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = cutoff;
      osc.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(dest);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private noise(at: number, dur: number, vol: number, filterType: BiquadFilterType, cutoff: number, dest: GainNode | null): void {
    if (!this.ctx || !dest || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  private kick(at: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(130, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.85, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(at);
    osc.stop(at + 0.2);
  }
  private snare(at: number): void {
    this.noise(at, 0.13, 0.32, "bandpass", 1900, this.bgmGain);
  }
  private hat(at: number, open: boolean): void {
    this.noise(at, open ? 0.09 : 0.04, open ? 0.14 : 0.09, "highpass", 7500, this.bgmGain);
  }
  private cheer(at: number, dur = 0.7): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(900, at);
    f.frequency.linearRampToValueAtTime(1600, at + dur * 0.5);
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.16, at + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  // ---- phase SFX -----------------------------------------------------
  // Stages (2026-12-13 position-duel expansion): 0 VS, 1 主唱對決,
  // 2 吉他手對決, 3 貝斯手對決, 4 鼓手對決, 5 支持者對決,
  // 6 三曲決勝, 7 result. Each duel gets its instrument's voice.
  phase(stage: number, win: boolean): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + 0.02;
    const m = this.master;
    if (stage === 0) {
      // VS sting: drum hit + power chord.
      this.kick(t);
      for (const n of [57, 60, 64, 69]) this.tone(n, t, 0.5, "square", 0.09, m, 2200);
      this.cheer(t, 0.8);
    } else if (stage === 1) {
      // Vocal duel: bright rising melody line.
      [69, 72, 76, 81, 79, 84].forEach((n, i) =>
        this.tone(n, t + i * 0.11, 0.34, "sawtooth", 0.12, m, 3000));
      this.cheer(t + 0.3, 0.7);
    } else if (stage === 2) {
      // Guitar duel: solo riff.
      [76, 79, 81, 79, 84, 81, 79, 76, 81, 84].forEach((n, i) =>
        this.tone(n, t + i * 0.085, 0.24, "sawtooth", 0.15, m, 3400));
      this.cheer(t + 0.35, 0.8);
    } else if (stage === 3) {
      // Bass duel: low groove line.
      [45, 45, 52, 45, 48, 45, 50, 52].forEach((n, i) =>
        this.tone(n, t + i * 0.12, 0.26, "triangle", 0.3, m));
      this.noise(t, 0.3, 0.08, "lowpass", 500, m);
    } else if (stage === 4) {
      // Drums duel: fill across kick/snare/hat.
      for (let i = 0; i < 8; i++) {
        const at = t + i * 0.11;
        if (i % 4 === 0) this.kick(at);
        if (i % 2 === 1) this.snare(at);
        this.hat(at, i === 7);
      }
      this.cheer(t + 0.5, 0.7);
    } else if (stage === 5) {
      // Supporters duel: crowd swell + glow-stick sparkle.
      this.cheer(t, 1.1);
      [88, 91, 95, 91].forEach((n, i) =>
        this.tone(n, t + 0.15 + i * 0.13, 0.3, "sine", 0.1, m));
    } else if (stage === 6) {
      // Decider riser + chord.
      if (this.ctx && this.noiseBuf) {
        const ctx = this.ctx;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.setValueAtTime(400, t);
        f.frequency.exponentialRampToValueAtTime(3800, t + 0.65);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.02, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.6);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
        src.connect(f);
        f.connect(g);
        g.connect(m);
        src.start(t);
        src.stop(t + 0.85);
      }
      for (const n of [60, 64, 67, 72]) this.tone(n, t + 0.62, 0.6, "square", 0.1, m, 2400);
    } else if (stage === 7) {
      if (win) {
        [72, 76, 79, 84, 79, 84].forEach((n, i) =>
          this.tone(n, t + i * 0.13, 0.5, "triangle", 0.2, m));
        // Coin sparkle for the win bonus.
        this.tone(95, t + 0.85, 0.18, "sine", 0.16, m);
        this.tone(101, t + 0.98, 0.34, "sine", 0.16, m);
        this.cheer(t, 1.4);
      } else {
        [64, 60, 57, 52].forEach((n, i) =>
          this.tone(n, t + i * 0.2, 0.55, "triangle", 0.18, m));
        this.noise(t, 0.9, 0.05, "lowpass", 500, m);
      }
    }
  }
}
