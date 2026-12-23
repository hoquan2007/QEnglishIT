// Pre-generated speech clips are addressed by their content: the same voice and text
// always map to the same file, so the player and the generator never need a manifest.
// Used by scripts/audio/speech-lines.mts too, so keep this file free of imports.

/** 53-bit string hash (cyrb53, public domain). */
function hash53(str: string, seed: number) {
  let a = 0xdeadbeef ^ seed;
  let b = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    a = Math.imul(a ^ ch, 2654435761);
    b = Math.imul(b ^ ch, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, "0");
}

export function clipKey(voice: string, text: string) {
  const id = `${voice}|${text}`;
  return hash53(id, 1) + hash53(id, 2);
}

export function clipPath(voice: string, text: string) {
  return `speech/${voice}/${clipKey(voice, text)}.mp3`;
}
