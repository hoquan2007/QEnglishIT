import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Materials } from "./materials";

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
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 28 });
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

export class Car {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  private axles: THREE.Group[] = [];
  heading = 0;
  speed = 0;
  steer = 0;

  constructor(color: string, m: Materials, lights: { head: THREE.Material; tail: THREE.Material; glass: THREE.Material }, opts: { taxi?: boolean } = {}) {
    const p = parts();
    const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = this.body, shadow = true) => {
      const o = new THREE.Mesh(g, mat);
      o.castShadow = shadow; o.receiveShadow = shadow;
      parent.add(o);
      return o;
    };
    mesh(p.paint, new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.75 }));
    mesh(p.glass, lights.glass);
    mesh(p.dark, m.black);
    mesh(p.head, lights.head, this.body, false);
    mesh(p.tail, lights.tail, this.body, false);
    if (opts.taxi) {
      mesh(new THREE.BoxGeometry(0.7, 0.18, 0.24).translate(0, 1.58, -0.4), m.lampWarm);
      mesh(new THREE.BoxGeometry(1.85, 0.1, 2.4).translate(0, 0.72, 0), m.black);
    }
    for (const z of [1.38, -1.32]) {
      const a = new THREE.Group();
      a.position.set(0, 0.33, z);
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
    front.rotation.x += (this.speed * dt) / 0.33;
    rear.rotation.x = front.rotation.x;
    front.rotation.y = this.steer * 0.5;
    this.body.rotation.z += (this.steer * Math.min(1, Math.abs(this.speed) / 12) * 0.045 - this.body.rotation.z) * Math.min(1, dt * 6);
  }
}
