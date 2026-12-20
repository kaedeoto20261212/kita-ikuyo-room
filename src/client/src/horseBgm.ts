// 賽馬場專屬輕快背景音樂 (2026-12-20, 玩家 request「賽馬場增加
// 輕快的背景音樂」): an original music-box loop composed for the
// 賽馬場 and synthesized live with WebAudio — no audio files, no
// copyrighted music (same approach as leisureBgm.ts /
// battleAudio.ts / cardAudio.ts). Same music-box family as the
// shared 老虎機/刮刮樂/日麻館/消消樂 track but a different tune:
// G major, 126 BPM (vs the shared track's F major 96 BPM),
// G–Em–C–D–G–Em–Am–D, with a bouncy gallop-ish bass (root on
// the beat, fifth snapped in late) and a hopping eighth-note
// bell melody, low volume so it pads under the race.
//
// Loading/lifetime (玩家定案）: this module is only ever reached
// through a dynamic import() from App.tsx when the 賽馬場 button
// is tapped (pointerdown preloads it like the dialog itself, so
// the tap still starts audio inside the user gesture) — it never
// executes on room entry and never sits resident in the
// background. Stopping (dialog close, master switch off,
// entering 練團室/對戰/抽卡， or starting the shared leisure loop)
// fades out, clears the scheduler timer, disconnects every graph
// node and closes the AudioContext, so nothing is left running
// to touch the rhythm game's frame budget. The next entry builds
// a fresh session and starts the tune from the top.
//
// Playback follows the room's master 語音 switch (localStorage
// "kita-voice", default on; unified 2026-12-13 — no per-dialog
// toggles): starting while it is off is a no-op, and the
// scheduler re-checks it every tick so turning sound off
// anywhere silences the loop. The context suspends while the
// page is hidden. App.tsx keeps this loop and the shared leisure
// loop mutually exclusive — starting one stops the other, so
// they never overlap.

const STORAGE_KEY = "kita-voice"; // master 語音 switch (2026-12-13 unified)

function soundEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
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

// 賽馬場 track: G – Em – C – D – G – Em – Am – D, hopping
// eighth-note bell line with the odd syncopated pickup.
const BPM = 126;
const MASTER_VOL = 0.13;
const CHORDS: { root: number; tones: number[] }[] = [
  { root: 43, tones: [59, 62, 67] }, // G
  { root: 40, tones: [59, 64, 67] }, // Em
  { root: 48, tones: [60, 64, 67] }, // C
  { root: 50, tones: [62, 66, 69] }, // D
  { root: 43, tones: [59, 62, 67] },
  { root: 40, tones: [59, 64, 67] },
  { root: 45, tones: [57, 60, 64] }, // Am
  { root: 50, tones: [62, 66, 69] },
];
const MELODY = line([
  [[0, 79, 2], [2, 83, 2], [4, 81, 2], [6, 79, 2], [8, 76, 2], [10, 79, 1], [11, 81, 1, 0.8], [12, 74, 2], [14, 76, 2]],
  [[0, 76, 2], [2, 79, 2], [4, 83, 4], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
  [[0, 79, 2], [2, 84, 2], [4, 83, 2], [6, 79, 2], [8, 76, 2], [10, 74, 2], [12, 72, 2], [14, 74, 2]],
  [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 78, 2], [8, 74, 4], [12, 71, 2], [14, 74, 2]],
  [[0, 83, 2], [2, 79, 1], [3, 81, 1, 0.8], [4, 83, 2], [6, 86, 2], [8, 83, 2], [10, 81, 2], [12, 79, 2], [14, 76, 2]],
  [[0, 76, 2], [2, 79, 2], [4, 81, 2], [6, 79, 2], [8, 76, 2], [10, 74, 2], [12, 71, 2], [14, 74, 2]],
  [[0, 72, 2], [2, 76, 2], [4, 81, 2], [6, 76, 2], [8, 72, 2], [10, 76, 2], [12, 69, 2], [14, 72, 2]],
  [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 83, 2], [8, 81, 2], [10, 78, 2], [12, 74, 4]],
]);

// Melody notes indexed by loop step, built once when this module
// is first dynamically imported (i.e. on entering the 賽馬場）.
const melodyByStep = new Map<number, Note[]>();
for (const note of MELODY) {
  const list = melodyByStep.get(note.step);
  if (list) list.push(note);
  else melodyByStep.set(note.step, [note]);
}

class HorseSession {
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
    // master (fade in/out) <- bus (dry) + feedback-delay send (wet,
    // darkened repeats for a little room feel). Every node is
    // tracked so dispose() can disconnect the whole graph.
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.24; // one eighth note at 126 BPM
    const feedback = ctx.createGain();
    feedback.gain.value = 0.18;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2600;
    const wet = ctx.createGain();
    wet.gain.value = 0.15;
    this.bus.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.master);
    this.graph = [this.master, this.bus, delay, feedback, damp, wet];
  }

  start(): void {
    if (this.playing || this.disposed) return;
    this.playing = true;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(MASTER_VOL, t + 0.6);
    this.nextStepAt = t + 0.06;
    document.addEventListener("visibilitychange", this.onVisibility);
    this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
  }

  // Fade out, then release everything: scheduler timer, graph
  // nodes and the AudioContext itself. Nothing stays resident
  // after leaving the 賽馬場.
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
      stopHorseBgm();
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

    // Music-box melody: sine fundamental + quiet octave harmonic,
    // shorter ring than the shared track so the hop stays crisp.
    for (const note of melodyByStep.get(step) ?? []) {
      const dur = Math.max(note.len * sd * 2.2, 0.45);
      this.tone(note.midi, at, dur, 0.4 * note.vol);
      this.tone(note.midi + 12, at, dur * 0.45, 0.13 * note.vol);
    }

    // Gallop bass: root on the beat, fifth snapped in late in
    // each half bar. Very low roots get a quiet octave-up shadow
    // so the line still reads on phone speakers.
    const bass = (midi: number, dur: number, vol: number) => {
      this.tone(midi, at, dur, vol, "triangle");
      if (midi < 45) this.tone(midi + 12, at, dur, vol * 0.35);
    };
    if (s === 0 || s === 8) bass(chord.root, sd * 2.6, 0.5);
    if (s === 6 || s === 14) bass(chord.root + 7, sd * 1.8, 0.38);

    // Pizzicato chord stabs on the off beats （跳躍律動）.
    if (s === 4 || s === 12) {
      for (const tone of chord.tones) {
        this.tone(tone, at, sd * 1.6, 0.09, "triangle");
      }
    }

    // Soft pad chords, one swell per bar.
    if (s === 0) {
      for (const tone of chord.tones) {
        this.pad(tone, at, sd * 16.5, 0.07);
      }
    }

    // Shaker on the eighth notes, accenting the off beat, kept
    // well under everything else.
    if (s % 2 === 0) this.noise(at, 0.04, s % 4 === 2 ? 0.03 : 0.018);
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
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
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

let session: HorseSession | null = null;

/**
 * Start the 賽馬場 loop from the top. App.tsx calls this from the
 * dynamic import that the 賽馬場 button tap kicks off, so the
 * AudioContext starts inside the user gesture. No-op when the
 * master 語音 switch is off or the loop already plays; a previous
 * session still fading out is torn down first so two copies
 * never overlap.
 */
export function startHorseBgm(): void {
  if (!soundEnabled()) {
    stopHorseBgm();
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
    const created = new HorseSession(ctx, () => {
      if (session === created) session = null;
    });
    session = created;
    created.start();
  } catch {
    session = null;
  }
}

/** Fade the loop out and release its timer, graph nodes and
 * AudioContext (dialog close, master switch off, entering
 * 練團室 / 對戰 / 抽卡， starting the shared leisure loop). Safe to
 * call when nothing plays. */
export function stopHorseBgm(fadeSec = 0.35): void {
  session?.stop(fadeSec);
}
