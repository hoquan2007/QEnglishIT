import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export const randomToken = () => randomBytes(32).toString("base64url");
export const sha256 = (value: string, encoding: "hex" | "base64url" = "hex") => createHash("sha256").update(value).digest(encoding);

const N = 2 ** 15, R = 8, P = 3;
const derive = (password: string, salt: Buffer, n: number, r: number, p: number, length: number) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, length, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (e, key) => (e ? reject(e) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P, 32);
  return ["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

/** Always spends the full hashing time, so a missing account looks like a wrong password. */
export async function verifyPassword(password: string, stored: string | null) {
  const [, n, r, p, salt, hash] = (stored ?? `scrypt$${N}$${R}$${P}$${"A".repeat(22)}$${"A".repeat(43)}`).split("$");
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p), expected.length);
  return timingSafeEqual(actual, expected) && stored !== null;
}
