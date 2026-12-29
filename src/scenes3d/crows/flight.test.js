import { createFlock } from '../../scenes/crows/flock';
import { seeded } from '../../scenes/shared/random';
import { flight } from './flight';
import { TOWERS } from './streets';

const [RIVER, SIT] = [0, 3];

test('crows cross from the east side to roost in the west', () => {
  const room = flight(false);
  const perches = Array.from({ length: 300 }, (_, i) => ({ x: 0.75 + (i % 20) * 0.025, y: 0.4 + (i % 15) * 0.02, z: -0.2 + (i % 30) * 0.02, tree: i % 6 }));
  const flock = createFlock(900, room, () => perches, seeded(4));
  let far = 0;
  for (let i = 0; i < 30 * 60; i += 1) {
    flock.step(1 / 30);
    let east = 0;
    let west = 0;
    flock.role.forEach((role, k) => {
      if (role !== RIVER || flock.pos[k * 3] > 0.3) return;
      if (flock.vel[k * 3] > 0) west += 1;
      else east += 1;
    });
    if (i > 60) far = Math.max(far, east / Math.max(1, east + west));
  }
  // West is to the right, since the view looks south.
  expect(far).toBeLessThan(0.05);
  const sitting = Array.from(flock.role).filter((role) => role === SIT).length;
  expect(sitting).toBeGreaterThan(100);
  expect(Array.from(flock.pos).every(Number.isFinite)).toBe(true);
});

test('the low crows come up from the southwest without hitting the towers', () => {
  const room = flight(false);
  const low = room.rivers.map((r, k) => (r.path ? k : -1)).filter((k) => k >= 0);
  const only = { ...room, rivers: low.map((k) => room.rivers[k]) };
  const flock = createFlock(700, only, () => [], seeded(9));
  let inside = 0;
  let among = 0;
  for (let i = 0; i < 30 * 40; i += 1) {
    flock.step(1 / 30);
    if (i < 300 || i % 5) continue;
    for (let k = 0; k < 700; k += 1) {
      if (flock.role[k] !== RIVER) continue;
      const [x, y, z] = [flock.pos[k * 3], flock.pos[k * 3 + 1], -flock.pos[k * 3 + 2]];
      if (y < 0.3 && z > -2.6 && z < -1) among += 1;
      if (Object.values(TOWERS).some(([tx, tz, w, d, h]) => y < h && Math.abs(x - tx) < w / 2 && Math.abs(z - tz) < d / 2)) inside += 1;
    }
  }
  expect(among).toBeGreaterThan(2000);
  expect(inside / among).toBeLessThan(0.01);
});

test('some crows roost up on the hillside', () => {
  const room = flight(false);
  const near = Array.from({ length: 200 }, (_, i) => ({ x: 0.75 + (i % 20) * 0.02, y: 0.5, z: -0.2 + i * 0.002, tree: i % 4 }));
  const hill = Array.from({ length: 200 }, (_, i) => ({ x: 1.9 + (i % 20) * 0.02, y: 0.45, z: 2.2 + i * 0.002, tree: 4 + (i % 4) }));
  const flock = createFlock(900, room, () => near.concat(hill), seeded(4));
  for (let i = 0; i < 30 * 50; i += 1) flock.step(1 / 30);
  const up = Array.from(flock.role).filter((role, k) => role === SIT && flock.pos[k * 3 + 2] > 2).length;
  expect(up).toBeGreaterThan(40);
});
