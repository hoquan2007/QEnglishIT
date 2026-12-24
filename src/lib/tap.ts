// Shared by the tap-to-hear listener and scripts/audio/lesson-lines.mts, so keep this file free of browser code.

/** Kokoro voice that reads tapped words and example sentences. */
export const TAP_VOICE = "af_heart";

/** Voice for one line of a dialogue: M speakers are male, everyone else is female. */
export const lineVoice = (speaker: string) => (/^M/i.test(speaker) ? (speaker === "M2" ? "bm_george" : "am_michael") : speaker === "W2" ? "bf_emma" : TAP_VOICE);

/** The form a tapped word is looked up under, or null when it is not an English word. */
export function tapWord(token: string): string | null {
  const w = token.replace(/’/g, "'").replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "").toLowerCase();
  return /^(a|i|[a-z][a-z'-]*[a-z])$/.test(w) && w.length <= 30 ? w : null;
}
