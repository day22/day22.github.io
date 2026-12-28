import * as THREE from 'three';
import { createFlock } from '../../scenes/haystack/flock';
import { swashAt } from '../../scenes/haystack/swash';
import { createStage } from '../shared/stage';
import { OBSTACLES } from './obstacles';
import { rockGeometry, rockShader, ROCKS } from './rock';
import { seaGeometry, seaShader } from './sea';
import { MIST, SKY, SUN } from './sky';

export const createScene = (canvas, options = {}) =>
  createStage(canvas, options, {
    sun: SUN,
    sky: SKY,
    mist: MIST,
    exposure: 0.86,
    grade: 'c = pow(max(c, 0.0), vec3(1.12, 1.17, 1.07)) * vec3(1.02, 1.0, 1.06);',
    shade: 1.35,
    orbit: {
      target: new THREE.Vector3(0.0, 0.3, 0),
      // On a tall screen, start further round so the sun is in the picture.
      turn: window.innerWidth < window.innerHeight ? 0.5 : 0.12,
      rise: -0.075,
      distance: 1.72,
      fov: 36,
      limits: { rise: [-0.12, 1.05], zoom: [0.5, 1.7] },
    },
    build({ paint, keep, small }) {
      const stone = paint(rockShader);
      const solids = ROCKS.map((rock) => {
        const mesh = new THREE.Mesh(keep(rockGeometry(rock, small)), stone);
        mesh.position.set(rock.x, 0, rock.z);
        mesh.updateMatrixWorld();
        return mesh;
      });
      const water = new THREE.Mesh(keep(seaGeometry(small)), paint({ ...seaShader, side: THREE.DoubleSide }));
      water.frustumCulled = false;
      return { solids, water };
    },
    flock: (small) => createFlock(small ? 15000 : 40000, { halfWidth: 0.8, top: 0.9, depth: 0.7, obstacles: OBSTACLES }),
    warmUp: 6,
    birds: { size: 0.0058, color: 'vec3(0.028, 0.021, 0.027)', glow: 'vec3(0.007, 0.004, 0.003)' },
    uniforms: (time) => ({ uSwash: swashAt(time) }),
  });
