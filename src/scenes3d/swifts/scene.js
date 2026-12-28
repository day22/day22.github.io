import * as THREE from 'three';
import { createFlock } from '../../scenes/swifts/flock';
import { createLeaves } from '../shared/leaves';
import { modelShader } from '../shared/model';
import { createStage } from '../shared/stage';
import { SWIFT } from '../shared/wings';
import { buildHawk, buildSchool } from './school';
import { MIST, SKY, SUN, SURFACE } from './sky';

export const createScene = (canvas, options = {}) => {
  let hawk;
  return createStage(canvas, options, {
    sun: SUN,
    sky: SKY,
    mist: MIST,
    exposure: 1.25,
    grade: 'c = pow(max(c, 0.0), vec3(1.10, 1.08, 1.06));',
    shade: 1.5,
    orbit: {
      target: new THREE.Vector3(0, 0.36, 0),
      turn: 0.1,
      rise: -0.12,
      distance: 1.86,
      floor: 0.045,
      narrow: 0.4,
      fov: 38,
      limits: { rise: [-0.16, 1.2], zoom: [0.42, 1.2] },
    },
    build(tools) {
      const { paint, keep, small } = tools;
      const clay = paint(modelShader(SURFACE));
      const { model, leaves } = buildSchool(small);
      hawk = buildHawk(clay, keep);
      return {
        solids: [new THREE.Mesh(keep(model.build()), clay)],
        leaves: [createLeaves(leaves, tools)],
        actors: [hawk.actor],
        frame: (time, dt, flock) => hawk.move(time, flock.hawk),
      };
    },
    flock: (small) => createFlock(small ? 9000 : 22000, { halfWidth: 0.9, top: 0.86, solid: true }),
    warmUp: 9,
    birds: { size: 0.0056, model: SWIFT, beat: [20, 10], color: 'vec3(0.022, 0.022, 0.026)', glow: 'vec3(0.012, 0.007, 0.004)' },
    uniforms: () => ({}),
  });
};
