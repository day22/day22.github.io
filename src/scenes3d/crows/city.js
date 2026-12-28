import * as THREE from 'three';
import { seeded } from '../../scenes/shared/random';
import { createModel, rgb } from '../shared/model';
import { growTree } from '../shared/trees';
import { BANK, LAMPS } from './sky';

// Downtown Portland from the Eastbank: the river, a few towers people know, a
// steel lift bridge, and the bare trees the crows come home to.

const [TOWER, GLASS, GRASS, STONE, METAL] = [1, 2, 3, 4, 5];
const SHORE = -0.74; // the far seawall
const NEAR = 0.36; // the near one

export function buildCity(small) {
  const random = seeded(1889);
  const model = createModel();
  const perches = [];

  // The far bank and its seawall
  model.box(0, -0.05, SHORE - 3, 14, 0.075, 6, { color: rgb('#2b2a38'), kind: STONE });
  model.box(0, -0.05, SHORE + 0.006, 14, 0.083, 0.012, { color: rgb('#6b6675'), kind: STONE });
  for (let i = -24; i <= 24; i += 1) {
    const at = i * 0.083;
    model.box(at, 0.025, SHORE - 0.03, 0.0016, 0.03, 0.0016, { color: rgb('#15151c') });
    model.ball(at, 0.057, SHORE - 0.03, 0.0032, 0.0032, 0.0032, { glow: rgb('#ffb060', 5.5) }, 6);
  }

  const tower = (x, z, w, d, h, hex, [lit, cool], turn = 0, y = 0.02) =>
    model.box(x, y, z, w, h, d, { color: rgb(hex), glow: [lit, cool, random()], kind: TOWER }, turn);

  // KOIN Center: stepped brick under a blue steel spire
  const koin = [-0.66, -1.2];
  tower(...koin, 0.2, 0.2, 0.2, '#a4684f', [0.5, 0.08]);
  tower(...koin, 0.17, 0.17, 0.36, '#ad6f55', [0.5, 0.08]);
  tower(...koin, 0.135, 0.135, 0.5, '#b4775b', [0.55, 0.08]);
  const spire = new THREE.CylinderGeometry(0.004, 0.0955, 0.17, 4, 1, false, Math.PI / 4).toNonIndexed();
  spire.computeVertexNormals();
  model.add(spire, new THREE.Matrix4().makeTranslation(koin[0], 0.605, koin[1]), { color: rgb('#5d86ad'), glow: rgb('#23405c', 0.5), kind: GLASS });
  model.tube([koin[0], 0.68, koin[1]], [koin[0], 0.75, koin[1]], 0.0016, 0.0008, { color: rgb('#888888') }, 4);
  model.ball(koin[0], 0.752, koin[1], 0.0035, 0.0035, 0.0035, { glow: rgb('#ff3a2a', 6) }, 6);

  // Wells Fargo Center: tall, white and finned
  const wells = [-0.33, -1.42];
  tower(...wells, 0.17, 0.12, 0.68, '#c9cad6', [0.42, 0.6]);
  for (let i = 0; i <= 12; i += 1) model.box(wells[0] - 0.085 + i * 0.01417, 0.02, wells[1] + 0.061, 0.0028, 0.68, 0.004, { color: rgb('#c4c5d2') });
  model.box(wells[0], 0.7, wells[1], 0.176, 0.022, 0.126, { color: rgb('#b8b9c8') });

  // U.S. Bancorp Tower: "Big Pink"
  const pink = [0.68, -1.3];
  tower(...pink, 0.17, 0.13, 0.62, '#b8705f', [0.5, 0.1], -0.32);
  model.box(pink[0], 0.64, pink[1], 0.172, 0.012, 0.132, { color: rgb('#a86355') }, -0.32);

  // Fox, Pac West, Moda and friends
  tower(-0.08, -1.25, 0.12, 0.12, 0.43, '#7f93b8', [0.38, 0.7]);
  tower(-0.08, -1.25, 0.085, 0.085, 0.47, '#8ea2c4', [0.38, 0.7]);
  tower(0.13, -1.38, 0.13, 0.11, 0.42, '#99a4bd', [0.45, 0.5]);
  tower(0.33, -1.2, 0.11, 0.1, 0.33, '#8c8ca8', [0.42, 0.35]);
  tower(0.45, -1.52, 0.1, 0.1, 0.46, '#76809f', [0.36, 0.6]);
  tower(-0.5, -1.6, 0.12, 0.1, 0.42, '#807a96', [0.4, 0.4]);
  tower(0.98, -1.25, 0.13, 0.12, 0.28, '#8b7686', [0.42, 0.2]);

  // Everything else: low blocks along the front, thinning toward the hills
  const shades = ['#59546c', '#6a5f70', '#4d5170', '#75636a', '#5c6079', '#6e6a80'];
  for (let i = 0; i < 120; i += 1) {
    const row = i % 4;
    const x = ((i / 120) * 2 - 1) * 3 + (random() - 0.5) * 0.05;
    const h = (0.06 + random() ** 2 * 0.2) * (1 - Math.min(0.55, Math.abs(x) * 0.22)) + row * 0.02;
    tower(x, -0.92 - row * 0.2 - random() * 0.06, 0.075 + random() * 0.09, 0.09 + random() * 0.05, h, shades[i % 6], [0.3 + random() * 0.3, random() * 0.35]);
  }

  // The Hawthorne Bridge: steel trusses, and two towers to lift the middle
  const steel = { color: rgb('#39414f'), kind: METAL };
  const bx = -0.98;
  const deck = 0.088;
  const ends = [0.5, SHORE - 0.06];
  const across = 0.034;
  model.box(bx, deck - 0.006, (ends[0] + ends[1]) / 2, across * 2 + 0.012, 0.007, ends[0] - ends[1], steel);
  const towers = [-0.06, -0.36];
  const panels = 24;
  const step = (ends[1] - ends[0]) / panels;
  [-1, 1].forEach((k) => {
    const x = bx + k * across;
    const rise = (i) => deck + 0.04 + 0.02 * Math.abs(Math.sin((i / panels) * Math.PI * 4));
    for (let i = 0; i < panels; i += 1) {
      const z0 = ends[0] + step * i;
      const z1 = z0 + step;
      model.tube([x, rise(i), z0], [x, rise(i + 1), z1], 0.0022, 0.0022, steel, 4);
      model.tube([x, deck, z0], [x, rise(i), z0], 0.0014, 0.0014, steel, 4);
      model.tube(i % 2 ? [x, deck, z0] : [x, rise(i), z0], i % 2 ? [x, rise(i + 1), z1] : [x, deck, z1], 0.0014, 0.0014, steel, 4);
      if (i % 3 === 1) model.ball(x + k * 0.004, deck + 0.03, z0, 0.003, 0.003, 0.003, { glow: rgb('#ffc27a', 5) }, 6);
    }
    towers.forEach((z) => {
      [-0.012, 0.012].forEach((o) => model.tube([x, deck, z + o], [x, 0.3, z + o * 0.6], 0.0028, 0.0024, steel, 4));
      for (let i = 0; i < 7; i += 1) {
        const y = deck + 0.03 * i;
        model.tube([x, y, z - 0.012], [x, y + 0.03, z + 0.012], 0.0011, 0.0011, steel, 3);
      }
    });
    model.tube([x, 0.297, towers[0]], [x, 0.297, towers[1]], 0.0016, 0.0016, steel, 4);
  });
  towers.forEach((z) => {
    [0.2, 0.25, 0.3].forEach((y) => model.tube([bx - across, y, z], [bx + across, y, z], 0.0026, 0.0026, steel, 4));
    model.box(bx, 0.3, z, across * 2 + 0.012, 0.012, 0.026, steel);
    model.ball(bx, 0.319, z, 0.004, 0.004, 0.004, { glow: rgb('#ff3a2a', 6) }, 6);
  });
  [0.2, -0.06, -0.36, -0.58].forEach((z) => model.box(bx, -0.05, z, across * 2.4, deck + 0.04, 0.03, { color: rgb('#5a5866'), kind: STONE }));

  // The near bank: grass, a path, a railing and lamps
  const ground = { color: rgb('#2c3a2a'), kind: GRASS };
  model.box(0, -0.06, NEAR + 3, 12, BANK + 0.06, 6, ground);
  model.box(0, -0.06, NEAR + 0.004, 12, BANK + 0.063, 0.014, { color: rgb('#55525e'), kind: STONE });
  model.box(0, BANK, NEAR + 0.15, 12, 0.0015, 0.1, { color: rgb('#77707a'), kind: STONE });
  const iron = { color: rgb('#14141c'), kind: METAL };
  [0.022, 0.038].forEach((y) => model.box(0, BANK + y, NEAR + 0.01, 8, 0.0022, 0.0026, iron));
  for (let i = -52; i <= 52; i += 1) model.box(i * 0.03, BANK, NEAR + 0.01, i % 4 ? 0.0012 : 0.003, 0.04, 0.0014, iron);
  LAMPS.forEach(([x, z]) => {
    model.tube([x, BANK, z], [x, 0.168, z], 0.0032, 0.002, iron, 6);
    model.ball(x, 0.178, z, 0.0085, 0.0095, 0.0085, { glow: rgb('#ffb868', 7) }, 10);
    model.box(x, 0.187, z, 0.012, 0.003, 0.012, iron);
  });

  // Trees. Crows sit all through them, and the biggest frame the view.
  const bark = { color: rgb('#231d22'), kind: STONE };
  const roost = (list, tree, keep) =>
    list.forEach(({ at: [x, y, z], level }) => {
      if (level >= 3 && random() < keep) perches.push({ x, y, z: -z, tree });
    });
  const big = small ? 6 : 7;
  const near = [
    { at: [small ? -0.36 : -0.56, BANK, 0.45], tall: 0.6, lean: [0.06, 0, -0.05] },
    { at: [small ? 0.4 : 0.6, BANK, 0.47], tall: 0.54, lean: [-0.08, 0, -0.03] },
    { at: [0.98, BANK, 0.52], tall: 0.5 },
    { at: [-1.2, BANK, 0.62], tall: 0.52 },
  ];
  near.forEach((tree, i) => roost(growTree(model, { ...tree, thick: 0.027, levels: big, spread: 0.68, look: bark, random }).perches, i, small ? 0.5 : 0.36));
  const row = small ? 10 : 16;
  for (let i = 0; i < row; i += 1) {
    const x = ((i + 0.5) / row) * 2.5 - 1.25 + 0.03 * random();
    const grown = growTree(model, { at: [x, 0.025, SHORE - 0.055 - random() * 0.03], tall: 0.15 + random() * 0.045, thick: 0.034, levels: 4, spread: 0.74, look: bark, random, sides: 5 });
    roost(grown.perches, near.length + i, 0.55);
  }
  return { model, perches };
}
