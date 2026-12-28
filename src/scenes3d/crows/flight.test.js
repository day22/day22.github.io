import { createFlock } from '../../scenes/crows/flock';
import { seeded } from '../../scenes/shared/random';
import { flight } from './flight';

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
