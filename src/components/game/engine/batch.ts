import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

const quat = new THREE.Quaternion(), euler = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);

/** Box whose UVs are measured in metres, so tiling textures keep their real size. */
export function metricBox(w: number, h: number, d: number, tileU = 1, tileV = tileU) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Face order: +x, -x, +y, -y, +z, -z (4 vertices each).
  const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [su, sv] = size[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * su) / tileU, (uv.getY(i) * sv) / tileV);
  }
  return g;
}

/** Collects static geometry per material and turns it into a handful of draw calls. */
export class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  readonly colliders: Box[] = [];
  private frame = new THREE.Matrix4();

  /** Everything added afterwards is placed relative to this point and quarter-turn. */
  at(x: number, y: number, z: number, rot = 0) {
    this.frame.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)), one);
    return this;
  }

  add(mat: THREE.Material, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), one);
    g = g.applyMatrix4(m.premultiply(this.frame));
    const list = this.parts.get(mat);
    if (list) list.push(g);
    else this.parts.set(mat, [g]);
    return this;
  }

  /** Box standing on y. `solid` also makes it an obstacle. */
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, opts: { solid?: boolean; tile?: number; ry?: number } = {}) {
    this.add(mat, metricBox(w, h, d, opts.tile ?? 1), x, y + h / 2, z, opts.ry ?? 0);
    if (opts.solid) this.block(w, h, d, x, y, z);
    return this;
  }

  cyl(mat: THREE.Material, r: number, h: number, x: number, y: number, z: number, r2 = r, seg = 14) {
    return this.add(mat, new THREE.CylinderGeometry(r2, r, h, seg), x, y + h / 2, z);
  }

  block(w: number, h: number, d: number, x: number, y: number, z: number) {
    const a = new THREE.Vector3(x - w / 2, y, z - d / 2).applyMatrix4(this.frame);
    const b = new THREE.Vector3(x + w / 2, y + h, z + d / 2).applyMatrix4(this.frame);
    this.colliders.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) });
  }

  build(parent: THREE.Object3D, noShadow: Set<THREE.Material> = new Set()) {
    for (const [mat, list] of this.parts) {
      const geo = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !noShadow.has(mat) && !mat.transparent;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
    this.parts.clear();
  }
}
