import { apart, createCrowd, sin } from '../shared/crowd';

// Crows coming in to roost. They arrive in long loose rivers, mill over the
// city, and drop into the bare trees. Every so often a tree empties at once:
// some birds resettle, and others leave and come round again with the next river.

const EYE = 2; // same as in shaders.js
const DEPTH = 1;
const CRUISE = 0.21;
const MAX_STEP = 1 / 30;
const NEAR_Z = -0.35;
const FAR_Z = 0.8;

const RIVER = 0;
const MILL = 1;
const LAND = 2;
const SIT = 3;
const BURST = 4;
const LEAVE = 5;

// perchesFor(halfWidth, top) lists every perch as { x, y, tree, close }, in picture
// positions.
export function createFlock(count, room, perchesFor, random = Math.random) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const trait = new Float32Array(count);
  const role = new Uint8Array(count);
  const until = new Float32Array(count); // when the bird's current mood ends
  const along = new Float32Array(count); // progress down its river
  const river = new Uint8Array(count);
  const perchOf = new Int32Array(count).fill(-1);

  let bounds = room;
  let crowd = createCrowd({ ...room, depth: DEPTH });
  let active = count;
  let time = 0;
  let perches = [];
  let free = [];
  let trees = 0;

  // Perches are picked on the picture, so undo the perspective to fly to them.
  const place = () => {
    perches = perchesFor(bounds.halfWidth, bounds.top).map((perch) => {
      if (bounds.solid) return perch; // already where it belongs
      const { x, y, tree, close } = perch;
      const z = close ? NEAR_Z : FAR_Z;
      const grow = (EYE + z) / EYE;
      return { x: x * grow, y: y * grow, z, tree };
    });
    trees = perches.reduce((most, p) => Math.max(most, p.tree + 1), 0);
  };
  place();
  free = perches.map((_, i) => i);
  for (let i = free.length - 1; i > 0; i -= 1) {
    const k = Math.floor(random() * (i + 1));
    [free[i], free[k]] = [free[k], free[i]];
  }

  // Three rivers of birds, each a bend from off screen to the city.
  // A room can bring its own, for crows on their way somewhere: they then all
  // cross to `room.roost`, circle there, and carry on past it when they leave.
  const { roost } = room;
  const rivers = room.rivers || [
    { from: [1, 0.62, 0.75], bend: [0.3, 0.72, 0.4], to: [-0.2, 0.42, 0.25] },
    { from: [-1, 0.5, 0.5], bend: [-0.35, 0.78, 0.15], to: [0.25, 0.45, 0.35] },
    { from: [1, 0.34, 0.1], bend: [0.45, 0.4, 0.3], to: [0.05, 0.56, 0.1] },
  ];
  const spot = [0, 0, 0];
  const follow = (path, s) => {
    const reach = bounds.halfWidth + 0.42;
    const a = (1 - s) * (1 - s);
    const b = 2 * s * (1 - s);
    const c = s * s;
    const sky = roost ? 1 : Math.min(1.5, bounds.top / 0.69);
    spot[0] = path.from[0] * reach * a + path.bend[0] * b + path.to[0] * c;
    spot[1] = (path.from[1] * a + path.bend[1] * b + path.to[1] * c) * sky;
    spot[2] = path.from[2] * a + path.bend[2] * b + path.to[2] * c;
    // Rivers wander.
    spot[1] += Math.sin(s * 7 - time * 0.35 + path.from[1] * 9) * 0.05;
    spot[0] += Math.sin(s * 5 + time * 0.21) * 0.05;
  };

  const arrive = (i, s = 0) => {
    river[i] = random() < 0.5 ? 0 : random() < 0.62 ? 1 : 2;
    along[i] = s;
    role[i] = RIVER;
    follow(rivers[river[i]], s);
    const j = i * 3;
    pos[j] = spot[0] + (random() - 0.5) * 0.2;
    pos[j + 1] = spot[1] + (random() - 0.5) * 0.1;
    pos[j + 2] = spot[2] + (random() - 0.5) * 0.2;
    vel[j] = -Math.sign(rivers[river[i]].from[0]) * CRUISE;
    vel[j + 1] = 0;
    vel[j + 2] = 0;
  };
  const release = (i) => {
    if (perchOf[i] >= 0) free.push(perchOf[i]);
    perchOf[i] = -1;
  };
  const claim = (i) => {
    if (!free.length) return false;
    // Swap a random free perch to the end and take it.
    const k = Math.floor(random() * free.length);
    perchOf[i] = free[k];
    free[k] = free[free.length - 1];
    free.pop();
    return true;
  };
  const sit = (i) => {
    const p = perches[perchOf[i]];
    const j = i * 3;
    pos[j] = p.x;
    pos[j + 1] = p.y;
    pos[j + 2] = p.z;
    vel[j] = 0;
    vel[j + 1] = 0;
    vel[j + 2] = 0;
    role[i] = SIT;
    until[i] = time + 5 + random() * 14;
  };

  for (let i = 0; i < count; i += 1) {
    trait[i] = random();
    const start = random();
    if (start < 0.45 && claim(i)) sit(i);
    else if (start < 0.78) arrive(i, random());
    else {
      arrive(i, 0.98);
      role[i] = MILL;
      until[i] = time + random() * 10;
    }
  }

  const mood = { x: 0, stir: 0, burst: 0, sitting: 0 };
  const falcon = { x: 0, y: 0, force: 0 };

  // A tree taking off: spreads outward from one startled bird.
  let alarm = null;
  let nextAlarm = 4;
  const raise = (tree, x, y, share) => {
    alarm = { tree, x, y, share, at: time };
    mood.burst = 1;
  };

  const step = (elapsed) => {
    const dt = Math.min(elapsed, MAX_STEP);
    if (!(dt > 0)) return;
    time += dt;
    crowd.gather(pos, vel, active);
    const { near } = crowd;
    const t = time;
    const packed = active / 420;
    mood.burst *= Math.exp(-0.7 * dt);

    if (time > nextAlarm && perches.length) {
      nextAlarm = time + 5 + random() * 7;
      // Mostly the big near trees, where it shows.
      const tree = random() < 0.6 ? Math.floor(random() * 2) : Math.floor(random() * trees);
      const first = perches.find((p) => p.tree === tree && random() < 0.03) || perches[0];
      raise(tree, first.x, first.y, 0.75);
    }
    if (alarm && time - alarm.at > 2.5) alarm = null;

    const midX = roost ? roost.x + Math.sin(t * 0.13) * 0.12 : Math.sin(t * 0.13) * Math.min(0.42, bounds.halfWidth * 0.5);
    const midY = (roost ? roost.y : Math.min(0.5, bounds.top * 0.62)) + Math.sin(t * 0.19 + 1) * 0.05;
    const midZ = roost ? roost.z : 0.22;
    const reach = roost ? roost.reach : Math.min(0.36, bounds.halfWidth * 0.46);
    let sumX = 0;
    let flying = 0;

    for (let i = 0, j = 0; i < active; i += 1, j += 3) {
      const x = pos[j];
      const y = pos[j + 1];
      const z = pos[j + 2];
      const own = trait[i];

      if (role[i] === SIT) {
        const p = perches[perchOf[i]];
        const grow = EYE / (EYE + z);
        const scared =
          falcon.force > 0.25 &&
          (bounds.solid ? Math.hypot(...apart(falcon, x, y, z, true)) : Math.hypot(x * grow - falcon.x, y * grow - falcon.y)) < 0.075 + own * 0.05;
        const swept =
          alarm && p.tree === alarm.tree && own < alarm.share &&
          time - alarm.at > Math.hypot(x - alarm.x, y - alarm.y) * 1.7 + own * 0.35;
        if (scared && !alarm) raise(p.tree, x, y, 0.85);
        if (!scared && !(swept && time > until[i])) continue;
        release(i);
        role[i] = BURST;
        until[i] = time + 1.1 + random() * 1.6;
        const a = Math.PI * (0.12 + 0.76 * random());
        const kick = CRUISE * (0.7 + random() * 0.7);
        vel[j] = Math.cos(a) * kick;
        vel[j + 1] = Math.sin(a) * kick;
        vel[j + 2] = (random() - 0.35) * 0.2;
        continue;
      }

      flying += 1;
      sumX += x;
      let vx = vel[j];
      let vy = vel[j + 1];
      let vz = vel[j + 2];
      let wx = vx;
      let wy = vy;
      let wz = vz;
      let grip = 1.6;
      let social = 0.9;

      if (role[i] === RIVER) {
        along[i] += dt * 0.105 * (0.85 + own * 0.3);
        follow(rivers[river[i]], Math.min(1.05, along[i] + 0.09));
        const wide = 0.025 + 0.045 * sin(along[i] * 9 + river[i] * 2) ** 2;
        const dx = spot[0] + sin(own * 700) * wide - x;
        const dy = spot[1] + sin(own * 1900) * wide * 0.75 - y;
        const dz = spot[2] + sin(own * 3100) * 0.1 - z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        const pace = Math.min(CRUISE * 1.5, CRUISE * 0.55 + d * 1.1);
        wx = (dx / d) * pace;
        wy = (dy / d) * pace;
        wz = (dz / d) * pace;
        if (along[i] >= 0.94) {
          role[i] = MILL;
          until[i] = time + 3 + random() * 9;
        }
      } else if (role[i] === MILL) {
        const cx = x - midX;
        const cz = z - midZ;
        const r = Math.sqrt(cx * cx + cz * cz) + 1e-4;
        const turn = own > 0.12 ? 1 : -1;
        const inward = Math.max(-0.2, Math.min(0.2, (reach * (0.35 + own * 0.75) - r) * 0.8));
        wx = (-cz / r) * CRUISE * turn + (cx / r) * inward;
        wz = (cx / r) * CRUISE * turn * 0.8 + (cz / r) * inward;
        const level = midY - z * 0.12 + 0.13 * sin(own * 21 + t * 0.4) + 0.05 * sin(x * 5 + t * 0.6);
        wy = Math.max(-0.16, Math.min(0.16, (level - y) * 1.3));
        if (time > until[i]) {
          // No room left in the trees: try again later, or move on.
          if (claim(i)) role[i] = LAND;
          else if (random() < 0.6) role[i] = LEAVE;
          else until[i] = time + 4;
        }
      } else if (role[i] === LAND) {
        const p = perches[perchOf[i]];
        const dx = p.x - x;
        const dy = p.y - y;
        const dz = p.z - z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        if (d < 0.009) {
          sit(i);
          continue;
        }
        const pace = Math.min(CRUISE * 1.35, 0.05 + d * 0.85);
        wx = (dx / d) * pace;
        // Come in from above, flaring at the end.
        wy = (dy / d) * pace + Math.min(0.07, d * 0.16);
        wz = (dz / d) * pace;
        grip = 2.2 + 7 * Math.max(0, 1 - d * 6);
        social = 0.9 * Math.min(1, d * 2);
      } else if (role[i] === BURST) {
        wy = 0.13;
        wx = vx + sin(own * 900 + t) * 0.12;
        wz = vz + (0.1 - z) * 0.3;
        grip = 1.4;
        if (time > until[i]) {
          role[i] = random() < 0.55 ? LEAVE : MILL;
          until[i] = time + 2 + random() * 8;
        }
      } else {
        // Leaving low over the river, off whichever side is closer.
        const way = roost || x + (own - 0.5) * 0.5 > 0 ? 1 : -1;
        wx = way * CRUISE * 1.25;
        wy = ((roost ? roost.y + 0.1 : 0.3) + own * 0.3 - y) * 0.4 + sin(t * 0.8 + own * 5) * 0.03;
        wz = (0.3 - z) * 0.2;
        if (Math.abs(x) > bounds.halfWidth * 1.3 + 0.12) {
          arrive(i, 0);
          continue;
        }
      }

      const chase = 1 - Math.exp(-grip * dt);
      vx += (wx - vx) * chase;
      vy += (wy - vy) * chase;
      vz += (wz - vz) * chase;

      // Loose company: some matching, and room for their wings.
      crowd.feel(x, y, z);
      const m = near[0];
      if (m > 1e-4 && social > 0) {
        const match = 1 - Math.exp(-0.7 * social * dt);
        vx += (near[1] / m - vx) * match;
        vy += (near[2] / m - vy) * match;
        vz += (near[3] / m - vz) * match;
        const push = (-Math.min(m / packed, 3) * 0.3 * social * dt) / (m + 1);
        vx += near[4] * push;
        vy += near[5] * push;
        vz += near[6] * push;
      }
      vx += sin(own * 6283 + t * 1.7) * 0.13 * social * dt;
      vy += sin(own * 9100 + t * 1.3) * 0.12 * social * dt;
      if (y < 0.07 && role[i] !== LAND) vy += (0.07 - y) * 9 * dt;
      if (y > bounds.top * 0.9) vy -= (y - bounds.top * 0.9) * 9 * dt;

      if (falcon.force > 0.01) {
        const grow = EYE / (EYE + z);
        const [qx, qy, qz] = bounds.solid ? apart(falcon, x, y, z, true) : [x * grow - falcon.x, y * grow - falcon.y, 0];
        const d = Math.sqrt(qx * qx + qy * qy + qz * qz) + 1e-4;
        if (d < 0.2) {
          const scare = (1 - d / 0.2) ** 2 * 6 * falcon.force * dt;
          vx += (qx / d) * scare;
          vy += (qy / d) * scare;
          vz += (qz / d) * scare;
        }
      }

      vel[j] = vx;
      vel[j + 1] = vy;
      vel[j + 2] = vz;
      pos[j] = x + vx * dt;
      pos[j + 1] = y + vy * dt;
      pos[j + 2] = z + vz * dt;
    }

    mood.x = flying ? sumX / flying : 0;
    mood.stir = flying / active;
    mood.sitting = 1 - mood.stir;
  };

  return {
    pos,
    vel,
    trait,
    role,
    mood,
    falcon,
    step,
    get active() {
      return active;
    },
    setActive(n) {
      const next = Math.max(1, Math.min(count, Math.round(n)));
      for (let i = next; i < active; i += 1) release(i);
      active = next;
    },
    resize(next) {
      bounds = next;
      crowd = createCrowd({ ...next, depth: DEPTH });
      place();
      // The near trees move with the edges, so their birds go too.
      for (let i = 0; i < active; i += 1) if (role[i] === SIT) sit(i);
    },
  };
}
