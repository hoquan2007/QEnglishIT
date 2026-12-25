import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import type { Hero, PlaceId, Sex } from "@/lib/game/types";
import { NPCS } from "@/lib/game/npcs";
import { HABITATS, type Pet } from "./animals";
import type { Box } from "./batch";
import { buildCity, chunkDistance, fillChunk, type City } from "./city";
import { buildDistricts } from "./districts";
import { lampGlass } from "./props";
import { buildSea, type Sea } from "./sea";
import { createMaterials, panelTexture, type Materials } from "./materials";
import { CLIP_SPEED, Person, loadMotion, type Motion } from "./people";
import { Car, airliner, type VehicleKind } from "./vehicles";
import { BUS_STOPS, NPC_SPOTS, PITCH, PLAYER_CAR, SHOPS, SPAWN, TAXI, WHEEL, WORLD, clampToWorld, doorOf, groundHeight, insideShop, toWorld, type Spot } from "./layout";

export type Prompt = { kind: "npc" | "walker"; id: string; name: string } | { kind: "car" | "wheel" | "bus"; id: string; name: string } | null;
export type Hud = { x: number; z: number; heading: number; hour: number; speed: number; driving: boolean; place: PlaceId | null };
export type Walker = { id: string; sex: Sex; name: string };
export type GameEvents = { onPrompt: (p: Prompt) => void; onHud: (h: Hud) => void; onProgress: (ratio: number, label: string) => void };

type Path = { length: number; at: (t: number) => { x: number; z: number; dx: number; dz: number } };
type WalkerState = Walker & { person: Person; path: Path; t: number; dir: 1 | -1; speed: number; gait: "walk" | "run"; quiet: boolean; paused: number };
type Traffic = { car: Car; block: [number, number]; t: number; speed: number; cruise: number };
type NpcState = { id: string; name: string; person: Person | null; home: number; tag: THREE.Sprite; x: number; z: number };
/** Something that is only loaded once the player is near. `near` is 0 on the spot and 1 at the edge of its reach. */
type Task = { near: (p: THREE.Vector3) => number; load: () => Promise<void> };

const WALKERS: { model: string; sex: Sex; name: string }[] = [
  { model: "female_adult_02", sex: "f", name: "Sarah" }, { model: "male_adult_12", sex: "m", name: "Marcus" }, { model: "female_adult_09", sex: "f", name: "Helen" },
  { model: "male_adult_07", sex: "m", name: "Peter" }, { model: "female_adult_13", sex: "f", name: "Kate" }, { model: "male_adult_08", sex: "m", name: "Ryan" },
  { model: "business_male_02", sex: "m", name: "Mr. Hall" }, { model: "female_adult_07", sex: "f", name: "Anna" }, { model: "male_adult_02", sex: "m", name: "Paul" },
  { model: "medical_female_01", sex: "f", name: "Nurse Joy" }, { model: "male_adult_06", sex: "m", name: "Leo" }, { model: "female_adult_03", sex: "f", name: "Nina" },
  { model: "gardener_male_01", sex: "m", name: "Ben" },
];
/** More passers-by, one group per district. `quiet` people are scenery: they cannot be spoken to. */
const LOCALS: { model: string; sex: Sex; name: string; path: () => Path; at?: number; run?: boolean; back?: boolean; quiet?: boolean }[] = [
  { model: "male_adult_09", sex: "m", name: "Owen", path: () => ring(-1, -2, 26.6) }, { model: "female_adult_09", sex: "f", name: "Martha", path: () => ring(1, -2, 26.9), at: 0.4, back: true },
  { model: "male_adult_07", sex: "m", name: "Victor", path: () => loop([[-2.8, -114], [2.8, -114], [3.1, -124], [3.2, -133], [0, -136.5], [-3.2, -133], [-3.1, -124]]) },
  { model: "sports_male_02", sex: "m", name: "Rico", path: () => loop([[-156, -66.6], [-116, -66.6], [-114, -64], [-114, -50.5], [-116, -48.2], [-156, -48.2], [-157.5, -51], [-157.5, -64]]), run: true },
  { model: "female_adult_13", sex: "f", name: "Julia", path: () => ring(-2, 0, 26.6) }, { model: "male_adult_12", sex: "m", name: "Martin", path: () => ring(-2, 1, 26.8), at: 0.6, back: true },
  { model: "business_male_01", sex: "m", name: "Mr. Grant", path: () => loop(([[-3, -2.6], [8, -2.6], [12, -4.4], [8, -7.4], [-2, -7.6]] as [number, number][]).map(([x, z]) => toWorld(SHOPS.find((p) => p.id === "airport")!, x, z))) },
  { model: "business_male_02", sex: "m", name: "Mr. Ford", path: () => ring(2, 1, 26.6), at: 0.2 },
  { model: "female_adult_07", sex: "f", name: "Bella", path: () => loop([[-62, 115.2], [62, 115.2], [64, 116.4], [62, 117.6], [-62, 117.6], [-64, 116.4]]), at: 0.3 }, { model: "male_adult_06", sex: "m", name: "Hugo", path: () => loop([[-40, 115.7], [84, 115.7], [86, 116.6], [84, 118], [-40, 118], [-42, 116.6]]), at: 0.8, back: true },
  { model: "male_adult_02", sex: "m", name: "Ted", path: () => loop([[-2, 123], [-2.2, 178], [0, 184], [2.2, 178], [2, 123], [0, 121.6]]), at: 0.1 },
  { model: "female_child_01", sex: "f", name: "Ella", path: () => loop([[-54, 139], [-42, 141], [-37, 137], [-48, 135]]), run: true, quiet: true },
];
/** People who stay in one place: position, facing, what they do. Shop people use shop coordinates. */
const STILL: { model: string; sex: Sex; shop?: PlaceId; x: number; z: number; rot: number; motion: Motion; first?: boolean }[] = [
  { model: "male_adult_08", sex: "m", shop: "cafe", x: -6.15, z: -2.4, rot: Math.PI / 2, motion: "sit", first: true }, { model: "female_adult_13", sex: "f", shop: "cafe", x: -4.65, z: -2.4, rot: -Math.PI / 2, motion: "sit", first: true },
  { model: "female_adult_09", sex: "f", shop: "cafe", x: 6.15, z: -5.2, rot: -Math.PI / 2, motion: "sit", first: true }, { model: "business_male_02", sex: "m", shop: "restaurant", x: 5.75, z: -2.4, rot: -Math.PI / 2, motion: "sit" },
  { model: "female_adult_02", sex: "f", shop: "restaurant", x: 3.85, z: -2.4, rot: Math.PI / 2, motion: "sit" }, { model: "male_adult_02", sex: "m", shop: "library", x: 0.7, z: -2.6, rot: Math.PI, motion: "sit" },
  { model: "female_adult_07", sex: "f", shop: "clinic", x: -7, z: -2.7, rot: Math.PI / 2, motion: "sit" },
  { model: "female_child_02", sex: "f", shop: "school", x: -3.6, z: -8.05, rot: Math.PI, motion: "sit", first: true }, { model: "male_child_02", sex: "m", shop: "school", x: 3.6, z: -8.05, rot: Math.PI, motion: "sit", first: true }, { model: "female_adult_02", sex: "f", shop: "school", x: 6.6, z: -5.75, rot: Math.PI, motion: "sit" },
  { model: "male_adult_12", sex: "m", shop: "museum", x: 6.6, z: -12, rot: -1.9, motion: "talk2" }, { model: "female_adult_03", sex: "f", shop: "museum", x: 5.4, z: -11.5, rot: 1.9, motion: "listen" },
  { model: "female_adult_03", sex: "f", shop: "airport", x: 9.9, z: -18.95, rot: Math.PI, motion: "sit" }, { model: "male_adult_07", sex: "m", shop: "airport", x: -11.4, z: -22.35, rot: Math.PI, motion: "sit" }, { model: "male_adult_12", sex: "m", shop: "airport", x: -9, z: -10.4, rot: Math.PI, motion: "phone" },
  { model: "construction_female_01", sex: "f", x: 122.6, z: -57.2, rot: -1.2, motion: "phone" },
  { model: "male_adult_08", sex: "m", x: -74.2, z: 139.4, rot: 1.2, motion: "talk3" }, { model: "female_adult_13", sex: "f", x: -72.9, z: 139.9, rot: -1.9, motion: "listen" },
  { model: "male_adult_06", sex: "m", x: 8, z: -118.9, rot: Math.PI, motion: "phone" },
];
const CAR_COLORS = ["#b3261e", "#1f4e8c", "#e8e8e6", "#22262b", "#7d8a93", "#2f6b4f", "#c7a252", "#5b2a6e", "#0f7c8f"];
const TWO_PI = Math.PI * 2;
const ring = (i: number, j: number, r: number): Path => ({ length: r * 8, at: (t) => { const q = ringPoint(r, 0.8, t); return { x: i * PITCH + q.x, z: j * PITCH + q.z, dx: q.dx, dz: q.dz }; } });
/** Smooth closed path through the given points, walked at an even pace. */
const loop = (points: [number, number][]): Path => {
  const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "centripetal"), p = new THREE.Vector3(), d = new THREE.Vector3();
  return { length: c.getLength(), at: (t) => { c.getPointAt(t, p); c.getTangentAt(t, d); return { x: p.x, z: p.z, dx: d.x, dz: d.z }; } };
};
const angleTo = (from: number, to: number) => ((((to - from) % TWO_PI) + Math.PI * 3) % TWO_PI) - Math.PI;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(58, 1, 0.12, 900);
  private sky = new Sky();
  private skyScene = new THREE.Scene();
  private stars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ vertexColors: true, size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  private sun = new THREE.DirectionalLight("#fff", 3);
  private hemi = new THREE.HemisphereLight("#cfe4ff", "#7c6f5e", 0.6);
  private near: THREE.PointLight[] = [];
  private pmrem: THREE.PMREMGenerator;
  private env: THREE.WebGLRenderTarget | null = null;
  private envHour = -9;
  private outdoorEnv = 0.4;
  private mats!: Materials;
  private carLights!: { head: THREE.MeshStandardMaterial; tail: THREE.MeshStandardMaterial; glass: THREE.MeshStandardMaterial };
  private city!: City;
  private sea!: Sea;
  private tasks: Task[] = [];
  private loading = 0;
  private pets: Pet[] = [];
  private jet: { root: THREE.Group; gear: THREE.Group } | null = null;
  private lampsNear: THREE.Vector3[] = [];
  private timer = new THREE.Timer();
  private raf = 0;
  private disposed = false;
  private observer: ResizeObserver;

  private hero!: Person;
  private pos = new THREE.Vector3(SPAWN.x, 0, SPAWN.z);
  private velocity = 0;
  private facing = SPAWN.rot;
  private yaw = 0; // camera direction
  private pitch = 0.16;
  private zoom = 4.3;
  private lastLook = -10;
  private camPos = new THREE.Vector3();
  private camAim = new THREE.Vector3();
  private snap = true;
  private shift = { x: 0, y: 0 };
  private indoors = 0;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private running = false;
  private jump = 0;
  private height = 0;

  private npcs: NpcState[] = [];
  private walkers: WalkerState[] = [];
  private traffic: Traffic[] = [];
  private car!: Car;
  private driving = false;
  private riding: number | null = null; // cabin of the big wheel
  private talking: { person: Person; x: number; z: number } | null = null;
  private prompt: Prompt = null;
  private hudAt = 0;
  private marker = new THREE.Group();
  private held: THREE.Object3D | null = null;
  private heldUntil = 0;
  hour = 8.2;
  tired = false;
  paused = false;

  constructor(private host: HTMLElement, private events: GameEvents, private rich: boolean) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, rich ? 1.75 : 1.25));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.className = "block h-full w-full touch-none outline-none";
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute("aria-label", "Thế giới game 3D");
    host.appendChild(this.renderer.domElement);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
  }

  async load(hero: Hero) {
    const step = (r: number, label: string) => this.events.onProgress(r, label);
    step(0.05, "Đang dựng thành phố…");
    this.mats = createMaterials(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
    this.carLights = {
      head: new THREE.MeshStandardMaterial({ color: "#f4f8ff", emissive: "#f4f8ff", emissiveIntensity: 0.3 }),
      tail: new THREE.MeshStandardMaterial({ color: "#8f1414", emissive: "#ff2a1a", emissiveIntensity: 0.25 }),
      glass: new THREE.MeshStandardMaterial({ color: "#101820", roughness: 0.06, metalness: 0.6 }),
    };
    this.setupSky();
    this.city = buildCity(this.scene, this.mats, this.rich, (by, lamps) => {
      buildDistricts(this.mats, by, this.rich);
      this.sea = buildSea(by.beach, this.mats, this.rich, lamps);
    });
    const alive = () => !this.disposed, [centre, ...others] = this.city.chunks;
    await fillChunk(centre, alive);
    if (this.disposed) return;
    for (const c of others) this.tasks.push({ near: (p) => chunkDistance(c, p.x, p.z) / 95, load: () => fillChunk(c, alive) });
    step(0.4, "Đang gọi nhân vật…");
    await Promise.all([loadMotion("f"), loadMotion("m")]);
    this.hero = await Person.create(hero.model, hero.sex);
    if (this.disposed) return;
    this.scene.add(this.hero.root);
    step(0.55, "Cư dân đang tới…");
    // Downtown people are there from the start; everyone else is fetched as the player comes closer.
    const first: Promise<void>[] = [];
    for (const n of NPCS) {
      const s = NPC_SPOTS[n.id], state: NpcState = { id: n.id, name: n.name, person: null, home: s.rot, tag: nameTag(n.name, n.role), x: s.x, z: s.z };
      this.npcs.push(state);
      const load = () => this.addNpc(state, n.model, n.sex);
      if (Math.hypot(s.x - SPAWN.x, s.z - SPAWN.z) < 85) first.push(load());
      else this.tasks.push({ near: (p) => Math.hypot(p.x - s.x, p.z - s.z) / 100, load });
    }
    let ready = 0;
    await Promise.all(first.map((p) => p.then(() => step(0.55 + (++ready / first.length) * 0.35, "Cư dân đang tới…"))));
    if (this.disposed) return;
    this.addCars();
    this.addMarker();
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight("#ffd9a8", 0, 22, 1.4); this.near.push(l); this.scene.add(l); }
    this.bind();
    step(0.95, "Sắp xong…");
    this.updateSky(true);
    this.yaw = 0;
    this.facing = Math.PI;
    this.frame(0.016);
    await this.renderer.compileAsync(this.scene, this.camera);
    if (this.disposed) return;
    step(1, "Bắt đầu!");
    this.queueCrowd(); // the street fills up while the learner is already playing
    this.loop();
  }

  private async addNpc(n: NpcState, model: string, sex: Sex) {
    const person = await Person.create(model, sex);
    if (this.disposed) return;
    person.root.position.set(n.x, groundHeight(n.x, n.z) + 0.02, n.z);
    person.root.rotation.y = n.home;
    person.smile = 0.35;
    person.play(this.npcs.indexOf(n) % 2 ? "idle2" : "idle", 0);
    n.tag.position.y = /child/.test(model) ? 1.78 : 2.12;
    person.root.add(n.tag);
    this.scene.add(person.root);
    n.person = person;
  }

  /** Starts the closest waiting download, two at a time. */
  private stream() {
    while (this.loading < 2) {
      let best = -1, score = 1;
      this.tasks.forEach((t, i) => { const d = t.near(this.pos); if (d < score) { score = d; best = i; } });
      if (best < 0) return;
      const [task] = this.tasks.splice(best, 1);
      this.loading++;
      task.load().catch((e) => { console.warn("english-city: retrying", e); window.setTimeout(() => this.tasks.push(task), 8000); }).finally(() => { this.loading--; });
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.unbind();
    this.observer.disconnect();
    this.tasks = [];
    this.npcs.forEach((n) => { n.person?.dispose(); n.tag.material.map?.dispose(); n.tag.material.dispose(); });
    this.walkers.forEach((w) => w.person.dispose());
    this.still.forEach((p) => p.person.dispose());
    this.hero?.dispose();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.sky.dispose();
    this.stars.geometry.dispose(); this.stars.material.dispose();
    this.env?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ─── World setup ─────────────────────────────────────────────────────

  private setupSky() {
    this.sky.scale.setScalar(800);
    const u = this.sky.material.uniforms;
    u.rayleigh.value = 1.1; u.cloudCoverage.value = 0.38; u.cloudDensity.value = 0.45;
    this.scene.add(this.sky);
    const at: number[] = [], tint: number[] = [];
    for (let i = 0; i < 1100; i++) {
      const a = i * 2.39996, y = 0.03 + ((i + 0.5) / 1100) * 0.96, r = Math.sqrt(1 - y * y), k = 0.25 + ((i * 0.7548) % 1) ** 3 * 0.75;
      at.push(Math.cos(a) * r * 700, y * 700, Math.sin(a) * r * 700);
      tint.push(k, k * 0.97, k * (0.9 + (i % 5) * 0.05));
    }
    this.stars.geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
    this.stars.frustumCulled = false;
    this.scene.add(this.stars);
    this.scene.fog = new THREE.Fog("#c9dbe8", 110, 430);
    this.sun.castShadow = true;
    const size = this.rich ? 2048 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    const c = this.sun.shadow.camera, r = this.rich ? 42 : 30;
    c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target, this.hemi);
  }

  private updateSky(force = false) {
    const h = this.hour % 24;
    // Daylight from 5:30 to 19:00
    const elev = Math.sin(THREE.MathUtils.clamp((h - 5.5) / 13.5, -0.35, 1.35) * Math.PI);
    const day = THREE.MathUtils.smoothstep(elev, -0.12, 0.28);
    const az = ((h - 5.5) / 13.5) * Math.PI;
    const dir = new THREE.Vector3(Math.cos(az), Math.max(elev, -0.25) * 0.95 + 0.02, 0.45).normalize();
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(dir);
    const low = 1 - THREE.MathUtils.smoothstep(elev, 0, 0.45);
    const light = dir.clone(); light.y = Math.max(light.y, 0.22); light.normalize();
    this.sun.position.copy(this.pos).addScaledVector(light, 120);
    this.sun.target.position.copy(this.pos);
    this.sun.color.set("#fff4e2").lerp(new THREE.Color("#ff9a56"), low * 0.75);
    if (day < 0.05) this.sun.color.set("#8fb0ff");
    this.sun.intensity = Math.max(0.75, day * 3.1); // moonlight at night
    this.hemi.color.set("#5f7fc4").lerp(new THREE.Color("#cfe4ff"), day);
    this.hemi.intensity = (2.3 - day * 1.85) * (1 - this.indoors * 0.55);
    this.scene.environmentIntensity = this.outdoorEnv * (1 - this.indoors * 0.62);
    this.renderer.toneMappingExposure = 0.57 + (1 - day) * 0.38;
    const fog = new THREE.Color("#141d33").lerp(new THREE.Color("#c3d6e4"), day).lerp(new THREE.Color("#e9b48c"), low * day * 0.45);
    (this.scene.fog as THREE.Fog).color.copy(fog);
    const night = 1 - day;
    for (const f of [...this.mats.facades, ...this.mats.oldFacades]) f.emissiveIntensity = night * 1.1;
    this.mats.bulbs.emissiveIntensity = 0.4 + night * 3.2;
    for (const g of lampGlass) g.emissiveIntensity = night * 5;
    this.stars.position.copy(this.camera.position);
    this.stars.visible = night > 0.3;
    this.stars.material.opacity = Math.max(0, night - 0.3) * 1.3;
    this.mats.streetLamp.emissiveIntensity = 0.1 + night * 5;
    this.mats.ceilingLight.emissiveIntensity = 1.4 + night * 0.8;
    this.carLights.head.emissiveIntensity = 0.3 + night * 4;
    this.carLights.tail.emissiveIntensity = 0.25 + night * 2;
    if (force || Math.abs(h - this.envHour) > 0.5) {
      this.envHour = h;
      const old = this.env;
      u.showSunDisc.value = 0;
      this.skyScene.add(this.sky);
      this.env = this.pmrem.fromScene(this.skyScene, 0, 0.1, 2000);
      this.scene.add(this.sky);
      u.showSunDisc.value = 1;
      this.scene.environment = this.env.texture;
      this.outdoorEnv = 0.14 + day * 0.32;
      old?.dispose();
    }
  }

  private addCars() {
    const parked: [number, number, number, VehicleKind?, string?][] = [
      [-14, -30.3, Math.PI / 2], [30.3, -16, 0], [30.3, 6, 0], [-9, 30.3, -Math.PI / 2], [14, 30.3, -Math.PI / 2], [-30.3, -18, Math.PI], [-39.7, 24, 0], [39.7, -24, Math.PI],
      [-109.5, -11, 0, "school", "#f2b10c"], [109.6, -9, Math.PI], [109.6, 7, Math.PI], [-24, 109.5, Math.PI / 2], [31, 109.5, Math.PI / 2], [52, 109.5, Math.PI / 2], [-16, -109.6, -Math.PI / 2], [22, -109.6, -Math.PI / 2], [109.6, 62, Math.PI],
    ];
    const [fx, fz] = toWorld(SHOPS.find((p) => p.id === "fire")!, -8.3, -7.4);
    parked.push([fx, fz, Math.PI / 2, "truck", "#c01d14"]);
    parked.filter((_, i) => this.rich || i < 5 || i === 8 || i === 17).forEach(([x, z, h, kind, color], i) => {
      const c = new Car(color ?? CAR_COLORS[(i * 2 + 1) % CAR_COLORS.length], this.mats, this.carLights, { kind });
      c.place(x, groundHeight(x, z), z, h);
      this.scene.add(c.root);
      this.blockCar(x, z, h, c);
    });
    for (const s of [TAXI, { x: 109.6, z: 25, rot: Math.PI }]) {
      const taxi = new Car("#f2b705", this.mats, this.carLights, { taxi: true });
      taxi.place(s.x, 0, s.z, s.rot);
      this.scene.add(taxi.root);
      this.blockCar(s.x, s.z, s.rot, taxi);
    }
    this.car = new Car("#0e7490", this.mats, this.carLights);
    this.car.place(PLAYER_CAR.x, 0, PLAYER_CAR.z, PLAYER_CAR.rot);
    this.scene.add(this.car.root);

    const routes: [number, number, number, VehicleKind?][] = [[0, 0, 0.1], [0, 0, 0.6], [-1, -1, 0.3], [1, -1, 0.8], [1, 1, 0.2], [-1, 1, 0.55], [0, -1, 0.4], [0, 1, 0.9], [1, 0, 0.7], [-1, 0, 0.05], [0, -2, 0.2], [0, 1, 0.35, "bus"], [0, -2, 0.7, "bus"], [-2, 0, 0.75], [-1, -2, 0.5], [1, -2, 0.1], [-2, 1, 0.3], [-2, -1, 0.6]];
    routes.filter((_, i) => this.rich || i % 3 === 0 || i === 11).forEach(([bx, bz, t, kind], i) => {
      const car = new Car(kind ? "#0f766e" : CAR_COLORS[i % CAR_COLORS.length], this.mats, this.carLights, { taxi: i === 3, kind });
      this.scene.add(car.root);
      this.traffic.push({ car, block: [bx, bz], t, speed: 0, cruise: kind ? 6 : 6.5 + (i % 4) });
    });

    // Planes: two at the gates, one that takes off again and again
    const gate = [[WORLD.east + 34, -5], [WORLD.east + 36, -62]];
    for (const [x, z] of gate) { const p = airliner(this.mats, this.carLights.glass, z < -20 ? "#b3122f" : "#1d4ed8"); p.root.position.set(x, 0.01, z); p.root.rotation.y = -Math.PI / 2; this.scene.add(p.root); }
    this.jet = airliner(this.mats, this.carLights.glass);
    this.scene.add(this.jet.root);
  }

  private blockCar(x: number, z: number, h: number, c: Car) {
    const along = Math.abs(Math.sin(h)) > 0.5, w = along ? c.len + 0.1 : c.wid + 0.05, d = along ? c.wid + 0.05 : c.len + 0.1;
    this.city.colliders.push({ x0: x - w / 2, x1: x + w / 2, y0: 0, y1: c.len > 5 ? 2.9 : 1.5, z0: z - d / 2, z1: z + d / 2 });
  }

  /** Rolls north along the runway, climbs out over the hills, and starts over. */
  private moveJet(t: number) {
    const jet = this.jet!, T = 80, u = t % T, x = WORLD.east + 123.5, V = 74, lift = 17;
    jet.root.visible = u < 48;
    if (!jet.root.visible) return;
    const roll = Math.max(0, u - 4), a = V / lift, run = roll < lift ? (a * roll * roll) / 2 : (V * lift) / 2 + V * (roll - lift), air = Math.max(0, roll - lift + 1.5), climb = THREE.MathUtils.smoothstep(air, 0, 5);
    jet.root.position.set(x, 0.01 + climb * air * 11.5, 92 - run);
    jet.root.rotation.set(-0.21 * climb, Math.PI, 0, "YXZ");
    jet.gear.visible = air < 6;
  }

  private still: { person: Person; close: number }[] = [];
  /** Queues everyone who is not part of a dialogue, and the animals. */
  private queueCrowd() {
    const circle = (x: number, z: number, r: number) => (p: THREE.Vector3) => Math.hypot(p.x - x, p.z - z) / r;
    for (const c of STILL) {
      if (!this.rich && !c.first) continue;
      const plan = c.shop && SHOPS.find((p) => p.id === c.shop)!, [x, z] = plan ? toWorld(plan, c.x, c.z) : [c.x, c.z];
      this.tasks.push({ near: circle(x, z, 75), load: async () => {
        const person = await Person.create(c.model, c.sex);
        if (this.disposed) return;
        person.root.position.set(x, groundHeight(x, z) + 0.02, z);
        person.root.rotation.y = (plan ? plan.rot : 0) + c.rot;
        person.play(c.motion, 0);
        this.scene.add(person.root);
        this.still.push({ person, close: c.motion === "sit" ? 45 : 60 });
      } });
    }
    const near: [number, number][] = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [0, 0], [0, -1]];
    WALKERS.forEach((w, i) => { if (this.rich || i < 7) this.queueWalker({ ...w, path: () => ring(...near[i % 7], 26.6 + (i % 3) * 0.55), at: (i * 0.37) % 1, back: i % 2 === 0 }, near[i % 7]); });
    LOCALS.forEach((w, i) => { if (this.rich || i % 2 === 0) this.queueWalker(w); });
    for (const h of HABITATS) this.tasks.push({ near: circle(h.x, h.z, h.r), load: async () => {
      const pets = await h.load();
      if (this.disposed) return;
      for (const p of pets) { this.scene.add(p.root); this.pets.push(p); }
    } });
  }
  private queueWalker(w: (typeof LOCALS)[number], block?: [number, number]) {
    const path = w.path(), t = w.at ?? 0, start = path.at(t), gait = w.run ? "run" : "walk", i = this.walkers.length + this.tasks.length;
    const speed = CLIP_SPEED[w.sex][gait] * (0.92 + (i % 4) * 0.05);
    this.tasks.push({ near: (p) => Math.hypot(p.x - (block ? block[0] * PITCH : start.x), p.z - (block ? block[1] * PITCH : start.z)) / 125, load: async () => {
      const person = await Person.create(w.model, w.sex);
      if (this.disposed) return;
      person.play(gait, 0, speed / CLIP_SPEED[w.sex][gait]);
      this.scene.add(person.root);
      this.walkers.push({ id: `w-${w.name}`, sex: w.sex, name: w.name, person, path, t, dir: w.back ? -1 : 1, speed, gait, quiet: !!w.quiet, paused: 0 });
    } });
  }

  private addMarker() {
    const mat = new THREE.MeshBasicMaterial({ color: "#facc15", transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 7, 24, 1, true).translate(0, 3.5, 0), mat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#facc15" }));
    this.marker.add(beam, ring);
    this.marker.visible = false;
    this.scene.add(this.marker);
  }

  // ─── Public controls ─────────────────────────────────────────────────

  setTarget(target: { npc?: string; place: PlaceId } | null) {
    this.marker.visible = !!target;
    if (!target) return;
    const s: Spot = target.npc && !insideShop(NPC_SPOTS[target.npc].x, NPC_SPOTS[target.npc].z) ? NPC_SPOTS[target.npc] : doorOf(target.place);
    this.marker.position.set(s.x, groundHeight(s.x, s.z) + 0.05, s.z);
  }

  /** A tired hero can walk but not run. */
  setTired(on: boolean) {
    this.tired = on;
  }
  setPaused(on: boolean) {
    this.paused = on;
    this.keys.clear();
  }

  setStick(x: number, y: number, run = false) {
    this.stick = { x, y };
    this.running = run;
  }

  teleport(id: PlaceId) {
    if (this.driving) this.toggleCar();
    this.riding = null;
    const d = doorOf(id);
    this.pos.set(d.x, groundHeight(d.x, d.z), d.z);
    this.facing = d.rot;
    this.yaw = d.rot + Math.PI;
    this.snap = true;
  }

  /** Turns both people to face each other and frames the NPC. */
  startTalk(id: string) {
    const npc = this.npcs.find((n) => n.id === id);
    const walker = this.walkers.find((w) => w.id === id);
    const person = npc?.person ?? walker?.person;
    if (!person) return;
    if (walker) walker.paused = Infinity;
    const { x, z } = person.root.position;
    this.talking = { person, x, z };
    this.velocity = 0;
    this.keys.clear();
    this.facing = Math.atan2(x - this.pos.x, z - this.pos.z);
    this.hero.play("idle", 0.3);
    person.smile = 0.6;
    person.play("wave", 0.25, 1.15, "listen");
    this.setPrompt(null);
  }

  endTalk() {
    const t = this.talking;
    if (!t) return;
    t.person.hush();
    const npc = this.npcs.find((n) => n.person === t.person);
    const walker = this.walkers.find((w) => w.person === t.person);
    t.person.smile = 0.35;
    if (walker) { walker.paused = 0.4; walker.person.play(walker.gait, 0.4, walker.speed / CLIP_SPEED[walker.sex][walker.gait]); }
    else if (npc) t.person.play("idle", 0.4);
    this.talking = null;
    this.snap = true;
    this.renderer.domElement.focus({ preventScroll: true });
  }

  /** The other person speaks for about `seconds`. */
  npcSays(text: string, seconds: number, mood: "good" | "ok" | "rude" = "ok") {
    const p = this.talking?.person;
    if (!p) return;
    p.say(text, seconds);
    p.smile = mood === "rude" ? 0 : mood === "good" ? 0.8 : 0.45;
    const talk: Motion[] = ["talk", "talk2", "talk3"];
    p.play(mood === "rude" ? "no" : seconds < 1.6 ? "yes" : talk[Math.floor(Math.random() * 3)], 0.3, 1, "listen");
  }
  npcListens() {
    this.talking?.person.hush();
    this.talking?.person.play("listen", 0.4);
  }
  heroSays(text: string, seconds: number) {
    this.hero.say(text, seconds);
    this.hero.play("talk3", 0.25);
    window.setTimeout(() => { if (this.talking) this.hero.play("idle", 0.4); }, seconds * 1000);
  }
  cheer() {
    if (!this.driving && !this.talking) this.hero.play("cheer", 0.25);
  }

  /** Puts a coffee cup in the hero's hand for a minute. */
  holdCup() {
    const hand = this.hero.bone("Bip01_R_Hand");
    if (!hand) return;
    this.held?.removeFromParent();
    const cup = new THREE.Group();
    const add = (g: THREE.BufferGeometry, c: string) => { const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })); o.castShadow = true; cup.add(o); };
    add(new THREE.CylinderGeometry(4.2, 3.2, 11, 20), "#f8f5ef");
    add(new THREE.CylinderGeometry(4.1, 3.7, 5, 20), "#8a5a33");
    add(new THREE.CylinderGeometry(4.4, 4.5, 1.2, 20).translate(0, 5.8, 0), "#2b2b2b");
    // Bone space is in centimetres; +x runs along the fingers.
    cup.position.set(9, 4.5, 0);
    cup.rotation.set(0, 0, Math.PI / 2);
    cup.rotation.order = "ZYX";
    hand.add(cup);
    this.held = cup;
    this.heldUntil = this.timer.getElapsed() + 60;
  }

  interact() {
    return this.prompt;
  }

  /** Steps into the lowest cabin of the big wheel, or back onto the pier. */
  toggleWheel() {
    if (this.riding === null) {
      this.riding = this.sea.lowest(this.timer.getElapsed());
      this.yaw = 0; this.pitch = 0.05; // face the city
      this.velocity = 0;
    } else {
      this.riding = null;
      this.pos.set(0, groundHeight(0, WHEEL.z - 5), WHEEL.z - 5);
      this.facing = Math.PI; this.yaw = 0;
    }
    this.snap = true;
    this.setPrompt(null);
  }

  toggleCar() {
    if (this.driving) {
      const side = this.car.heading + Math.PI / 2;
      for (const s of [1, -1]) {
        const x = this.car.root.position.x + Math.sin(side) * 1.7 * s, z = this.car.root.position.z + Math.cos(side) * 1.7 * s;
        if (this.free(x, z, 0.35) || s === -1) { this.pos.set(x, groundHeight(x, z), z); break; }
      }
      this.car.speed = 0;
      this.driving = false;
      this.facing = this.car.heading;
      this.hero.root.visible = true;
      this.hero.play("idle", 0);
    } else {
      this.driving = true;
      this.hero.root.visible = false;
      this.yaw = this.car.heading + Math.PI;
      this.setPrompt(null);
    }
  }

  // ─── Input ───────────────────────────────────────────────────────────

  private onKey = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement;
    if (/INPUT|TEXTAREA|SELECT/.test(el.tagName)) return;
    const down = e.type === "keydown";
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code) && el.tagName !== "BUTTON") e.preventDefault();
    if (down) this.keys.add(e.code);
    else this.keys.delete(e.code);
    if (down && e.code === "Space" && !this.jump && this.riding === null && !this.driving && !this.talking && el.tagName !== "BUTTON") this.jump = 4.2;
  };
  private onBlur = () => this.keys.clear();
  private drag: { id: number; x: number; y: number } | null = null;
  private onDown = (e: PointerEvent) => {
    this.renderer.domElement.focus({ preventScroll: true });
    if (this.drag) return;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { this.renderer.domElement.setPointerCapture(e.pointerId); } catch { /* pointer already released */ }
  };
  private onMove = (e: PointerEvent) => {
    if (!this.drag || this.drag.id !== e.pointerId) return;
    const k = e.pointerType === "touch" ? 0.0065 : 0.0048;
    this.yaw -= (e.clientX - this.drag.x) * k;
    this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - this.drag.y) * k * 0.7, -0.25, 1.15);
    this.drag.x = e.clientX; this.drag.y = e.clientY;
    this.lastLook = this.timer.getElapsed();
  };
  private onUp = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) this.drag = null; };
  private onWheel = (e: WheelEvent) => { e.preventDefault(); this.zoom = THREE.MathUtils.clamp(this.zoom + Math.sign(e.deltaY) * 0.4, 1.8, 8); };

  private bind() {
    const c = this.renderer.domElement;
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKey);
    window.addEventListener("blur", this.onBlur);
    c.addEventListener("pointerdown", this.onDown);
    c.addEventListener("pointermove", this.onMove);
    c.addEventListener("pointerup", this.onUp);
    c.addEventListener("pointercancel", this.onUp);
    c.addEventListener("wheel", this.onWheel, { passive: false });
  }
  private unbind() {
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKey);
    window.removeEventListener("blur", this.onBlur);
  }

  private axis() {
    const k = this.keys, on = (...c: string[]) => (c.some((x) => k.has(x)) ? 1 : 0);
    const x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft") + this.stick.x;
    const y = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") + this.stick.y;
    return { x: THREE.MathUtils.clamp(x, -1, 1), y: THREE.MathUtils.clamp(y, -1, 1) };
  }

  // ─── Simulation ──────────────────────────────────────────────────────

  private free(x: number, z: number, r: number) {
    return !this.city.colliders.near(x, z, r).some((b) => b.y0 < 1.5 && b.y1 > 0.4 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  }

  /** Pushes a circle out of every box it overlaps. Returns true when something was hit. */
  private collide(p: THREE.Vector3, r: number, extra: Box[] = []) {
    let hit = false;
    for (const list of [this.city.colliders.near(p.x, p.z, r), extra]) for (const b of list) {
      if (b.y0 > 1.5 || b.y1 < 0.4) continue;
      const cx = THREE.MathUtils.clamp(p.x, b.x0, b.x1), cz = THREE.MathUtils.clamp(p.z, b.z0, b.z1);
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
      else {
        const out = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], i = out.indexOf(Math.min(...out));
        if (i === 0) p.x = b.x0 - r; else if (i === 1) p.x = b.x1 + r; else if (i === 2) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
    clampToWorld(p, r);
    return hit;
  }

  private walk(dt: number) {
    const a = this.axis(), len = Math.min(1, Math.hypot(a.x, a.y));
    const run = (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || this.running) && !this.tired;
    const target = len < 0.08 || this.talking ? 0 : run ? 4.4 : 1.75 * Math.max(0.6, len);
    this.velocity += (target - this.velocity) * Math.min(1, dt * 9);
    if (target > 0) {
      // Camera looks along -(sin yaw, cos yaw); steer relative to that.
      const want = Math.atan2(-a.y * Math.sin(this.yaw) + a.x * Math.cos(this.yaw), -a.y * Math.cos(this.yaw) - a.x * Math.sin(this.yaw));
      this.facing += angleTo(this.facing, want) * Math.min(1, dt * 11);
      if (this.timer.getElapsed() - this.lastLook > 1.4 && a.y > 0.3) this.yaw += angleTo(this.yaw, this.facing + Math.PI) * Math.min(1, dt * 0.9);
    }
    if (this.velocity > 0.02) {
      this.pos.x += Math.sin(this.facing) * this.velocity * dt;
      this.pos.z += Math.cos(this.facing) * this.velocity * dt;
    }
    const people: Box[] = [];
    for (const p of [...this.npcs, ...this.walkers, ...this.still]) {
      if (!p.person) continue;
      const q = p.person.root.position;
      if (Math.abs(q.x - this.pos.x) < 1.5 && Math.abs(q.z - this.pos.z) < 1.5) people.push({ x0: q.x - 0.12, x1: q.x + 0.12, y0: 0, y1: 1.8, z0: q.z - 0.12, z1: q.z + 0.12 });
    }
    for (const t of this.traffic) people.push(carBox(t.car));
    people.push(carBox(this.car));
    this.collide(this.pos, 0.3, people);

    const ground = groundHeight(this.pos.x, this.pos.z);
    if (this.jump || this.height > 0) {
      this.height += this.jump * dt; this.jump -= 12 * dt;
      if (this.height <= 0) { this.height = 0; this.jump = 0; }
    }
    this.pos.y += (ground - this.pos.y) * Math.min(1, dt * 14);
    this.hero.root.position.set(this.pos.x, this.pos.y + this.height, this.pos.z);
    this.hero.root.rotation.y = this.facing;
    if (!this.talking) {
      const s = CLIP_SPEED[this.hero.sex];
      if (this.velocity > 2.6) this.hero.play("run", 0.22, this.velocity / s.run);
      else if (this.velocity > 0.25) this.hero.play("walk", 0.22, this.velocity / s.walk);
      else if (["run", "walk"].includes(this.hero.motion)) this.hero.play("idle", 0.28);
    }
    if (this.held && this.timer.getElapsed() > this.heldUntil) { this.held.removeFromParent(); this.held = null; }
  }

  private drive(dt: number) {
    const a = this.axis(), c = this.car, p = c.root.position;
    const brake = this.keys.has("Space");
    const max = a.y < 0 ? -6 : 19;
    if (brake) c.speed -= Math.sign(c.speed) * Math.min(Math.abs(c.speed), 18 * dt);
    else if (a.y) c.speed += (max * Math.abs(a.y) - c.speed) * Math.min(1, dt * (Math.sign(a.y) === Math.sign(c.speed) || Math.abs(c.speed) < 1 ? 0.6 : 2.4));
    else c.speed -= c.speed * Math.min(1, dt * 0.8);
    // Never run anyone over: the car stops for people.
    const ahead = [...this.walkers.map((w) => w.person.root.position), ...this.npcs.map((n) => n.person?.root.position), ...this.still.map((w) => w.person.root.position)];
    for (const q of ahead) {
      if (!q) continue;
      const dx = q.x - p.x, dz = q.z - p.z, f = dx * Math.sin(c.heading) + dz * Math.cos(c.heading), s = Math.abs(dx * Math.cos(c.heading) - dz * Math.sin(c.heading));
      if (s < 1.35 && ((c.speed > 0 && f > 0 && f < 3.4 + c.speed * 0.5) || (c.speed < 0 && f < 0 && f > -4))) c.speed *= Math.max(0, 1 - dt * 14);
    }
    c.steer += (-a.x - c.steer) * Math.min(1, dt * 6);
    const grip = THREE.MathUtils.clamp(c.speed / 5, -1, 1);
    c.heading += c.steer * grip * (1.75 - Math.min(1, Math.abs(c.speed) / 26)) * dt;
    const old = p.clone();
    p.x += Math.sin(c.heading) * c.speed * dt;
    p.z += Math.cos(c.heading) * c.speed * dt;
    const others = this.traffic.map((t) => carBox(t.car));
    for (const off of [1.35, -1.35]) {
      const probe = new THREE.Vector3(p.x + Math.sin(c.heading) * off, 0, p.z + Math.cos(c.heading) * off), before = probe.clone();
      if (this.collide(probe, 0.95, others)) { p.x += probe.x - before.x; p.z += probe.z - before.z; c.speed *= 1 - Math.min(0.9, dt * 9); }
    }
    if (!Number.isFinite(p.x + p.z)) p.copy(old);
    // The car stops at the edge of the city and at the water, like people do.
    const x = p.x, z = p.z;
    clampToWorld(p, 1.2);
    if (p.x !== x || p.z !== z) c.speed *= 1 - Math.min(0.9, dt * 9);
    p.y += (groundHeight(p.x, p.z) - p.y) * Math.min(1, dt * 10);
    c.root.rotation.y = c.heading;
    c.animate(dt);
    this.pos.copy(p);
    this.facing = c.heading;
    if (this.timer.getElapsed() - this.lastLook > 1.2) this.yaw += angleTo(this.yaw, c.heading + Math.PI) * Math.min(1, dt * 2.6);
  }

  private moveTraffic(dt: number) {
    const R = 33, corner = 5;
    for (const t of this.traffic) {
      const p = t.car.root.position, h = t.car.heading;
      let want = t.cruise;
      const see = (x: number, z: number, pad: number) => {
        const dx = x - p.x, dz = z - p.z, f = dx * Math.sin(h) + dz * Math.cos(h), s = Math.abs(dx * Math.cos(h) - dz * Math.sin(h));
        const gap = 2.8 + t.car.len / 2;
        if (f > 0 && f < gap + 6 && s < pad) want = Math.min(want, Math.max(0, (f - gap) * 1.4));
      };
      see(this.pos.x, this.pos.z, this.driving ? 2 : 1.5);
      if (!this.driving) see(this.car.root.position.x, this.car.root.position.z, 1.7);
      for (const o of this.traffic) if (o !== t) see(o.car.root.position.x, o.car.root.position.z, 1.6);
      t.speed += (want - t.speed) * Math.min(1, dt * (want < t.speed ? 4 : 1));
      t.t = (t.t + (t.speed * dt) / (R * 8)) % 1;
      const q = ringPoint(R, corner, t.t);
      const nh = Math.atan2(q.dx, q.dz);
      t.car.speed = t.speed;
      t.car.steer = THREE.MathUtils.clamp(angleTo(h, nh) * 8, -1, 1);
      t.car.place(t.block[0] * PITCH + q.x, 0, t.block[1] * PITCH + q.z, nh);
      const far = p.distanceToSquared(this.pos) > 150 * 150;
      t.car.root.visible = !far;
      if (!far) t.car.animate(dt);
    }
  }

  private movePeople(dt: number) {
    const cam = this.camera.position;
    for (const w of this.walkers) {
      const root = w.person.root, d = Math.hypot(root.position.x - this.pos.x, root.position.z - this.pos.z);
      if (w.paused !== Infinity && w.paused > 0) w.paused -= dt;
      const blocked = !this.driving && d < 0.95;
      if (w.paused <= 0 && !blocked) {
        if (w.person.motion !== w.gait) w.person.play(w.gait, 0.3, w.speed / CLIP_SPEED[w.sex][w.gait]);
        w.t = (w.t + (w.dir * w.speed * dt) / w.path.length + 1) % 1;
      } else if (blocked && w.paused <= 0 && w.person.motion === w.gait) w.person.play("idle", 0.3);
      const q = w.path.at(w.t), { x, z } = q;
      root.position.set(x, groundHeight(x, z), z);
      const h = this.talking?.person === w.person ? Math.atan2(this.pos.x - x, this.pos.z - z) : Math.atan2(q.dx * w.dir, q.dz * w.dir);
      root.rotation.y += angleTo(root.rotation.y, h) * Math.min(1, dt * 6);
      const far = Math.hypot(x - cam.x, z - cam.z);
      root.visible = far < (this.rich ? 85 : 55);
      if (root.visible) w.person.update(dt, far < 12);
    }
    for (const n of this.npcs) {
      if (!n.person) continue;
      const far = Math.hypot(n.x - cam.x, n.z - cam.z);
      n.person.root.visible = far < 60;
      if (!n.person.root.visible) continue;
      const close = Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < 3.6 && !this.driving;
      const h = close ? Math.atan2(this.pos.x - n.x, this.pos.z - n.z) : n.home;
      n.person.root.rotation.y += angleTo(n.person.root.rotation.y, h) * Math.min(1, dt * 4);
      n.tag.visible = far < 14 && !this.talking;
      n.person.update(dt, far < 12);
    }
    for (const { person: p, close } of this.still) {
      const far = p.root.position.distanceTo(cam);
      p.root.visible = far < close;
      if (p.root.visible) p.update(dt, far < 8);
    }
    const t = this.timer.getElapsed();
    for (const p of this.pets) {
      p.root.visible = Math.hypot(p.x - cam.x, p.z - cam.z) < p.far;
      if (p.root.visible) p.update(Math.min(dt, 0.1), t, this.pos);
    }
    if (!this.driving && this.riding === null) this.hero.update(dt, true);
  }

  private moveCamera(dt: number) {
    const aim = new THREE.Vector3(), want = new THREE.Vector3(), riding = this.riding !== null;
    if (this.riding !== null) {
      this.sea.cabin(this.riding, this.timer.getElapsed(), want);
      aim.set(want.x - Math.sin(this.yaw) * Math.cos(this.pitch), want.y - Math.sin(this.pitch), want.z - Math.cos(this.yaw) * Math.cos(this.pitch));
      this.snap = true;
    } else if (this.talking) {
      // Over-the-shoulder shot of the person speaking.
      const { x, z, person } = this.talking;
      const head = person.bone("Bip01_Head")?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(x, 1.65, z);
      const back = new THREE.Vector3(this.pos.x - x, 0, this.pos.z - z);
      const dist = Math.max(0.01, back.length());
      back.divideScalar(dist);
      const side = new THREE.Vector3(back.z, 0, -back.x);
      const tall = this.camera.aspect < 0.8; // phones held upright: step back so the face fits above the panel
      const reach = tall ? 2.5 : Math.min(1.95, Math.max(1.3, dist * 0.84));
      want.set(x, head.y + 0.06, z).addScaledVector(back, reach).addScaledVector(side, tall ? 0.2 : 0.42);
      aim.set(x, head.y - (tall ? 0.1 : 0.16), z).addScaledVector(side, tall ? 0 : -0.12);
    } else {
      const car = this.driving;
      const inside = !car && insideShop(this.pos.x, this.pos.z);
      const dist = car ? 6.4 + Math.abs(this.car.speed) * 0.09 : inside ? Math.min(this.zoom, inside.h ? 4 : 3.1) : this.zoom;
      const pitch = car ? Math.max(0.12, this.pitch) : inside ? Math.min(this.pitch, 0.42) : this.pitch;
      aim.copy(this.pos); aim.y += car ? 1.25 : 1.55 + this.height * 0.5;
      const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
      if (!car) aim.addScaledVector(new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), 0.32);
      want.copy(aim).addScaledVector(dir, this.sight(aim, dir, dist));
      want.y = Math.max(want.y, groundHeight(want.x, want.z) + 0.25);
      if (inside) want.y = Math.min(want.y, (inside.h ?? 3.95) - 0.4);
    }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * (this.talking ? 5 : 14));
    this.camPos.lerp(want, k);
    this.camAim.lerp(aim, k);
    this.snap = false;
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camAim);
    // Keep the speaker clear of the dialogue panel: beside it on wide screens, above it on phones.
    const w = this.host.clientWidth, h = this.host.clientHeight, wide = w >= 640;
    const sx = this.talking && wide ? -Math.min(500, w * 0.42) / 2 : 0, sy = this.talking && !wide ? h * 0.3 : 0;
    this.shift.x += (sx - this.shift.x) * k; this.shift.y += (sy - this.shift.y) * k;
    if (Math.abs(this.shift.x) + Math.abs(this.shift.y) > 0.5) this.camera.setViewOffset(w, h, this.shift.x, this.shift.y, w, h);
    else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    const fov = this.talking ? 38 : riding ? 66 : this.driving ? 60 + Math.abs(this.car.speed) * 0.5 : 58;
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 5); this.camera.updateProjectionMatrix(); }
    // Do not look through the back of our own head in tight corners.
    this.hero.root.visible = !riding && !this.driving && !this.talking && this.camPos.distanceTo(aim) > 0.7;
  }

  /** How far the camera can go before it would enter a wall. */
  private sight(from: THREE.Vector3, dir: THREE.Vector3, max: number) {
    let best = max;
    const pad = 0.18;
    for (const b of this.city.colliders.near(from.x + (dir.x * max) / 2, from.z + (dir.z * max) / 2, max / 2 + 0.5)) {
      let t0 = 0, t1 = best;
      const axes: [number, number, number, number][] = [[from.x, dir.x, b.x0 - pad, b.x1 + pad], [from.y, dir.y, b.y0 - pad, b.y1 + pad], [from.z, dir.z, b.z0 - pad, b.z1 + pad]];
      let miss = false;
      for (const [o, d, lo, hi] of axes) {
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { miss = true; break; } continue; }
        const a = (lo - o) / d, c = (hi - o) / d;
        t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
        if (t0 > t1) { miss = true; break; }
      }
      if (!miss && t0 > 0.02) best = Math.min(best, t0);
    }
    return Math.max(0.45, best);
  }

  private findPrompt() {
    if (this.talking) return this.setPrompt(null);
    if (this.riding !== null) return this.setPrompt({ kind: "wheel", id: "wheel-off", name: "Rời vòng quay" });
    if (this.driving) return this.setPrompt({ kind: "car", id: "car", name: "Xuống xe" });
    let best: Prompt = null, bestD = 2.75;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - this.pos.x, n.z - this.pos.z);
      if (n.person && d < bestD) { bestD = d; best = { kind: "npc", id: n.id, name: n.name }; }
    }
    if (!best) {
      bestD = 2.1;
      for (const w of this.walkers) {
        if (w.quiet) continue;
        const d = Math.hypot(w.person.root.position.x - this.pos.x, w.person.root.position.z - this.pos.z);
        if (d < bestD) { bestD = d; best = { kind: "walker", id: w.id, name: w.name }; }
      }
      const c = this.car.root.position, d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
      if (d < 2.9 && (!best || d < bestD + 0.6)) best = { kind: "car", id: "car", name: "Lái xe" };
      if (!best) {
        const stop = BUS_STOPS.find((b) => Math.hypot(b.x - this.pos.x, b.z - this.pos.z) < 2.7);
        if (stop) best = { kind: "bus", id: stop.id, name: "Đi xe buýt" };
        else if (Math.hypot(WHEEL.x - this.pos.x, WHEEL.z - 4.6 - this.pos.z) < 2.4) best = { kind: "wheel", id: "wheel", name: "Lên vòng quay" };
      }
    }
    this.setPrompt(best);
  }
  private setPrompt(p: Prompt) {
    if (p?.id === this.prompt?.id && p?.name === this.prompt?.name) return;
    this.prompt = p;
    this.events.onPrompt(p);
  }
  walker(id: string): Walker | undefined {
    return this.walkers.find((w) => w.id === id);
  }

  private frame(dt: number) {
    const t = this.timer.getElapsed();
    if (!this.paused) {
      this.hour = (this.hour + dt / 75) % 24; // one game day lasts 30 minutes
      // Slow devices: several small steps keep the walking speed and collisions right.
      const steps = Math.ceil(dt / 0.05);
      for (let i = 0; i < steps; i++) {
        if (this.driving) this.drive(dt / steps);
        else if (this.riding === null) this.walk(dt / steps);
        this.moveTraffic(dt / steps);
      }
    }
    this.movePeople(dt);
    this.updateSky();
    this.moveCamera(dt);
    this.findPrompt();
    this.sky.material.uniforms.time.value = t;

    const drops = this.city.water.getObjectByName("drops") as THREE.Points;
    if (this.pos.lengthSq() < 70 * 70) {
      const at = drops.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < at.count; i++) {
        const u = (t * 0.75 + i * 0.6180339) % 1, a = i * 2.39996, r = 0.15 + u * (1.4 + (i % 5) * 0.13);
        at.setXYZ(i, Math.cos(a) * r, 1.8 + u * 3.1 - u * u * 4.4, Math.sin(a) * r);
      }
      at.needsUpdate = true;
    }
    this.sea.update(t, dt, Math.min(1, this.mats.facades[0].emissiveIntensity / 1.1), this.pos.z > 80);
    this.moveJet(t);
    this.marker.rotation.y = t;
    this.marker.scale.setScalar(1 + Math.sin(t * 3) * 0.06);

    this.indoors += ((!this.driving && insideShop(this.pos.x, this.pos.z) ? 1 : 0) - this.indoors) * Math.min(1, dt * 3);
    // A few real lights follow the player: shop interior by day, street lamps by night.
    const inside = !this.driving && insideShop(this.pos.x, this.pos.z), night = Math.min(1, this.mats.facades[0].emissiveIntensity);
    this.near.forEach((l, i) => {
      if (inside) {
        const c = Math.round(Math.cos(inside.rot)), n = Math.round(Math.sin(inside.rot)), lx = (i - 1) * inside.w * 0.3, lz = -inside.d * (i === 1 ? 0.72 : 0.4);
        l.position.set(inside.x + lx * c + lz * n, inside.h ? inside.h - 0.9 : 3.3, inside.z - lx * n + lz * c);
        l.intensity = 17 * this.indoors * (inside.h ? 0.9 + inside.h * 0.32 : 1);
      } else if (this.lampsNear[i]) {
        l.position.copy(this.lampsNear[i]);
        l.intensity = night * 42;
      }
    });

    if (t > this.hudAt) {
      this.hudAt = t + 0.12;
      this.stream();
      this.lampsNear = this.city.lamps.filter((l) => l.distanceToSquared(this.pos) < 1600).sort((a, b) => a.distanceToSquared(this.pos) - b.distanceToSquared(this.pos)).slice(0, 3);
      const reach = this.riding !== null ? 260 : this.rich ? 115 : 70;
      for (const c of this.city.chunks) c.detail.visible = chunkDistance(c, this.camera.position.x, this.camera.position.z) < reach;
      this.events.onHud({ x: this.pos.x, z: this.pos.z, heading: this.facing, hour: this.hour, speed: this.driving ? Math.abs(this.car.speed) * 3.6 : 0, driving: this.driving, place: insideShop(this.pos.x, this.pos.z)?.id ?? null });
    }
  }

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    this.timer.update();
    const real = this.timer.getDelta();
    this.frame(Math.min(0.4, real));
    this.tune(real); // before drawing: a new size clears the picture
    this.renderer.render(this.scene, this.camera);
  };

  /** Drops resolution, then shadows, when the device cannot keep up. */
  private slow = { time: 0, frames: 0, level: 0 };
  private tune(real: number) {
    const s = this.slow;
    if (real > 1 || document.hidden) { s.time = s.frames = 0; return; } // tab switch, not a slow frame
    s.time += real; s.frames++;
    if (s.time < 4) return;
    const fps = s.frames / s.time;
    s.time = s.frames = 0;
    if (fps > 27 || s.level >= 3) return;
    s.level++;
    if (s.level === 1) this.renderer.setPixelRatio(Math.min(1, window.devicePixelRatio));
    else if (s.level === 2) { this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.renderer.setPixelRatio(0.8); }
    else { this.sun.castShadow = false; this.rich = false; }
    this.resize();
  }

  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}

/** Point on a rounded square, walked so that the block is always on the right-hand side. */
function ringPoint(R: number, corner: number, t: number) {
  const side = Math.floor(t * 4) % 4, u = (t * 4) % 1;
  let along = R - u * 2 * R, across = R; // south side, heading west
  let dAlong = -1, dAcross = 0;
  const edge = R - corner;
  if (along < -edge || along > edge) {
    // Quarter circle at each end of the side.
    const s = along > 0 ? 1 : -1, k = (Math.abs(along) - edge) / corner, a = (k * Math.PI) / 4;
    along = s * (edge + Math.sin(a) * corner); across = edge + Math.cos(a) * corner;
    dAlong = -Math.cos(a); dAcross = s > 0 ? Math.sin(a) : -Math.sin(a);
  }
  const p = { x: along, z: across, dx: dAlong, dz: dAcross };
  for (let i = 0; i < side; i++) { const { x, z, dx, dz } = p; p.x = -z; p.z = x; p.dx = -dz; p.dz = dx; }
  return p;
}

function carBox(c: Car): Box {
  const { x, z } = c.root.position, s = Math.abs(Math.sin(c.heading)), k = Math.abs(Math.cos(c.heading));
  const w = (s * c.len + k * c.wid) / 2, d = (k * c.len + s * c.wid) / 2;
  return { x0: x - w, x1: x + w, y0: 0, y1: 1.5, z0: z - d, z1: z + d };
}

function nameTag(name: string, role: string) {
  const t = panelTexture(512, 144, (c, W) => {
    c.textAlign = "center";
    c.fillStyle = "rgba(2,6,23,.62)"; c.beginPath(); c.roundRect(W * 0.08, 2, W * 0.84, 138, 34); c.fill();
    c.fillStyle = "#fff"; c.font = '800 62px "Be Vietnam Pro", system-ui, sans-serif'; c.fillText(name, W / 2, 62);
    c.fillStyle = "#fde68a"; c.font = '600 36px "Be Vietnam Pro", system-ui, sans-serif'; c.fillText(role, W / 2, 114);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(1.2, 0.34, 1);
  s.renderOrder = 5;
  return s;
}
