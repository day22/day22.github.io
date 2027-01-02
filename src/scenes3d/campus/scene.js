import * as THREE from 'three';
import { createFlock } from '../../scenes/arboretum/flock';
import { createLeaves } from '../shared/leaves';
import { modelShader } from '../shared/model';
import { createStage, isSmall } from '../shared/stage';
import { crowModel, PLAIN_CROW } from '../shared/wings';
import { buildQuad, fallingPetals } from './quad';
import { MIST, SKY, SUN, SURFACE } from './sky';
import { buildWalker } from './walker';

export const createScene = (canvas, options = {}) => {
  // Made on first use, so a browser without WebGL never gets that far.
  let made;
  const quad = () => (made = made || buildQuad(isSmall()));
  return createStage(canvas, options, {
    sun: SUN,
    sky: SKY,
    mist: MIST,
    exposure: 0.62,
    grade: 'c = pow(max(c, 0.0), vec3(1.12, 1.12, 1.12));',
    shade: 2,
    orbit: {
      target: new THREE.Vector3(0, 0.13, 0),
      turn: 0.06,
      rise: 0.02,
      distance: 1.42,
      floor: 0.03,
      narrow: 0.34,
      fov: 38,
      drift: 0.07,
      limits: { rise: [-0.09, 1.1], zoom: [0.36, 1.15], turn: 1.25 },
    },
    build(tools) {
      const { paint, keep, small } = tools;
      const clay = paint(modelShader(SURFACE));
      const walker = buildWalker(clay, keep);
      return {
        solids: [new THREE.Mesh(keep(quad().model.build()), clay)],
        leaves: [createLeaves(quad().leaves, tools, true), fallingPetals(small ? 130 : 340, tools)],
        actors: [walker.actor],
        frame: (time, dt, flock) => walker.move(time, dt, flock.walker),
      };
    },
    flock: (small) => createFlock(small ? 48 : 96, { halfWidth: small ? 0.42 : 0.66, top: 0.68, solid: true }, () => quad().perches),
    warmUp: 1,
    birds: {
      size: 0.05, model: crowModel(isSmall() ? 8 : 12), beat: [8, 5], roll: 0.25, perch: true, plain: PLAIN_CROW, gloss: 0.035,
      color: 'vec3(0.012, 0.012, 0.018)', glow: 'vec3(0.004, 0.003, 0.002)',
    },
    uniforms: () => ({}),
  });
};
