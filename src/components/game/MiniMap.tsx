"use client";

import { useEffect, useRef } from "react";
import { PLACES } from "@/lib/game/data";
import type { PlaceId } from "@/lib/game/types";
import { HALF_BLOCK, PITCH, SHOPS, doorOf } from "./engine/layout";

export type MapView = { x: number; z: number; heading: number };

/** Half-width in metres of the full map: the park and every shop around it. */
const FULL = 66;
const VISIT = PLACES.map((p) => ({ ...p, at: doorOf(p.id) }));

/** North-up map. `radius` is how many metres are visible from the centre; null shows the whole city. */
export function MiniMap({ view, target, radius, size, labels = false, onPick }: { view: React.RefObject<MapView>; target: PlaceId | null; radius: number | null; size: number; labels?: boolean; onPick?: (id: PlaceId) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = canvas.height = size * dpr;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const { x, z, heading } = view.current;
      const span = radius ?? FULL, cx = radius ? x : 0, cz = radius ? z : 0, k = size / (span * 2);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#3a4250"; c.fillRect(0, 0, size, size);
      const X = (v: number) => size / 2 + (v - cx) * k, Z = (v: number) => size / 2 + (v - cz) * k;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        c.fillStyle = i === 0 && j === 0 ? "#5d8a4a" : "#8b93a1";
        c.fillRect(X(i * PITCH - HALF_BLOCK), Z(j * PITCH - HALF_BLOCK), HALF_BLOCK * 2 * k, HALF_BLOCK * 2 * k);
        if (i || j) { c.fillStyle = "#a9b0bc"; c.fillRect(X(i * PITCH - 25), Z(j * PITCH - 25), 50 * k, 50 * k); }
      }
      c.fillStyle = "#4aa3c7"; c.beginPath(); c.arc(X(0), Z(0), 3.3 * k, 0, 7); c.fill();
      for (const s of SHOPS) {
        const side = Math.abs(Math.sin(s.rot)) > 0.5, w = side ? s.d : s.w, d = side ? s.w : s.d;
        const mx = s.x - Math.sin(s.rot) * (s.d / 2), mz = s.z - Math.cos(s.rot) * (s.d / 2);
        c.fillStyle = PLACES.find((p) => p.id === s.id)!.color;
        c.fillRect(X(mx - w / 2), Z(mz - d / 2), w * k, d * k);
      }
      c.textAlign = "center"; c.textBaseline = "middle";
      for (const p of VISIT) {
        const s = SHOPS.find((q) => q.id === p.id);
        const px = s ? s.x - Math.sin(s.rot) * 6 : p.at.x, pz = s ? s.z - Math.cos(s.rot) * 6 : p.at.z;
        c.font = `${labels ? 18 : 13}px system-ui`; c.fillStyle = "#fff";
        c.fillText(p.icon, X(px), Z(pz));
        // The middle shop of a row gets its name one line lower so names do not collide.
        if (labels) {
          const low = p.id === "cafe" || p.id === "clinic" ? 30 : 17;
          c.font = '700 11px "Be Vietnam Pro", system-ui'; c.strokeStyle = "rgba(2,6,23,.85)"; c.lineWidth = 3; const half = c.measureText(p.vi).width / 2 + 4, tx = Math.min(size - half, Math.max(half, X(px)));
          c.strokeText(p.vi, tx, Z(pz) + low); c.fillText(p.vi, tx, Z(pz) + low); }
      }
      if (target) {
        const t = doorOf(target), pad = 9;
        const tx = Math.min(size - pad, Math.max(pad, X(t.x))), tz = Math.min(size - pad, Math.max(pad, Z(t.z)));
        c.fillStyle = "#facc15"; c.strokeStyle = "#422006"; c.lineWidth = 1.5;
        c.beginPath(); c.arc(tx, tz, 5 + Math.sin(performance.now() / 220) * 1.2, 0, 7); c.fill(); c.stroke();
      }
      const edge = (v: number) => Math.min(size - 9, Math.max(9, v));
      c.save(); c.translate(edge(X(x)), edge(Z(z))); c.rotate(Math.PI - heading);
      c.fillStyle = "#22d3ee"; c.strokeStyle = "#fff"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -9); c.lineTo(6.5, 7); c.lineTo(0, 3.5); c.lineTo(-6.5, 7); c.closePath(); c.stroke(); c.fill();
      c.restore();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [view, target, radius, size, labels]);

  return (
    <canvas
      ref={ref} style={{ width: size, height: size }} role="img" aria-label="Bản đồ thành phố, hướng bắc ở trên"
      className={onPick ? "cursor-pointer" : undefined}
      onClick={(e) => {
        if (!onPick) return;
        const r = e.currentTarget.getBoundingClientRect(), k = (FULL * 2) / r.width;
        const x = (e.clientX - r.left) * k - FULL, z = (e.clientY - r.top) * k - FULL;
        const near = VISIT.map((p) => ({ id: p.id, d: Math.hypot(p.at.x - x, p.at.z - z) })).sort((a, b) => a.d - b.d)[0];
        if (near.d < 22) onPick(near.id);
      }}
    />
  );
}
