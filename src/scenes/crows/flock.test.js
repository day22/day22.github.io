import { createFlock } from './flock';

const SIT = 3;
const perchesFor = (half) =>
  Array.from({ length: 200 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (half - 0.05 - ((i * 7) % 50) / 200),
    y: 0.15 + ((i * 13) % 60) / 200,
    tree: i % 2,
    close: true,
  }));
const sitting = (flock) => Array.from(flock.role).filter((role) => role === SIT).length;

test('crows settle in the trees, one to a perch, and fly up when startled', () => {
  const flock = createFlock(500, { halfWidth: 0.9, top: 0.69 }, perchesFor);
  const spots = () => {
    const taken = [];
    flock.role.forEach((role, i) => role === SIT && taken.push(`${flock.pos[i * 3]},${flock.pos[i * 3 + 1]}`));
    return taken;
  };
  for (let i = 0; i < 30 * 40; i += 1) flock.step(1 / 30);
  const taken = spots();
  expect(taken.length).toBeGreaterThan(60);
  expect(new Set(taken).size).toBe(taken.length);

  const before = sitting(flock);
  flock.falcon.force = 1;
  for (let i = 0; i < 40; i += 1) {
    flock.falcon.x = -0.85 + i * 0.01;
    flock.falcon.y = 0.3;
    flock.step(1 / 30);
  }
  expect(sitting(flock)).toBeLessThan(before);
  expect(Array.from(flock.pos).every(Number.isFinite)).toBe(true);
});
