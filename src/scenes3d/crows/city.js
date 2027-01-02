import * as THREE from 'three';
import { seeded } from '../../scenes/shared/random';
import { createModel, rgb } from '../shared/model';
import { growTree } from '../shared/trees';
import { buildBridges, BRIDGES } from './bridges';
import { FLAT, groundAt, HALF_RIVER, midRiver, westHeight } from './land';
import { LAMPS } from './sky';
import { fromLane, LANES, TOWERS } from './streets';

// Portland from the air, looking south: the river and its bridges, downtown on
// the west bank, and the wooded hills behind it that the crows come home to.

const [TOWER, GLASS, GRASS, STONE, METAL, STREETS, LANTERN] = [1, 2, 3, 4, 5, 6, 7];

// One bank of the river, as a sheet that follows the water's edge.
function bank(side, height) {
  const geometry = new THREE.PlaneGeometry(1, 1, 70, 200);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const out = (at.getX(i) + 0.5) ** 2 * 24;
    const z = 4.5 - ((0.5 - at.getY(i)) * 9 + (0.5 - at.getY(i)) ** 5 * 32);
    at.setXYZ(i, midRiver(z) + side * (HALF_RIVER + out), height(out, z), z);
  }
  if (side > 0) {
    const list = geometry.index;
    for (let i = 0; i < list.count; i += 3) {
      const a = list.getX(i);
      list.setX(i, list.getX(i + 1));
      list.setX(i + 1, a);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function buildCity(small) {
  const random = seeded(1889);
  const model = createModel();
  const perches = [];
  const here = new THREE.Matrix4();
  const edge = (side, z) => midRiver(z) + side * HALF_RIVER;

  model.add(bank(-1, () => FLAT), here, { color: rgb('#23222e'), kind: STREETS });
  model.add(bank(1, westHeight), here, { color: rgb('#25262e'), kind: STREETS });

  // Seawalls, with lamps along the waterfront
  for (let z = 2.5; z > -5.5; z -= 0.1) {
    [-1, 1].forEach((side) => {
      const [a, b] = [edge(side, z), edge(side, z - 0.1)];
      const turn = Math.atan2(b - a, -0.1);
      model.box((a + b) / 2, -0.06, z - 0.05, 0.016, FLAT + 0.066, 0.108, { color: rgb('#6b6675'), kind: STONE }, turn);
      const lampX = a + side * 0.022;
      model.tube([lampX, FLAT, z], [lampX, FLAT + 0.028, z], 0.0011, 0.0011, { color: rgb('#15151c') }, 3);
      model.ball(lampX, FLAT + 0.031, z, 0.0032, 0.0032, 0.0032, { glow: rgb('#ffb060', 5) }, 5);
    });
  }

  buildBridges(model, { STONE, METAL }, random);
  const byBridge = (z) => Object.values(BRIDGES).some((b) => Math.abs(z - b) < 0.085);

  const tower = (x, z, w, d, h, hex, [lit, cool], turn = 0) =>
    model.box(x, FLAT, z, w, h, d, { color: rgb(hex), glow: [lit, cool, random()], kind: TOWER }, turn);

  // U.S. Bancorp Tower, "Big Pink", by the Burnside Bridge
  tower(...TOWERS.pink, '#b8705f', [0.5, 0.1], 0.3);
  model.box(0.86, FLAT + 0.6, -1.12, 0.152, 0.012, 0.117, { color: rgb('#a86355') }, 0.3);

  // KOIN Center: stepped brick under a blue steel spire, by the Hawthorne
  const koin = TOWERS.koin.slice(0, 2);
  tower(...koin, 0.2, 0.2, 0.22, '#a4684f', [0.5, 0.08]);
  tower(...koin, 0.17, 0.17, 0.38, '#ad6f55', [0.5, 0.08]);
  tower(...koin, 0.135, 0.135, 0.54, '#b4775b', [0.55, 0.08]);
  const spire = new THREE.CylinderGeometry(0.004, 0.0955, 0.17, 4, 1, false, Math.PI / 4).toNonIndexed();
  spire.computeVertexNormals();
  model.add(spire, new THREE.Matrix4().makeTranslation(koin[0], FLAT + 0.625, koin[1]), { color: rgb('#5d86ad'), glow: rgb('#23405c', 0.5), kind: GLASS });
  model.tube([koin[0], FLAT + 0.7, koin[1]], [koin[0], FLAT + 0.77, koin[1]], 0.0016, 0.0008, { color: rgb('#888888') }, 4);
  model.ball(koin[0], FLAT + 0.772, koin[1], 0.0035, 0.0035, 0.0035, { glow: rgb('#ff3a2a', 6) }, 6);

  // Wells Fargo Center: tall, white and finned
  const wells = TOWERS.wells.slice(0, 2);
  tower(...wells, 0.12, 0.17, 0.72, '#c9cad6', [0.42, 0.6]);
  for (let i = 0; i <= 8; i += 1) model.box(wells[0] - 0.06 + i * 0.015, FLAT, wells[1] + 0.086, 0.0028, 0.72, 0.004, { color: rgb('#c4c5d2') });
  model.box(wells[0], FLAT + 0.72, wells[1], 0.126, 0.02, 0.176, { color: rgb('#b8b9c8') });

  // Moda, Pac West, Fox and friends
  tower(...TOWERS.moda, '#7f93b8', [0.38, 0.7]);
  tower(0.98, -1.55, 0.12, 0.11, 0.5, '#8ea2c4', [0.38, 0.7]);
  tower(0.98, -1.55, 0.085, 0.085, 0.54, '#8ea2c4', [0.38, 0.7]);
  tower(...TOWERS.fox, '#99a4bd', [0.45, 0.5]);
  tower(...TOWERS.plaza, '#8c8ca8', [0.42, 0.35]);
  tower(...TOWERS.old, '#76809f', [0.36, 0.6]);

  // The avenues the low crows follow: bright enough to see them against
  ['slalom', 'front', 'back'].forEach((name) => {
    const way = new THREE.CatmullRomCurve3(LANES[name].map(([x, , z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(110);
    for (let i = 0; i + 1 < way.length; i += 1) {
      const [a, b] = [way[i], way[i + 1]];
      const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      if (z < -3.6 || z > -0.62 || byBridge(z)) continue;
      const turn = Math.atan2(b.x - a.x, b.z - a.z);
      model.box(x, FLAT - 0.002, z, 0.062, 0.004, a.distanceTo(b) * 1.15, { color: rgb('#3a3038'), glow: rgb('#ff9a48', 0.07) }, turn);
      if (i % 2) continue;
      [-1, 1].forEach((k) => {
        const [lx, lz] = [x + Math.cos(turn) * 0.034 * k, z - Math.sin(turn) * 0.034 * k];
        model.ball(lx, FLAT + 0.02, lz, 0.0026, 0.0026, 0.0026, { glow: rgb('#ffb868', 4.5) }, 4);
      });
    }
  });

  // Everything else, thinning toward the hills. Low by the waterfront.
  const shades = ['#59546c', '#6a5f70', '#4d5170', '#75636a', '#5c6079', '#6e6a80'];
  const block = (x, z, h, w = 0.06) => tower(x, z, w + random() * 0.04, w + random() * 0.04, h, shades[Math.floor(random() * 6)], [0.28 + random() * 0.28, random() * 0.35]);
  for (let z = -0.6; z > -4.8; z -= 0.115) {
    if (byBridge(z)) continue;
    for (let out = 0.13; out < 1.45; out += 0.112) {
      const x = edge(1, z) + out + (random() - 0.5) * 0.02;
      if (westHeight(out, z) > 0.075 || random() < 0.14) continue;
      const low = fromLane(x, z) < 0.085; // the crows need room to get by
      const core = Math.exp(-(((z + 1.8) / 1.1) ** 2));
      block(x, z + (random() - 0.5) * 0.02, 0.035 + random() ** 2 * (low ? 0.05 : 0.07 + 0.26 * core) * Math.min(1, out * 2.6));
    }
  }
  // The newer glass towers far up the south waterfront
  for (let i = 0; i < 7; i += 1) tower(edge(1, -4.3 - i * 0.12) + 0.12 + (i % 2) * 0.12, -4.3 - i * 0.12, 0.07, 0.07, 0.2 + random() * 0.14, '#7d93ab', [0.42, 0.45]);

  // The east side: low, wide and leafy
  const count = small ? 380 : 900;
  for (let i = 0; i < count; i += 1) {
    const z = 0.9 - random() ** 0.8 * 7;
    const out = 0.1 + random() ** 1.4 * 4.2;
    if (byBridge(z) && out < 0.3) continue;
    block(edge(-1, z) - out, z, 0.016 + random() ** 4 * 0.08, 0.036);
  }
  // The Convention Center's twin glass spires
  [-1.02, -0.9].forEach((x) => {
    const green = { color: rgb('#4f9a90'), glow: rgb('#7dffd2', 0.42), kind: LANTERN };
    model.box(x, FLAT, -0.62, 0.036, 0.1, 0.036, green);
    model.tube([x, FLAT + 0.1, -0.62], [x, FLAT + 0.2, -0.62], 0.0255, 0.0008, green, 4);
  });
  model.box(-0.96, FLAT, -0.68, 0.3, 0.05, 0.16, { color: rgb('#5a7570'), glow: [0.4, 0.4, 0.3], kind: TOWER });

  // Bare trees scattered up the hillside behind downtown, where some crows roost
  const slope = [
    [1.86, -1.62], [1.98, -1.95], [1.8, -2.2], [2.16, -2.12], [2.02, -2.42], [2.34, -2.36], [1.84, -2.72], [2.2, -2.7],
    [2.44, -2.78], [2.06, -3.02], [2.62, -3.1], [2.3, -3.2],
  ].map(([x, z], i) => ({ at: [x, z], tall: 0.32 + ((i * 7) % 5) * 0.025 }));

  // Woods: firs over the hills, and street trees below
  const cone = (x, z, tall, hex) => {
    const y = groundAt(x, z) - 0.01;
    model.tube([x, y, z], [x, y + tall, z], tall * 0.27, tall * 0.012, { color: rgb(hex), kind: GRASS }, small ? 5 : 6);
  };
  const greens = ['#1d2b2a', '#22332c', '#182524'];
  const woods = small ? 1100 : 2600;
  for (let i = 0; i < woods; i += 1) {
    const z = 1.5 - random() * 7;
    const out = 0.15 + random() ** 0.8 * 3.3;
    const y = westHeight(out, z);
    if (y < 0.085) continue;
    // Leave the near slope open around the roost.
    if (z > -0.45 && z < 0.75 && out < 0.85 && random() < 0.88) continue;
    // And clear a little sky around the ones on the hillside.
    if (slope.some(({ at: [sx, sz] }) => Math.hypot(edge(1, z) + out - sx, z - sz) < 0.075)) continue;
    cone(edge(1, z) + out, z, 0.07 + random() * 0.075, greens[i % 3]);
  }
  for (let i = 0; i < (small ? 160 : 380); i += 1) {
    const z = 0.9 - random() * 5.5;
    model.ball(edge(-1, z) - 0.05 - random() ** 1.3 * 2.6, FLAT + 0.012, z, 0.017, 0.02, 0.017, { color: rgb('#28302b'), kind: GRASS }, 5);
  }
  // House lights up in the hills
  for (let i = 0; i < (small ? 90 : 220); i += 1) {
    const z = 0.6 - random() * 5.5;
    const out = 0.3 + random() * 2.4;
    const y = westHeight(out, z);
    if (y > 0.09) model.ball(edge(1, z) + out, y + 0.045 + random() * 0.03, z, 0.0032, 0.0032, 0.0032, { glow: rgb('#ffb566', 3.2) }, 4);
  }

  // The main roost: big bare trees on the near slope
  const bark = { color: rgb('#231d22'), kind: STONE };
  const roost = [
    { at: [small ? 0.66 : 0.8, 0.12], tall: 0.44, lean: [-0.1, 0, 0] },
    { at: [small ? 0.86 : 1.08, 0.02], tall: 0.46 },
    { at: [0.72, -0.24], tall: 0.34, lean: [-0.06, 0, 0] },
    { at: [0.98, -0.3], tall: 0.4 },
    { at: [1.28, -0.22], tall: 0.42 },
    { at: [1.02, 0.36], tall: 0.38 },
    { at: [1.42, 0.1], tall: 0.42 },
    { at: [1.2, -0.52], tall: 0.34 },
  ];
  roost.concat(slope).forEach(({ at: [x, z], ...tree }, i) => {
    const levels = i < 2 ? (small ? 6 : 7) : small ? 4 : 5;
    const grown = growTree(model, { ...tree, at: [x, groundAt(x, z), z], thick: i < roost.length ? 0.027 : 0.034, levels, spread: 0.7, look: bark, random, sides: i < 2 ? 7 : 5 });
    grown.perches.forEach(({ at: [px, py, pz], level }) => {
      if (level >= 3 && random() < (i < 2 ? 0.3 : i < roost.length ? 0.55 : 0.6)) perches.push({ x: px, y: py, z: -pz, tree: i });
    });
  });

  const iron = { color: rgb('#14141c'), kind: METAL };
  LAMPS.forEach(([x, y, z]) => {
    model.tube([x, y, z], [x, y + 0.094, z], 0.0026, 0.0016, iron, 5);
    model.ball(x, y + 0.1, z, 0.0065, 0.0072, 0.0065, { glow: rgb('#ffb868', 7) }, 8);
  });
  return { model, perches };
}
