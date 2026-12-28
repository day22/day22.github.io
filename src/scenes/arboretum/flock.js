import { apart } from '../shared/crowd';
import { createWalker, TALL, TRAIL_Y } from './walker';

// Crows with a grudge. They watch from the trees until the masked walker comes
// along, then take turns diving. The last few "birds" are falling leaves.

const MAX_STEP = 1 / 30;
export const SIT = 0;
export const DIVE = 1;
const CLIMB = 2;
const MOB = 3;
const LAND = 4;
const LEAF = 5;

// perchesFor(halfWidth) lists perches as { x, y, z }, where z is 0 in the near
// trees and grows with distance.
export function createFlock(count, room, perchesFor, leaves = 0, random = Math.random) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const trait = new Float32Array(count);
  const role = new Uint8Array(count);
  const until = new Float32Array(count);
  const start = new Float32Array(count);
  const perchOf = new Int32Array(count).fill(-1);
  const crows = count - leaves;

  let bounds = room;
  let perches = perchesFor(room.halfWidth);
  let active = count;
  let time = 0;
  const walker = createWalker(random);

  const taken = new Set();
  const release = (i) => {
    taken.delete(perchOf[i]);
    perchOf[i] = -1;
  };
  const claim = (i, near) => {
    // Of a few open spots, the closest to where it is.
    let best = -1;
    let bestD = Infinity;
    for (let n = 0; n < 14; n += 1) {
      const k = Math.floor(random() * perches.length);
      const p = perches[k];
      const d = near ? Math.hypot(p.x - pos[i * 3], p.y - pos[i * 3 + 1]) : random();
      if (d < bestD && !taken.has(k)) {
        best = k;
        bestD = d;
      }
    }
    if (best < 0) return false;
    release(i);
    perchOf[i] = best;
    taken.add(best);
    return true;
  };
  const sit = (i) => {
    const p = perches[perchOf[i] % perches.length];
    pos.set([p.x, p.y, p.z], i * 3);
    vel.fill(0, i * 3, i * 3 + 3);
    role[i] = SIT;
    until[i] = time + 6 + random() * 30;
  };
  const dive = (i) => {
    release(i);
    role[i] = DIVE;
    start[i] = time;
    vel[i * 3] = Math.sign(walker.x - pos[i * 3]) * 0.1;
    vel[i * 3 + 1] = 0.16;
  };

  const drop = (i, y) => {
    role[i] = LEAF;
    pos.set([(random() * 2 - 1) * bounds.halfWidth, y, random() * 0.6], i * 3);
  };
  for (let i = 0; i < count; i += 1) {
    trait[i] = random();
    if (i >= crows) {
      trait[i] += 2;
      drop(i, random() * 0.7 - 0.12);
    } else if (claim(i, false)) sit(i);
    else {
      role[i] = MOB;
      pos.set([random() - 0.5, 0.45, 0], i * 3);
      until[i] = 5;
    }
  }

  const mood = { x: 0, burst: 0, run: 0, steps: 0, bonks: 0, falls: 0 };
  const falcon = { x: 0, y: 0, force: 0 };

  // The grudge: one crow, then another from the far side, then a gang.
  let wave = 0;
  let nextDive = 2.5;
  const send = (side, howMany) => {
    const ready = [];
    for (let i = 0; i < Math.min(active, crows); i += 1) {
      if (role[i] === SIT && pos[i * 3 + 2] < 0.3 && (side === 0 || (pos[i * 3] - walker.x) * side > 0.1)) ready.push(i);
    }
    for (let n = 0; n < howMany && ready.length; n += 1) {
      dive(ready.splice(Math.floor(random() * ready.length), 1)[0]);
    }
    mood.burst = 1;
  };
  const direct = () => {
    if (walker.dared) {
      walker.dared = false;
      send(0, 3);
      nextDive = time + 3;
      wave = 2;
      return;
    }
    if (time < nextDive) return;
    if (wave === 0) {
      send(random() < 0.5 ? 1 : -1, 1);
      nextDive = time + 2 + random();
    } else if (wave === 1) {
      send(walker.dir, 1);
      nextDive = time + 2 + random() * 1.4;
    } else {
      send(0, 3 + Math.floor(random() * 5));
      nextDive = time + 10 + random() * 5;
    }
    wave = (wave + 1) % 3;
  };

  const step = (elapsed) => {
    const dt = Math.min(elapsed, MAX_STEP);
    if (!(dt > 0)) return;
    time += dt;
    mood.burst *= Math.exp(-0.8 * dt);
    direct();
    walker.step(dt, Math.max(0.12, bounds.halfWidth - 0.14));
    const headX = walker.x + walker.dir * TALL * 0.06;
    const headY = walker.headY();
    const ceiling = Math.min(0.6, bounds.top * 0.88);

    for (let i = 0, j = 0; i < active; i += 1, j += 3) {
      const x = pos[j];
      const y = pos[j + 1];
      const own = trait[i];
      if (role[i] === LEAF) {
        vel[j] = Math.sin(time * 1.3 + own * 40) * 0.05 - 0.012;
        vel[j + 1] = -0.035 - 0.02 * Math.abs(Math.cos(time * 1.3 + own * 40));
        pos[j] = x + vel[j] * dt;
        pos[j + 1] = y + vel[j + 1] * dt;
        if (y < TRAIL_Y - 0.05 || Math.abs(x) > bounds.halfWidth + 0.05) drop(i, ceiling * (0.75 + random() * 0.4));
        continue;
      }
      if (role[i] === SIT) {
        // Point at a crow and it goes for the walker.
        if (falcon.force > 0.25 && Math.hypot(...apart(falcon, x, y, pos[j + 2], bounds.solid)) < 0.045) {
          dive(i);
          mood.burst = Math.max(mood.burst, 0.6);
        } else if (time > until[i]) {
          // Restless: hop to another branch nearby.
          if (claim(i, true)) role[i] = LAND;
          else until[i] = time + 5;
        }
        continue;
      }

      let vx = vel[j];
      let vy = vel[j + 1];
      let wx = vx;
      let wy = vy;
      let wz = -pos[j + 2] * 1.5;
      let grip = 3;

      if (role[i] === DIVE) {
        const age = time - start[i];
        const dx = headX + walker.speed * walker.dir * 0.15 - x;
        const dy = headY - y;
        const d = Math.hypot(dx, dy) + 1e-4;
        if (age < 0.45) {
          wx = Math.sign(dx) * 0.12;
          wy = 0.17;
        } else {
          const pace = Math.min(0.58, 0.24 + (age - 0.45) * 0.36);
          wx = (dx / d) * pace;
          wy = (dy / d) * pace;
          grip = 5.5;
          if (d < 0.26) walker.warn(x);
        }
        const hit = d < 0.034;
        if (hit) walker.bonk(vx);
        if (hit || (y < headY + 0.012 && age > 0.6) || age > 4.5) {
          role[i] = CLIMB;
          until[i] = time + 0.75 + random() * 0.4;
        }
      } else if (role[i] === CLIMB) {
        wx = (Math.sign(vx) || 1) * 0.24;
        wy = 0.34;
        grip = 4.2;
        if (time > until[i]) {
          role[i] = MOB;
          until[i] = time + 2.5 + random() * 4;
        }
      } else if (role[i] === MOB) {
        // Circle over the walker, shouting.
        const a = time * (1.15 + own * 0.5) * (own > 0.5 ? 1 : -1) + own * 40;
        const reach = Math.min(0.3, bounds.halfWidth * 0.5) * (0.55 + own * 0.7);
        wx = (walker.x + Math.cos(a) * reach - x) * 2.4;
        wy = (0.24 + own * 0.16 + Math.sin(a * 1.7) * 0.06 - y) * 2.4;
        if (bounds.solid) wz = (Math.sin(a) * reach - pos[j + 2]) * 2.4;
        const pace = Math.hypot(wx, wy, bounds.solid ? wz : 0);
        if (pace > 0.32) {
          wx *= 0.32 / pace;
          wy *= 0.32 / pace;
          if (bounds.solid) wz *= 0.32 / pace;
        }
        if (time > until[i]) {
          if (random() < 0.3) {
            role[i] = DIVE;
            start[i] = time - 0.45;
          } else if (claim(i, true)) role[i] = LAND;
          else until[i] = time + 2;
        }
      } else {
        const p = perches[perchOf[i]];
        const dx = p.x - x;
        const dy = p.y - y;
        const d = Math.hypot(dx, dy) + 1e-4;
        if (d < 0.008) {
          sit(i);
          continue;
        }
        const pace = Math.min(0.26, 0.05 + d * 0.95);
        wx = (dx / d) * pace;
        // In from above, flaring at the end.
        wy = (dy / d) * pace + Math.min(0.07, d * 0.2);
        wz = (p.z - pos[j + 2]) * 2;
        grip = 3 + 8 * Math.max(0, 1 - d * 7);
      }

      // Keep their wings out of each other's way.
      if (role[i] !== LAND) {
        for (let k = 0; k < Math.min(active, crows); k += 1) {
          if (k !== i && role[k] !== SIT) {
            const ox = x - pos[k * 3];
            const oy = y - pos[k * 3 + 1];
            const d2 = ox * ox + oy * oy;
            if (d2 < 0.0036 && d2 > 1e-8) {
              const push = (0.06 - Math.sqrt(d2)) * 26;
              wx += ox * push;
              wy += oy * push;
            }
          }
        }
      }
      if (y < TRAIL_Y + 0.05) wy = Math.max(wy, 0.1);
      if (y > ceiling) wy = Math.min(wy, -0.05);

      const chase = 1 - Math.exp(-grip * dt);
      vx += (wx - vx) * chase;
      vy += (wy - vy) * chase;
      vel[j] = vx;
      vel[j + 1] = vy;
      vel[j + 2] = wz;
      pos[j] = x + vx * dt;
      pos[j + 1] = y + vy * dt;
      pos[j + 2] += wz * dt;
    }

    mood.x = walker.x;
    mood.run = walker.flail;
    mood.steps = walker.steps;
    mood.bonks = walker.bonks;
    mood.falls = walker.fall;
  };

  return {
    pos,
    vel,
    trait,
    role,
    mood,
    falcon,
    walker,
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
      perches = perchesFor(next.halfWidth);
      taken.clear();
      // The trees move with the edges of the picture, so their crows do too.
      for (let i = 0; i < active; i += 1) {
        if (perchOf[i] >= 0) {
          perchOf[i] = -1;
          if (!claim(i, true)) {
            role[i] = MOB;
            until[i] = time + 3;
          } else if (role[i] === SIT) sit(i);
        }
      }
    },
  };
}
