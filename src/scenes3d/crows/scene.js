import * as THREE from 'three';
import { createFlock } from '../../scenes/crows/flock';
import { MIRROR } from '../shared/glsl';
import { modelShader } from '../shared/model';
import { createStage, isSmall } from '../shared/stage';
import { crowModel } from '../shared/wings';
import { buildCity } from './city';
import { MIST, RIVER, SKY, SUN, SURFACE } from './sky';

export const createScene = (canvas, options = {}) => {
  // Made on first use, so a browser without WebGL never gets that far.
  let made;
  const city = () => (made = made || buildCity(isSmall()));
  return createStage(canvas, options, {
    sun: SUN,
    sky: SKY,
    mist: MIST,
    exposure: 1.5,
    grade: 'c = pow(max(c, 0.0), vec3(1.06, 1.08, 1.02));',
    shade: 1.4,
    orbit: {
      target: new THREE.Vector3(0, 0.315, -0.25),
      turn: 0.03,
      rise: 0.03,
      distance: 1.75,
      floor: 0.2,
      narrow: 0.32,
      fov: 38,
      drift: 0.06,
      // The city is a view across the water, so you swing around it, not behind.
      limits: { rise: [-0.08, 0.75], zoom: [0.45, 1.15], turn: 0.85 },
    },
    build({ paint, keep }) {
      const water = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(14, 1.25).rotateX(-Math.PI / 2).translate(0, 0, -0.2)),
        paint({ vertex: RIVER.vertex, fragment: RIVER.fragment(MIRROR) })
      );
      return { solids: [new THREE.Mesh(keep(city().model.build()), paint(modelShader(SURFACE)))], water };
    },
    flock: (small) => createFlock(small ? 3600 : 6500, { halfWidth: small ? 0.6 : 0.9, top: 0.72, solid: true }, () => city().perches),
    warmUp: 14,
    birds: {
      size: 0.0108, model: crowModel(5), beat: [8, 4], roll: 0.3, perch: true, gloss: 0.12,
      color: 'vec3(0.018, 0.017, 0.024)', glow: 'vec3(0.004, 0.002, 0.002)',
    },
    uniforms: () => ({}),
  });
};
