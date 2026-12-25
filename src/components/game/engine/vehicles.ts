import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { panelTexture, type Materials } from "./materials";

// Cars are modelled in code: a bevelled side profile for the body, a glass cabin,
// separate wheels. The car looks towards +z and stands on y = 0.

type Parts = { paint: THREE.BufferGeometry; glass: THREE.BufferGeometry; dark: THREE.BufferGeometry; head: THREE.BufferGeometry; tail: THREE.BufferGeometry; axle: THREE.BufferGeometry; rim: THREE.BufferGeometry };
let shared: Parts | undefined;

/** Side view → solid. Straight points come first, then a smooth curve over the roofline. */
function profile(points: [number, number][], curve: [number, number][], width: number, bevel: number) {
  const s = new THREE.Shape();
  s.moveTo(...points[0]);
  for (const p of points.slice(1)) s.lineTo(...p);
  s.splineThru(curve.map(([x, y]) => new THREE.Vector2(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2); // profile x → car z
  // Pull the corners in and lean the glass inwards so it does not look like a slab.
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const nose = THREE.MathUtils.smoothstep(Math.abs(z), 1.35, 2.25) * 0.15;
    const lean = Math.max(0, y - 0.86) * 0.36;
    const sill = THREE.MathUtils.smoothstep(0.55 - y, 0, 0.3) * 0.05;
    p.setX(i, p.getX(i) * (1 - nose - lean - sill));
  }
  return toCreasedNormals(g, 0.7);
}
const plain = (g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  n.deleteAttribute("uv");
  return n;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => plain(new THREE.BoxGeometry(w, h, d).translate(x, y, z));

function parts(): Parts {
  if (shared) return shared;
  // Lower body with wheel arches cut into the outline.
  const arch = (cx: number): [number, number][] => Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI - (i / 8) * Math.PI;
    return [cx + Math.cos(a) * 0.42, 0.3 + Math.sin(a) * 0.42] as [number, number];
  });
  const body = profile([[-2.08, 0.32], ...arch(-1.32), ...arch(1.38), [2.1, 0.32], [2.2, 0.46]], [[2.21, 0.62], [2.02, 0.76], [1.5, 0.87], [1.0, 0.94], [0, 0.97], [-1.2, 0.98], [-1.95, 0.95], [-2.16, 0.84], [-2.18, 0.58]], 1.84, 0.08);
  const cabin = profile([[-1.75, 0.93], [1.08, 0.93]], [[0.72, 1.12], [0.28, 1.33], [-0.2, 1.42], [-0.7, 1.42], [-1.2, 1.31]], 1.6, 0.08);
  const roof = profile([[-1.12, 1.35], [0.2, 1.37]], [[0.0, 1.435], [-0.45, 1.475], [-0.85, 1.45]], 1.66, 0.04);
  const pillars = [-0.42].map((z) => box(1.5, 0.42, 0.07, 0, 1.17, z));
  const wheel = (x: number) => plain(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 20).rotateZ(Math.PI / 2).translate(x, 0, 0));
  const hub = (x: number) => plain(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 10).rotateZ(Math.PI / 2).translate(x, 0, 0));
  shared = {
    paint: mergeGeometries([plain(body), plain(roof), ...pillars, box(0.2, 0.12, 0.1, 0.93, 1.0, 0.66), box(0.2, 0.12, 0.1, -0.93, 1.0, 0.66)])!,
    glass: plain(cabin),
    dark: mergeGeometries([box(1.35, 0.14, 0.08, 0, 0.42, 2.24), box(1.6, 0.12, 4, 0, 0.27, 0), box(0.8, 0.1, 0.06, 0, 0.6, 2.29), box(0.52, 0.12, 0.03, 0, 0.62, -2.27)])!,
    head: mergeGeometries([box(0.4, 0.13, 0.08, 0.6, 0.66, 2.2), box(0.4, 0.13, 0.08, -0.6, 0.66, 2.2)])!,
    tail: mergeGeometries([box(0.42, 0.12, 0.06, 0.58, 0.78, -2.21), box(0.42, 0.12, 0.06, -0.58, 0.78, -2.21)])!,
    axle: mergeGeometries([wheel(0.8), wheel(-0.8)])!,
    rim: mergeGeometries([hub(0.93), hub(-0.93)])!,
  };
  return shared;
}

export type VehicleKind = "car" | "bus" | "school" | "truck";
type Lights = { head: THREE.Material; tail: THREE.Material; glass: THREE.Material };
/** Length, width, wheel radius and axle positions of each kind. */
const SHAPE: Record<VehicleKind, { len: number; wid: number; r: number; axles: number[] }> = {
  car: { len: 4.4, wid: 1.85, r: 0.33, axles: [1.38, -1.32] },
  bus: { len: 10.6, wid: 2.5, r: 0.48, axles: [3.3, -2.9] },
  school: { len: 9.6, wid: 2.4, r: 0.48, axles: [3.5, -2.6] },
  truck: { len: 8.8, wid: 2.5, r: 0.52, axles: [2.9, -2.3] },
};

/** Solid seen from the side (x forward, y up), with rounded edges. */
function side(points: [number, number][], width: number, bevel = 0.09) {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  return plain(toCreasedNormals(g.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2), 0.6));
}

/** Buses and the fire engine: every material becomes one mesh. */
function heavy(kind: Exclude<VehicleKind, "car">, m: Materials, lights: Lights, paint: THREE.Material, body: THREE.Group) {
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const add = (mat: THREE.Material, ...g: THREE.BufferGeometry[]) => parts.set(mat, [...(parts.get(mat) ?? []), ...g.map(plain)]);
  const cyl = (r: number, h: number, x: number, y: number, z: number, along: "x" | "z" = "x") => { const g = new THREE.CylinderGeometry(r, r, h, 18); return (along === "x" ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2)).translate(x, y, z); };
  if (kind === "bus") {
    add(paint, side([[-5.2, 0.42], [5.1, 0.42], [5.18, 1.2], [5.02, 2.95], [-5.2, 2.95]], 2.5));
    add(m.white, box(2.52, 0.5, 10.1, 0, 0.72, -0.05), box(1.9, 0.26, 3, 0, 3.12, -2.4), box(1.6, 0.2, 1.6, 0, 3.08, 2.4));
    add(lights.glass, box(2.54, 0.98, 9.5, 0, 1.92, -0.25), box(2.2, 1.35, 0.1, 0, 1.88, 5.14), box(2.1, 0.8, 0.08, 0, 2.1, -5.27));
    for (let i = 0; i < 7; i++) add(paint, box(2.56, 1, 0.09, 0, 1.92, -4.2 + i * 1.32));
    for (const z of [3.9, -0.4]) add(m.black, box(0.04, 2.1, 1.15, -1.27, 1.5, z));
    add(m.bulbs, box(1.7, 0.3, 0.06, 0, 2.72, 5.13));
  } else if (kind === "school") {
    add(paint, side([[-4.7, 0.5], [4.65, 0.5], [4.72, 1.35], [3.35, 1.52], [2.95, 2.95], [-4.7, 2.95]], 2.36));
    add(m.black, box(2.42, 0.07, 9.2, 0, 1.3, -0.1), box(2.42, 0.07, 9.2, 0, 0.85, -0.1), box(2.5, 0.22, 0.3, 0, 0.55, 4.78), box(2.5, 0.22, 0.2, 0, 0.55, -4.8), box(1.1, 0.5, 0.1, 0, 1, 4.78));
    add(lights.glass, box(2.42, 0.62, 7, 0, 2.05, -1), box(1.95, 0.95, 0.12, 0, 2.15, 3.2), box(1.8, 0.7, 0.08, 0, 2.1, -4.8));
    for (let i = 0; i < 9; i++) add(paint, box(2.45, 0.66, 0.1, 0, 2.05, -4.3 + i * 0.85));
    add(m.red, box(0.05, 0.5, 0.5, 1.28, 1.6, 2.2)); add(m.white, box(1.7, 0.3, 0.08, 0, 2.78, 3.02));
  } else {
    add(paint, side([[1.9, 0.5], [4.25, 0.5], [4.35, 1.4], [4.12, 2.75], [1.9, 2.75]], 2.5), side([[-4.3, 0.55], [1.75, 0.55], [1.75, 2.55], [-4.3, 2.55]], 2.5, 0.05));
    add(m.white, box(2.54, 0.22, 8.4, 0, 1.12, 0)); add(m.paintYellow, box(2.55, 0.07, 8.4, 0, 1.28, 0));
    add(lights.glass, box(2.1, 1, 0.1, 0, 2.05, 4.26), box(2.55, 0.8, 1.25, 0, 2.08, 3.2));
    for (let i = 0; i < 4; i++) add(m.chrome, box(2.56, 1, 1.25, 0, 1.95, -3.5 + i * 1.42)); for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) add(m.metal, box(2.58, 0.02, 1.25, 0, 1.55 + k * 0.2, -3.5 + i * 1.42));
    for (const x of [-0.35, 0.35]) for (const [y, z0, L] of [[2.95, -1, 7.4], [3.12, -0.6, 6.6]]) add(m.chrome, box(0.07, 0.1, L, x, y, z0)); for (let i = 0; i < 17; i++) add(m.chrome, box(0.7, 0.04, 0.05, 0, 3.03, -4.4 + i * 0.42));
    add(m.black, box(2.5, 0.3, 0.35, 0, 0.6, 4.4), box(1.6, 0.06, 0.3, 0, 2.82, 3.4)); add(lights.tail, box(0.55, 0.18, 0.32, -0.6, 2.92, 3.4), box(0.55, 0.18, 0.32, 0.6, 2.92, 3.4)); add(m.screen, box(0.5, 0.18, 0.32, 0, 2.92, 3.4));
    add(m.metal, cyl(0.16, 0.12, 1.28, 1, 0.9), cyl(0.12, 0.12, 1.28, 0.75, 1.3), cyl(0.12, 0.12, -1.28, 0.9, 1.1));
  }
  const L = SHAPE[kind].len / 2, hx = kind === "truck" ? 0.9 : 0.85;
  add(lights.head, box(0.36, 0.2, 0.08, hx, 0.88, L - (kind === "school" ? 0.05 : 0.08)), box(0.36, 0.2, 0.08, -hx, 0.88, L - (kind === "school" ? 0.05 : 0.08)));
  add(lights.tail, box(0.22, 0.4, 0.06, 1, 1.05, -L + (kind === "truck" ? 0.04 : 0.02)), box(0.22, 0.4, 0.06, -1, 1.05, -L + (kind === "truck" ? 0.04 : 0.02)));
  add(m.black, box(2.1, 0.3, SHAPE[kind].len - 1, 0, 0.42, 0), box(0.12, 0.34, 0.1, 1.45, 2, L - 0.4), box(0.12, 0.34, 0.1, -1.45, 2, L - 0.4));
  for (const [mat, list] of parts) { const o = new THREE.Mesh(mergeGeometries(list)!, mat); o.castShadow = o.receiveShadow = true; body.add(o); }
}

export class Car {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly len: number;
  readonly wid: number;
  private r: number;
  private axles: THREE.Group[] = [];
  heading = 0;
  speed = 0;
  steer = 0;

  constructor(color: string, m: Materials, lights: Lights, opts: { taxi?: boolean; kind?: VehicleKind } = {}) {
    const p = parts(), kind = opts.kind ?? "car", shape = SHAPE[kind];
    this.len = shape.len; this.wid = shape.wid; this.r = shape.r;
    const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = this.body, shadow = true) => {
      const o = new THREE.Mesh(g, mat);
      o.castShadow = shadow; o.receiveShadow = shadow;
      parent.add(o);
      return o;
    };
    const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: kind === "car" ? 0.2 : 0.05, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.75 });
    if (kind === "car") {
      mesh(p.paint, paint);
      mesh(p.glass, lights.glass);
      mesh(p.dark, m.black);
      mesh(p.head, lights.head, this.body, false);
      mesh(p.tail, lights.tail, this.body, false);
    } else heavy(kind, m, lights, paint, this.body);
    if (opts.taxi) {
      mesh(new THREE.BoxGeometry(0.7, 0.18, 0.24).translate(0, 1.58, -0.4), m.lampWarm);
      mesh(new THREE.BoxGeometry(1.85, 0.1, 2.4).translate(0, 0.72, 0), m.black);
    }
    for (const z of shape.axles) {
      const a = new THREE.Group();
      a.position.set(0, shape.r, z);
      a.scale.setScalar(shape.r / 0.33);
      a.rotation.order = "YXZ";
      mesh(p.axle, m.black, a);
      mesh(p.rim, m.chrome, a, false);
      this.axles.push(a);
      this.root.add(a);
    }
    this.root.add(this.body);
  }

  place(x: number, y: number, z: number, heading: number) {
    this.heading = heading;
    this.root.position.set(x, y, z);
    this.root.rotation.y = heading;
  }

  /** Spin and steer the wheels, lean the body a little. */
  animate(dt: number) {
    const [front, rear] = this.axles;
    front.rotation.x += (this.speed * dt) / this.r;
    rear.rotation.x = front.rotation.x;
    front.rotation.y = this.steer * 0.5;
    this.body.rotation.z += (this.steer * Math.min(1, Math.abs(this.speed) / 12) * 0.045 - this.body.rotation.z) * Math.min(1, dt * 6);
  }
}

/** Twin-engine airliner, nose towards +z, wheels on y = 0. */
export function airliner(m: Materials, glass: THREE.Material, blue = "#1d4ed8") {
  const g = new THREE.Group(), R = 1.95, Y = 3.35, livery = new THREE.MeshPhysicalMaterial({ color: blue, roughness: 0.35, clearcoat: 0.6 });
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>(), add = (mat: THREE.Material, ...l: THREE.BufferGeometry[]) => parts.set(mat, [...(parts.get(mat) ?? []), ...l.map(plain)]);
  const outline: [number, number][] = [[0.02, 17.6], [0.5, 17.35], [1, 16.75], [1.45, 15.8], [1.8, 14.4], [R, 12.4], [R, -7], [1.8, -10.5], [1.3, -14], [0.7, -16.8], [0.25, -18.2], [0.02, -18.4]];
  const lathe = (pts: [number, number][], grow = 0, start = 0, length = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r + grow, z)).reverse(), 40, start, length).rotateX(Math.PI / 2);
  add(m.plane, lathe(outline).translate(0, Y, 0));
  // Cockpit glass wraps the upper nose
  add(glass, new THREE.LatheGeometry([[1.5, 15.62], [1.24, 16.25]].map(([r, z]) => new THREE.Vector2(r + 0.025, z)).reverse(), 24, Math.PI * 0.62, Math.PI * 0.76).rotateX(Math.PI / 2).translate(0, Y, 0));
  for (let i = 0; i < 38; i++) if (i !== 19) for (const k of [-1, 1]) add(glass, box(0.05, 0.36, 0.24, k * (R - 0.028), Y + 0.42, 11.6 - i * 0.58));
  for (const z of [12.7, -8.6]) for (const k of [-1, 1]) add(m.metal, box(0.03, 1.75, 0.05, k * (R - 0.02), Y + 0.25, z + 0.42), box(0.03, 1.75, 0.05, k * (R - 0.02), Y + 0.25, z - 0.42));
  const slab = (pts: [number, number][], t: number) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 3 }); };
  for (const k of [-1, 1]) {
    // Wings with upturned tips, tailplane, engines
    add(m.plane, slab([[0, 5.2], [0, -2.6], [6, -2.9], [16.6, -6.3], [16.6, -4.9], [6, 1.2]], 0.18).rotateX(Math.PI / 2).scale(k, 1, 1).rotateZ(k * 0.09).translate(k * 0.8, Y - 0.95, 0));
    add(livery, slab([[0, 0], [0.9, 0], [0.35, 2], [-0.2, 2]], 0.06).rotateY(Math.PI / 2).translate(k * 17.3, Y + 0.6, -5));
    add(m.plane, slab([[0, 1.9], [0, -1], [5.4, -2.6], [5.4, -1.5]], 0.1).rotateX(Math.PI / 2).scale(k, 1, 1).rotateZ(k * 0.06).translate(k * 0.4, Y + 0.7, -15));
    add(livery, new THREE.CylinderGeometry(1, 0.72, 3.7, 26, 1, true).rotateX(Math.PI / 2).translate(k * 5.6, Y - 1.75, 3)); add(m.black, new THREE.CylinderGeometry(0.92, 0.6, 3.4, 26).rotateX(Math.PI / 2).translate(k * 5.6, Y - 1.75, 2.9)); add(m.chrome, new THREE.TorusGeometry(0.97, 0.09, 8, 30).translate(k * 5.6, Y - 1.75, 4.85), new THREE.ConeGeometry(0.3, 0.7, 16).rotateX(Math.PI / 2).translate(k * 5.6, Y - 1.75, 4.8)); add(m.plane, box(0.24, 0.8, 2.6, k * 5.5, Y - 0.85, 2));
  }
  add(livery, slab([[-1, 0], [-5.2, 0], [-6.5, 5.9], [-4.7, 5.9]], 0.16).rotateY(-Math.PI / 2).translate(0.08, Y + 1.3, -11.4));
  for (const [mat, list] of parts) { const o = new THREE.Mesh(mergeGeometries(list)!, mat); o.castShadow = o.receiveShadow = true; g.add(o); }
  if (m.plane.side !== THREE.DoubleSide) { m.plane.side = THREE.DoubleSide; livery.side = THREE.DoubleSide; }
  const t = panelTexture(1024, 128, (c, W, H) => { c.fillStyle = blue; c.font = `900 ${H * 0.86}px "Be Vietnam Pro", system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SKYLINE", W / 2, H / 2 + 6); });
  for (const k of [-1, 1]) { const tilt = 0.6, o = new THREE.Mesh(new THREE.PlaneGeometry(8, 1), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); o.rotation.order = "YXZ"; o.rotation.set(-tilt, (k * Math.PI) / 2, 0); o.position.set(k * Math.cos(tilt) * (R + 0.03), Y + Math.sin(tilt) * (R + 0.03), 6.5); g.add(o); }
  const gear = new THREE.Group(), tyre = (x: number, z: number) => { for (const q of [-0.28, 0.28]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 20).rotateZ(Math.PI / 2).translate(x + q, 0.5, z), m.black); o.castShadow = true; gear.add(o); } const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2, 10).translate(x, 1.4, z), m.chrome); gear.add(leg); };
  tyre(0, 12.4); tyre(-2.7, -1); tyre(2.7, -1);
  g.add(gear);
  return { root: g, gear };
}
