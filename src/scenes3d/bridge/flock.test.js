import { seeded } from '../../scenes/shared/random';
import { createFlock } from './flock';

const AXIS = -0.25;
const depths = [-0.75, 0.05, 0.85, 1.65];
const piers = depths.flatMap((z) => [-1, 1].map((k) => ({ x: AXIS + k * 0.165, z })));

test('pigeons fly through the arches without hitting the piers', () => {
  const flock = createFlock(240, { halfWidth: 1.3, top: 1.6 }, piers, seeded(3));
  let through = 0;
  let inside = 0;
  let checked = 0;
  for (let i = 0; i < 30 * 50; i += 1) {
    flock.step(1 / 30);
    if (i < 60) continue;
    for (let j = 0; j < flock.pos.length; j += 3) {
      const [x, y, z] = [flock.pos[j], flock.pos[j + 1], flock.pos[j + 2]];
      if (y > 0.78 || !depths.some((at) => Math.abs(z - at) < 0.04)) continue;
      const off = Math.abs(x - AXIS);
      if (off < 0.11) through += 1;
      if (off > 0.125 && off < 0.205) inside += 1;
      checked += 1;
    }
  }
  expect(through).toBeGreaterThan(500);
  expect(inside / checked).toBeLessThan(0.05);
  expect(Array.from(flock.pos).every(Number.isFinite)).toBe(true);
});
