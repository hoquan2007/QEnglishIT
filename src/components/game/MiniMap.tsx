"use client";

import { useEffect, useRef } from "react";
import { PLACES } from "@/lib/game/data";
import type { PlaceId } from "@/lib/game/types";
import { BLOCKS, BUS_STOPS, HALF_BLOCK, PIER, PITCH, PROMENADE, SAND, SHOPS, WHEEL, WORLD, doorOf } from "./engine/layout";

export type MapView = { x: number; z: number; heading: number };
/** Part of the city to show: centre and half-width in metres. */
export type MapFrame = { x: number; z: number; span: number };

export const WHOLE_CITY: MapFrame = { x: -4, z: 14, span: 206 };
const VISIT = PLACES.map((p) => {
  const s = SHOPS.find((q) => q.id === p.id), at = doorOf(p.id);
  return { ...p, at, icon: p.icon, x: s ? s.x - Math.sin(s.rot) * (s.d / 2) : p.id === "pier" ? WHEEL.x : p.id === "site" ? 140 : p.id === "square" ? 0 : p.id === "beach" ? 34 : at.x, z: s ? s.z - Math.cos(s.rot) * (s.d / 2) : p.id === "pier" ? WHEEL.z : p.id === "site" ? -70 : p.id === "square" ? -129 : p.id === "beach" ? 134 : at.z, shop: s };
});

/** North-up map. `radius` follows the player and shows that many metres around them; without it `frame` stays put. */
export function MiniMap({ view, target, radius, frame = WHOLE_CITY, size, labels = false, onPick }: { view: React.RefObject<MapView>; target: PlaceId | null; radius: number | null; frame?: MapFrame; size: number; labels?: boolean; onPick?: (id: PlaceId) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = canvas.height = size * dpr;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const { x, z, heading } = view.current;
      const span = radius ?? frame.span, cx = radius ? x : frame.x, cz = radius ? z : frame.z, k = size / (span * 2);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const X = (v: number) => size / 2 + (v - cx) * k, Z = (v: number) => size / 2 + (v - cz) * k;
      const box = (color: string, x0: number, z0: number, x1: number, z1: number) => { c.fillStyle = color; c.fillRect(X(x0), Z(z0), (x1 - x0) * k, (z1 - z0) * k); };
      c.fillStyle = "#59616e"; c.fillRect(0, 0, size, size);
      box("#3a4250", WORLD.west - 8, WORLD.north - 8, WORLD.east, PROMENADE);
      // Airfield, seafront, beach and sea
      box("#7d9a5c", WORLD.east, -600, 700, PROMENADE); box("#a3a9b3", WORLD.east, -120, WORLD.east + 66, 70); box("#3a4250", WORLD.east + 106, -600, WORLD.east + 140, PROMENADE);
      box("#a9b0bc", -600, PROMENADE, 700, SAND); box("#e8cf9c", -600, SAND, 700, 152); box("#4aa3c7", -600, 152, 700, 700);
      box("#9b7b55", -PIER.w, PIER.z0, PIER.w, PIER.z1); box("#9b7b55", -PIER.wide, PIER.z1, PIER.wide, PIER.end);
      for (const [i, j] of BLOCKS) {
        const park = i === 0 && j === 0, old = i === 0 && j === -2;
        box(park ? "#5d8a4a" : old ? "#cdb892" : "#8b93a1", i * PITCH - HALF_BLOCK, j * PITCH - HALF_BLOCK, i * PITCH + HALF_BLOCK, j * PITCH + HALF_BLOCK);
        if (!park && !old) box(i === 2 && j === -1 ? "#c7a566" : "#a9b0bc", i * PITCH - 25, j * PITCH - 25, i * PITCH + 25, j * PITCH + 25);
      }
      box("#c96f55", -165, -68, -112.5, -45); box("#5f86b8", -153, -64, -125, -49);
      c.fillStyle = "#4aa3c7"; c.beginPath(); c.arc(X(0), Z(0), 3.3 * k, 0, 7); c.fill();
      for (const p of VISIT) if (p.shop) {
        const s = p.shop, side = Math.abs(Math.sin(s.rot)) > 0.5, w = side ? s.d : s.w, d = side ? s.w : s.d;
        box(p.color, p.x - w / 2, p.z - d / 2, p.x + w / 2, p.z + d / 2);
      }
      c.textAlign = "center"; c.textBaseline = "middle";
      if (k > 0.8) for (const b of BUS_STOPS) { c.font = `${labels ? 13 : 11}px system-ui`; c.fillText("🚌", X(b.x), Z(b.z)); }
      const names = labels && k > 1.4;
      for (const p of VISIT) {
        const px = X(p.x), pz = Z(p.z);
        if (px < -20 || pz < -20 || px > size + 20 || pz > size + 20) continue;
        c.font = `${labels ? 18 : 13}px system-ui`; c.fillStyle = "#fff";
        c.fillText(p.icon, px, pz);
        // The middle shop of a row gets its name one line lower so names do not collide.
        if (names) {
          const low = p.id === "cafe" || p.id === "clinic" ? 30 : 17;
          c.font = '700 11px "Be Vietnam Pro", system-ui'; c.strokeStyle = "rgba(2,6,23,.85)"; c.lineWidth = 3; const half = c.measureText(p.vi).width / 2 + 4, tx = Math.min(size - half, Math.max(half, px));
          c.strokeText(p.vi, tx, pz + low); c.fillText(p.vi, tx, pz + low);
        }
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
  }, [view, target, radius, frame, size, labels]);

  return (
    <canvas
      ref={ref} style={{ width: size, height: size }} role="img" aria-label="Bản đồ thành phố, hướng bắc ở trên"
      className={onPick ? "cursor-pointer" : undefined}
      onClick={(e) => {
        if (!onPick) return;
        const r = e.currentTarget.getBoundingClientRect(), m = (frame.span * 2) / r.width;
        const x = (e.clientX - r.left) * m - frame.span + frame.x, z = (e.clientY - r.top) * m - frame.span + frame.z;
        const near = VISIT.map((p) => ({ id: p.id, d: Math.min(Math.hypot(p.at.x - x, p.at.z - z), Math.hypot(p.x - x, p.z - z)) })).sort((a, b) => a.d - b.d)[0];
        if (near.d < 22) onPick(near.id);
      }}
    />
  );
}
