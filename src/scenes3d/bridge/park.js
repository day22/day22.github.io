import * as THREE from 'three';
import { seeded } from '../../scenes/shared/random';
import { createDrift } from '../shared/drift';
import { createModel, rgb } from '../shared/model';
import { growFir, growTree, leafCrown } from '../shared/trees';
import { SHORE, TREES } from './map';
import { AXIS } from './sky';
import { buildBridge, PIERS } from './span';
import { buildTown, isPaved } from './town';

// Cathedral Park: lawns and groves that run down to the Willamette beneath the
// bridge, and the wooded hills of Forest Park on the far bank.

const [LAWN, BARK, FOREST, PAINT] = [3, 4, 5, 6];
const smooth = (a, b, v) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// Where the river's edge is, for any x
const shore = (x) => {
  const last = SHORE.length - 1;
  if (x <= SHORE[0][0]) return SHORE[0][1];
  if (x >= SHORE[last][0]) return SHORE[last][1];
  const i = SHORE.findIndex(([at]) => at > x);
  const [[ax, az], [bx, bz]] = [SHORE[i - 1], SHORE[i]];
  return az + ((bz - az) * (x - ax)) / (bx - ax);
};

export const ground = (x, z) => {
  const level = smooth(3.9, 4.3, x); // the boat ramp's parking lot is flat
  const lawn = 0.078 + 0.014 * Math.sin(x * 1.9 + z * 1.3) * (1 - level) + 0.14 * smooth(1, 5, z);
  const edge = z < 1 && z > -4.5 ? shore(x) : -2;
  const bank = lawn - 0.19 * smooth(edge + 0.3, edge - 0.34, z);
  const hill = smooth(-8.5, -12, z) * (0.85 + 0.3 * Math.sin(x * 1.1 + 0.6) + 0.18 * Math.sin(x * 2.9));
  return bank + hill;
};

const FALL = ['#c98a2b', '#d8a53a', '#a9702a', '#8c8a35', '#b9592a'];
const OLIVE = ['#7f8a35', '#93913a', '#a99a3e', '#6c7a30'];

// Leaves room for the camera where it comes down to the lawn
const isClear = ([x, z]) => Math.hypot(x - 1.45, z - 1) > 0.58 && Math.hypot(x - 1, z - 1.7) > 0.42;

export function buildPark(small) {
  const random = seeded(1931); // the year the bridge opened
  const model = createModel();
  const leaves = [];
  const share = small ? 0.45 : 1;
  const leaf = small ? 1.4 : 1;
  const bark = { color: rgb('#43352c'), kind: BARK };

  model.ground(ground, { color: rgb('#59703a'), kind: LAWN }, { reach: 15, rings: small ? 90 : 130, spokes: small ? 120 : 180 });
  buildBridge(model, ground, small);
  buildTown(model, ground, random, small);

  const tree = ([x, z], full, tints, count, levels = 4, leafy = 1) => {
    const tall = full * 0.74;
    const { tips } = growTree(model, { at: [x, ground(x, z), z], tall, thick: 0.021, levels, spread: 0.72, look: bark, random, sides: 7 });
    if (count) leafCrown(leaves, { centres: tips, reach: tall * 0.19, flat: 1.05, count: Math.round(count * share), size: 0.0125 * leaf * leafy * (tall / 0.55), tints: tints.map((c) => rgb(c)), random });
  };
  const needles = ['#2c4a38', '#355642', '#243f30'].map((c) => rgb(c));
  // The groves are thick, so most trees get a neighbor
  const grove = TREES.filter(isClear).flatMap(([x, z]) => {
    const a = random() * 6.28;
    const beside = [x + Math.cos(a) * 0.19, z + Math.sin(a) * 0.19];
    return random() < 0.6 && isClear(beside) && ground(...beside) > 0.05 && !isPaved(...beside, 0.03) && beside[0] > 0.75 ? [[x, z], beside] : [[x, z]];
  });
  grove.forEach(([x, z], i) => {
    // Full detail near the lawn where people play, less farther away
    const near = Math.hypot(x - 0.6, z) < 2.1;
    const size = 0.42 + random() * 0.26;
    if (i % 6 === 4) {
      growFir(model, leaves, { at: [x, ground(x, z), z], tall: size * 1.35, wide: 0.19, count: (small ? 300 : 900) * (near ? 1.5 : 1), look: bark, tints: needles, random });
    } else if (near) tree([x, z], size, [OLIVE, FALL, OLIVE, FALL, OLIVE][i % 5], 4200);
    else tree([x, z], size, [OLIVE, OLIVE, FALL][i % 3], small ? 2200 : 3600, 3, 1.3);
  });
  // One bare already
  tree([1.02, -0.3], 0.56, FALL, 0, small ? 5 : 6);

  // Driftwood along the beach
  for (let i = 0; i < (small ? 30 : 80); i += 1) {
    const x = -4 + random() * 8;
    const z = shore(x) + 0.03 + random() * 0.14;
    const [turn, long] = [random() * 0.9 - 0.45, 0.04 + random() ** 2 * 0.18];
    const end = [x + Math.cos(turn) * long, z + Math.sin(turn) * long];
    model.tube([x, ground(x, z) + 0.004, z], [end[0], ground(...end) + 0.005, end[1]], 0.005, 0.003, { color: rgb(['#a3937d', '#8a7a66', '#b8ab96'][i % 3]), kind: BARK }, 6);
  }

  // Forest Park, thick with firs and a few turning maples
  const woods = small ? 1900 : 5200;
  for (let i = 0; i < woods; i += 1) {
    const z = -8.75 - random() ** 1.2 * 5;
    const x = (random() * 2 - 1) * 13;
    const y = ground(x, z) - 0.02;
    const fall = random() < 0.13;
    const tall = (0.17 + random() * 0.16) * (fall ? 0.8 : 1);
    model.tube([x, y, z], [x, y + tall, z], tall * (fall ? 0.3 : 0.23), tall * (fall ? 0.05 : 0.01), { color: rgb(fall ? ['#7a5a2c', '#806a34', '#6b4a28'][i % 3] : ['#22382c', '#2a4434', '#1c3026'][i % 3]), kind: FOREST }, 5);
  }

  // Grass, except on the path
  const blades = small ? 18000 : 62000;
  for (let i = 0; i < blades; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.05 + random() ** 0.7 * 2.0;
    const x = 0.2 + Math.cos(a) * r;
    const z = 0.1 + Math.sin(a) * r;
    if (ground(x, z) < 0.056 || isPaved(x, z, 0.004)) continue;
    if (Math.abs(x - AXIS) < 0.33 && PIERS.some((at) => Math.abs(z - at) < 0.2)) continue;
    leaves.push({
      at: [x, ground(x, z) + 0.004, z], out: [0, 1, 0], long: 2.3 + random() * 1.9,
      size: 0.0027 * leaf, tint: rgb(random() < 0.2 ? '#948c48' : '#587238', 0.65 + random() * 0.5),
    });
  }
  const all = FALL.map((c) => rgb(c, 0.9));
  for (let i = 0; i < (small ? 1800 : 5200); i += 1) {
    const [cx, cz, reach] = random() < 0.55 ? [TREES[i % TREES.length][0], TREES[i % TREES.length][1], 0.4] : [0.1, -0.2, 1.8];
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * reach;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    if (ground(x, z) < 0.03) continue;
    leaves.push({ at: [x, ground(x, z) + 0.004, z], out: [0, 1, 0], size: 0.005 * leaf, tint: all[Math.floor(random() * all.length)] });
  }
  return { model, leaves };
}

export const fallingLeaves = (count, tools) =>
  createDrift(count, tools, { tints: FALL.map((c) => rgb(c)), size: 0.0075, top: 0.85, fall: 0.78, wide: 3, deep: 2.4, at: [0.35, -0.3] });

// A tug that works its way up and down the river.
export function buildTug(material, keep) {
  const m = createModel();
  const hull = { color: rgb('#23333b'), kind: PAINT };
  const white = { color: rgb('#e9e4d8'), kind: PAINT };
  m.add(new THREE.BoxGeometry(1, 1, 1), new THREE.Matrix4(), {
    ...hull,
    shape: (v) => {
      const bow = Math.max(0, v.x);
      v.set(v.x * 0.24, 0.012 + v.y * 0.036 + bow * bow * 0.03, v.z * 0.075 * (1 - bow * bow * 3.4));
    },
  });
  m.box(-0.005, 0.03, 0, 0.1, 0.034, 0.048, white);
  m.box(0.012, 0.064, 0, 0.05, 0.03, 0.04, white);
  m.box(0.012, 0.074, 0, 0.052, 0.012, 0.042, { color: rgb('#1b2a33'), kind: PAINT });
  m.tube([-0.035, 0.06, 0], [-0.035, 0.112, 0], 0.011, 0.01, { color: rgb('#b8452f'), kind: PAINT }, 8);
  m.tube([0.012, 0.094, 0], [0.012, 0.15, 0], 0.0018, 0.001, white, 4);
  const mesh = new THREE.Mesh(keep(m.build()), material);
  const actor = new THREE.Group();
  actor.add(mesh);
  return {
    actor,
    move(time) {
      const lap = ((time + 24) / 95) % 2; // out, then back
      const out = lap < 1;
      actor.position.set((out ? lap : 2 - lap) * 9 - 4.5, Math.sin(time * 1.1) * 0.002, out ? -4.1 : -4.7);
      actor.rotation.set(Math.sin(time * 0.8) * 0.02, out ? 0 : Math.PI, Math.sin(time * 0.9) * 0.012);
    },
  };
}
