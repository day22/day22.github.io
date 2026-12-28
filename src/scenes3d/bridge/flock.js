import { apart, createCrowd, sin } from '../../scenes/shared/crowd';

// Pigeons that live under the bridge. Each flock flies a long loop that threads
// the arches, climbs out over the lawn, and comes back over the deck. Depth here
// runs away from the viewer, as in the other scenes.

const CRUISE = 0.34;
const MAX_STEP = 1 / 30;

// Each stop: x, y, depth, and how far the flock may spread there.
export const LOOPS = [
  [
    [-0.25, 0.36, -0.75, 0.06], [-0.25, 0.4, 0.05, 0.055], [-0.25, 0.38, 0.85, 0.055], [-0.22, 0.42, 1.25, 0.08],
    [0.25, 0.62, 1.55, 0.15], [0.78, 0.92, 1.0, 0.18], [0.82, 1.2, 0.2, 0.2], [0.35, 1.32, -0.2, 0.17], [-0.45, 1.3, 0.1, 0.17],
    [-1.0, 1.0, 0.1, 0.17], [-1.05, 0.6, -0.6, 0.14], [-0.65, 0.42, -1.15, 0.1], [-0.28, 0.36, -1.1, 0.07],
  ],
  [
    [0.3, 0.5, 0.45, 0.1], [-0.02, 0.45, 0.45, 0.09], [-0.5, 0.48, 0.45, 0.1], [-1.0, 0.72, 0.9, 0.16], [-0.9, 1.15, 1.7, 0.18],
    [-0.2, 1.4, 1.9, 0.16], [0.6, 1.2, 1.5, 0.18], [0.95, 0.75, 0.8, 0.16],
  ],
];

// A smooth closed curve through the stops.
export const follow = (stops, s, out) => {
  const n = stops.length;
  const at = (((s % 1) + 1) % 1) * n;
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [stops[(i + n - 1) % n], stops[i], stops[(i + 1) % n], stops[(i + 2) % n]];
  for (let k = 0; k < 4; k += 1) {
    out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  }
  return out;
};
const lengths = LOOPS.map((stops) => {
  const [a, b] = [[], []];
  let sum = 0;
  for (let i = 0; i < 200; i += 1) {
    follow(stops, i / 200, a);
    follow(stops, (i + 1) / 200, b);
    sum += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return sum;
});

export function createFlock(count, room, piers, random = Math.random) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const trait = new Float32Array(count);
  const group = new Uint8Array(count);
  const lag = new Float32Array(count);
  const { feel, gather, near } = createCrowd({ ...room, depth: 2.2 });
  const groups = [
    { loop: 0, s: 0.93 },
    { loop: 1, s: 0.8 },
    { loop: 0, s: 0.42 },
  ];
  const spot = [0, 0, 0, 0];
  let active = count;
  let time = 0;
  const aim = (i, ahead) => {
    const g = groups[group[i]];
    follow(LOOPS[g.loop], g.s - lag[i] + ahead, spot);
    const own = trait[i];
    const wide = Math.max(0.03, spot[3]);
    spot[0] += sin(own * 700 + time * 0.5) * wide;
    spot[1] += sin(own * 1900 + time * 0.43) * wide * 0.7;
    spot[2] += sin(own * 3100 + time * 0.37) * wide;
  };
  for (let i = 0; i < count; i += 1) {
    trait[i] = random();
    const pick = random();
    group[i] = pick < 0.45 ? 0 : pick < 0.8 ? 1 : 2;
    lag[i] = (random() + random() - 1) * 0.05;
    aim(i, 0);
    pos.set(spot.slice(0, 3), i * 3);
  }

  const mood = { x: 0, stir: 0, spread: 0.4, heading: 0 };
  const falcon = { x: 0, y: 0, force: 0 };
  const step = (elapsed) => {
    const dt = Math.min(elapsed, MAX_STEP);
    if (!(dt > 0)) return;
    time += dt;
    groups.forEach((g, i) => {
      g.s += (CRUISE * (1 + 0.16 * Math.sin(time * 0.23 + i * 2)) * dt) / lengths[g.loop];
    });
    gather(pos, vel, active);
    let sumX = 0;
    let scared = 0;
    for (let i = 0, j = 0; i < active; i += 1, j += 3) {
      const x = pos[j];
      const y = pos[j + 1];
      const z = pos[j + 2];
      const own = trait[i];
      aim(i, 0.022);
      const dx = spot[0] - x;
      const dy = spot[1] - y;
      const dz = spot[2] - z;
      const d = Math.hypot(dx, dy, dz) + 1e-4;
      const pace = Math.min(CRUISE * 1.8, CRUISE * 0.45 + d * 1.3);
      const chase = 1 - Math.exp(-3.4 * dt);
      let vx = vel[j] + ((dx / d) * pace - vel[j]) * chase;
      let vy = vel[j + 1] + ((dy / d) * pace - vel[j + 1]) * chase;
      let vz = vel[j + 2] + ((dz / d) * pace - vel[j + 2]) * chase;

      feel(x, y, z);
      const m = near[0];
      if (m > 1e-4) {
        const match = 1 - Math.exp(-0.9 * dt);
        vx += (near[1] / m - vx) * match;
        vy += (near[2] / m - vy) * match;
        vz += (near[3] / m - vz) * match;
        const push = (-Math.min(m, 6) * 0.16 * dt) / (m + 1);
        vx += near[4] * push;
        vy += near[5] * push;
        vz += near[6] * push;
      }
      vx += sin(own * 6283 + time * 2.1) * 0.12 * dt;
      vy += sin(own * 9100 + time * 1.7) * 0.12 * dt;

      if (falcon.force > 0.01) {
        const [qx, qy, qz] = apart(falcon, x, y, z, true);
        const q = Math.hypot(qx, qy, qz) + 1e-4;
        if (q < 0.24) {
          const scare = (1 - q / 0.24) ** 2 * 9 * falcon.force * dt;
          vx += (qx / q) * scare;
          vy += (qy / q) * scare;
          vz += (qz / q) * scare;
          scared += 1;
        }
      }
      // Slide around the legs of the piers rather than through them.
      if (y < 0.84) {
        for (let k = 0; k < piers.length; k += 1) {
          const { x: px, z: pz } = piers[k];
          const ox = x - px;
          const oz = z - pz;
          if (Math.abs(ox) < 0.085 && Math.abs(oz) < 0.13) vx += Math.sign(ox || 1) * (0.085 - Math.abs(ox)) * 90 * dt;
        }
      }
      if (y < 0.16) vy += (0.16 - y) * 12 * dt;
      vel[j] = vx;
      vel[j + 1] = vy;
      vel[j + 2] = vz;
      pos[j] = x + vx * dt;
      pos[j + 1] = y + vy * dt;
      pos[j + 2] = z + vz * dt;
      sumX += pos[j];
    }
    mood.x = sumX / active;
    mood.stir += (Math.min(1, 0.22 + (scared / active) * 5) - mood.stir) * (1 - Math.exp(-1.5 * dt));
    mood.heading = Math.atan2(vel[1], vel[0]);
  };
  return {
    pos,
    vel,
    trait,
    mood,
    falcon,
    step,
    get active() {
      return active;
    },
    setActive(n) {
      active = Math.max(1, Math.min(count, Math.round(n)));
    },
    resize() {},
  };
}
