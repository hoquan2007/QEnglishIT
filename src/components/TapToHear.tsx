"use client";

import { useEffect } from "react";
import { sayWord } from "@/lib/speech";
import { tapWord } from "@/lib/tap";

const CONTROL = "a, button, input, textarea, select, label, summary, audio, video, canvas, [role=button], [contenteditable=true], [data-no-tap]";
const VIETNAMESE = /[à-ỹđ]/i;
/** Vietnamese words without accents that turn up between English examples in lectures. */
const PLAIN_VIETNAMESE = /^(anh|bao|chia|cho|chung|con|danh|em|gian|ghi|hay|khi|mang|minh|nay|ngay|nghe|nhanh|nhau|qua|quan|ra|sang|sau|sinh|ta|tham|thay|theo|trong|xem)$/;
const LETTER = /[A-Za-z'’-]/;

/** The text position under the pointer. */
function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const position = doc.caretPositionFromPoint?.(x, y);
  if (position) return { node: position.offsetNode, offset: position.offset };
  const range = document.caretRangeFromPoint?.(x, y);
  return range ? { node: range.startContainer, offset: range.startOffset } : null;
}

/** The English word that was tapped, with the range it covers. */
function wordAt(x: number, y: number): { word: string; range: Range } | null {
  const caret = caretAt(x, y);
  if (!caret || caret.node.nodeType !== Node.TEXT_NODE) return null;
  const text = caret.node.textContent ?? "", parent = caret.node.parentElement;
  if (!parent) return null;
  // Text marked lang="en" is English. In mixed lecture text only pieces without Vietnamese letters count.
  const marked = parent.closest("[lang]")?.getAttribute("lang") === "en";
  if (!marked && (!parent.closest(".prose") || VIETNAMESE.test(text))) return null;
  let start = caret.offset, end = caret.offset;
  while (start > 0 && LETTER.test(text[start - 1])) start--;
  while (end < text.length && LETTER.test(text[end])) end++;
  if (VIETNAMESE.test((text[start - 1] ?? "") + (text[end] ?? ""))) return null; // part of a Vietnamese word
  const word = tapWord(text.slice(start, end));
  if (!word || (!marked && PLAIN_VIETNAMESE.test(word))) return null;
  const range = document.createRange();
  range.setStart(caret.node, start);
  range.setEnd(caret.node, end);
  // The caret also snaps to the nearest word when the empty space beside a line is tapped.
  const hit = [...range.getClientRects()].some((r) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2);
  return hit ? { word, range } : null;
}

/** Tap any English word in a lesson to hear it. */
export function TapToHear() {
  useEffect(() => {
    const highlights = (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
    const Highlight = (window as unknown as { Highlight?: new (range: Range) => unknown }).Highlight;
    let last = 0;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element) || event.target.closest(CONTROL)) return;
      if (!window.getSelection()?.isCollapsed) return; // the learner is selecting text
      const found = wordAt(event.clientX, event.clientY);
      if (!found) return;
      const mine = ++last;
      if (highlights && Highlight) highlights.set("spoken-word", new Highlight(found.range));
      void sayWord(found.word).then(() => { if (mine === last) highlights?.delete("spoken-word"); });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
