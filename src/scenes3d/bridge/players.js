import * as THREE from 'three';
import { createSpan, reach } from '../shared/limbs';
import { createModel, rgb } from '../shared/model';
import { createGame, TALL } from './game';

// The frisbee players, as small jointed puppets. One unit is a person's height,
// they face +x, and their right hand is on the +z side.

const PEOPLE = [
  { shirt: '#2f7fa8', pants: '#2f3f5c', skin: '#e0a582', hair: '#4a2c1c', long: true },
  { shirt: '#e8b23a', pants: '#4a4a42', skin: '#7d4e35', hair: '#17120f' },
  { shirt: '#efece2', pants: '#7a5f43', skin: '#c98d66', hair: '#2a1d16', cap: '#b8402f' },
];
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

function buildPerson({ shirt, pants, skin, hair, long, cap }, material, keep, span) {
  const actor = new THREE.Group();
  actor.scale.setScalar(TALL);
  const part = (make, parent = actor) => {
    const m = createModel();
    make(m);
    const mesh = new THREE.Mesh(keep(m.build()), material);
    parent.add(mesh);
    return mesh;
  };
  const rod = (hex, a, b) =>
    part((m) => {
      const look = { color: rgb(hex) };
      m.tube([0, 0, 0], [0, 1, 0], a, b, look, 9);
      m.ball(0, 0, 0, a, a * 0.3, a, look, 9);
      m.ball(0, 1, 0, b, b * 0.3, b, look, 9);
    });
  const legs = [-1, 1].map((side) => ({
    side,
    upper: rod(pants, 0.05, 0.038),
    lower: rod(pants, 0.038, 0.028),
    shoe: part((m) => m.ball(0.025, 0, 0, 0.06, 0.026, 0.03, { color: rgb('#e9e4da') }, 10)),
  }));
  const arms = [-1, 1].map((side) => ({
    side,
    upper: rod(shirt, 0.036, 0.03),
    lower: rod(long ? shirt : skin, 0.027, 0.021),
    hand: part((m) => m.ball(0, 0, 0, 0.027, 0.03, 0.02, { color: rgb(skin) }, 8)),
  }));
  const torso = part((m) => {
    m.add(new THREE.SphereGeometry(1, 18, 14), new THREE.Matrix4(), {
      color: rgb(shirt),
      shape: (v) => v.set(v.x * 0.068, Math.max(-0.75, v.y) * 0.205, v.z * (0.098 + v.y * 0.014)),
    });
    m.ball(0, -0.15, 0, 0.064, 0.045, 0.088, { color: rgb(pants) }, 14);
  });
  const head = new THREE.Group();
  actor.add(head);
  part((m) => {
    const wig = { color: rgb(hair) };
    m.tube([0, -0.11, 0], [0, -0.04, 0], 0.03, 0.03, { color: rgb(skin) }, 9);
    m.ball(0, 0, 0, 0.062, 0.078, 0.056, { color: rgb(skin) }, 16);
    m.ball(0.062, -0.008, 0, 0.012, 0.014, 0.011, { color: rgb(skin) }, 8);
    m.ball(-0.012, 0.024, 0, 0.064, 0.066, 0.063, wig, 14);
    if (long) {
      m.ball(-0.066, 0.02, 0, 0.026, 0.026, 0.026, wig, 10);
      m.tube([-0.072, 0.015, 0], [-0.1, -0.1, 0], 0.024, 0.006, wig, 8);
    }
    if (cap) {
      m.ball(-0.005, 0.034, 0, 0.069, 0.06, 0.066, { color: rgb(cap) }, 14);
      m.ball(0.066, 0.036, 0, 0.05, 0.009, 0.046, { color: rgb(cap) }, 12);
    }
  }, head);

  const palm = new THREE.Vector3();
  return {
    actor,
    palm,
    // disc: where the frisbee is, in the scene
    pose(time, dt, p, y, disc) {
      const hop = p.jump * 0.2;
      actor.position.set(p.x, y + hop * TALL, p.z);
      actor.rotation.y = p.face;
      actor.updateMatrixWorld(true);
      const going = Math.min(1, p.speed / 0.09);
      const fast = Math.min(1, p.speed / 0.22);
      const low = p.reach * (disc[1] - y < TALL * 0.6 ? 1 : 0);
      p.low = (p.low || 0) + (low - (p.low || 0)) * (1 - Math.exp(-10 * dt));
      const coil = p.throwing <= 1 ? p.throwing : 1 - (p.throwing - 1) * 1.1;
      const crouch = p.low * 0.13 + Math.max(0, coil) * 0.035 + fast * 0.02;
      const breath = Math.sin(time * 1.9 + p.phase * 0.01 + p.home[0] * 9) * 0.004;
      const bounce = Math.abs(Math.sin(p.phase)) * 0.028 * going;
      const hip = [-crouch * 0.4, 0.49 - crouch + bounce, 0];
      const lean = 0.012 + fast * 0.085 + p.low * 0.13;
      const chest = [hip[0] + lean, hip[1] + 0.285 - p.low * 0.03 + breath, 0];

      legs.forEach(({ side, upper, lower, shoe }) => {
        const beat = p.phase + (side > 0 ? 0 : Math.PI);
        const step = (0.09 + fast * 0.15) * going;
        const plant = side > 0 ? 0.075 * Math.max(0, p.throwing) * (p.throwing > 0 ? 1 : 0) : 0;
        const foot = [
          Math.sin(beat) * step + plant - p.low * side * 0.05 - p.jump * (side > 0 ? 0.13 : 0.02),
          0.028 + Math.max(0, Math.cos(beat)) * (0.05 + fast * 0.13) * going + p.jump * (side > 0 ? 0.13 : 0.02),
          side * (0.058 + 0.025 * (1 - going)),
        ];
        const [knee, end] = reach([hip[0], hip[1], side * 0.046], foot, 0.243, [1, 0.1, side * 0.12]);
        span(upper, [hip[0], hip[1], side * 0.046], knee);
        span(lower, knee, end);
        shoe.position.set(end[0], end[1], end[2]);
        shoe.rotation.z = -Math.max(0, -Math.sin(beat)) * 0.7 * fast - p.jump * 0.6;
      });

      const twist = coil * 0.75 * (p.throwing > 0 ? 1 : 0) + Math.sin(p.phase) * 0.16 * going;
      torso.position.set((hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 + 0.035, 0);
      torso.rotation.set(0, twist, -Math.atan2(chest[0] - hip[0], chest[1] - hip[1]));

      const local = actor.worldToLocal(palm.set(...disc)).toArray();
      arms.forEach(({ side, upper, lower, hand }) => {
        const right = side > 0;
        const shoulder = [chest[0] - Math.sin(twist) * side * -0.1, chest[1] - 0.005, side * 0.1 * Math.cos(twist)];
        const swing = Math.sin(p.phase + (right ? Math.PI : 0)) * going;
        let to = [chest[0] + 0.03 + swing * (0.09 + fast * 0.1), chest[1] - 0.3 + fast * 0.13 + Math.abs(swing) * 0.03, side * 0.145];
        if (right && p.holding) to = [chest[0] + 0.15, chest[1] - 0.2, 0.14];
        if (p.throwing > 0) {
          const k = p.throwing;
          const wound = [chest[0] + 0.12, chest[1] - 0.1, -0.23];
          const gone = [chest[0] + 0.32, chest[1] - 0.05, 0.08];
          const after = [chest[0] + 0.15, chest[1] + 0.03, 0.3];
          if (right) to = k < 1 ? blend(to, wound, k) : k < 2 ? blend(wound, gone, k - 1) : blend(gone, after, k - 2);
          else to = blend(to, [chest[0] - 0.12, chest[1] - 0.16, -0.24], Math.min(1, k));
        }
        // Both hands go up for the disc, and one keeps it.
        const grab = [local[0] - 0.02, local[1], local[2] + side * 0.045];
        to = blend(to, grab, p.reach * (right ? 1 : 0.85));
        const wave = p.cheer * (right ? 0 : 1);
        to = blend(to, [chest[0] + 0.03, chest[1] + 0.3 + Math.sin(time * 13) * 0.03, -0.16], Math.min(1, wave * 1.4));
        const [elbow, end] = reach(shoulder, to, 0.165, [-0.5, -0.8, side * 0.5]);
        span(upper, shoulder, elbow);
        span(lower, elbow, end);
        hand.position.set(...end);
        if (right) palm.set(end[0] + 0.045, end[1] + 0.01, end[2]);
      });
      actor.localToWorld(palm);
      p.cheer *= Math.exp(-1.5 * dt);

      head.position.set(chest[0] + 0.012 + lean * 0.3, chest[1] + 0.145, 0);
      const up = Math.atan2(local[1] - 0.92, Math.hypot(local[0], local[2]) || 1);
      head.rotation.set(0, -twist * 0.3, Math.max(-0.5, Math.min(0.6, up * 0.8)));
    },
  };
}

export function buildPlayers(ground, material, keep, close) {
  const span = createSpan();
  const game = createGame(Math.random, close);
  const people = PEOPLE.map((look) => buildPerson(look, material, keep, span));
  const disc = new THREE.Group();
  const model = createModel();
  const plate = { color: rgb('#f0304a'), glow: rgb('#f0304a', 0.22) };
  model.ball(0, 0.012, 0, 0.092, 0.016, 0.092, plate, 22);
  model.add(new THREE.TorusGeometry(0.086, 0.013, 8, 26), new THREE.Matrix4().makeRotationX(Math.PI / 2), { color: rgb('#ffffff'), glow: rgb('#ffffff', 0.2) });
  disc.add(new THREE.Mesh(keep(model.build()), material));
  disc.scale.setScalar(TALL * 1.5);

  const at = new THREE.Vector3();
  let started = false;
  return {
    actors: [...people.map(({ actor }) => actor), disc],
    move(time, elapsed) {
      const dt = Math.min(0.05, elapsed || 0);
      const pose = () =>
        people.forEach((person, i) => {
          const p = game.players[i];
          p.holding = i === game.holder && !game.flying;
          person.pose(time, dt, p, ground(p.x, p.z), game.disc);
        });
      if (!started) {
        pose();
        started = true;
      }
      game.step(dt, ground, people[game.holder].palm.toArray());
      pose();
      // In the hand it follows the hand; a catch eases it in.
      if (game.flying) at.set(...game.disc);
      else at.lerp(people[game.holder].palm, game.catches || game.clock > dt * 2 ? 1 - Math.exp(-22 * dt) : 1);
      disc.position.copy(at);
      const tilt = game.flying ? Math.sin(Math.min(1, game.clock / game.long) * Math.PI) : 0;
      disc.rotation.set(game.curve * 2.4 * tilt, 0, game.flying ? 0.12 : -0.25);
    },
  };
}
