import { createStage, isSmall } from '../shared/stage';
import { BANK, CITY, paintBank, paintCity, RAIL_Y, railSpots } from './city';
import { createFlock } from './flock';
import { birdVertex, HORIZON, sceneFragment } from './shaders';
import { nearTreeBox, paintNearTree } from './trees';

const box = ({ left, bottom, width, height }) => [left, bottom, width, height];
// Tall screens show more of the river, so the railing sits lower in them.
const bankDrop = (scale) => (HORIZON / scale - HORIZON) * 0.62;
const bankBox = ({ scale }) => [BANK.left, BANK.bottom - bankDrop(scale), BANK.width, BANK.height];
const FAR_GROUPS = 7; // the far trees take off a few at a time

export const createScene = (canvas, options = {}) => {
  const small = isSmall();
  const city = paintCity(small ? 2048 : 4096);
  const left = paintNearTree(-1, small ? 800 : 1500);
  const right = paintNearTree(1, small ? 800 : 1500);

  const rail = railSpots();
  const perchesFor = (half, top) => {
    const near = (side, list, tree) => {
      const [x0, y0] = nearTreeBox(side, half);
      return list
        .map(([x, y]) => ({ x: x + x0, y: y + y0, tree, close: true }))
        .filter(({ x }) => Math.abs(x) < half + 0.02);
    };
    const far = city.perches
      .filter(([x]) => Math.abs(x) < half)
      .map(([x, y]) => ({ x, y, close: false, tree: 2 + Math.floor(((x + half) / (half * 2)) * FAR_GROUPS) }));
    const railing = rail
      .filter((x) => Math.abs(x) < half)
      .map((x) => ({ x, y: RAIL_Y - bankDrop((1 - HORIZON) / top), tree: 2 + FAR_GROUPS, close: true }));
    return [...near(-1, left.perches, 0), ...near(1, right.perches, 1), ...far, ...railing];
  };

  return createStage(canvas, options, {
    horizon: HORIZON,
    fit: 1.05,
    fragment: sceneFragment,
    layers: [
      { name: 'City', canvas: city.canvas, patch: city.patch, box: () => box(CITY) },
      { name: 'Bank', canvas: paintBank(small ? 1024 : 2600), box: bankBox },
      { name: 'TreeL', canvas: left.canvas, box: ({ half }) => nearTreeBox(-1, half) },
      { name: 'TreeR', canvas: right.canvas, box: ({ half }) => nearTreeBox(1, half) },
    ],
    flock: (count, room) => createFlock(count, room, perchesFor),
    warmUp: 12,
    birds: {
      count: small ? 5000 : 11000,
      vertex: birdVertex,
      // Broad wings in two parts, a head, and a fanned tail.
      corners: [
        0.08, 0.3, 0.55, 0.36, 0.08, -0.16, 0.08, -0.16, 0.55, 0.36, 0.5, -0.16, 0.5, -0.16, 0.55, 0.36, 1, -0.1,
        -0.08, 0.3, -0.55, 0.36, -0.08, -0.16, -0.08, -0.16, -0.55, 0.36, -0.5, -0.16, -0.5, -0.16, -0.55, 0.36, -1, -0.1,
        0, 0.72, -0.13, 0.1, 0.13, 0.1, -0.13, 0.12, 0.13, 0.12, 0, -0.4, -0.15, -0.66, 0.15, -0.66, 0, 0.1,
      ],
      size: 0.0085,
    },
    uniforms: () => ({}),
  });
};
