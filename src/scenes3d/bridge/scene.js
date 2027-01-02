import * as THREE from 'three';
import { MIRROR } from '../shared/glsl';
import { createLeaves } from '../shared/leaves';
import { modelShader } from '../shared/model';
import { createStage, isSmall } from '../shared/stage';
import { crowModel, PLAIN_CROW } from '../shared/wings';
import { createFlock } from './flock';
import { buildCars } from './cars';
import { buildPark, buildTug, fallingLeaves, ground } from './park';
import { buildPlayers } from './players';
import { AXIS, MIST, RIVER, SKY, SUN, SURFACE } from './sky';
import { PIERS } from './span';
import { roofs } from './town';

export const createScene = (canvas, options = {}) => {
  // We start level with the deck, to see the traffic. Drag down for the view from the lawn.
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
      target: new THREE.Vector3(-0.2, 1, -0.95),
      turn: upright ? 0.42 : 0.62,
      rise: 0.2,
      distance: upright ? 2.4 : 2.9,
      floor: 0.1,
      narrow: 0.2,
      fov: 36,
      drift: 0.035,
      climb: 0.5,
      above: (x, z) => ground(x, z) + Math.max(0.05, roofs(x, z)),
      limits: { rise: [-0.26, 0.95], zoom: [0.45, 1.7], turn: 1.25 },
    },
    build(tools) {
      const { paint, keep, small } = tools;
      const clay = paint(modelShader(SURFACE));
      const { model, leaves } = buildPark(small);
      const tug = buildTug(clay, keep);
      const players = buildPlayers(ground, clay, keep, upright);
      const cars = buildCars(clay, keep, small);
      const water = new THREE.Mesh(
        keep(new THREE.PlaneGeometry(30, 10.8).rotateX(-Math.PI / 2).translate(0, 0, -4.8)),
        paint({ vertex: RIVER.vertex, fragment: RIVER.fragment(MIRROR) })
      );
      return {
        solids: [new THREE.Mesh(keep(model.build()), clay)],
        leaves: [createLeaves(leaves, tools), fallingLeaves(small ? 60 : 150, tools)],
        actors: [tug.actor, ...players.actors, ...cars.actors],
        frame: (time, dt) => {
          tug.move(time);
          players.move(time, dt);
          cars.move(dt || 0);
        },
        water,
      };
    },
    flock: (small) => createFlock(small ? 240 : 420, { halfWidth: 1.3, top: 1.6 }, legs),
    warmUp: 2,
    birds: {
      size: 0.0145, model: crowModel(isSmall() ? 6 : 8), beat: [15, 6], roll: 0.4, plain: PLAIN_CROW, gloss: 0.05,
      color: 'vec3(0.115, 0.125, 0.150)', glow: 'vec3(0.045, 0.040, 0.034)',
    },
    uniforms: () => ({}),
  });
};
