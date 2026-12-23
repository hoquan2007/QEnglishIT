// Pictures and sounds of the mini games, from Kenney's CC0 packs.
// Usage: node scripts/game/build-mini.mjs <folder holding the unpacked fish, space, particle, uisfx, digsfx and jingles packs>
// Needs ffmpeg. Sounds are .m4a: every browser decodes it, and .mp3/.ogg are git-ignored.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("Pass the folder holding the unpacked packs");
const out = "public/game/mini";
mkdirSync(out, { recursive: true });
const files = readdirSync(src, { recursive: true }).map(String);
const find = (pack, name) => {
  const hit = files.find((f) => f.startsWith(pack) && f.replaceAll("\\", "/").endsWith(`/${name}`));
  if (!hit) throw new Error(`${pack}: ${name} not found`);
  return join(src, hit);
};

const fish = (n) => find("fish", `Double/${n}.png`);
const pictures = {
  "meteor-1": find("space", "Meteors/meteorBrown_big1.png"), "meteor-2": find("space", "Meteors/meteorBrown_big3.png"),
  "meteor-3": find("space", "Meteors/meteorGrey_big2.png"), "meteor-4": find("space", "Meteors/meteorGrey_big4.png"),
  ship: find("space", "PNG/playerShip1_blue.png"), stars: find("space", "Backgrounds/darkPurple.png"),
  "fish-blue": fish("fish_blue_outline"), "fish-orange": fish("fish_orange_outline"), "fish-pink": fish("fish_pink_outline"),
  "fish-green": fish("fish_green_outline"), "fish-red": fish("fish_red_outline"),
  "weed-green": fish("seaweed_green_a"), "weed-pink": fish("seaweed_pink_b"), coral: fish("seaweed_orange_a"), rock: fish("rock_a"), sand: fish("terrain_sand_top_a"),
};
await Promise.all([
  ...Object.entries(pictures).map(([name, file]) => sharp(file).webp({ quality: 90 }).toFile(join(out, `${name}.webp`))),
]);

// The particle is white on black: its brightness becomes the opacity of a warm flash.
const glow = await sharp(find("particle", "PNG/star_08.png")).flatten({ background: "#000" }).resize(160).greyscale().toColourspace("b-w").raw().toBuffer();
await sharp({ create: { width: 160, height: 160, channels: 3, background: "#ffd27a" } }).joinChannel(glow, { raw: { width: 160, height: 160, channels: 1 } }).webp({ quality: 80 }).toFile(join(out, "burst.webp"));

const sounds = {
  click: ["uisfx", "click1.wav", 0.2], right: ["digsfx", "powerUp5.mp3", 0.4], wrong: ["digsfx", "lowDown.mp3", 0.5], shoot: ["digsfx", "laser6.mp3", 0.45],
  boom: ["digsfx", "spaceTrash4.mp3", 0.8], end: ["jingles", "jingles_STEEL08.ogg", 1], best: ["jingles", "jingles_STEEL07.ogg", 1.6],
};
for (const [name, [pack, file, seconds]] of Object.entries(sounds)) {
  const fade = Math.min(0.15, seconds / 3);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", find(pack, file), "-t", String(seconds), "-af", `afade=t=out:st=${seconds - fade}:d=${fade}`, "-ac", "1", "-ar", "44100", "-c:a", "aac", "-b:a", "64k", "-map_metadata", "-1", join(out, `${name}.m4a`)]);
}
