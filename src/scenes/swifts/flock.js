import { apart, createCrowd, sin } from '../shared/crowd';
import { createHawk } from './hawk';
import { MOUTH } from './school';

// Swifts at dusk. They drift in from all sides, join a great wheel above the
// chimney, and in waves the inner birds let go of the wheel, spiral down a
// narrowing funnel and drop in. Birds that make it inside start again from the
// edge of the sky, so the show never runs out.

const DEPTH = 0.62;
const CRUISE = 0.36;
const MAX_STEP = 1 / 30;
const TILT = 0.3; // we look up at the wheel, so its near side rides higher

const ARRIVING = 0;
const WHEELING = 1;
const POURING = 2;

export function createFlock(count, room, random = Math.random) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const trait = new Float32Array(count);
  const role = new Uint8Array(count);

  let bounds = room;
  let crowd = createCrowd({ ...room, depth: DEPTH });
  let active = count;
  let time = 0;

  const wheel = { x: 0, y: 0, reach: 0, tall: 0 };
  const moveWheel = () => {
    const t = time * 0.12;
    wheel.reach = Math.min(0.4, bounds.halfWidth * 0.55) * (1 + 0.16 * Math.sin(t * 1.7));
    wheel.tall = Math.min(0.5, (bounds.top - MOUTH.y) * 0.8);
    wheel.x = MOUTH.x + Math.sin(t) * wheel.reach * 0.22;
    wheel.y = MOUTH.y + wheel.tall * (0.6 + 0.07 * Math.sin(t * 1.3 + 1));
  };
  moveWheel();

  // How eagerly birds peel off into the chimney: long pours, short lulls.
  const eagerness = () => {
    const k = 0.5 + 0.5 * Math.sin(time * 0.16 - 0.6);
    return 0.03 + 0.42 * k * k;
  };

  const enter = (i) => {
    const j = i * 3;
    const side = random() < 0.5 ? -1 : 1;
    pos[j] = side * (bounds.halfWidth + 0.05 + random() * 0.4);
    pos[j + 1] = MOUTH.y + (0.05 + random() * 0.95) * Math.min(0.5, bounds.top - MOUTH.y);
    pos[j + 2] = (random() * 2 - 1) * DEPTH * 0.8;
    vel[j] = -side * CRUISE;
    vel[j + 1] = 0;
    vel[j + 2] = 0;
    role[i] = ARRIVING;
  };

  for (let i = 0; i < count; i += 1) {
    trait[i] = random();
    enter(i);
    if (random() < 0.85) {
      const a = random() * Math.PI * 2;
      const r = wheel.reach * (0.35 + 0.65 * Math.sqrt(random()));
      const j = i * 3;
      pos[j] = wheel.x + Math.cos(a) * r;
      pos[j + 2] = Math.sin(a) * r;
      pos[j + 1] = wheel.y - pos[j + 2] * TILT + (random() - 0.5) * 0.15;
      vel[j] = -Math.sin(a) * CRUISE;
      vel[j + 2] = Math.cos(a) * CRUISE;
      role[i] = WHEELING;
    }
  }

  const mood = { x: 0, spread: 0, stir: 0, pouring: 0, cheer: 0 };
  const falcon = { x: 0, y: 0, force: 0 }; // the cursor
  const hawk = createHawk(random);

  // At full speed the birds in the open sky steer every other step, for both,
  // and glide in between. The ones in the funnel turn too tightly for that.
  let turn = 0;

  const step = (elapsed) => {
    const tiny = Math.min(elapsed, MAX_STEP);
    if (!(tiny > 0)) return;
    time += tiny;
    moveWheel();
    hawk.step(time, tiny, bounds, MOUTH);
    const turns = tiny < 1 / 45;
    turn = 1 - turn;
    const threats = [falcon, hawk].filter(({ force }) => force > 0.01);
    if (!turns || turn) crowd.gather(pos, vel, active);
    const { near } = crowd;
    const t = time;
    const packed = active / 170;
    const eager = eagerness();
    let pouring = 0;
    let stir = 0;
    let steered = 0;
    let sumX = 0;

    for (let i = 0, j = 0; i < active; i += 1, j += 3) {
      const x = pos[j];
      const y = pos[j + 1];
      const z = pos[j + 2];
      let vx = vel[j];
      let vy = vel[j + 1];
      let vz = vel[j + 2];
      const pour = role[i] === POURING;
      if (turns && !pour && (i & 1) === turn) {
        pos[j] = x + vx * tiny;
        pos[j + 1] = y + vy * tiny;
        pos[j + 2] = z + vz * tiny;
        continue;
      }
      const dt = turns && !pour ? tiny * 2 : tiny; // how much steering to do now
      const own = trait[i];
      const whim = sin(own * 6283 + t * 2.6);

      // The velocity this bird is after, and how hard it chases it.
      let wx;
      let wy;
      let wz;
      let grip;
      const mx = x - MOUTH.x;
      const rm = Math.sqrt(mx * mx + z * z) + 1e-4;

      if (pour) {
        // Down the funnel: the lower the bird, the tighter its circle.
        const h = Math.max(0, y - MOUTH.y);
        const ring = MOUTH.radius * 0.6 * own + (0.34 + own * 0.42) * h ** 1.2;
        grip = 5 + 9 * Math.max(0, 1 - h * 6);
        const spin = Math.min(rm * 9, CRUISE * (0.5 + Math.min(1, rm * 7) * 0.75));
        // Lean into the turn, or the tight circles drift outward.
        const turn = (spin * spin) / (rm * grip);
        const inward = Math.max(-1.1, Math.min(1.1, (ring - rm) * 5.5)) - turn;
        wx = (-z / rm) * spin + (mx / rm) * inward;
        wz = (mx / rm) * spin + (z / rm) * inward;
        // Only drop once lined up, or circle until there is room.
        const over = rm - ring;
        wy = over > 0.01 + h * 0.4 ? 0.03 : -(0.04 + h * 0.19 + (h < 0.05 ? 0.12 : 0));
        pouring += 1;
      } else {
        const cx = x - wheel.x;
        const r = Math.sqrt(cx * cx + z * z) + 1e-4;
        // Lanes from the middle of the wheel to its rim, breathing slowly.
        const lane = wheel.reach * (0.42 + 0.58 * own + 0.13 * sin(own * 9 + t * 0.35));
        const inward = Math.max(-0.7, Math.min(0.7, (lane - r) * 1.7));
        const turning = role[i] === ARRIVING ? Math.max(0.15, 1.1 - Math.abs(r - lane) * 2.4) : 1;
        const spin = CRUISE * (0.95 + own * 0.3) * turning;
        wx = (-z / r) * spin + (cx / r) * inward;
        wz = (cx / r) * spin + (z / r) * inward;
        const angle = Math.atan2(z, cx);
        const sheet =
          sin(own * 17 + t * 0.22) * 0.13 + 0.17 * sin(angle * 2 - t * 0.7 + own * 1.5) + 0.1 * sin(angle * 3 + t * 0.9);
        const level = wheel.y - z * TILT + sheet * wheel.tall;
        wy = Math.max(-0.3, Math.min(0.3, (level - y) * 1.6));
        grip = role[i] === ARRIVING ? 1.3 : 1.8;
        if (role[i] === ARRIVING && r < wheel.reach) role[i] = WHEELING;
        if (role[i] === WHEELING && r < wheel.reach * 0.9 && random() < eager * dt * (1.6 - own)) role[i] = POURING;
      }

      const chase = 1 - Math.exp(-grip * dt);
      vx += (wx - vx) * chase;
      vy += (wy - vy) * chase;
      vz += (wz - vz) * chase;

      if (!pour) {
        // Fly with the neighbours, and spread out where it gets crowded.
        crowd.feel(x, y, z);
        const m = near[0];
        if (m > 1e-4) {
          const along = 1 - Math.exp(-1.6 * dt);
          vx += (near[1] / m - vx) * along;
          vy += (near[2] / m - vy) * along;
          vz += (near[3] / m - vz) * along;
        }
        const density = m / packed;
        const push = density > 1 ? (-Math.min(density - 1, 3) * 0.6 * dt) / (m + 1) : 0;
        vx += near[4] * push;
        vy += near[5] * push;
        vz += near[6] * push;
        vx += (sin(y * 6.1 + t * 0.9) * 0.22 + whim * 0.35) * dt;
        vy += (sin(x * 5.3 - t * 0.8) * 0.2 + sin(own * 9100 + t * 2.1) * 0.35) * dt;
        vz += (sin(x * 4.7 + t * 0.7) * 0.2 - whim * 0.3) * dt;
        if (y < MOUTH.y + 0.03) vy += (MOUTH.y + 0.03 - y) * 14 * dt;
        if (y > bounds.top * 0.9) vy -= (y - bounds.top * 0.9) * 14 * dt;
      }

      for (let k = 0; k < threats.length; k += 1) {
        const threat = threats[k];
        const [qx, qy, qz] = apart(threat, x, y, z, bounds.solid);
        const d = Math.sqrt(qx * qx + qy * qy + qz * qz) + 1e-4;
        if (d < 0.22) {
          const scare = (1 - d / 0.22) ** 2 * 10 * threat.force * dt;
          vx += (qx / d) * scare;
          vy += (qy / d) * scare;
          vz += bounds.solid ? (qz / d) * scare : (z >= 0 ? 1 : -1) * scare * 0.4;
          // A bird spooked out of the funnel goes round again.
          if (pour && y > MOUTH.y + 0.02 && random() < 0.08) role[i] = WHEELING;
        }
      }

      vel[j] = vx;
      vel[j + 1] = vy;
      vel[j + 2] = vz;
      pos[j] = x + vx * tiny;
      pos[j + 1] = y + vy * tiny;
      pos[j + 2] = z + vz * tiny;
      steered += 1;
      sumX += x;
      stir += Math.sqrt(vx * vx + vy * vy + vz * vz);

      if (pour && pos[j + 1] < MOUTH.y - 0.012) enter(i);
    }

    mood.x = sumX / Math.max(1, steered);
    mood.spread = wheel.reach;
    mood.stir = stir / Math.max(1, steered) / CRUISE - 1;
    mood.pouring = pouring / active;
    mood.cheer = hawk.cheer;
  };

  return {
    pos,
    vel,
    trait,
    role,
    mood,
    falcon,
    hawk,
    step,
    get active() {
      return active;
    },
    setActive(n) {
      active = Math.max(1, Math.min(count, Math.round(n)));
    },
    resize(next) {
      bounds = next;
      crowd = createCrowd({ ...next, depth: DEPTH });
    },
  };
}
