"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Turtle, Volume2, X } from "lucide-react";
import { ORDERS, type Order } from "@/lib/game/data";
import { playLine, stopLine } from "@/lib/speech";
import { cn, shuffle } from "@/lib/utils";

type Ticket = Pick<Order, "drink" | "size" | "temp" | "extra">;
const ROWS: { key: keyof Ticket; label: string; values: string[] }[] = [
  { key: "size", label: "Cỡ ly", values: ["small", "medium", "large"] },
  { key: "temp", label: "Nóng / đá", values: ["hot", "iced"] },
  { key: "drink", label: "Đồ uống", values: ["latte", "cappuccino", "americano", "tea"] },
  { key: "extra", label: "Thêm", values: ["none", "sugar", "oat milk", "croissant"] },
];
const VI: Record<string, string> = { small: "nhỏ", medium: "vừa", large: "lớn", hot: "nóng", iced: "đá", latte: "latte", cappuccino: "cappuccino", americano: "americano", tea: "trà", none: "không thêm", sugar: "đường", "oat milk": "sữa yến mạch", croissant: "bánh sừng bò" };
const ROUNDS = 5;

/** Listening game: serve five customers exactly what they ask for. */
export function BaristaShift({ onDone }: { onDone: (correct: number, total: number, pay: number) => void }) {
  const orders = useMemo(() => shuffle(ORDERS).slice(0, ROUNDS), []);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Partial<Ticket>>({});
  const [result, setResult] = useState<null | boolean>(null);
  const [plays, setPlays] = useState(0);
  const [right, setRight] = useState(0);
  const [pay, setPay] = useState(0);
  const order = orders[i];
  const finished = i >= ROUNDS;

  function hear(rate = 1) {
    setPlays((n) => n + 1);
    void playLine(order.voice, order.en, { rate });
  }
  useEffect(() => {
    if (!order) return;
    const t = window.setTimeout(() => void playLine(order.voice, order.en), 500);
    return () => { window.clearTimeout(t); stopLine(); };
  }, [order]);

  function serve() {
    const ok = ROWS.every((r) => pick[r.key] === order[r.key]);
    setResult(ok);
    if (ok) {
      setRight(right + 1);
      setPay(pay + 6 + Math.max(0, 2 - plays)); // fewer replays, bigger tip
    }
  }
  function next() {
    setPick({}); setResult(null); setPlays(0); setI(i + 1);
  }

  return (
    <div className="absolute inset-0 z-40 grid place-items-center overflow-y-auto bg-amber-950/60 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Ca làm pha chế">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-slate-950/90 p-5 text-slate-100 shadow-2xl">
        {finished ? (
          <div className="py-4 text-center">
            <h2 className="text-2xl font-extrabold">Hết ca!</h2>
            <p className="mt-2 text-slate-300">Bạn pha đúng {right}/{ROUNDS} ly và nhận <b className="text-emerald-300">${pay}</b>.</p>
            <button autoFocus onClick={() => onDone(right, ROUNDS, pay)} className="mt-5 h-12 rounded-2xl bg-amber-400 px-8 font-bold text-slate-950 hover:bg-amber-300">Nhận lương</button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold">Khách {i + 1}/{ROUNDS}</h2>
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-sm font-bold text-emerald-200">${pay}</span>
            </div>
            <p className="mt-1 text-sm text-slate-300">Nghe khách gọi món rồi chọn đúng cả bốn dòng.</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => hear()} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-white/10 font-semibold hover:bg-white/20"><Volume2 className="h-5 w-5" />Nghe lại</button>
              <button onClick={() => hear(0.7)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-white/10 font-semibold hover:bg-white/20"><Turtle className="h-5 w-5" />Nghe chậm</button>
            </div>
            <div className="mt-4 space-y-3">
              {ROWS.map((r) => (
                <fieldset key={r.key}>
                  <legend className="mb-1 text-xs font-semibold text-slate-400">{r.label}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {r.values.map((v) => {
                      const on = pick[r.key] === v, correct = result !== null && order[r.key] === v;
                      return (
                        <button key={v} disabled={result !== null} aria-pressed={on} onClick={() => setPick({ ...pick, [r.key]: v })}
                          className={cn("h-10 rounded-xl border px-3.5 text-sm font-semibold", on ? "border-amber-300 bg-amber-400/25" : "border-white/10 bg-white/5 hover:bg-white/10", correct && "border-emerald-300 bg-emerald-400/30", result === false && on && !correct && "border-rose-400 bg-rose-500/30")}>
                          {v}<span className="ml-1.5 text-xs font-normal text-slate-400">{VI[v]}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
            {result === null ? (
              <button disabled={ROWS.some((r) => !pick[r.key])} onClick={serve} className="mt-5 h-12 w-full rounded-2xl bg-amber-400 font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-40">Đưa cho khách</button>
            ) : (
              <div className="mt-4">
                <div role="status" className={cn("rounded-2xl p-3", result ? "bg-emerald-400/15" : "bg-rose-400/15")}>
                  <p className="flex items-center gap-2 font-bold">{result ? <Check className="h-5 w-5 text-emerald-300" /> : <X className="h-5 w-5 text-rose-300" />}{result ? "Đúng món rồi!" : "Chưa đúng món khách gọi."}</p>
                  <p lang="en" className="mt-1 font-medium">{order.en}</p>
                  <p className="text-sm text-slate-300">{order.vi}</p>
                </div>
                <button autoFocus onClick={next} className="mt-3 h-12 w-full rounded-2xl bg-white/15 font-bold hover:bg-white/25">{i + 1 === ROUNDS ? "Kết thúc ca" : "Khách tiếp theo"}</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
