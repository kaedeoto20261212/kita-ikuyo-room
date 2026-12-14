// Synthesized 抽卡 BGM + SFX (2026-12-13, user request): an
// original high-energy gacha loop and rarity-tiered sound effects
// generated live with WebAudio — no audio files, no copyrighted
// music (same approach as battleAudio.ts). The draw dialog owns one
// CardAudio session: BGM loops while the dialog is open, kicks up a
// gear (denser drums/arpeggio + riser) while the card ring spins,
// then the rarity cue and flip reveal each get their own sting —
// R/SR soft blue chime, SSR gold shimmer, UR light-pillar boom,
// LR rainbow run + grand fanfare. Sound is governed by the room's
// master 語音 switch (localStorage "kita-voice", default on;
// unified 2026-12-13, small per-dialog toggles removed). The shared
// AudioContext is primed on the tap that opens the dialog (a user
// gesture) so playback is allowed when the dialog mounts.

const STORAGE_KEY = "kita-voice"; // master 語音 switch (2026-12-13 unified)

export function cardSoundEnabled(): boolean {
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
/** Call from the tap that opens the draw dialog (user gesture). */
export function primeCardAudio(): void {
  if (cardSoundEnabled()) audioCtx();
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export type CardDrawTier = "normal" | "rare" | "ultra" | "legend";

// Original 8-bar progression: Dm – Dm – Bb – C – Dm – Dm – Bb – A
// (the A major at the end pulls back into Dm, keeping the loop
// tense). Bars 4-7 add a lead motif so the loop doesn't grate
// while the dialog stays open.
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 46, tones: [50, 53, 58] }, // Bb
  { root: 36, tones: [48, 52, 55] }, // C
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 46, tones: [50, 53, 58] }, // Bb
  { root: 45, tones: [49, 52, 57] }, // A
];
// Lead motif for bars 4-7, one note per 8th (null = rest).
const LEAD: (number | null)[][] = [
  [69, null, 65, 62, 65, null, 69, null],
  [69, null, 72, 74, 72, null, 69, 65],
  [70, null, 74, 77, 74, null, 70, 65],
  [76, null, 73, 69, 76, null, 81, null],
];
const BPM = 156;
const STEP = 60 / BPM / 4; // 16th note
const BGM_IDLE = 0.17;
const BGM_ORBIT = 0.27;

export class CardAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private timer: number | null = null;
  private nextStepAt = 0;
  private step = 0;
  private noiseBuf: AudioBuffer | null = null;
  private stopped = false;
  private intensity: 0 | 1 = 0;
  private riserGain: GainNode | null = null;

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
    this.bgmGain.gain.value = 0;
    this.bgmGain.gain.linearRampToValueAtTime(
      this.intensity === 1 ? BGM_ORBIT : BGM_IDLE,
      ctx.currentTime + 0.5,
    );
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
    this.cutRiser(0.05);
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

  /** 0 = dialog idle, 1 = card ring spinning (denser + louder). */
  setIntensity(level: 0 | 1): void {
    this.intensity = level;
    if (this.ctx && this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(
        level === 1 ? BGM_ORBIT : BGM_IDLE,
        this.ctx.currentTime,
        0.18,
      );
    }
  }

  // ---- BGM scheduler -------------------------------------------------
  private schedule(): void {
    if (!this.ctx || this.stopped) return;
    while (this.nextStepAt < this.ctx.currentTime + 0.22) {
      this.playStep(this.step, this.nextStepAt);
      this.nextStepAt += STEP;
      this.step = (this.step + 1) % 128;
    }
  }

  private playStep(step: number, at: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = CHORDS[bar]!;
    const hot = this.intensity === 1;
    // Four-on-the-floor kick; snare/clap on 2 & 4 (orbit adds the
    // off-beat ghost hits), hats 8ths idle / 16ths while spinning.
    if (s % 4 === 0) this.kick(at);
    if (s === 4 || s === 12) this.snare(at);
    if (hot && (s === 7 || s === 15)) this.snare(at, 0.14);
    if (hot || s % 2 === 0) this.hat(at, s % 4 === 2);
    // Driving 8th-note bass, octave pops while spinning.
    if (s % 2 === 0) {
      const bassLine = [0, 0, 12, 0, 0, 12, 0, 7];
      this.tone(chord.root + (bassLine[s / 2] ?? 0), at, STEP * 1.8, "triangle", 0.52, this.bgmGain);
    }
    if (hot && s % 2 === 1) {
      this.tone(chord.root + 12, at, STEP * 1.2, "square", 0.1, this.bgmGain, 900);
    }
    // Arpeggio over the chord tones: 8ths idle, 16ths spinning.
    if (hot || s % 2 === 0) {
      const idx = hot ? s : s / 2;
      const note = (chord.tones[idx % 3] ?? 57) + 12 + (idx % 6 >= 3 ? 12 : 0);
      this.tone(note, at, STEP * 2.2, "sawtooth", hot ? 0.1 : 0.075, this.bgmGain, 3000);
    }
    // Power-chord stab on bar starts.
    if (s === 0) {
      for (const t of chord.tones) this.tone(t, at, STEP * 6, "square", 0.045, this.bgmGain, 1800);
    }
    // Lead motif, second half of the loop.
    if (bar >= 4 && s % 2 === 0) {
      const note = LEAD[bar - 4]?.[s / 2];
      if (note != null) {
        this.tone(note, at, STEP * 3.4, "triangle", 0.16, this.bgmGain);
        this.tone(note + 12, at, STEP * 2.4, "sine", 0.05, this.bgmGain);
      }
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
    osc.frequency.setValueAtTime(140, at);
    osc.frequency.exponentialRampToValueAtTime(44, at + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.85, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(at);
    osc.stop(at + 0.2);
  }
  private snare(at: number, vol = 0.3): void {
    this.noise(at, 0.13, vol, "bandpass", 1900, this.bgmGain);
  }
  private hat(at: number, open: boolean): void {
    this.noise(at, open ? 0.09 : 0.04, open ? 0.13 : 0.08, "highpass", 7500, this.bgmGain);
  }
  private cheer(at: number, dur = 0.8, vol = 0.15): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(900, at);
    f.frequency.linearRampToValueAtTime(1700, at + dur * 0.5);
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }
  /** Deep boom for the UR/LR light pillar. */
  private boom(at: number, vol = 0.5): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(160, at);
    osc.frequency.exponentialRampToValueAtTime(38, at + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.7);
    osc.connect(g);
    g.connect(this.master);
    osc.start(at);
    osc.stop(at + 0.75);
    this.noise(at, 0.5, 0.16, "lowpass", 900, this.master);
  }
  /** Little confetti pops scattered over the next second. */
  private pops(at: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.noise(at + Math.random() * 0.9, 0.05, 0.1, "highpass", 3200, this.master);
    }
  }
  /** High sparkle cluster (gold shimmer). */
  private shimmer(at: number, notes: number[]): void {
    notes.forEach((n, i) => {
      this.tone(n, at + i * 0.055, 0.5, "sine", 0.13, this.master);
      this.tone(n + 12, at + i * 0.055, 0.35, "sine", 0.05, this.master);
    });
  }

  // ---- draw SFX --------------------------------------------------------
  /** Tap 抽卡： whoosh + sparkle run + tension riser under the spin. */
  drawStart(): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.02;
    const m = this.master;
    // Whoosh up.
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(350, t);
    f.frequency.exponentialRampToValueAtTime(4200, t + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.02, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.38);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    src.connect(f);
    f.connect(g);
    g.connect(m);
    src.start(t);
    src.stop(t + 0.6);
    // Sparkle arpeggio chasing the ring.
    [74, 78, 81, 86, 90, 93].forEach((n, i) =>
      this.tone(n, t + 0.05 + i * 0.07, 0.3, "sine", 0.12, m));
    // Riser: detuned saws + noise climbing until the cue cuts it.
    this.cutRiser(0.03);
    const riserGain = ctx.createGain();
    riserGain.gain.setValueAtTime(0, t + 0.25);
    riserGain.gain.linearRampToValueAtTime(0.07, t + 1.7);
    riserGain.connect(m);
    this.riserGain = riserGain;
    for (const detune of [-6, 5]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.detune.value = detune;
      osc.frequency.setValueAtTime(freq(50), t + 0.25);
      osc.frequency.exponentialRampToValueAtTime(freq(74), t + 1.75);
      const lf = ctx.createBiquadFilter();
      lf.type = "lowpass";
      lf.frequency.setValueAtTime(600, t + 0.25);
      lf.frequency.exponentialRampToValueAtTime(3600, t + 1.75);
      osc.connect(lf);
      lf.connect(riserGain);
      osc.start(t + 0.25);
      osc.stop(t + 1.85);
    }
    const nsrc = ctx.createBufferSource();
    nsrc.buffer = this.noiseBuf;
    nsrc.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.Q.value = 0.8;
    nf.frequency.setValueAtTime(500, t + 0.25);
    nf.frequency.exponentialRampToValueAtTime(5200, t + 1.75);
    nsrc.connect(nf);
    nf.connect(riserGain);
    nsrc.start(t + 0.25);
    nsrc.stop(t + 1.85);
  }

  private cutRiser(fadeSec = 0.12): void {
    if (!this.ctx || !this.riserGain) return;
    const t = this.ctx.currentTime;
    const g = this.riserGain;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + fadeSec);
    window.setTimeout(() => g.disconnect(), fadeSec * 1000 + 60);
    this.riserGain = null;
  }

  /** Skipping the animation: kill the riser, reveal sting follows. */
  skip(): void {
    this.cutRiser(0.06);
  }

  /** Rarity cue the moment the ring converges. */
  cue(tier: CardDrawTier): void {
    if (!this.ctx || !this.master) return;
    this.cutRiser(0.08);
    const t = this.ctx.currentTime + 0.02;
    const m = this.master;
    if (tier === "normal") {
      // Soft blue chime.
      this.tone(83, t, 0.45, "sine", 0.14, m);
      this.tone(90, t + 0.1, 0.5, "sine", 0.11, m);
      this.noise(t, 0.3, 0.06, "bandpass", 2400, m);
    } else if (tier === "rare") {
      // Gold shimmer + warm chord (SSR).
      this.shimmer(t, [86, 90, 93, 98]);
      for (const n of [62, 66, 69, 74]) this.tone(n, t, 0.9, "triangle", 0.13, m);
      this.cheer(t + 0.1, 0.7, 0.09);
    } else if (tier === "ultra") {
      // Light-pillar boom + major swell (UR).
      this.boom(t, 0.5);
      this.shimmer(t + 0.05, [86, 90, 93, 98, 102]);
      for (const n of [50, 62, 66, 69, 74]) this.tone(n, t + 0.03, 1.2, "triangle", 0.14, m);
      this.pops(t + 0.15, 8);
      this.cheer(t, 1.1, 0.15);
    } else {
      // Rainbow pillar: bigger boom, two-octave run, full cheer (LR).
      this.boom(t, 0.62);
      [62, 66, 69, 74, 78, 81, 86, 90, 93, 98].forEach((n, i) =>
        this.tone(n, t + 0.04 + i * 0.06, 0.55, "sine", 0.14, m));
      for (const n of [50, 57, 62, 66, 69, 74]) this.tone(n, t + 0.05, 1.5, "triangle", 0.13, m);
      this.pops(t + 0.2, 14);
      this.cheer(t, 1.6, 0.19);
    }
  }

  /** Card flip + fanfare, scaled by rarity; NEW gets a stamp ding. */
  reveal(tier: CardDrawTier, isNew: boolean): void {
    if (!this.ctx || !this.master) return;
    this.cutRiser(0.06);
    const t = this.ctx.currentTime + 0.02;
    const m = this.master;
    // Flip whoosh.
    this.noise(t, 0.22, 0.1, "bandpass", 1600, m);
    // Duck the BGM under the fanfare, then ease back.
    if (this.bgmGain) {
      const target = this.intensity === 1 ? BGM_ORBIT : BGM_IDLE;
      this.bgmGain.gain.setTargetAtTime(target * 0.45, t, 0.08);
      this.bgmGain.gain.setTargetAtTime(target, t + (tier === "legend" ? 1.6 : 1.1), 0.35);
    }
    const fanfare = (notes: number[], step: number, vol: number) =>
      notes.forEach((n, i) => {
        this.tone(n, t + 0.12 + i * step, 0.55, "triangle", vol, m);
        this.tone(n + 12, t + 0.12 + i * step, 0.4, "sine", vol * 0.35, m);
      });
    if (tier === "normal") {
      fanfare([74, 78, 81], 0.11, 0.16);
    } else if (tier === "rare") {
      fanfare([74, 78, 81, 86], 0.12, 0.18);
      this.shimmer(t + 0.55, [93, 98]);
    } else if (tier === "ultra") {
      fanfare([74, 78, 81, 86, 81, 86], 0.13, 0.19);
      for (const n of [62, 66, 69]) this.tone(n, t + 0.12, 1.1, "square", 0.05, m, 2000);
      this.tone(98, t + 0.95, 0.2, "sine", 0.15, m);
      this.tone(105, t + 1.08, 0.4, "sine", 0.15, m);
      this.cheer(t + 0.15, 1.2, 0.13);
    } else {
      fanfare([74, 78, 81, 86, 90, 86, 90, 93], 0.14, 0.2);
      for (const n of [50, 62, 66, 69, 74]) this.tone(n, t + 0.12, 1.6, "square", 0.05, m, 2200);
      this.shimmer(t + 1.15, [98, 102, 105, 110]);
      this.pops(t + 0.3, 10);
      this.cheer(t + 0.15, 1.8, 0.17);
    }
    if (isNew) {
      // NEW! stamp ding.
      this.tone(104, t + 0.38, 0.5, "sine", 0.17, m);
      this.tone(111, t + 0.38, 0.35, "sine", 0.07, m);
    }
  }

  /** Draw request failed: soft descending blip, back to idle. */
  drawFailed(): void {
    if (!this.ctx || !this.master) return;
    this.cutRiser(0.08);
    const t = this.ctx.currentTime + 0.02;
    [69, 65, 62].forEach((n, i) => this.tone(n, t + i * 0.13, 0.3, "triangle", 0.14, this.master));
  }
}
