import { createFlock } from '../../scenes/haystack/flock';
import { seeded } from '../../scenes/shared/random';
import { OBSTACLES } from './obstacles';

test('the flock streams around the rocks without stopping or flying through them', () => {
  const flock = createFlock(1500, { halfWidth: 0.8, top: 0.9, depth: 0.7, obstacles: OBSTACLES }, seeded(5));
  let inside = 0;
  let seen = 0;
  for (let step = 0; step < 1200; step += 1) {
    flock.step(1 / 60);
    if (step < 240 || step % 20) continue;
    for (let i = 0; i < 1500; i += 1) {
      const [x, y, z] = flock.pos.subarray(i * 3, i * 3 + 3);
      seen += 1;
      if (OBSTACLES.some((o) => Math.hypot((x - o.x) / o.rx, y / o.ry, (z - o.z) / o.rz) < 0.9)) inside += 1;
    }
  }
  expect(flock.pos.every(Number.isFinite)).toBe(true);
  expect(inside / seen).toBeLessThan(0.002);
});
