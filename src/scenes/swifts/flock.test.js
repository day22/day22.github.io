import { createFlock } from './flock';
import { MOUTH } from './school';

test('swifts pour into the chimney, and only through the top', () => {
  const flock = createFlock(1200, { halfWidth: 0.9, top: 0.78 });
  let entered = 0;
  let missed = 0;
  for (let i = 0; i < 30 * 60; i += 1) {
    const before = Array.from(flock.role);
    const spots = Array.from(flock.pos);
    flock.step(1 / 30);
    flock.role.forEach((role, k) => {
      if (before[k] !== 2 || role !== 0) return;
      entered += 1;
      if (Math.hypot(spots[k * 3] - MOUTH.x, spots[k * 3 + 2]) > MOUTH.radius * 1.4) missed += 1;
    });
  }
  expect(entered).toBeGreaterThan(300);
  expect(missed / entered).toBeLessThan(0.03);
  expect(Array.from(flock.pos).every(Number.isFinite)).toBe(true);
});

test('a hawk cuts through, and the crowd cheers when it misses', () => {
  const flock = createFlock(1200, { halfWidth: 0.9, top: 0.78 });
  let passes = 0;
  let cheered = false;
  let closest = Infinity;
  for (let i = 0; i < 30 * 70; i += 1) {
    const before = flock.hawk.flying;
    flock.step(1 / 30);
    if (flock.hawk.flying && !before) passes += 1;
    if (flock.mood.cheer > 0.9) cheered = true;
    if (flock.hawk.flying) closest = Math.min(closest, Math.abs(flock.hawk.x - MOUTH.x));
  }
  expect(passes).toBeGreaterThan(1);
  expect(cheered).toBe(true);
  expect(closest).toBeLessThan(0.05);
});
