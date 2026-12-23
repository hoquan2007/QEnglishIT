import * as THREE from "three";

export type Materials = ReturnType<typeof createMaterials>;

type FacadeStyle = { wall: string; window: string; frame: string; tall: boolean };
const FACADES: FacadeStyle[] = [
  { wall: "#c9b79c", window: "#2f4152", frame: "#f1ece2", tall: false },
  { wall: "#8c5a45", window: "#26323d", frame: "#e6ddd0", tall: false },
  { wall: "#6f4a3c", window: "#2b3640", frame: "#c9b18f", tall: false },
  { wall: "#7d98ab", window: "#37566d", frame: "#c5d3dc", tall: true },
  { wall: "#d8dbdc", window: "#3a4c5c", frame: "#ffffff", tall: false },
  { wall: "#59636e", window: "#22384a", frame: "#8d99a5", tall: true },
];

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d")!] as const;
}

/** One texture tile = 4 windows across × 4 floors. */
function facade(style: FacadeStyle, seed: number, anisotropy: number) {
  const S = 512, N = 4, cell = S / N;
  const [color, a] = canvas(S), [glow, e] = canvas(S), [rough, r] = canvas(S), [bump, b] = canvas(S);
  let s = seed * 7919 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  a.fillStyle = style.wall; a.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { a.fillStyle = `rgba(${rnd() < 0.5 ? "0,0,0" : "255,255,255"},${rnd() * 0.05})`; a.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 5, 1 + rnd() * 2); }
  e.fillStyle = "#000"; e.fillRect(0, 0, S, S);
  r.fillStyle = "rgb(0,225,0)"; r.fillRect(0, 0, S, S); // G = roughness, B = metalness
  b.fillStyle = "#fff"; b.fillRect(0, 0, S, S);
  const mx = style.tall ? 5 : 24, my = style.tall ? 5 : 26;
  for (let y = 0; y < N; y++) {
    a.fillStyle = "rgba(0,0,0,.16)"; a.fillRect(0, y * cell + cell - 5, S, 5);
    a.fillStyle = "rgba(255,255,255,.18)"; a.fillRect(0, y * cell, S, 3);
    for (let x = 0; x < N; x++) {
      const px = x * cell + mx, py = y * cell + my, w = cell - mx * 2, h = cell - my * 2 + 6;
      a.fillStyle = style.frame; a.fillRect(px - 4, py - 4, w + 8, h + 8);
      const g = a.createLinearGradient(px, py, px + w, py + h);
      g.addColorStop(0, "#7d9bb0"); g.addColorStop(0.35, style.window); g.addColorStop(1, "#16222c");
      a.fillStyle = g; a.fillRect(px, py, w, h);
      if (rnd() < 0.45) { a.fillStyle = `rgba(235,225,205,${0.35 + rnd() * 0.4})`; a.fillRect(px, py, w, h * (0.2 + rnd() * 0.35)); }
      a.fillStyle = style.frame; a.fillRect(px + w / 2 - 1.5, py, 3, h);
      if (!style.tall) { a.fillRect(px, py + h * 0.42, w, 3); a.fillStyle = "rgba(0,0,0,.28)"; a.fillRect(px - 8, py + h + 4, w + 16, 5); }
      r.fillStyle = style.tall ? "rgb(0,30,150)" : "rgb(0,40,60)"; r.fillRect(px, py, w, h);
      b.fillStyle = "#555"; b.fillRect(px, py, w, h);
      if (rnd() < 0.5) {
        e.fillStyle = ["#ffd9a0", "#ffe7c2", "#cfe4ff", "#ffc878"][Math.floor(rnd() * 4)];
        e.globalAlpha = 0.55 + rnd() * 0.45; e.fillRect(px, py, w, h); e.globalAlpha = 1;
        e.fillStyle = "#000"; e.fillRect(px + w / 2 - 1.5, py, 3, h);
      }
    }
  }
  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const rm = tex(rough, false);
  return new THREE.MeshStandardMaterial({ map: tex(color, true), emissiveMap: tex(glow, true), emissive: "#fff", emissiveIntensity: 0, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, bumpMap: tex(bump, false), bumpScale: 2 });
}

/** Text or drawing on a flat panel (shop signs, menus). */
export function panelTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function createMaterials(anisotropy: number, onProgress?: () => void) {
  const loader = new THREE.TextureLoader();
  const cache = new Map<string, THREE.Texture>();
  const load = (file: string, srgb: boolean) => {
    const hit = cache.get(file);
    if (hit) return hit;
    const t = loader.load(`/game/tex/${file}.webp`, onProgress);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache.set(file, t);
    return t;
  };
  const real = (file: string, p: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map: load(`${file}_d`, true), normalMap: load(`${file}_n`, false), roughness: 0.9, ...p });
  const flat = (color: string, roughness = 0.75, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const glow = (color: string, intensity = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
  const flower = ["#e11d48", "#f59e0b", "#a855f7", "#fde047"].map((c) => flat(c, 0.8));

  return {
    asphalt: real("asphalt", { color: "#a7a9ad", roughness: 0.95 }),
    pavement: real("pavement", { color: "#f3efe8" }),
    curb: flat("#b9b7b2", 0.9),
    grass: real("grass", { color: "#d5ee9f", roughness: 1 }),
    hedge: real("grass", { color: "#8fbf5a", roughness: 1 }),
    path: real("stone", { color: "#e6d8bd" }),
    brick: real("brick"),
    wood: real("wood", { roughness: 0.55, color: "#e8d3b8" }),
    darkWood: real("wood", { roughness: 0.5, color: "#7a5236" }),
    plaster: real("plaster", { color: "#f3eee6" }),
    marble: real("marble", { roughness: 0.25 }),
    walls: {
      cafe: real("brick", { color: "#e9c4a4" }), restaurant: real("plaster", { color: "#7f2f2a" }), clothes: real("plaster", { color: "#e7c3cf" }), market: real("plaster", { color: "#dfead6" }),
      hotel: real("plaster", { color: "#d8c4a0" }), library: real("plaster", { color: "#5f7a62" }), clinic: real("plaster", { color: "#cfe6ea" }), police: real("plaster", { color: "#9fb0c8" }),
      office: real("plaster", { color: "#e6e8ec" }), station: real("plaster", { color: "#e2c7a6" }),
    } as Record<string, THREE.MeshStandardMaterial>,
    facades: FACADES.map((f, i) => facade(f, i + 1, anisotropy)),
    roof: flat("#6b6a68", 0.95),
    paint: flat("#e9e9e4", 0.8),
    paintYellow: flat("#e2b13c", 0.8),
    metal: flat("#3b4046", 0.45, 0.7),
    chrome: flat("#c9ced4", 0.2, 0.95),
    black: flat("#17191c", 0.7),
    white: flat("#f5f5f3", 0.6),
    cream: flat("#ede3d0", 0.7),
    leather: flat("#7c4a2d", 0.55),
    fabricBlue: flat("#3f5f86", 0.95),
    fabricGreen: flat("#3f6b4f", 0.95),
    fabricRed: flat("#9b2c2c", 0.95),
    leaf: flat("#4d7a3a", 0.9),
    soil: flat("#4a3423", 1),
    screen: glow("#5aa9e6", 0.7),
    lampWarm: glow("#ffd9a3", 1.6),
    ceilingLight: glow("#fff3dd", 1.5),
    streetLamp: glow("#ffdca8", 0.15),
    glass: new THREE.MeshStandardMaterial({ color: "#cfe3ea", roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.22, depthWrite: false }),
    water: new THREE.MeshStandardMaterial({ color: "#4f9fb8", roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.85 }),
    flower,
    goods: ["#d9443b", "#f2b134", "#3d8f5f", "#3d6fb0", "#f3efe4", "#8a4f9e", "#e77f3c"].map((c) => flat(c, 0.6)),
  };
}
