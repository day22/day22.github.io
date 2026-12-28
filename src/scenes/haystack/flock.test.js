import { createFlock } from './flock';

const seeded = () => {
  let seed = 7;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
};

const run = (flock, seconds) => {
  for (let i = 0; i < seconds * 30; i += 1) flock.step(1 / 30);
};

const birds = (flock) =>
  Array.from({ length: flock.active }, (_, i) => Array.from(flock.pos.subarray(i * 3, i * 3 + 3)));

test('the flock stays in the picture and above the water', () => {
  const flock = createFlock(1500, { halfWidth: 0.9, top: 0.66 }, seeded());
  run(flock, 40);
  const all = birds(flock);
  const inside = all.filter(([x, y]) => Math.abs(x) < 1 && y > 0 && y < 0.7);
  expect(all.flat().every(Number.isFinite)).toBe(true);
  expect(inside.length / all.length).toBeGreaterThan(0.97);
});

test('the flock opens up around the cursor', () => {
  const flock = createFlock(1500, { halfWidth: 0.9, top: 0.66 }, seeded());
  run(flock, 5);
  const close = () =>
    birds(flock).filter(([x, y]) => Math.hypot(x - flock.falcon.x, y - flock.falcon.y) < 0.1).length;
  flock.falcon.x = flock.mood.x;
  flock.falcon.y = flock.mood.y;
  const before = close();
  flock.falcon.force = 1;
  run(flock, 1);
  expect(close()).toBeLessThan(before / 2);
});
