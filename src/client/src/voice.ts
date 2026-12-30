// Kita's Japanese voice, restored 2026-12-13 with the local
// japanese-tts / irodori-cpu model (irodori-tts-v5-mf) and the frozen
// cute voice the user approved from the sample clip. Clips are
// pre-generated MP3s in client/src/assets/voice/<key>.mp3 (see
// voiceClips.ts); the Traditional Chinese dialogue on screen is the
// subtitle. Main interaction lines (greeting, feeding/cooking,
// guitar practice, rest, chat, bandmate-visit replies, battle
// win/lose, sign-in, the four-person concert special) are recorded
// exactly. The 1,921 event lines are too many to record one by one,
// so event cards play a representative clip for their category and
// event-choice replies play a representative happy reaction; outfit /
// shop / card-draw / tarot use one representative line each. No pitch-up
// or speed-up: the clips are the model's natural output.
//
// Playback only ever starts from a user gesture (a button tap, the
// play button on the speech bubble / event card, or toggling voice
// on), never from timers or room entry, so browsers' autoplay rules
// are respected and she never starts talking unprompted.

import { VOICE_CLIPS } from "./voiceClips";

const STORAGE_KEY = "kita-voice";

export function initialVoiceEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function persistVoiceEnabled(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Storage unavailable; the toggle still applies this session.
  }
}

function hashOf(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  return h;
}

// Map a dialogue line key to the clip that should speak for it, or
// null when the line has no voice (e.g. casino result lines, group
// chat). `category` is the pending event's category, used for the
// representative event-card clip.
export function resolveVoiceKey(
  key: string | null | undefined,
  category?: string | null,
): string | null {
  if (!key) return null;
  if (VOICE_CLIPS[key]) return key;
  // Legacy un-indexed keys from older saves.
  if (key === "chat_aff") return "chat_aff_1";
  if (key === "battle_win") return "battle_win_1";
  if (key === "battle_lose") return "battle_lose_1";
  if (key.startsWith("outfit_")) return "outfit_generic";
  if (key.startsWith("shop_")) return "shop_generic";
  if (key.startsWith("live_")) return "live_generic";
  // Card draws (2026-12-13): UR/LR pulls get the concert cheer,
  // other draws a representative happy reaction.
  if (key === "card_draw_rare") return "ev_concert";
  if (key.startsWith("card_")) return `reply_generic_${(hashOf(key) % 3) + 1}`;
  // Event-choice replies (ev_<id>_a/_b, fest_<id>_a/_b): a
  // representative happy reaction, stable per event.
  if (/^(ev|fest)_.+_[ab]$/.test(key)) {
    return `reply_generic_${(hashOf(key) % 3) + 1}`;
  }
  // Event-card dialogue: representative clip for its category.
  if (key.startsWith("ev_") || key.startsWith("fest_")) {
    // Adventure categories (2026-12-14) reuse representative clips:
    // 登山/海邊/百貨 travel with the world clip, 夜店駐唱/聯合演出
    // perform with the concert clip.
    const mapped =
      category === "mount" || category === "beach" || category === "mall" || category === "baiyue" ||
        category === "craft" || category === "pet" || category === "trad" || category === "sci" ||
        category === "garden" || category === "board" || category === "astro" || category === "farm"
        ? "world"
        : category === "club" || category === "joint"
          ? "concert"
          : category;
    const cat = mapped && VOICE_CLIPS[`cat_${mapped}`] ? mapped : "story";
    return `cat_${cat}`;
  }
  return null;
}

export function hasVoiceClip(
  key: string | null | undefined,
  category?: string | null,
): boolean {
  return resolveVoiceKey(key, category) != null;
}

let current: HTMLAudioElement | null = null;
let currentKey: string | null = null;

export function stopVoice(): void {
  if (current) {
    current.pause();
    current.removeAttribute("src");
    current.load();
    current = null;
    currentKey = null;
  }
}

export function playingVoiceKey(): string | null {
  return currentKey;
}

// Play the clip for a line key. Returns the resolved clip key, or
// null when there is nothing to play. `onEnded` fires when playback
// finishes or fails, so the UI can clear its "playing" state.
export function playVoice(
  key: string | null | undefined,
  opts?: { category?: string | null; onEnded?: () => void },
): string | null {
  const resolved = resolveVoiceKey(key, opts?.category);
  if (!resolved) return null;
  const src = VOICE_CLIPS[resolved];
  if (!src) return null;
  stopVoice();
  const audio = new Audio(src);
  audio.preload = "auto";
  current = audio;
  currentKey = resolved;
  const done = () => {
    if (current === audio) {
      current = null;
      currentKey = null;
    }
    opts?.onEnded?.();
  };
  audio.addEventListener("ended", done, { once: true });
  audio.addEventListener("error", done, { once: true });
  void audio.play().catch(done);
  return resolved;
}
