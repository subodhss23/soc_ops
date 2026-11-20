// Deterministic pseudo-random helpers. No Math.random, no wall-clock time.

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rng = () => number;

export function rngFor(seed: string | number): Rng {
  return mulberry32(typeof seed === "string" ? hashString(seed) : seed);
}

export function pick<T>(rng: Rng, list: readonly T[]): T {
  if (list.length === 0) throw new Error("pick() called with empty list");
  return list[Math.floor(rng() * list.length)];
}

export function int(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function chance(rng: Rng, p: number): boolean {
  return rng() < p;
}

export function weighted<T>(rng: Rng, entries: ReadonlyArray<readonly [T, number]>): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

export function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomHex(rng: Rng, bytes: number): string {
  let out = "";
  for (let i = 0; i < bytes; i++) out += Math.floor(rng() * 256).toString(16).padStart(2, "0");
  return out;
}

export function randomIp(rng: Rng, privateOnly = false): string {
  if (privateOnly) {
    const subnets = ["10.20", "10.21", "10.30", "172.16.40", "192.168.50"];
    return `${pick(rng, subnets)}.${int(rng, 10, 250)}`;
  }
  const first = pick(rng, [23, 31, 45, 62, 77, 85, 91, 103, 138, 146, 185, 193, 203, 212]);
  return `${first}.${int(rng, 1, 254)}.${int(rng, 1, 254)}.${int(rng, 1, 254)}`;
}

export function randomMac(rng: Rng): string {
  const vendor = pick(rng, ["00:1c:42", "00:50:56", "3c:52:82", "8c:16:45", "f4:8e:38", "dc:a6:32"]);
  const tail = [randomHex(rng, 1), randomHex(rng, 1), randomHex(rng, 1)].join(":");
  return `${vendor}:${tail}`.toUpperCase();
}

export function randomPublicIp(rng: Rng): string {
  return randomIp(rng, false);
}

export function uuid(seed: string): string {
  const rng = rngFor(seed);
  const a = randomHex(rng, 4);
  const b = randomHex(rng, 2);
  const c = `4${randomHex(rng, 3)}`;
  const d = `${(8 + Math.floor(rng() * 4)).toString(16)}${randomHex(rng, 3)}`;
  const e = randomHex(rng, 6);
  return `${a}-${b}-${c}-${d}-${e}`;
}
