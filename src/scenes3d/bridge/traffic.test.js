import { createTraffic, FAR, NEAR } from './traffic';

const lengths = [0.08, 0.11, 0.12, 0.11, 0.11, 0.08, 0.11, 0.3];

test.each([20, 30])('cars keep to their lanes and never run into each other', (count) => {
  const { cars, step } = createTraffic(lengths, count);
  expect(new Set(cars.map(({ kind }) => kind)).size).toBe(lengths.length);
  const gaps = [];
  for (let i = 0; i < 4000; i += 1) {
    step(1 / 20);
    cars.forEach((a) => {
      expect(a.z).toBeLessThanOrEqual(NEAR);
      expect(a.z).toBeGreaterThanOrEqual(FAR);
      cars.forEach((b) => {
        if (a === b || a.x !== b.x) return;
        const ahead = a.away ? b.z - a.z : a.z - b.z; // b is behind a
        if (ahead > 0) gaps.push(ahead - a.long);
      });
    });
  }
  expect(gaps.reduce((a, b) => Math.min(a, b))).toBeGreaterThan(0.05);
});
