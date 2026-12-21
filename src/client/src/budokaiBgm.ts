// 武鬥大會專屬戰鬥背景音樂 (2026-12-21, 玩家 request「武鬥大會
// 模式也弄個刺激快節奏的戰鬥用背景音樂」): an original fast
// battle loop composed for the 異界夢境・武鬥大會 and synthesized
// live with WebAudio — no audio files, no copyrighted melody
// (same approach as horseBgm.ts / leisureBgm.ts / battleAudio.ts).
// Deliberately much more driving than the 賽馬場 music-box loop
// (126 BPM) and the shared leisure loop (96 BPM): 156 BPM in
// D minor, Dm–Dm–B♭–C–Dm–Dm–Gm–A, four-on-the-floor kick with
// syncopated extra hits, backbeat snare, eighth-note hats with
// open offbeats, a galloping eighth-note bass line, power-chord
// stabs and a sixteenth-note saw arpeggio lead. Volume stays
// moderate under a gentle compressor so it pumps without
// covering the battle operation feel; the 2x battle speed never
// touches this loop's tempo or pitch.
//
// Loading/lifetime (same 定案 as horseBgm.ts): this module is
// only ever reached through a dynamic import() from App.tsx —
// preloaded on the 異界夢境 button's pointerdown, started when
// the 武鬥大會 view (契約/培養/裝備屋/技能屋/戰鬥 tabs) is
// entered, so the AudioContext resumes inside the user's tap.
// It never executes on room entry. Stopping (back to the 異界夢境
// branch page, dialog close, master switch off, or starting any
// other BGM page's loop) fades out, clears the scheduler timer,
// disconnects every graph node and closes the AudioContext, so
// nothing is left running behind the rhythm game and repeated
// entries never stack two loops. The next entry builds a fresh
// session and starts the tune from the top.
//
// Playback follows the room's master 語音 switch (localStorage
// "kita-voice", default on; unified 2026-12-13 — no per-dialog
// toggle, 玩家 2026-12-21 reconfirmed no extra switch here):
// starting while it is off is a no-op, and the scheduler
// re-checks it every tick so turning sound off anywhere
// silences the loop immediately; App.tsx restarts it if the
// switch comes back on while still inside the 武鬥大會. The
// context suspends while the page is hidden. App.tsx keeps this
// loop, the 賽馬場 loop and the shared leisure loop mutually
// exclusive — starting one stops the others.

const STORAGE_KEY = "kita-voice"; // master 語音 switch (2026-12-13 unified)

function soundEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// 武鬥大會 track: Dm – Dm – B♭ – C – Dm – Dm – Gm – A (i–i–VI–VII–
// i–i–iv–V), roots low for the driving bass, tones for the
// power-chord stabs and the arpeggio lead.
const BPM = 156;
const MASTER_VOL = 0.2;
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 46, tones: [50, 53, 58] }, // B♭
  { root: 48, tones: [48, 52, 55] }, // C
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 38, tones: [50, 53, 57] }, // Dm
  { root: 43, tones: [50, 55, 58] }, // Gm
  { root: 45, tones: [49, 52, 57] }, // A
];
// Arpeggio contour over the chord tones (indices into tones,
// +12 applied in playStep): up-up-down churn that keeps the
// sixteenths moving without a singable copyrighted-style hook.
const ARP_PATTERN = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 2, 1, 0, 1];
// Bass eighth-note line as semitone offsets from the root:
// root chug with octave pops and a fifth push into the bar end.
const BASS_LINE = [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 7, 0, 12, 10];

class BudokaiSession {
  private ctx: AudioContext;
  private stepDur = 60 / BPM / 4; // 16th note
  private loopSteps = CHORDS.length * 16;
  private master: GainNode;
  private bus: GainNode;
  private graph: AudioNode[] = [];
  private noiseBuf: AudioBuffer | null = null;
  private timer: number | null = null;
  private disposeTimer: number | null = null;
  private nextStepAt = 0;
  private step = 0;
  private disposed = false;
  playing = false;

  private onVisibility = (): void => {
    if (this.disposed || !this.playing) return;
    if (document.hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  };

  constructor(ctx: AudioContext, private onDisposed: () => void) {
    this.ctx = ctx;
    // master (fade in/out) -> gentle compressor -> destination;
    // bus feeds the master. The compressor glues kick+bass+arp
    // peaks so the loop can feel loud without clipping or
    // turning harsh. Every node is tracked so dispose() can
    // disconnect the whole graph.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    comp.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp);
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    this.graph = [this.master, this.bus, comp];
  }

  start(): void {
    if (this.playing || this.disposed) return;
    this.playing = true;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(MASTER_VOL, t + 0.35);
    this.nextStepAt = t + 0.06;
    document.addEventListener("visibilitychange", this.onVisibility);
    this.timer = window.setInterval(() => this.schedule(), 80);
    this.schedule();
  }

  // Fade out, then release everything: scheduler timer, graph
  // nodes and the AudioContext itself. Nothing stays resident
  // after leaving the 武鬥大會.
  stop(fadeSec: number): void {
    if (this.disposed) return;
    if (!this.playing) {
      this.disposeNow();
      return;
    }
    this.playing = false;
    if (this.timer != null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    document.removeEventListener("visibilitychange", this.onVisibility);
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(0, t + fadeSec);
    this.disposeTimer = window.setTimeout(
      () => this.disposeNow(),
      fadeSec * 1000 + 80,
    );
  }

  // Immediate teardown (quick re-entry while the previous session
  // is still fading, or a stop before anything played): cut the
  // graph now so two copies never overlap.
  disposeNow(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.playing = false;
    if (this.timer != null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.disposeTimer != null) {
      window.clearTimeout(this.disposeTimer);
      this.disposeTimer = null;
    }
    document.removeEventListener("visibilitychange", this.onVisibility);
    for (const node of this.graph) {
      try {
        node.disconnect();
      } catch {
        // Already disconnected; teardown continues regardless.
      }
    }
    this.graph = [];
    this.noiseBuf = null;
    void this.ctx.close().catch(() => undefined);
    this.onDisposed();
  }

  private schedule(): void {
    if (!this.playing || this.disposed) return;
    if (!soundEnabled()) {
      stopBudokaiBgm();
      return;
    }
    while (this.nextStepAt < this.ctx.currentTime + 0.26) {
      this.playStep(this.step, this.nextStepAt);
      this.nextStepAt += this.stepDur;
      this.step = (this.step + 1) % this.loopSteps;
    }
  }

  private playStep(step: number, at: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = CHORDS[bar] ?? CHORDS[0]!;
    const sd = this.stepDur;
    const lastBar = bar === CHORDS.length - 1;

    // Drums: four-on-the-floor kick with a syncopated push late
    // in the bar, backbeat snare, eighth-note hats with open
    // offbeats; the final bar adds a short snare fill into the
    // loop restart so the seam drives forward instead of
    // sagging.
    if (s % 4 === 0) this.kick(at, 0.95);
    if (s === 14) this.kick(at, 0.7);
    if (lastBar && s === 7) this.kick(at, 0.7);
    if (s === 4 || s === 12) this.snare(at, 0.34);
    if (lastBar && (s === 14 || s === 15)) this.snare(at, s === 15 ? 0.3 : 0.2);
    if (s % 2 === 0) this.hat(at, s % 4 === 2, s % 4 === 2 ? 0.11 : 0.07);
    if (bar >= 4 && s % 2 === 1) this.hat(at, false, 0.035);

    // Driving bass: sixteenth-note chug on the root pattern
    // (saw through a lowpass for grit + triangle sub so the
    // line still reads on phone speakers), accents on the beat.
    const bassOffset = BASS_LINE[s] ?? 0;
    const accent = s % 4 === 0 ? 1 : s % 2 === 0 ? 0.85 : 0.62;
    this.tone(chord.root + bassOffset, at, sd * 1.7, 0.34 * accent, "sawtooth", 750);
    this.tone(chord.root + bassOffset + 12, at, sd * 1.7, 0.3 * accent, "triangle");

    // Power-chord stabs: bar start plus a syncopated hit, square
    // waves kept dark so they punch without fizzing.
    if (s === 0 || s === 10) {
      for (const tone of chord.tones) {
        this.tone(tone, at, sd * (s === 0 ? 5 : 3), 0.075, "square", 1700);
      }
    }

    // Lead arpeggio: sixteenth-note saw churn over the chord
    // tones an octave up, detuned pair for width, lowpassed so
    // it stays exciting rather than piercing. The first two
    // bars run it sparser (eighth notes) so the loop breathes
    // before the full churn kicks in.
    if (bar >= 2 || s % 2 === 0) {
      const idx = ARP_PATTERN[s] ?? 0;
      const note = (chord.tones[idx] ?? chord.tones[0]!) + 12;
      const vol = s % 4 === 0 ? 0.13 : 0.1;
      this.tone(note, at, sd * 2.1, vol, "sawtooth", 3000);
      this.tone(note, at, sd * 2.1, vol * 0.55, "sawtooth", 3000, 7);
    }
    // Octave sparkle on each bar start.
    if (s === 0) {
      const top = (chord.tones[2] ?? chord.tones[0]!) + 24;
      this.tone(top, at, sd * 6, 0.05, "sine");
    }
  }

  // ---- voices --------------------------------------------------------
  private tone(
    midi: number, at: number, dur: number, vol: number,
    type: OscillatorType = "sine", cutoff?: number, detuneCents = 0,
  ): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq(midi);
    if (detuneCents) osc.detune.value = detuneCents;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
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
    g.connect(this.bus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private noise(
    at: number, dur: number, vol: number,
    filterType: BiquadFilterType, cutoff: number,
  ): void {
    const ctx = this.ctx;
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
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
    g.connect(this.bus);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  private kick(at: number, vol: number): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(44, at + 0.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(at);
    osc.stop(at + 0.19);
  }

  private snare(at: number, vol: number): void {
    this.noise(at, 0.12, vol, "bandpass", 1900);
    // Short body tone under the noise so the backbeat has chest.
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(196, at);
    osc.frequency.exponentialRampToValueAtTime(150, at + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.5, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.08);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(at);
    osc.stop(at + 0.12);
  }

  private hat(at: number, open: boolean, vol: number): void {
    this.noise(at, open ? 0.09 : 0.04, vol, "highpass", 8000);
  }
}

let session: BudokaiSession | null = null;

/**
 * Start the 武鬥大會 battle loop from the top. App.tsx calls this
 * from the dynamic import that entering the 武鬥大會 view kicks
 * off (the module was preloaded on the 異界夢境 button's
 * pointerdown), so the AudioContext starts inside the user's
 * tap. No-op when the master 語音 switch is off or the loop
 * already plays; a previous session still fading out is torn
 * down first so two copies never overlap.
 */
export function startBudokaiBgm(): void {
  if (!soundEnabled()) {
    stopBudokaiBgm();
    return;
  }
  if (session?.playing) return;
  session?.disposeNow();
  session = null;
  try {
    const AC = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const created = new BudokaiSession(ctx, () => {
      if (session === created) session = null;
    });
    session = created;
    created.start();
  } catch {
    session = null;
  }
}

/** Fade the loop out and release its timer, graph nodes and
 * AudioContext (leaving the 武鬥大會 view, dialog close, master
 * switch off, starting another BGM page's loop). Safe to call
 * when nothing plays. */
export function stopBudokaiBgm(fadeSec = 0.3): void {
  session?.stop(fadeSec);
}
