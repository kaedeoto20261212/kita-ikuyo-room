// 休閒背景音樂 for 老虎機 / 刮刮樂 / 日麻館 / 消消樂 (2026-12-17, 玩家
// request「都加入你自己做的休閒用輕鬆背景音樂」, then same night
// 「老虎機，刮刮樂，日麻館，全都用刮刮樂的音樂好了」): one
// original loop composed for the room and synthesized live with
// WebAudio — no audio files, no copyrighted music (same approach
// as battleAudio.ts / cardAudio.ts). All four dialogs share the
// scratch-card track: a playful music-box loop in F major (bell
// melody, pizzicato bass, soft pads, shaker), 96 BPM, 8 bars,
// low volume so it sits under sound effects and Kita's voice.
// (The slot lounge and mahjong 和風 tracks from the first version
// were removed the same night at 玩家's request.)
// Playback follows the room's master 語音 switch (localStorage
// "kita-voice", default on; unified 2026-12-13 — no per-dialog
// toggles). App.tsx starts the loop from the button tap that opens
// any of the four dialogs (a user gesture, so the AudioContext
// may start) and stops it on close; 練團室 / 對戰 / 抽卡 entry
// stops it too. 賽馬場 has its own dedicated light loop since
// 2026-12-20 (horseBgm.ts, dynamically imported on entry and
// fully released on exit); App.tsx keeps the two loops mutually
// exclusive so they never overlap. There is a single persistent session: stopping
// fades out and pauses the scheduler keeping the loop position,
// so switching between the four dialogs (close one, open
// another) resumes the same track mid-loop with a gentle fade —
// never two copies overlapping, never restarting from the top.
// The scheduler also re-checks the master switch so turning sound
// off anywhere silences the loop, and the context suspends while
// the page is hidden.

const STORAGE_KEY = "kita-voice"; // master 語音 switch (2026-12-13 unified)

function soundEnabled(): boolean {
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

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// One melody note: step within the loop (16 steps per bar), MIDI
// pitch, length in steps, optional volume multiplier.
interface Note {
  step: number;
  midi: number;
  len: number;
  vol: number;
}
// The melody is written bar by bar as [stepInBar, midi, lenSteps,
// vol?] tuples and flattened to absolute loop steps.
function line(bars: [number, number, number, number?][][]): Note[] {
  const notes: Note[] = [];
  bars.forEach((bar, b) => {
    for (const [s, midi, len, vol] of bar) {
      notes.push({ step: b * 16 + s, midi, len, vol: vol ?? 1 });
    }
  });
  return notes;
}

// 刮刮樂 music-box track, shared by 老虎機 / 刮刮樂 / 日麻館 / 消消樂:
// F – Dm – Bb – C, twice; dotted, bouncy bell line.
const BPM = 96;
const MASTER_VOL = 0.15;
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 41, tones: [57, 60, 65] }, // F
  { root: 38, tones: [57, 62, 65] }, // Dm
  { root: 46, tones: [58, 62, 65] }, // Bb
  { root: 48, tones: [55, 60, 64] }, // C
  { root: 41, tones: [57, 60, 65] },
  { root: 38, tones: [57, 62, 65] },
  { root: 46, tones: [58, 62, 65] },
  { root: 48, tones: [55, 60, 64] },
];
const MELODY = line([
  [[0, 81, 3], [3, 84, 1], [4, 81, 2], [6, 79, 2], [8, 77, 4], [12, 76, 2], [14, 77, 2]],
  [[0, 74, 3], [3, 77, 1], [4, 81, 4], [8, 79, 2], [10, 77, 2], [12, 76, 4]],
  [[0, 74, 2], [2, 77, 2], [4, 82, 4], [8, 81, 2], [10, 79, 2], [12, 77, 4]],
  [[0, 76, 2], [2, 79, 2], [4, 84, 2], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
  [[0, 77, 2], [2, 81, 2], [4, 84, 4], [8, 81, 2], [10, 77, 2], [12, 79, 2], [14, 81, 2]],
  [[0, 81, 4], [4, 79, 2], [6, 77, 2], [8, 76, 2], [10, 74, 2], [12, 77, 4]],
  [[0, 70, 2], [2, 74, 2], [4, 77, 2], [6, 81, 2], [8, 82, 4], [12, 81, 2], [14, 79, 2]],
  [[0, 79, 2], [2, 76, 2], [4, 74, 2], [6, 76, 2], [8, 77, 8]],
]);

// Melody notes indexed by loop step, built once.
const melodyByStep = new Map<number, Note[]>();
for (const note of MELODY) {
  const list = melodyByStep.get(note.step);
  if (list) list.push(note);
  else melodyByStep.set(note.step, [note]);
}

let noiseBuf: AudioBuffer | null = null;
function getNoiseBuf(ctx: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

class LeisureSession {
  private ctx: AudioContext;
  private stepDur = 60 / BPM / 4; // 16th note
  private loopSteps = CHORDS.length * 16;
  private master: GainNode;
  private bus: GainNode;
  private timer: number | null = null;
  private nextStepAt = 0;
  private step = 0;
  playing = false;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    // master (fade in/out) <- bus (dry) + feedback-delay send (wet,
    // darkened repeats for a little room feel).
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.31;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.24;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2400;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    this.bus.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.master);
  }

  // Start, or resume after a pause at the kept loop position. A
  // quick dialog switch lands here while the fade-out is still
  // running and notes are still scheduled ahead: cancelling the
  // fade and keeping nextStepAt continues the same performance
  // seamlessly instead of layering a second copy.
  start(): void {
    if (this.playing) return;
    this.playing = true;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(MASTER_VOL, t + 0.8);
    if (this.nextStepAt < t + 0.06) this.nextStepAt = t + 0.06;
    this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  // Fade out and pause, keeping the loop position for the next
  // start(). The graph stays connected for reuse; already
  // scheduled notes ring through the fade.
  stop(fadeSec: number): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer != null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(0, t + fadeSec);
  }

  private schedule(): void {
    if (!this.playing) return;
    if (!soundEnabled()) {
      stopLeisureBgm();
      return;
    }
    while (this.nextStepAt < this.ctx.currentTime + 0.28) {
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

    // Music-box melody: sine fundamental + quiet octave harmonic.
    for (const note of melodyByStep.get(step) ?? []) {
      const dur = Math.max(note.len * sd * 2.4, 0.55);
      this.tone(note.midi, at, dur, 0.42 * note.vol);
      this.tone(note.midi + 12, at, dur * 0.45, 0.14 * note.vol);
    }

    // Pizzicato bass. Very low roots get a quiet octave-up shadow
    // so the line still reads on phone speakers.
    const bass = (midi: number, dur: number, vol: number) => {
      this.tone(midi, at, dur, vol, "triangle");
      if (midi < 45) this.tone(midi + 12, at, dur, vol * 0.35);
    };
    if (s === 0 || s === 8) bass(chord.root, sd * 2.4, 0.5);
    if (s === 12) bass(chord.root + 7, sd * 2.2, 0.4);

    // Soft pad chords, one swell per bar.
    if (s === 0) {
      for (const tone of chord.tones) {
        this.pad(tone, at, sd * 16.5, 0.1);
      }
    }

    // Shaker, kept well under everything else.
    if (s % 2 === 0) this.noise(at, 0.04, s % 4 === 0 ? 0.034 : 0.02);
    else this.noise(at, 0.03, 0.011);
  }

  // ---- voices --------------------------------------------------------
  private tone(
    midi: number, at: number, dur: number, vol: number,
    type: OscillatorType = "sine",
  ): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private pad(midi: number, at: number, dur: number, vol: number): void {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + dur * 0.3);
    g.gain.setValueAtTime(vol, at + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, at + dur);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private noise(at: number, dur: number, vol: number): void {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuf(ctx);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 9000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.bus);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }
}

let session: LeisureSession | null = null;
let visibilityHooked = false;

function hookVisibility(): void {
  if (visibilityHooked || typeof document === "undefined") return;
  visibilityHooked = true;
  document.addEventListener("visibilitychange", () => {
    if (!sharedCtx || !session || !session.playing) return;
    if (document.hidden) void sharedCtx.suspend();
    else void sharedCtx.resume();
  });
}

/**
 * Start (or resume) the shared 老虎機 / 刮刮樂 / 日麻館 / 消消樂 loop.
 * Call from the tap that opens the dialog so the AudioContext
 * starts inside a user gesture. No-op when the master 語音 switch
 * is off or the loop already plays; after a stop it resumes at
 * the kept loop position rather than from the top.
 */
export function startLeisureBgm(): void {
  if (!soundEnabled()) {
    stopLeisureBgm();
    return;
  }
  const ctx = audioCtx(); // also resumes if the page was backgrounded
  if (!ctx) return;
  hookVisibility();
  if (!session) session = new LeisureSession(ctx);
  session.start();
}

/** Fade the loop out and pause it (dialog close, master switch
 * off, entering 練團室 / 對戰 / 抽卡）. Safe to call when nothing
 * plays. */
export function stopLeisureBgm(fadeSec = 0.4): void {
  session?.stop(fadeSec);
}
