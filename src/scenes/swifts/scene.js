import { createStage, isSmall } from '../shared/stage';
import { createFans, FANS } from './fans';
import { createFlock } from './flock';
import { HAWK_SIZE, paintHawk } from './hawk';
import { HILL, paintHill, paintSchool, SCHOOL } from './school';
import { birdVertex, HORIZON, sceneFragment } from './shaders';

const box = ({ left, bottom, width, height }) => [left, bottom, width, height];

export const createScene = (canvas, options = {}) => {
  const width = isSmall() ? 2048 : 4096;
  const sketch = document.createElement('canvas');
  sketch.width = 256;
  sketch.height = 256;
  const g = sketch.getContext('2d');
  return createStage(canvas, options, {
    horizon: HORIZON,
    fit: 1.1,
    fragment: sceneFragment,
    layers: [
      { name: 'School', canvas: paintSchool(width), box: () => box(SCHOOL) },
      { name: 'Hill', canvas: paintHill(width), box: () => box(HILL) },
      { name: 'Fans', ...createFans(isSmall() ? 1400 : 2800), box: () => box(FANS) },
      {
        name: 'Hawk',
        canvas: sketch,
        box: (view, { hawk }) => [hawk.x - HAWK_SIZE / 2, hawk.y - HAWK_SIZE / 2, HAWK_SIZE, HAWK_SIZE],
        repaint: ({ hawk }, time) => {
          if (!hawk.flying) return false;
          paintHawk(g, hawk, time);
          return true;
        },
      },
    ],
    flock: createFlock,
    warmUp: 9,
    birds: {
      count: isSmall() ? 7500 : 18000,
      vertex: birdVertex,
      // A thin crescent: swept wings on a stub of a body.
      corners: [
        0, 0.34, -1, -0.42, -0.34, 0.02, 0, 0.34, -0.34, 0.02, 0, -0.08,
        0, 0.34, 0.34, 0.02, 1, -0.42, 0, 0.34, 0, -0.08, 0.34, 0.02,
        -0.12, 0.2, 0.12, 0.2, 0, -0.5,
      ],
      size: 0.0049,
    },
    uniforms: () => ({}),
  });
};
