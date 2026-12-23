import { createHash } from 'node:crypto';

/** Placeholders and abbreviations read naturally instead of letter by letter. */
export const speakable = word => word
  .replace(/\bsb's\b/gi, "somebody's").replace(/\bsb\b/gi, 'somebody').replace(/\bsth\b/gi, 'something')
  .replace(/\s*\([^)]*\)/g, '').replace(/\s*\/\s*/g, ', ').replace(/\s*(\.\.\.|…)\s*/g, ' ').replace(/~/g, '').trim();

/** File name for entries that are not a single plain word. */
export const phraseFile = word =>
  `p-${word.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}-${createHash('sha256').update(word).digest('hex').slice(0, 8)}`;
