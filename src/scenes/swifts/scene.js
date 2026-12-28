import { createStage, isSmall } from '../shared/stage';
import { createFlock } from './flock';
import { HILL, paintHill, paintSchool, SCHOOL } from './school';
import { birdVertex, HORIZON, sceneFragment } from './shaders';

const box = ({ left, bottom, width, height }) => [left, bottom, width, height];

export const createScene = (canvas, options = {}) => {
  const width = isSmall() ? 2048 : 4096;
  return createStage(canvas, options, {
    horizon: HORIZON,
    fit: 1.1,
    fragment: sceneFragment,
    layers: [
      { name: 'School', canvas: paintSchool(width), box: () => box(SCHOOL) },
      { name: 'Hill', canvas: paintHill(width), box: () => box(HILL) },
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
