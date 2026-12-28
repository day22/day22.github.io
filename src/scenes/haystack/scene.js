import { createStage, isSmall } from '../shared/stage';
import { createFlock } from './flock';
import { paintRocks, ROCKS } from './rocks';
import { birdVertex, HORIZON, sceneFragment } from './shaders';
import { swashAt } from './swash';

const WIDTH = ROCKS.right - ROCKS.left;

export const createScene = (canvas, options = {}) =>
  createStage(canvas, options, {
    horizon: HORIZON,
    fit: 1.56,
    fragment: sceneFragment,
    layers: [
      {
        name: 'Rock',
        canvas: paintRocks(isSmall() ? 1024 : 2400),
        box: () => [ROCKS.left, ROCKS.bottom, WIDTH, ROCKS.height],
      },
    ],
    flock: createFlock,
    warmUp: 5, // start mid-flight, not as three round blobs
    birds: {
      count: isSmall() ? 11000 : 30000,
      vertex: birdVertex,
      corners: [0, 0.62, -1, -0.28, 0, -0.12, 0, 0.62, 0, -0.12, 1, -0.28, -0.16, 0, 0.16, 0, 0, -0.75],
      size: 0.0034,
      mirrored: true,
    },
    uniforms: (time) => ({ uSwash: swashAt(time) }),
  });
