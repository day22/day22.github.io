import { CatmullRomCurve3, Vector3 } from 'three';

// The shape of the trail: where it goes, its jumps and berms, and the hillside
// around it. No rendering here.

export const WORLD = { width: 46, length: 78, drop: 27 };
const HALF_WIDTH = 1.25;
const SAMPLES = 900;

const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Seeded, so the hillside looks the same on every visit.
export const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const slope = (z) => WORLD.drop * (1 - z / WORLD.length);

const lumps = (x, z) =>
  Math.sin(x * 0.31 + z * 0.17) * 0.5 +
  Math.sin(x * 0.13 - z * 0.27 + 1.7) * 0.7 +
  Math.sin(x * 0.7 + 0.4) * Math.sin(z * 0.6) * 0.22;

// Creek running across the hill, under the ladder bridge.
const creekZ = (x) => 46.5 + Math.sin(x * 0.16) * 2.2;
const CREEK_DEPTH = 3.4;

// [x, z] going downhill.
const PLAN = [
  [-13, 4], [-6, 6], [3, 8.5], [11, 11], [16, 15.5], [13, 20.5], [5, 22.5],
  [-4, 25], [-12, 28.5], [-15.5, 34], [-10.5, 38.5], [-4, 41], [-0.5, 46],
  [3, 51], [10, 54], [15, 58.5], [11.5, 63.5], [3, 65.5], [-6, 68], [-13, 72],
];

const path = new CatmullRomCurve3(PLAN.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
path.arcLengthDivisions = 800;

// Jumps, by fraction of the trail. The bike leaves at `lip` and lands at `down`.
const JUMPS = [
  { start: 0.085, lip: 0.115, down: 0.152, end: 0.185, height: 1.35, air: 1.1 },
  { start: 0.325, lip: 0.35, down: 0.392, end: 0.42, height: 1.5, air: 1.4 },
  { start: 0.845, lip: 0.875, down: 0.93, end: 0.96, height: 1.7, air: 1.9 },
];
export const BRIDGE = { from: 0.575, to: 0.655 };

const jumpHeight = (t) =>
  JUMPS.reduce((sum, j) => {
    if (t <= j.start || t >= j.end) return sum;
    if (t < j.lip) return sum + j.height * Math.pow((t - j.start) / (j.lip - j.start), 1.7);
    if (t < j.down) return sum + j.height;
    return sum + j.height * (1 - smooth(j.down, j.end, t));
  }, 0);

const airHeight = (t) =>
  JUMPS.reduce((sum, j) => {
    if (t <= j.lip || t >= j.end) return sum;
    const u = (t - j.lip) / (j.end - j.lip);
    return sum + j.air * 4 * u * (1 - u) * (1 - u * 0.35);
  }, 0);

// Trail samples: position, direction, sideways vector and banking.
const samples = [];
for (let i = 0; i <= SAMPLES; i++) {
  const t = i / SAMPLES;
  const p = path.getPointAt(t);
  const dir = path.getTangentAt(t);
  const a = path.getTangentAt(Math.max(0, t - 0.012));
  const b = path.getTangentAt(Math.min(1, t + 0.012));
  const turn = a.x * b.z - a.z * b.x; // positive turns toward +side
  samples.push({ x: p.x, z: p.z, dx: dir.x, dz: dir.z, turn });
}
const smoothedTurn = samples.map((_, i) => {
  let sum = 0;
  let count = 0;
  for (let k = -22; k <= 22; k++) {
    if (samples[i + k]) {
      sum += samples[i + k].turn;
      count += 1;
    }
  }
  return sum / count;
});
samples.forEach((s, i) => {
  const t = i / SAMPLES;
  s.y = slope(s.z) + jumpHeight(t);
  // Side points right of travel seen from above; bank raises the outside edge.
  s.sx = -s.dz;
  s.sz = s.dx;
  s.bank = Math.max(-0.75, Math.min(0.75, -smoothedTurn[i] * 3.4));
});

export const sampleAt = (t) => {
  const f = Math.min(1, Math.max(0, t)) * SAMPLES;
  const i = Math.min(SAMPLES - 1, Math.floor(f));
  const u = f - i;
  const [a, b] = [samples[i], samples[i + 1]];
  const out = {};
  Object.keys(a).forEach((key) => {
    out[key] = a[key] + (b[key] - a[key]) * u;
  });
  return out;
};

export const rideHeight = (t) => sampleAt(t).y + airHeight(t);

export const trailLength = path.getLength();

// Height of the banked trail surface at a sideways distance from its center.
const surface = (s, across) => {
  const edge = across / HALF_WIDTH;
  const rise = s.bank * edge;
  return s.y + (rise > 0 ? rise * Math.abs(edge) * 1.25 : rise * 0.25);
};

const nearest = (x, z) => {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < samples.length; i += 6) {
    const d = (samples[i].x - x) ** 2 + (samples[i].z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  for (let i = Math.max(0, best - 6); i <= Math.min(samples.length - 1, best + 6); i++) {
    const d = (samples[i].x - x) ** 2 + (samples[i].z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { sample: samples[best], t: best / SAMPLES, distance: Math.sqrt(bestD) };
};

export const ground = (x, z) => {
  const wild = slope(z) + lumps(x, z);
  const { sample, t, distance } = nearest(x, z);
  const across = (x - sample.x) * sample.sx + (z - sample.z) * sample.sz;
  const held = Math.max(-HALF_WIDTH, Math.min(HALF_WIDTH, across));
  const byTrail = surface(sample, held) - 0.16;
  let y = byTrail + (wild - byTrail) * smooth(HALF_WIDTH + 0.5, HALF_WIDTH + 4.2, distance);

  const fromCreek = Math.abs(z - creekZ(x));
  const cut = 1 - smooth(0.9, 4.2, fromCreek);
  y -= cut * CREEK_DEPTH;
  const onBridge = t > BRIDGE.from && t < BRIDGE.to;
  return { y, distance, creek: cut, onBridge };
};

export const creekPoint = (x) => {
  const z = creekZ(x);
  return { x, z, y: slope(z) - CREEK_DEPTH + 0.75 };
};

// Rows of points across the trail, for building its surface.
export const trailRows = (from, to, count) =>
  Array.from({ length: count + 1 }, (_, i) => {
    const s = sampleAt(from + ((to - from) * i) / count);
    return [-1, -0.55, 0, 0.55, 1].map((edge) => {
      const across = edge * HALF_WIDTH;
      return new Vector3(s.x + s.sx * across, surface(s, across), s.z + s.sz * across);
    });
  });
