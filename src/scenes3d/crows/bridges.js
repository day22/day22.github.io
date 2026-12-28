import { rgb } from '../shared/model';
import { FLAT, HALF_RIVER, midRiver } from './land';

// Portland's bridges, north to south, each reduced to what makes it itself.

export const BRIDGES = { steel: -0.12, burnside: -0.82, morrison: -1.4, hawthorne: -2.05, marquam: -3.0, tilikum: -3.75 };

export function buildBridges(model, { STONE, METAL }, random) {
  const lamp = { glow: rgb('#ffc27a', 5) };
  const beacon = { glow: rgb('#ff3a2a', 6) };
  const concrete = { color: rgb('#8b8591'), kind: STONE };
  const over = HALF_RIVER + 0.07;

  const deck = (z, y, wide, look, thick = 0.008) => {
    const x = midRiver(z);
    model.box(x, y - thick, z, over * 2, thick, wide, look);
    // Ramps down into each side of town
    [-1, 1].forEach((k) => {
      model.box(x + k * (over + 0.09), FLAT, z, 0.19, y - thick - FLAT, wide * 0.5, concrete);
      model.box(x + k * (over + 0.09), y - thick, z, 0.19, thick, wide, look);
    });
    // Headlights one way, tail lights the other
    for (let i = 0; i < 22; i += 1) {
      const way = random() < 0.5 ? -1 : 1;
      model.box(x + (random() * 2 - 1) * (over + 0.1), y + 0.002, z + way * wide * 0.24, 0.005, 0.003, 0.003, { glow: rgb(way > 0 ? '#ffe9c4' : '#ff3420', way > 0 ? 5 : 3.2) });
    }
  };
  const lamps = (z, y, wide, count = 12) => {
    for (let i = 0; i < count; i += 1) {
      const x = midRiver(z) + (((i + 0.5) / count) * 2 - 1) * over;
      model.ball(x, y + 0.022, z + (i % 2 ? 1 : -1) * wide * 0.5, 0.0026, 0.0026, 0.0026, lamp, 5);
    }
  };
  const piers = (z, y, spots, look = concrete, w = 0.03, d = 0.075) =>
    spots.forEach((at) => model.box(midRiver(z) + at, -0.06, z, w, y + 0.055, d, look));
  // Steel lattice from x0 to x1, with its top edge shaped by rise(0..1)
  const truss = (z, x0, x1, y, rise, panels, look, thick = 0.002) => {
    const at = (i) => x0 + ((x1 - x0) * i) / panels;
    for (let i = 0; i < panels; i += 1) {
      const [a, b] = [at(i), at(i + 1)];
      const [ha, hb] = [y + rise(i / panels), y + rise((i + 1) / panels)];
      model.tube([a, ha, z], [b, hb, z], thick, thick, look, 4);
      model.tube([a, y, z], [b, y, z], thick, thick, look, 4);
      model.tube([a, y, z], [a, ha, z], thick * 0.7, thick * 0.7, look, 4);
      if (i % 2) model.tube([a, y, z], [b, hb, z], thick * 0.7, thick * 0.7, look, 4);
      else model.tube([a, ha, z], [b, y, z], thick * 0.7, thick * 0.7, look, 4);
    }
    model.tube([x1, y, z], [x1, y + rise(1), z], thick * 0.7, thick * 0.7, look, 4);
  };
  const liftTower = (x, z, y, top, wide, look) => {
    [-1, 1].forEach((k) => {
      const at = z + k * wide * 0.5;
      [-0.014, 0.014].forEach((o) => model.tube([x + o, y, at], [x + o * 0.7, top, at], 0.0032, 0.0026, look, 4));
      const rungs = Math.round((top - y) / 0.03);
      for (let i = 0; i < rungs; i += 1) model.tube([x - 0.013, y + 0.03 * i, at], [x + 0.013, y + 0.03 * (i + 1), at], 0.0013, 0.0013, look, 3);
    });
    for (let y1 = y + 0.08; y1 < top; y1 += 0.05) model.tube([x, y1, z - wide * 0.5], [x, y1, z + wide * 0.5], 0.0022, 0.0022, look, 4);
    model.box(x, top - 0.004, z, 0.042, 0.014, wide + 0.014, look);
    model.ball(x, top + 0.016, z, 0.004, 0.004, 0.004, beacon, 6);
  };

  // Steel Bridge: black, double-decked, two lift towers with heavy weights
  {
    const z = BRIDGES.steel;
    const x = midRiver(z);
    const look = { color: rgb('#2a2d38'), kind: METAL };
    const wide = 0.066;
    deck(z, 0.088, wide, look);
    model.box(x, 0.046, z, over * 2, 0.005, wide * 0.7, look);
    piers(z, 0.05, [-0.15, 0.15, -0.36, 0.36]);
    [-1, 1].forEach((k) => {
      truss(z + k * wide * 0.5, x - over, x - 0.15, 0.09, (t) => 0.034 + 0.022 * Math.sin(t * Math.PI), 9, look);
      truss(z + k * wide * 0.5, x + 0.15, x + over, 0.09, (t) => 0.034 + 0.022 * Math.sin(t * Math.PI), 9, look);
      truss(z + k * wide * 0.5, x - 0.15, x + 0.15, 0.09, (t) => 0.04 + 0.026 * Math.sin(t * Math.PI), 8, look);
    });
    [-0.15, 0.15].forEach((o) => {
      liftTower(x + o, z, 0.05, 0.31, wide, look);
      model.box(x + o + Math.sign(o) * 0.024, 0.225, z, 0.016, 0.05, wide * 0.9, { color: rgb('#3b3d49'), kind: STONE });
    });
    lamps(z, 0.088, wide, 10);
  }

  // Burnside: a low bascule bridge with little red-roofed towers
  {
    const z = BRIDGES.burnside;
    const x = midRiver(z);
    const wide = 0.07;
    const pale = { color: rgb('#a9a196'), kind: STONE };
    deck(z, 0.082, wide, pale);
    piers(z, 0.078, [-0.13, 0.13], pale, 0.052, 0.1);
    [-1, 1].forEach((k) => {
      for (let i = 0; i < 12; i += 1) {
        // Steel arches under the side spans
        const arch = (t) => [x + k * (0.156 + t * 0.32), 0.012 + 0.058 * Math.sin(t * Math.PI) ** 0.6, z + 0.03];
        model.tube(arch(i / 12), arch((i + 1) / 12), 0.0028, 0.0028, { color: rgb('#5b6d75'), kind: METAL }, 4);
      }
      [-1, 1].forEach((side) => {
        const at = [x + k * 0.13, z + side * 0.043];
        model.box(at[0], 0.08, at[1], 0.022, 0.052, 0.022, { ...pale, glow: rgb('#ffb060', 0.03) });
        model.tube([at[0], 0.131, at[1]], [at[0], 0.158, at[1]], 0.018, 0.0008, { color: rgb('#a8402c'), kind: STONE }, 4);
      });
    });
    lamps(z, 0.084, wide, 18);
  }

  // Morrison: plain steel, washed in colored light
  {
    const z = BRIDGES.morrison;
    deck(z, 0.078, 0.07, { color: rgb('#6f7a86'), kind: METAL }, 0.012);
    piers(z, 0.07, [-0.34, 0.34]);
    piers(z, 0.07, [-0.12, 0.12], { color: rgb('#8b8591'), glow: rgb('#5a48ff', 0.16), kind: 0 }, 0.05, 0.09);
    model.box(midRiver(z), 0.062, z + 0.036, over * 1.9, 0.004, 0.002, { glow: rgb('#7a5cff', 1.1) });
    lamps(z, 0.08, 0.07, 12);
  }

  // Hawthorne: green trusses and a pair of lift towers
  {
    const z = BRIDGES.hawthorne;
    const x = midRiver(z);
    const look = { color: rgb('#4c6b62'), kind: METAL };
    const wide = 0.066;
    deck(z, 0.078, wide, look);
    piers(z, 0.074, [-0.33, -0.12, 0.12, 0.33]);
    [-1, 1].forEach((k) => {
      [[-over, -0.33], [-0.33, -0.12], [-0.12, 0.12], [0.12, 0.33], [0.33, over]].forEach(([a, b]) =>
        truss(z + k * wide * 0.5, x + a, x + b, 0.08, (t) => 0.012 + 0.046 * Math.sin(t * Math.PI), 6, look));
      model.tube([x - 0.12, 0.296, z + k * wide * 0.5], [x + 0.12, 0.296, z + k * wide * 0.5], 0.002, 0.002, look, 4);
    });
    [-0.12, 0.12].forEach((o) => liftTower(x + o, z, 0.07, 0.3, wide, look));
    lamps(z, 0.08, wide, 12);
  }

  // Marquam: the freeway, high and double-decked
  {
    const z = BRIDGES.marquam;
    const x = midRiver(z);
    const look = { color: rgb('#6d7884'), kind: METAL };
    deck(z, 0.19, 0.08, look, 0.01);
    deck(z, 0.158, 0.08, look, 0.008);
    piers(z, 0.15, [-0.42, -0.17, 0.17, 0.42], concrete, 0.028, 0.08);
    truss(z + 0.042, x - over, x + over, 0.158, () => 0.03, 24, look, 0.0024);
    lamps(z, 0.192, 0.08, 14);
  }

  // Tilikum Crossing: white cables fanned from two towers, like Mount Hood
  {
    const z = BRIDGES.tilikum;
    const x = midRiver(z);
    const white = { color: rgb('#dfe4ee'), glow: rgb('#a9c4ff', 0.55) };
    deck(z, 0.085, 0.05, { color: rgb('#c8ccd6'), kind: STONE });
    [-0.19, 0.19].forEach((o) => {
      model.box(x + o, -0.05, z, 0.036, 0.13, 0.08, concrete);
      [-1, 1].forEach((k) => model.tube([x + o, 0.08, z + k * 0.026], [x + o, 0.31, z + k * 0.006], 0.0085, 0.0028, white, 5));
      for (let i = 1; i <= 9; i += 1) {
        [-1, 1].forEach((k) => model.tube([x + o, 0.3 - i * 0.008, z], [x + o + k * i * 0.0205, 0.086, z + 0.02], 0.0011, 0.0011, white, 3));
      }
    });
    lamps(z, 0.087, 0.05, 10);
  }
}
