import * as THREE from 'three';
import { MIRROR } from '../shared/glsl';
import { createLeaves } from '../shared/leaves';
import { modelShader } from '../shared/model';
import { createStage, isSmall } from '../shared/stage';
import { crowModel, PLAIN_CROW } from '../shared/wings';
import { createFlock } from './flock';
import { buildPark, buildTug, fallingLeaves, ground } from './park';
import { buildPlayers } from './players';
import { AXIS, MIST, RIVER, SKY, SUN, SURFACE } from './sky';
import { PIERS } from './span';

export const createScene = (canvas, options = {}) => {
  // Held upright, a phone sees a narrow slice: turn it toward the tower and lawn.
  const upright = window.innerHeight > window.innerWidth * 1.2;
  const legs = PIERS.flatMap((z) => [-1, 1].map((k) => ({ x: AXIS + k * 0.165, z: -z })));
  return createStage(canvas, options, {
    sun: SUN,
    sky: SKY,
    mist: MIST,
    exposure: 0.62,
    grade: 'c = pow(max(c, 0.0), vec3(1.14, 1.12, 1.08));',
    shade: 2.6,
    orbit: {
      target: new THREE.Vector3(upright ? 0 : -0.16, 0.56, -0.14),
      turn: upright ? 0.125 : 0.19,
      rise: -0.165,
      distance: 2.2,
      floor: 0.2,
      narrow: 0.2,
      fov: 36,
      drift: 0.035,
      limits: { rise: [-0.26, 0.75], zoom: [0.45, 1.3], turn: 1.25 },
    },
    build(tools) {
      const { paint, keep, small } = tools;
      const clay = paint(modelShader(SURFACE));
      const { model, leaves } = buildPark(small);
      const tug = buildTug(clay, keep);
      const players = buildPlayers(ground, clay, keep, upright);
      const water = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(24, 6.4).rotateX(-Math.PI / 2).translate(0, 0, -5)),
        paint({ vertex: RIVER.vertex, fragment: RIVER.fragment(MIRROR) })
      );
      return {
        solids: [new THREE.Mesh(keep(model.build()), clay)],
        leaves: [createLeaves(leaves, tools), fallingLeaves(small ? 60 : 150, tools)],
        actors: [tug.actor, ...players.actors],
        frame: (time, dt) => {
          tug.move(time);
          players.move(time, dt);
        },
        water,
      };
    },
    flock: (small) => createFlock(small ? 200 : 340, { halfWidth: 1.3, top: 1.6 }, legs),
    warmUp: 2,
    birds: {
      size: 0.021, model: crowModel(isSmall() ? 6 : 8), beat: [15, 6], roll: 0.4, plain: PLAIN_CROW, gloss: 0.05,
      color: 'vec3(0.115, 0.125, 0.150)', glow: 'vec3(0.045, 0.040, 0.034)',
    },
    uniforms: () => ({}),
  });
};
