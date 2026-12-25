import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { groundHeight } from "./layout";

// Animals: Microsoft Rocketbox (MIT). They come with bones but no clips, so the steps are computed here.

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group>>();
type Joint = { bone: THREE.Object3D; rest: THREE.Quaternion; pitch: THREE.Vector3; yaw: THREE.Vector3; roll: THREE.Vector3 };
const turn = new THREE.Quaternion();

export class Animal {
  readonly root = new THREE.Group();
  private joints = new Map<string, Joint>();
  private phase = Math.random() * 6;
  private time = Math.random() * 20;

  static async create(name: "dog_beagle_01" | "dog_germanshepard_01" | "bird_duck_female_01" | "bird_duck_male_01" | "bird_goose_white_01" | "bird_sparrow_01") {
    let p = cache.get(name);
    if (!p) {
      p = loader.loadAsync(`/game/animals/${name}.glb`).then(({ scene }) => {
        scene.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; } });
        return scene;
      });
      p.catch(() => cache.delete(name));
      cache.set(name, p);
    }
    return new Animal(cloneSkinned(await p));
  }

  private constructor(body: THREE.Object3D) {
    this.root.add(body);
    this.root.updateMatrixWorld(true);
    const q = new THREE.Quaternion();
    body.traverse((bone) => {
      if (!(bone as THREE.Bone).isBone || !bone.parent) return;
      // Axes of the whole animal, seen from the parent of each bone. This works for any rig.
      const back = bone.parent.getWorldQuaternion(q).clone().invert(), axis = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(back);
      this.joints.set(bone.name.replace(/^[a-z]+_/, ""), { bone, rest: bone.quaternion.clone(), pitch: axis(1, 0, 0), yaw: axis(0, 1, 0), roll: axis(0, 0, 1) });
    });
  }

  private bend(name: string, angle: number, axis: "pitch" | "yaw" | "roll" = "pitch") {
    const j = this.joints.get(name);
    if (j) j.bone.quaternion.copy(j.rest).premultiply(turn.setFromAxisAngle(j[axis], angle));
  }

  /** Four-legged walk; `speed` in m/s, 0 stands still and wags. */
  dog(dt: number, speed: number, size = 1) {
    this.time += dt; this.phase += (dt * speed * 6.4) / size;
    const k = Math.min(1, speed / 0.8), swing = (0.3 + Math.min(0.4, speed * 0.1)) * k, t = this.time;
    for (const [side, off] of [["L", 0], ["R", Math.PI]] as const) {
      const f = this.phase + off, h = this.phase + off + Math.PI + 0.5;
      this.bend(`${side}_UpperArm`, -Math.sin(f) * swing); this.bend(`${side}_Forearm`, Math.max(0, Math.cos(f)) * -0.75 * k); this.bend(`${side}_Hand`, Math.max(0, Math.cos(f)) * 0.7 * k);
      this.bend(`${side}_Thigh`, -Math.sin(h) * swing); this.bend(`${side}_Calf`, Math.max(0, Math.cos(h)) * 0.55 * k); this.bend(`${side}_Foot`, Math.max(0, Math.cos(h)) * -0.5 * k);
    }
    this.bend("Tail", Math.sin(t * 9) * 0.35, "yaw"); this.bend("Tail1", Math.sin(t * 9 - 0.6) * 0.35, "yaw"); this.bend("Tail2", Math.sin(t * 9 - 1.2) * 0.3, "yaw");
    this.bend("Neck", Math.sin(this.phase * 2) * 0.05 * k); this.bend("Head", Math.sin(t * 0.7) * 0.35 * (1 - k * 0.7), "yaw");
  }

  /** Waddling bird, or one floating when `swim` is on. */
  bird(dt: number, speed: number, swim = false) {
    this.time += dt; this.phase += dt * (swim ? 5 : speed * 16);
    const k = Math.min(1, speed / 0.2), t = this.time;
    this.bend("L_Thigh", Math.sin(this.phase) * 0.45 * k); this.bend("R_Thigh", -Math.sin(this.phase) * 0.45 * k);
    this.bend("L_Calf", Math.max(0, -Math.cos(this.phase)) * 0.6 * k); this.bend("R_Calf", Math.max(0, Math.cos(this.phase)) * 0.6 * k);
    const peck = !swim && speed === 0 ? Math.max(0, Math.sin(t * 0.8)) ** 6 : 0;
    this.bend("Neck", peck * 0.9 + Math.sin(this.phase * 2) * 0.05 * k); this.bend("Head", Math.sin(t * 1.3) * 0.4 * (1 - peck), "yaw");
    this.bend("Tail", Math.sin(t * 6) * 0.12, "yaw");
    this.root.children[0].rotation.z = swim ? Math.sin(t * 1.6) * 0.05 : Math.sin(this.phase) * 0.07 * k;
  }

  /** Wings out and beating. */
  fly(dt: number) {
    this.time += dt;
    const a = Math.sin(this.time * 42) * 0.9;
    this.bend("L_UpperArm", a, "roll"); this.bend("R_UpperArm", -a, "roll");
  }
  fold() {
    for (const n of ["L_UpperArm", "R_UpperArm"]) this.bend(n, 0);
  }
}

export type Pet = { x: number; z: number; far: number; root: THREE.Object3D; update: (dt: number, t: number, player: THREE.Vector3) => void };

/** Everything that lives in one spot of the city. `load` adds them to the scene when the player comes near. */
export const HABITATS: { x: number; z: number; r: number; load: () => Promise<Pet[]> }[] = [
  { // Ducks in the fountain
    x: 0, z: 0, r: 70, load: () => Promise.all([0, 1, 2, 3].map(async (i) => {
      const a = await Animal.create(i % 2 ? "bird_duck_female_01" : "bird_duck_male_01"), dir = i < 3 ? 1 : -1;
      return { x: 0, z: 0, far: 45, root: a.root, update: (dt, t) => {
        const q = i * 1.45 + dir * t * (0.11 + i * 0.012), r = 2.2 + Math.sin(t * 0.3 + i * 2) * 0.35;
        a.root.position.set(Math.cos(q) * r, 0.44 + Math.sin(t * 2 + i) * 0.012, Math.sin(q) * r);
        a.root.rotation.y = Math.atan2(-Math.sin(q) * dir, Math.cos(q) * dir);
        a.bird(dt, 0.3, true);
      } } satisfies Pet;
    })),
  },
  { // Two geese strolling on the lawn
    x: 12, z: 6, r: 70, load: () => Promise.all([0, 1].map(async (i) => {
      const a = await Animal.create("bird_goose_white_01");
      return { x: 14, z: 7, far: 50, root: a.root, update: (dt, t) => {
        const rest = Math.sin(t * 0.21 + i) > 0.35, u = t * 0.05 + i * 0.55, p = (v: number): [number, number] => [15 + Math.sin(v) * 4.2, 6.4 + Math.sin(v * 2) * 1.4];
        const [x, z] = p(u), [nx, nz] = p(u + 0.01);
        a.root.position.set(x, 0.14, z); a.root.rotation.y = Math.atan2(nx - x, nz - z);
        a.bird(dt, rest ? 0.12 : 0.28);
      } } satisfies Pet;
    })),
  },
  { // Sparrows on the market square: they take off when someone walks up
    x: 0, z: -122, r: 70, load: () => Promise.all(Array.from({ length: 9 }, async (_, i) => {
      const a = await Animal.create("bird_sparrow_01"), home = new THREE.Vector3(3.4 * Math.sin(i * 2.4) + (i % 3) - 1, 0.13, -123 + 4.4 * Math.cos(i * 1.7)), away = new THREE.Vector3(home.x + Math.sin(i * 5) * 7, 6 + (i % 4), home.z + Math.cos(i * 5) * 7);
      let up = 0, target = 0, hop = 0;
      a.root.scale.setScalar(1.25);
      return { x: home.x, z: home.z, far: 32, root: a.root, update: (dt, t, player) => {
        const d = Math.hypot(player.x - home.x, player.z - home.z);
        if (d < 2.6 + (i % 3) * 0.5) target = 1; else if (d > 8) target = 0;
        const flying = Math.abs(target - up) > 0.01;
        up += THREE.MathUtils.clamp(target - up, -dt * 0.45, dt * 0.9);
        hop += dt;
        const k = up * up * (3 - 2 * up), jump = !flying && up < 0.01 && Math.sin(t * 0.9 + i * 2) > 0.5 ? Math.abs(Math.sin(hop * 9)) * 0.05 : 0;
        a.root.position.lerpVectors(home, away, k); a.root.position.y += jump;
        if (!flying && up < 0.01) { a.root.position.x += Math.sin(t * 0.3 + i) * 0.5; a.root.rotation.y = t * 0.3 + i * 2; a.fold(); a.bird(dt, 0); }
        else { a.root.rotation.y = Math.atan2(away.x - home.x, away.z - home.z) + (target ? 0 : Math.PI); if (flying) a.fly(dt); }
        a.root.visible = up < 0.985;
      } } satisfies Pet;
    })),
  },
  { // The station dog
    x: -109, z: 66, r: 70, load: async () => {
      const a = await Animal.create("dog_germanshepard_01");
      a.root.position.set(-112.4, groundHeight(-112.4, 63.4), 63.4); a.root.rotation.y = 1.1;
      return [{ x: -112.4, z: 63.4, far: 50, root: a.root, update: (dt) => a.dog(dt, 0) }];
    },
  },
  { // A happy dog racing along the water
    x: -20, z: 146, r: 85, load: async () => {
      const a = await Animal.create("dog_beagle_01");
      a.root.scale.setScalar(1.1);
      return [{ x: -30, z: 146, far: 75, root: a.root, update: (dt, t) => {
        const u = t * 0.115, p = (v: number): [number, number] => [-36 + Math.cos(v) * 25, 146.2 + Math.sin(v) * 2.4], [x, z] = p(u), [nx, nz] = p(u + 0.01);
        a.root.position.set(x, groundHeight(x, z) + Math.abs(Math.sin(t * 9)) * 0.05, z); a.root.rotation.y = Math.atan2(nx - x, nz - z);
        a.dog(dt, 2.9);
      } }];
    },
  },
];
