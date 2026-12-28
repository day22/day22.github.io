import { createStage, isSmall } from '../shared/stage';
import { corners } from './crow';
import { createFlock } from './flock';
import { BACK, FERNS, GROUND, nearTreeBox, paintBack, paintFerns, paintGround, paintNearTree } from './grove';
import { birdVertex, HORIZON, sceneFragment } from './shaders';
import { paintWalker, WALKER_BOX } from './walker';

const box = ({ left, bottom, width, height }) => [left, bottom, width, height];

export const createScene = (canvas, options = {}) => {
  const small = isSmall();
  const back = paintBack(small ? 2048 : 4096);
  const left = paintNearTree(-1, small ? 900 : 1700);
  const right = paintNearTree(1, small ? 900 : 1700);

  const portrait = document.createElement('canvas');
  portrait.width = small ? 520 : 860;
  portrait.height = Math.round((portrait.width * WALKER_BOX.height) / WALKER_BOX.width);
  const g = portrait.getContext('2d');

  const perchesFor = (half) => {
    const near = (side, list) => {
      const [x0, y0] = nearTreeBox(side, half);
      return list.map(([x, y]) => ({ x: x + x0, y: y + y0, z: 0 }));
    };
    return [
      ...near(-1, left.perches),
      ...near(1, right.perches),
      ...back.perches.map(([x, y]) => ({ x, y, z: 0.8 })),
    ].filter(({ x }) => Math.abs(x) < half - 0.02);
  };

  const leaves = small ? 24 : 44;
  return createStage(canvas, options, {
    horizon: HORIZON,
    fit: 1,
    fragment: sceneFragment,
    layers: [
      { name: 'Back', canvas: back.canvas, box: () => box(BACK) },
      { name: 'Ground', canvas: paintGround(small ? 2048 : 4096), box: () => box(GROUND) },
      { name: 'TreeL', canvas: left.canvas, box: ({ half }) => nearTreeBox(-1, half) },
      { name: 'TreeR', canvas: right.canvas, box: ({ half }) => nearTreeBox(1, half) },
      {
        name: 'Walker',
        canvas: portrait,
        box: (view, { walker }) => [walker.x + WALKER_BOX.left, walker.y + WALKER_BOX.bottom, WALKER_BOX.width, WALKER_BOX.height],
        repaint: ({ walker }) => paintWalker(g, walker),
      },
      {
        name: 'Ferns',
        canvas: paintFerns(small ? 2048 : 3600),
        box: ({ scale }) => [FERNS.left, -HORIZON / scale - 0.03, FERNS.width, FERNS.height],
      },
    ],
    flock: (count, room) => createFlock(count, room, perchesFor, leaves),
    warmUp: 1,
    birds: { count: (small ? 34 : 58) + leaves, vertex: birdVertex, corners, size: 0.031 },
    uniforms: (time, { walker }) => ({ uWalkerX: walker.x }),
  });
};
