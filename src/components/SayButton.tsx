"use client";

import { Volume2 } from "lucide-react";
import { sayLine } from "@/lib/speech";
import { cn } from "@/lib/utils";

/** Reads one English sentence aloud. */
export function SayButton({ text, speaker, className }: { text: string; speaker?: string; className?: string }) {
  return (
    <button type="button" onClick={() => void sayLine(text, speaker)} aria-label={`Nghe câu: ${text}`} title="Nghe câu này"
      className={cn("inline-grid h-7 w-7 shrink-0 place-items-center rounded-full text-ui-brand-text hover:bg-ui-brand-tint", className)}>
      <Volume2 className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
