import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import type { Hero, PlaceId, Sex } from "@/lib/game/types";
import { NPCS } from "@/lib/game/npcs";
import type { Box } from "./batch";
import { buildCity, type City } from "./city";
import { createMaterials, panelTexture, type Materials } from "./materials";
import { CLIP_SPEED, Person, loadMotion, type Motion } from "./people";
import { Car } from "./vehicles";
import { EDGE, NPC_SPOTS, PITCH, PLAYER_CAR, SHOPS, SPAWN, TAXI, doorOf, groundHeight, insideShop, toWorld } from "./layout";

export type Prompt = { kind: "npc" | "walker"; id: string; name: string } | { kind: "car"; id: "car"; name: string } | null;
export type Hud = { x: number; z: number; heading: number; hour: number; speed: number; driving: boolean; place: PlaceId | null };
export type Walker = { id: string; sex: Sex; name: string };
export type GameEvents = { onPrompt: (p: Prompt) => void; onHud: (h: Hud) => void; onProgress: (ratio: number, label: string) => void };

type WalkerState = Walker & { person: Person; block: [number, number]; t: number; dir: 1 | -1; ring: number; speed: number; paused: number };
type Traffic = { car: Car; block: [number, number]; t: number; speed: number; cruise: number };
type NpcState = { id: string; person: Person; home: number; tag: THREE.Sprite; x: number; z: number; sit: boolean };

const WALKERS: { model: string; sex: Sex; name: string }[] = [
  { model: "female_adult_02", sex: "f", name: "Sarah" }, { model: "male_adult_12", sex: "m", name: "Marcus" }, { model: "female_adult_09", sex: "f", name: "Helen" },
  { model: "male_adult_07", sex: "m", name: "Peter" }, { model: "female_adult_13", sex: "f", name: "Kate" }, { model: "male_adult_08", sex: "m", name: "Ryan" },
  { model: "business_male_02", sex: "m", name: "Mr. Hall" }, { model: "female_adult_07", sex: "f", name: "Anna" }, { model: "male_adult_02", sex: "m", name: "Paul" },
  { model: "medical_female_01", sex: "f", name: "Nurse Joy" }, { model: "male_adult_06", sex: "m", name: "Leo" }, { model: "female_adult_03", sex: "f", name: "Nina" },
  { model: "gardener_male_01", sex: "m", name: "Ben" }, { model: "chef_female_01", sex: "f", name: "Chef Maria" },
];
/** Customers sitting inside: shop, chair position in shop coordinates, facing. */
const SEATED: { model: string; sex: Sex; shop: PlaceId; x: number; z: number; rot: number }[] = [
  { model: "male_adult_08", sex: "m", shop: "cafe", x: -6.15, z: -2.4, rot: Math.PI / 2 }, { model: "female_adult_13", sex: "f", shop: "cafe", x: -4.65, z: -2.4, rot: -Math.PI / 2 },
  { model: "female_adult_09", sex: "f", shop: "cafe", x: 6.15, z: -5.2, rot: -Math.PI / 2 }, { model: "business_male_02", sex: "m", shop: "restaurant", x: 5.75, z: -2.4, rot: -Math.PI / 2 },
  { model: "female_adult_02", sex: "f", shop: "restaurant", x: 3.85, z: -2.4, rot: Math.PI / 2 }, { model: "male_adult_02", sex: "m", shop: "library", x: 0.7, z: -2.6, rot: Math.PI },
  { model: "female_adult_07", sex: "f", shop: "clinic", x: -7, z: -2.7, rot: Math.PI / 2 },
];
const CAR_COLORS = ["#b3261e", "#1f4e8c", "#e8e8e6", "#22262b", "#7d8a93", "#2f6b4f", "#c7a252", "#5b2a6e", "#0f7c8f"];
const TWO_PI = Math.PI * 2;
const angleTo = (from: number, to: number) => ((((to - from) % TWO_PI) + Math.PI * 3) % TWO_PI) - Math.PI;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(58, 1, 0.12, 900);
  private sky = new Sky();
  private skyScene = new THREE.Scene();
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
    this.city = await buildCity(this.scene, this.mats, this.rich);
    if (this.disposed) return;
    step(0.4, "Đang gọi nhân vật…");
    await Promise.all([loadMotion("f"), loadMotion("m")]);
    this.hero = await Person.create(hero.model, hero.sex);
    if (this.disposed) return;
    this.scene.add(this.hero.root);
    step(0.55, "Cư dân đang tới…");
    let ready = 0;
    await Promise.all(NPCS.map(async (n) => {
      const person = await Person.create(n.model, n.sex);
      const s = NPC_SPOTS[n.id];
      person.root.position.set(s.x, groundHeight(s.x, s.z) + 0.02, s.z);
      person.root.rotation.y = s.rot;
      person.smile = 0.35;
      person.play(ready % 2 ? "idle2" : "idle", 0);
      const tag = nameTag(n.name, n.role);
      tag.position.y = 2.12;
      person.root.add(tag);
      this.scene.add(person.root);
      this.npcs.push({ id: n.id, person, home: s.rot, tag, x: s.x, z: s.z, sit: false });
      step(0.55 + (++ready / NPCS.length) * 0.35, "Cư dân đang tới…");
    }));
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
    this.loop();
    void this.addSeated().then(() => this.addWalkers()); // the street fills up while the learner is already playing
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.unbind();
    this.observer.disconnect();
    this.npcs.forEach((n) => n.person.dispose());
    this.walkers.forEach((w) => w.person.dispose());
    this.seated.forEach((p) => p.dispose());
    this.hero?.dispose();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.sky.dispose();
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
    this.scene.fog = new THREE.Fog("#c9dbe8", 90, 330);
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
    for (const f of this.mats.facades) f.emissiveIntensity = night * 1.1;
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
    const parked: [number, number, number][] = [[-14, -30.3, Math.PI / 2], [30.3, -16, 0], [30.3, 6, 0], [-9, 30.3, -Math.PI / 2], [14, 30.3, -Math.PI / 2], [-30.3, -18, Math.PI], [-39.7, 24, 0], [39.7, -24, Math.PI]];
    parked.slice(0, this.rich ? 8 : 5).forEach(([x, z, h], i) => {
      const c = new Car(CAR_COLORS[(i * 2 + 1) % CAR_COLORS.length], this.mats, this.carLights);
      c.place(x, 0, z, h);
      this.scene.add(c.root);
      this.blockCar(x, z, h);
    });
    const taxi = new Car("#f2b705", this.mats, this.carLights, { taxi: true });
    taxi.place(TAXI.x, 0, TAXI.z, TAXI.rot);
    this.scene.add(taxi.root);
    this.blockCar(TAXI.x, TAXI.z, TAXI.rot);
    this.car = new Car("#0e7490", this.mats, this.carLights);
    this.car.place(PLAYER_CAR.x, 0, PLAYER_CAR.z, PLAYER_CAR.rot);
    this.scene.add(this.car.root);

    const routes: [number, number, number][] = [[0, 0, 0.1], [0, 0, 0.6], [-1, -1, 0.3], [1, -1, 0.8], [1, 1, 0.2], [-1, 1, 0.55], [0, -1, 0.4], [0, 1, 0.9], [1, 0, 0.7], [-1, 0, 0.05]];
    routes.slice(0, this.rich ? 10 : 5).forEach(([bx, bz, t], i) => {
      const car = new Car(CAR_COLORS[i % CAR_COLORS.length], this.mats, this.carLights, { taxi: i === 3 });
      this.scene.add(car.root);
      this.traffic.push({ car, block: [bx, bz], t, speed: 0, cruise: 6.5 + (i % 4) });
    });
  }

  private blockCar(x: number, z: number, h: number) {
    const along = Math.abs(Math.sin(h)) > 0.5, w = along ? 4.5 : 1.9, d = along ? 1.9 : 4.5;
    this.city.colliders.push({ x0: x - w / 2, x1: x + w / 2, y0: 0, y1: 1.5, z0: z - d / 2, z1: z + d / 2 });
  }

  private seated: Person[] = [];
  private async addSeated() {
    for (const c of this.rich ? SEATED : SEATED.slice(0, 3)) {
      const person = await Person.create(c.model, c.sex);
      if (this.disposed) return;
      const plan = SHOPS.find((p) => p.id === c.shop)!, [x, z] = toWorld(plan, c.x, c.z);
      person.root.position.set(x, groundHeight(x, z) + 0.02, z);
      person.root.rotation.y = plan.rot + c.rot;
      person.play("sit", 0);
      this.scene.add(person.root);
      this.seated.push(person);
    }
  }

  private async addWalkers() {
    const list = WALKERS.slice(0, this.rich ? 14 : 7);
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      const person = await Person.create(w.model, w.sex);
      if (this.disposed) return;
      const near: [number, number][] = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [0, 0], [0, -1]];
      const state: WalkerState = { ...w, id: `w${i}`, person, block: near[i % 7], t: (i * 0.37) % 1, dir: i % 2 ? 1 : -1, ring: 26.6 + (i % 3) * 0.55, speed: CLIP_SPEED[w.sex].walk * (0.92 + (i % 4) * 0.06), paused: 0 };
      person.play("walk", 0, state.speed / CLIP_SPEED[w.sex].walk);
      this.scene.add(person.root);
      this.walkers.push(state);
      await new Promise((r) => setTimeout(r, 120));
    }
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
    const s = target.npc && !insideShop(NPC_SPOTS[target.npc].x, NPC_SPOTS[target.npc].z) ? NPC_SPOTS[target.npc] : doorOf(target.place);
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
    if (walker) { walker.paused = 0.4; walker.person.play("walk", 0.4, walker.speed / CLIP_SPEED[walker.sex].walk); }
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
    if (down && e.code === "Space" && !this.jump && !this.driving && !this.talking && el.tagName !== "BUTTON") this.jump = 4.2;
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
    return !this.city.colliders.some((b) => b.y0 < 1.5 && b.y1 > 0.4 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  }

  /** Pushes a circle out of every box it overlaps. Returns true when something was hit. */
  private collide(p: THREE.Vector3, r: number, extra: Box[] = []) {
    let hit = false;
    for (const list of [this.city.colliders, extra]) for (const b of list) {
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
    p.x = THREE.MathUtils.clamp(p.x, -EDGE, EDGE);
    p.z = THREE.MathUtils.clamp(p.z, -EDGE, EDGE);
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
    for (const p of [...this.npcs.map((n) => n.person), ...this.walkers.map((w) => w.person)]) {
      const q = p.root.position;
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
    const ahead = [...this.walkers.map((w) => w.person.root.position), ...this.npcs.map((n) => n.person.root.position)];
    for (const q of ahead) {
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
        if (f > 0 && f < 11 && s < pad) want = Math.min(want, Math.max(0, (f - 5) * 1.4));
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
      const far = p.distanceToSquared(this.pos) > 190 * 190;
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
        if (w.person.motion !== "walk") w.person.play("walk", 0.3, w.speed / CLIP_SPEED[w.sex].walk);
        w.t = (w.t + (w.dir * w.speed * dt) / (w.ring * 8) + 1) % 1;
      } else if (blocked && w.paused <= 0 && w.person.motion === "walk") w.person.play("idle", 0.3);
      const q = ringPoint(w.ring, 0.8, w.t);
      const x = w.block[0] * PITCH + q.x, z = w.block[1] * PITCH + q.z;
      root.position.set(x, groundHeight(x, z), z);
      const h = this.talking?.person === w.person ? Math.atan2(this.pos.x - x, this.pos.z - z) : Math.atan2(q.dx * w.dir, q.dz * w.dir);
      root.rotation.y += angleTo(root.rotation.y, h) * Math.min(1, dt * 6);
      const far = Math.hypot(x - cam.x, z - cam.z);
      root.visible = far < (this.rich ? 85 : 55);
      if (root.visible) w.person.update(dt, far < 12);
    }
    for (const n of this.npcs) {
      const far = Math.hypot(n.x - cam.x, n.z - cam.z);
      n.person.root.visible = far < 60;
      if (!n.person.root.visible) continue;
      const close = Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < 3.6 && !this.driving;
      const h = close ? Math.atan2(this.pos.x - n.x, this.pos.z - n.z) : n.home;
      n.person.root.rotation.y += angleTo(n.person.root.rotation.y, h) * Math.min(1, dt * 4);
      n.tag.visible = far < 14 && !this.talking;
      n.person.update(dt, far < 12);
    }
    for (const p of this.seated) {
      const far = p.root.position.distanceTo(cam);
      p.root.visible = far < 45;
      if (p.root.visible) p.update(dt, far < 8);
    }
    if (!this.driving) this.hero.update(dt, true);
  }

  private moveCamera(dt: number) {
    const aim = new THREE.Vector3(), want = new THREE.Vector3();
    if (this.talking) {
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
      const dist = car ? 6.4 + Math.abs(this.car.speed) * 0.09 : inside ? Math.min(this.zoom, 3.1) : this.zoom;
      const pitch = car ? Math.max(0.12, this.pitch) : inside ? Math.min(this.pitch, 0.42) : this.pitch;
      aim.copy(this.pos); aim.y += car ? 1.25 : 1.55 + this.height * 0.5;
      const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
      if (!car) aim.addScaledVector(new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), 0.32);
      want.copy(aim).addScaledVector(dir, this.sight(aim, dir, dist));
      want.y = Math.max(want.y, groundHeight(want.x, want.z) + 0.25);
      if (inside) want.y = Math.min(want.y, 3.55);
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
    const fov = this.talking ? 38 : this.driving ? 60 + Math.abs(this.car.speed) * 0.5 : 58;
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 5); this.camera.updateProjectionMatrix(); }
    // Do not look through the back of our own head in tight corners.
    this.hero.root.visible = !this.driving && !this.talking && this.camPos.distanceTo(aim) > 0.7;
  }

  /** How far the camera can go before it would enter a wall. */
  private sight(from: THREE.Vector3, dir: THREE.Vector3, max: number) {
    let best = max;
    const pad = 0.18;
    for (const b of this.city.colliders) {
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
    if (this.driving) return this.setPrompt({ kind: "car", id: "car", name: "Xuống xe" });
    let best: Prompt = null, bestD = 2.75;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - this.pos.x, n.z - this.pos.z);
      if (d < bestD) { bestD = d; best = { kind: "npc", id: n.id, name: NPCS.find((x) => x.id === n.id)!.name }; }
    }
    if (!best) {
      bestD = 2.1;
      for (const w of this.walkers) {
        const d = Math.hypot(w.person.root.position.x - this.pos.x, w.person.root.position.z - this.pos.z);
        if (d < bestD) { bestD = d; best = { kind: "walker", id: w.id, name: w.name }; }
      }
      const c = this.car.root.position, d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
      if (d < 2.9 && (!best || d < bestD + 0.6)) best = { kind: "car", id: "car", name: "Lái xe" };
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
        else this.walk(dt / steps);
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
    this.marker.rotation.y = t;
    this.marker.scale.setScalar(1 + Math.sin(t * 3) * 0.06);

    this.indoors += ((!this.driving && insideShop(this.pos.x, this.pos.z) ? 1 : 0) - this.indoors) * Math.min(1, dt * 3);
    // A few real lights follow the player: shop interior by day, street lamps by night.
    const inside = !this.driving && insideShop(this.pos.x, this.pos.z), night = Math.min(1, this.mats.facades[0].emissiveIntensity);
    const lamps = inside ? [] : [...this.city.lamps].sort((a, b) => a.distanceToSquared(this.pos) - b.distanceToSquared(this.pos));
    this.near.forEach((l, i) => {
      if (inside) {
        const c = Math.round(Math.cos(inside.rot)), n = Math.round(Math.sin(inside.rot)), lx = (i - 1) * inside.w * 0.3, lz = -inside.d * (i === 1 ? 0.72 : 0.4);
        l.position.set(inside.x + lx * c + lz * n, 3.3, inside.z - lx * n + lz * c);
        l.intensity = 17 * this.indoors;
      } else {
        l.position.copy(lamps[i]);
        l.intensity = night * 42;
      }
    });

    if (t > this.hudAt) {
      this.hudAt = t + 0.12;
      this.events.onHud({ x: this.pos.x, z: this.pos.z, heading: this.facing, hour: this.hour, speed: this.driving ? Math.abs(this.car.speed) * 3.6 : 0, driving: this.driving, place: insideShop(this.pos.x, this.pos.z)?.id ?? null });
    }
  }

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    this.timer.update();
    const real = this.timer.getDelta();
    this.frame(Math.min(0.4, real));
    this.renderer.render(this.scene, this.camera);
    this.tune(real);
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
  const w = (s * 4.4 + k * 1.85) / 2, d = (k * 4.4 + s * 1.85) / 2;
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
