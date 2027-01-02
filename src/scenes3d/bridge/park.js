import * as THREE from 'three';
import { seeded } from '../../scenes/shared/random';
import { createDrift } from '../shared/drift';
import { createModel, rgb } from '../shared/model';
import { growFir, growTree, leafCrown } from '../shared/trees';
import { AXIS } from './sky';
import { buildBridge, PIERS } from './span';

// Cathedral Park: lawns that run down to the Willamette beneath the bridge, and
// the wooded hills of Forest Park on the far bank.

const [LAWN, BARK, FOREST, PAINT] = [3, 4, 5, 6];
const smooth = (a, b, v) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const ground = (x, z) => {
  const lawn = 0.075 + 0.016 * Math.sin(x * 1.9 + z * 1.3) + 0.03 * smooth(0.6, 2.6, x);
  const bank = lawn - 0.18 * smooth(-1.95, -2.55, z);
  const hill = smooth(-8.5, -12, z) * (0.85 + 0.3 * Math.sin(x * 1.1 + 0.6) + 0.18 * Math.sin(x * 2.9));
  return bank + hill;
};

const FALL = ['#c98a2b', '#d8a53a', '#a9702a', '#8c8a35', '#b9592a'];
const OLIVE = ['#7f8a35', '#93913a', '#a99a3e', '#6c7a30'];

export function buildPark(small) {
  const random = seeded(1931); // the year the bridge opened
  const model = createModel();
  const leaves = [];
  const share = small ? 0.45 : 1;
  const leaf = small ? 1.4 : 1;
  const bark = { color: rgb('#43352c'), kind: BARK };

  model.ground(ground, { color: rgb('#59703a'), kind: LAWN }, { reach: 15 });
  buildBridge(model, ground, small);

  const tree = ([x, z], full, tints, count, levels = 4) => {
    const tall = full * 0.74;
    const { tips } = growTree(model, { at: [x, ground(x, z), z], tall, thick: 0.021, levels, spread: 0.72, look: bark, random, sides: 7 });
    if (count) leafCrown(leaves, { centres: tips, reach: tall * 0.19, flat: 1.05, count: Math.round(count * share), size: 0.0125 * leaf * (tall / 0.55), tints: tints.map((c) => rgb(c)), random });
  };
  // Right: a half-turned tree and a bare one. Left: the last of the color.
  tree([1.0, -0.62], 0.5, OLIVE, 8500);
  tree([1.36, -0.25], 0.62, FALL, 0, small ? 5 : 6);
  tree([1.75, -1.2], 0.56, FALL, 6000);
  tree([0.72, -1.72], 0.34, FALL, 3600);
  tree([1.32, -1.85], 0.4, OLIVE, 4200);
  tree([-1.15, -0.75], 0.56, FALL, 8000);
  tree([-1.7, 0.4], 0.62, OLIVE, 6500);
  tree([-0.95, -1.8], 0.38, FALL, 3800);
  tree([-1.95, -1.5], 0.5, OLIVE, 4500);
  tree([2.3, 0.4], 0.6, FALL, 5000);
  const needles = ['#2c4a38', '#355642', '#243f30'].map((c) => rgb(c));
  [[-1.45, -1.4, 0.7], [-2.5, -0.6, 0.95], [2.2, -1.75, 0.8], [-1.0, 1.0, 0.8]].forEach(([x, z, tall]) =>
    growFir(model, leaves, { at: [x, ground(x, z), z], tall, wide: 0.19, count: small ? 500 : 1400, look: bark, tints: needles, random }));

  // Forest Park, thick with firs and a few turning maples
  const woods = small ? 1300 : 3600;
  for (let i = 0; i < woods; i += 1) {
    const z = -8.75 - random() ** 1.2 * 5;
    const x = (random() * 2 - 1) * 9.5;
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
    if (z < -2 || Math.abs(x - AXIS - 0.03 * Math.sin(z * 2.2)) < 0.044) continue;
    if (Math.abs(x - AXIS) < 0.24 && PIERS.some((at) => Math.abs(z - at) < 0.1)) continue;
    leaves.push({
      at: [x, ground(x, z) + 0.004, z], out: [0, 1, 0], long: 2.3 + random() * 1.9,
      size: 0.0027 * leaf, tint: rgb(random() < 0.2 ? '#948c48' : '#587238', 0.65 + random() * 0.5),
    });
  }
  const all = FALL.map((c) => rgb(c, 0.9));
  for (let i = 0; i < (small ? 1800 : 5200); i += 1) {
    const [cx, cz, reach] = random() < 0.55 ? [1.0, -0.62, 0.55] : [0.1, -0.2, 1.8];
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * reach;
    const x = cx + Math.cos(a) * r;
    const z = Math.max(-1.95, cz + Math.sin(a) * r);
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
