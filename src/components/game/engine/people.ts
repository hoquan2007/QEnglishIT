import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import type { Sex } from "@/lib/game/types";

// People and motion capture: Microsoft Rocketbox (MIT). See public/game/CREDITS.md.

export type Motion =
  | "idle" | "idle2" | "look" | "walk" | "run" | "talk" | "talk2" | "talk3" | "listen"
  | "yes" | "no" | "think" | "laugh" | "wave" | "phone" | "drink" | "sit" | "cheer";

const CLIPS: Record<Motion, string> = {
  idle: "idle_neutral_01", idle2: "idle_breathe_02", look: "idle_look_around_01", walk: "walk_neutral", run: "run_neutral",
  talk: "gestic_talk_neutral_01", talk2: "gestic_talk_neutral_02", talk3: "gestic_talk_relaxed_01", listen: "gestic_listen_neutral_01",
  yes: "gestic_listen_accept_01", no: "gestic_listen_deny_01", think: "gestic_thoughtful_01", laugh: "gestic_laugh_low", wave: "wave_01",
  phone: "cell_phone_textmessage", drink: "drink_idle", sit: "sit_chair_idle_neutral_01", cheer: "cheer_03",
};
const ONCE = new Set<Motion>(["yes", "no", "laugh", "wave", "cheer", "think", "look"]);
/** Speed at which each clip was recorded, in m/s. */
export const CLIP_SPEED = { f: { walk: 1.295, run: 3.157 }, m: { walk: 1.402, run: 3.075 } };

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
type Template = { scene: THREE.Group; hip: number };
const people = new Map<string, Promise<Template>>();
const motions = new Map<Sex, Promise<Map<string, THREE.AnimationClip>>>();
const fitted = new Map<string, THREE.AnimationClip>();

export function loadMotion(sex: Sex) {
  let p = motions.get(sex);
  if (!p) {
    p = loader.loadAsync(`/game/motion-${sex}.glb`).then((g) => new Map(g.animations.map((a) => [a.name, a])));
    motions.set(sex, p);
  }
  return p;
}

function loadTemplate(model: string) {
  let p = people.get(model);
  if (!p) {
    p = loader.loadAsync(`/game/people/${model}.glb`).then(({ scene }) => {
      scene.traverse((o) => {
        const mesh = o as THREE.SkinnedMesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false; // bounds do not follow the skeleton; distance culling is done per person
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.envMapIntensity = 0.7;
        if (mat.name.startsWith("opacity")) { mat.alphaTest = 0.35; mat.side = THREE.DoubleSide; }
      });
      return { scene, hip: scene.getObjectByName("Bip01")!.position.y };
    });
    people.set(model, p);
  }
  return p;
}

/** Hip height differs per body, so the root track is rescaled for each model. */
function fit(clip: THREE.AnimationClip, model: string, sex: Sex, hip: number, standing: number) {
  const key = `${model}/${clip.name}`;
  let c = fitted.get(key);
  if (!c) {
    c = clip.clone();
    for (const t of c.tracks) {
      if (t.name === "Bip01.position") {
        const k = hip / standing;
        t.values = t.values.map((v, i) => (i % 3 === 1 ? v * k : v)) as Float32Array;
      }
    }
    fitted.set(key, c);
  }
  return c;
}

const VISEMES: Record<string, string> = { a: "aa", o: "oh", u: "oh", w: "oh", e: "ee", i: "ee", y: "ee", m: "pp", b: "pp", p: "pp", f: "pp", v: "pp" };

export class Person {
  readonly root = new THREE.Group();
  readonly mixer: THREE.AnimationMixer;
  private actions = new Map<Motion, THREE.AnimationAction>();
  private current?: THREE.AnimationAction;
  motion: Motion = "idle";
  private face: { mesh: THREE.Mesh; dict: Record<string, number> }[] = [];
  private blinkAt = 1 + Math.random() * 4;
  private speech: { text: string; at: number; rate: number } | null = null;
  smile = 0;
  private back: { to: Motion; at: number } | null = null;

  private constructor(readonly model: string, readonly sex: Sex, private body: THREE.Object3D, private hip: number, private clips: Map<string, THREE.AnimationClip>) {
    this.root.add(body);
    this.mixer = new THREE.AnimationMixer(body);
    body.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.morphTargetDictionary) this.face.push({ mesh: m, dict: m.morphTargetDictionary });
    });
  }

  static async create(model: string, sex: Sex) {
    const [t, clips] = await Promise.all([loadTemplate(model), loadMotion(sex)]);
    const p = new Person(model, sex, cloneSkinned(t.scene), t.hip, clips);
    p.play("idle", 0);
    p.mixer.update(Math.random() * 8);
    return p;
  }

  bone(name: string) {
    return this.body.getObjectByName(name);
  }

  play(motion: Motion, fade = 0.3, timeScale = 1, then?: Motion) {
    let a = this.actions.get(motion);
    if (!a) {
      const clip = this.clips.get(CLIPS[motion]);
      if (!clip) return 0;
      const standing = this.clips.get(CLIPS.idle)!.tracks.find((t) => t.name === "Bip01.position")?.values[1] ?? this.hip;
      a = this.mixer.clipAction(fit(clip, this.model, this.sex, this.hip, standing));
      this.actions.set(motion, a);
    }
    a.timeScale = timeScale;
    const once = ONCE.has(motion);
    this.back = once ? { to: then ?? "idle", at: this.mixer.time + a.getClip().duration - 0.35 } : null;
    if (a === this.current && !once) { this.motion = motion; return a.getClip().duration; }
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.enabled = true;
    a.play();
    if (this.current && this.current !== a && fade > 0) { a.crossFadeFrom(this.current, fade, false); }
    else if (this.current && this.current !== a) this.current.stop();
    this.current = a;
    this.motion = motion;
    return a.getClip().duration;
  }

  /** Moves the lips roughly along with the text while a line is being spoken. */
  say(text: string, seconds: number) {
    const letters = text.toLowerCase().replace(/[^a-z ]/g, "");
    this.speech = { text: letters, at: 0, rate: letters.length / Math.max(0.4, seconds) };
  }
  hush() {
    this.speech = null;
  }

  update(dt: number, faceToo: boolean) {
    this.mixer.update(dt);
    if (this.back && this.mixer.time >= this.back.at) this.play(this.back.to, 0.35);
    if (!faceToo || !this.face.length) return;
    let shape = "";
    if (this.speech) {
      this.speech.at += dt * this.speech.rate;
      if (this.speech.at >= this.speech.text.length) this.speech = null;
      else shape = VISEMES[this.speech.text[Math.floor(this.speech.at)]] ?? "";
    }
    this.blinkAt -= dt;
    if (this.blinkAt < -0.14) this.blinkAt = 1.5 + Math.random() * 4;
    const blink = this.blinkAt < 0 ? Math.sin((-this.blinkAt / 0.14) * Math.PI) : 0;
    const k = Math.min(1, dt * 16);
    for (const { mesh, dict } of this.face) {
      const v = mesh.morphTargetInfluences!;
      for (const name of ["aa", "oh", "ee", "pp"]) {
        const i = dict[name];
        if (i !== undefined) v[i] += ((shape === name ? 0.75 : 0) - v[i]) * k;
      }
      if (dict.blink !== undefined) v[dict.blink] = blink;
      if (dict.smile !== undefined) v[dict.smile] += (this.smile - v[dict.smile]) * Math.min(1, dt * 4);
    }
  }

  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.body);
    this.root.removeFromParent();
  }
}
