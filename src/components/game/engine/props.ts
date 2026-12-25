import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// Scanned props: Poly Haven (CC0), shrunk by scripts/game/build-props.mjs.

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** Panes of the old street lamps, lit up at night by game.ts. */
export const lampGlass = new Set<THREE.MeshStandardMaterial>();
const cache = new Map<string, Promise<THREE.Group>>();

export function loadProp(name: string) {
  let p = cache.get(name);
  if (!p) {
    p = loader.loadAsync(`/game/props/${name}.glb`).then(({ scene }) => {
      scene.updateMatrixWorld(true);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        // Leaves and crate holes are cut out; real glass stays see-through.
        const glass = mat.transparent && !name.startsWith("plastic_crate");
        if (glass) { mat.depthWrite = false; mat.opacity = Math.max(mat.opacity, 0.35); }
        else if (mat.alphaTest > 0 || mat.transparent) { mat.transparent = false; mat.alphaTest = 0.4; mat.side = THREE.DoubleSide; }
        if (name === "street_lamp_01" && glass) { mat.emissive.set("#ffcf8a"); lampGlass.add(mat); }
      });
      return scene;
    });
    p.catch(() => cache.delete(name)); // try again on the next visit
    cache.set(name, p);
  }
  return p;
}

/** Draws copies of a model with one instanced mesh per material and map square, so what is out of view is skipped. */
export function instances(parent: THREE.Object3D, model: THREE.Object3D, at: THREE.Matrix4[], cell = 48) {
  const squares = new Map<string, THREE.Matrix4[]>();
  for (const m of at) {
    const key = `${Math.round(m.elements[12] / cell)},${Math.round(m.elements[14] / cell)}`, list = squares.get(key);
    if (list) list.push(m);
    else squares.set(key, [m]);
  }
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const list of squares.values()) {
      const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
      list.forEach((m, i) => inst.setMatrixAt(i, m.clone().multiply(mesh.matrixWorld)));
      inst.computeBoundingSphere();
      inst.castShadow = inst.receiveShadow = true;
      parent.add(inst);
    }
  });
}

export async function placeProps(parent: THREE.Object3D, props: Map<string, THREE.Matrix4[]>, alive: () => boolean) {
  await Promise.all([...props].map(async ([name, at]) => {
    let scene: THREE.Group;
    try { scene = await loadProp(name); } catch (e) { console.warn("prop", name, e); return; }
    if (alive()) instances(parent, scene, at);
  }));
}
