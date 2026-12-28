import { createFlock, DIVE, SIT } from './flock';
import { seeded } from '../shared/random';

const LEAVES = 6;
const perchesFor = (half) =>
  Array.from({ length: 80 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (half - 0.05 - ((i * 7) % 40) / 160),
    y: 0.2 + i / 320,
    z: 0,
  }));
const build = (halfWidth = 0.9) => createFlock(30 + LEAVES, { halfWidth, top: 0.65 }, perchesFor, LEAVES, seeded(4));

test('crows dive at the walker, who runs, falls, recovers and stays on the trail', () => {
  const flock = build();
  const modes = new Set();
  let dives = 0;
  for (let i = 0; i < 30 * 120; i += 1) {
    flock.step(1 / 30);
    modes.add(flock.walker.mode);
    if (flock.role.includes(DIVE)) dives += 1;
    expect(Math.abs(flock.walker.x)).toBeLessThan(0.9);
  }
  expect(dives).toBeGreaterThan(30);
  expect(flock.walker.bonks).toBeGreaterThan(5);
  ['stroll', 'run', 'duck', 'fall', 'pant', 'fix'].forEach((mode) => expect(modes).toContain(mode));
  expect(Array.from(flock.pos).every(Number.isFinite)).toBe(true);
});

test('crows share no perch, and move with the trees when the window changes', () => {
  const flock = build();
  flock.step(1 / 30);
  flock.resize({ halfWidth: 0.5, top: 1.2 });
  const spots = [];
  flock.role.forEach((role, i) => role === SIT && spots.push(`${flock.pos[i * 3]},${flock.pos[i * 3 + 1]}`));
  expect(spots.length).toBeGreaterThan(20);
  expect(new Set(spots).size).toBe(spots.length);
  spots.forEach((spot) => expect(Math.abs(parseFloat(spot))).toBeLessThan(0.5));
});
