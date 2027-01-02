import * as THREE from 'three';
import { createFlock } from '../../scenes/crows/flock';
import { MIRROR } from '../shared/glsl';
import { modelShader } from '../shared/model';
import { createStage, isSmall } from '../shared/stage';
import { crowModel, PLAIN_CROW } from '../shared/wings';
import { buildCity } from './city';
import { flight } from './flight';
import { MIST, RIVER, sky, SUN, SURFACE } from './sky';

// Down among the buildings the crows are drawn a little larger, so you
// can follow them past the windows.
const LOW = 'smoothstep(0.46, 0.26, at.y) * smoothstep(0.35, 0.55, at.x) * smoothstep(0.1, -0.5, at.z)';

export const createScene = (canvas, options = {}) => {
  // Made on first use, so a browser without WebGL never gets that far.
  let made;
  const city = () => (made = made || buildCity(isSmall()));
  return createStage(canvas, options, {
    sun: SUN,
    sky: sky(isSmall()),
    mist: MIST,
    exposure: 1.5,
    grade: 'c = pow(max(c, 0.0), vec3(1.06, 1.08, 1.02));',
    shade: 2.2,
    orbit: {
      target: new THREE.Vector3(isSmall() ? 0.54 : 0.06, 0.36, -0.4),
      turn: 0,
      rise: 0.115,
      distance: 1.9,
      floor: 0.3,
      narrow: 0.5,
      fov: 38,
      drift: 0.05,
      // The hills and the city are a view, so you swing around it, not behind.
      limits: { rise: [0.02, 0.8], zoom: [0.5, 1.15], turn: 0.5 },
    },
    build({ paint, keep }) {
      const water = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(16, 44).rotateX(-Math.PI / 2).translate(0, 0, -17)),
        paint({ vertex: RIVER.vertex, fragment: RIVER.fragment(MIRROR) })
      );
      return { solids: [new THREE.Mesh(keep(city().model.build()), paint(modelShader(SURFACE)))], water };
    },
    flock: (small) => createFlock(small ? 5400 : 10500, flight(small), () => city().perches),
    warmUp: 20,
    birds: {
      size: 0.0108, model: crowModel(4, true), plain: PLAIN_CROW, beat: [8, 4], roll: 0.3, perch: true, gloss: 0.12,
      color: 'vec3(0.018, 0.017, 0.024)', glow: 'vec3(0.004, 0.002, 0.002)',
      swell: `(1.0 + 0.9 * ${LOW})`, air: 'crowHaze',
    },
    uniforms: () => ({}),
  });
};
