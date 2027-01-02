import * as THREE from 'three';
import { createModel, rgb } from '../shared/model';
import { FOOT } from './game';
import { createTraffic } from './traffic';
import { AXIS } from './sky';
import { deckAt, ROAD } from './span';

// What you might meet on the St. Johns Bridge: kei trucks, imported vans, old
// Volvos and Subarus with half the garage on the roof. Measured in feet. Each one
// drives toward -z, with its wheels on y = 0. No badges, just shapes.

const [PAINT, GLASS] = [6, 7];
const paint = (hex) => ({ color: rgb(hex), kind: PAINT });
const TIRE = paint('#17181a');
const BLACK = paint('#1d2023');
const CHROME = paint('#b9bec0');
const WINDOW = { color: rgb('#131c22'), kind: GLASS };
const here = new THREE.Matrix4();

// A side view, as [back, up] points from the front bumper, given some width. The
// sides lean in above `belt`, by `lean` feet for each foot of height.
const cut = (m, points, wide, look, belt = 99, lean = 0) => {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  m.add(g, here, {
    ...look,
    shape: (v) => v.set((0.5 - v.z) * (wide - Math.max(0, v.y - belt) * lean * 2), v.y, v.x),
  });
  g.dispose();
};
const wheels = (m, wide, at, r = 1.05, hub = CHROME) =>
  at.forEach((z) =>
    [-1, 1].forEach((k) => {
      const x = k * (wide / 2 - 0.3);
      m.tube([x - 0.34, r, z], [x + 0.34, r, z], r, r, TIRE, 14);
      [-0.34, 0.34].forEach((o) => m.ball(x + o, r, z, 0.03, r, r, TIRE, 12));
      m.ball(x + k * 0.35, r, z, 0.05, r * 0.58, r * 0.58, hub, 10);
    })
  );
const lights = (m, wide, long, y, { round = false, tall = 0.45 } = {}) =>
  [-1, 1].forEach((k) => {
    const x = k * (wide / 2 - 0.62);
    const lamp = { color: rgb('#fff6dc'), glow: rgb('#fff0c8', 2.2) };
    if (round) m.ball(x, y + 0.25, 0, 0.36, 0.36, 0.12, lamp, 10);
    else m.box(x, y, 0, 0.95, tall, 0.12, lamp);
    m.box(k * (wide / 2 - 0.3), y, long, 0.45, tall * 1.5, 0.12, { color: rgb('#a5201c'), glow: rgb('#ff2a1c', 0.55) });
  });
const bumpers = (m, wide, long, look, y = 1.1) => [-0.1, long + 0.1].forEach((z) => m.box(0, y, z, wide, 0.5, 0.4, look));
// Racks, and what Portland puts on them
const rack = (m, y, zs, wide) => zs.forEach((z) => m.box(0, y, z, wide, 0.14, 0.16, BLACK));
const kayak = (m, x, y, z, hex) => m.ball(x, y + 0.5, z, 0.95, 0.5, 5.6, paint(hex), 14);
const bike = (m, x, y, z) => {
  [-1.7, 1.7].forEach((o) => {
    const ring = new THREE.TorusGeometry(1.1, 0.09, 5, 16).rotateY(Math.PI / 2);
    m.add(ring, new THREE.Matrix4().makeTranslation(x, y + 1.15, z + o), BLACK);
    ring.dispose();
  });
  const frame = paint('#e2572e');
  [[-1.7, 1.15, -1.1, 2.6], [-1.1, 2.6, 0.7, 2.5], [0.7, 2.7, 0.1, 1.1], [0.1, 1.1, 1.7, 1.15], [1.7, 1.15, 0.7, 2.5], [0.1, 1.1, -1.1, 2.5]].forEach(([a, b, c, d]) =>
    m.tube([x, y + b, z + a], [x, y + d, z + c], 0.09, 0.09, frame, 5)
  );
};

const keiCab = (m, hex) => {
  cut(m, [[0, 1], [0.05, 2.9], [0.75, 5.5], [1.1, 5.85], [4, 5.85], [4.2, 5.5], [4.2, 1]], 4.6, paint(hex), 3.1, 0.1);
  cut(m, [[0.02, 3.1], [0.62, 5.3], [0.9, 5.3], [0.6, 3.1]], 4.1, WINDOW, 3.1, 0.1); // windshield
  cut(m, [[1.05, 3.2], [1.5, 5.3], [3.7, 5.3], [3.7, 3.2]], 4.68, WINDOW, 3.1, 0.1);
  m.box(0, 3.1, 4.2, 3.6, 2, 0.06, WINDOW);
};
const keiTruck = (hex, load) => (m) => {
  const bed = paint(hex);
  keiCab(m, hex);
  m.box(0, 1.1, 7.4, 3.6, 0.7, 6.6, BLACK);
  m.box(0, 1.8, 7.5, 4.6, 0.2, 6.6, bed);
  [-1, 1].forEach((k) => m.box(k * 2.25, 2, 7.5, 0.1, 1, 6.6, bed));
  [4.25, 10.8].forEach((z) => m.box(0, 2, z, 4.6, 1, 0.1, bed));
  m.box(0, 3, 4.35, 4.3, 2.6, 0.12, BLACK);
  wheels(m, 4.5, [1.5, 8.3], 0.92, paint('#dedfda'));
  lights(m, 4.6, 10.9, 2, { tall: 0.5 });
  bumpers(m, 4.6, 10.8, BLACK, 1);
  load(m);
};
const plants = (m) => {
  for (let i = 0; i < 9; i += 1) {
    const [x, z] = [((i % 3) - 1) * 1.3, 5.6 + Math.floor(i / 3) * 1.9];
    m.box(x, 2, z, 0.8, 0.9, 0.8, paint('#a8583a'));
    m.ball(x, 3.9 + (i % 4) * 0.25, z, 0.85, 1.1 + (i % 2) * 0.35, 0.85, { color: rgb(['#4f7d3a', '#6d9440', '#3c6a3c'][i % 3]) }, 7);
  }
};
const fireGear = (m) => {
  // A tiny fire truck, as sold off by Japanese villages
  m.box(0, 2.2, 7.5, 4.2, 1.9, 6, paint('#c3271d'));
  m.box(0, 2.8, 7.5, 4.3, 0.9, 5, CHROME);
  [-0.8, 0.8].forEach((x) => m.tube([x, 4.5, 4.6], [x, 4.5, 11.2], 0.1, 0.1, CHROME, 5));
  for (let z = 5; z < 11; z += 1) m.tube([-0.8, 4.5, z], [0.8, 4.5, z], 0.07, 0.07, CHROME, 5);
  m.tube([0, 5.8, 2], [0, 6.35, 2], 0.4, 0.35, { color: rgb('#ff3a20'), glow: rgb('#ff3a20', 0.8) }, 10);
};

export const KINDS = [
  { long: 11, build: keiTruck('#eef0ec', plants) },
  {
    // A VW camper with the top up front and a stripe down the side
    long: 15,
    build: (m) => {
      const body = [[0, 1.1], [0, 2.9], [0.7, 3.5], [2.2, 6.1], [2.8, 6.4], [14.6, 6.4], [15, 5.8], [15, 1.1]];
      cut(m, body, 6, paint('#c9763a'), 3.5, 0.13);
      cut(m, [[2.3, 6.35], [3.4, 7.3], [13.6, 7.1], [14.4, 6.35]], 4.9, paint('#efe6d2'));
      cut(m, [[0.68, 3.55], [2.02, 5.9], [2.3, 5.9], [1.1, 3.55]], 5.5, WINDOW, 3.5, 0.13);
      [[1.9, 4.6, 1.1], [5, 9, 0], [9.4, 13.9, 0]].forEach(([a, b, s]) => cut(m, [[a, 3.7], [a + s, 5.7], [b, 5.7], [b, 3.7]], 6.1, WINDOW, 3.5, 0.13));
      m.box(0, 3.8, 14.92, 4.6, 1.8, 0.3, WINDOW);
      wheels(m, 5.9, [2.9, 11], 1.05, paint('#e8e6de'));
      lights(m, 6, 15, 2.2, { round: true });
      bumpers(m, 5.9, 15, CHROME);
    },
  },
  {
    // Volvo 240 wagon, with a bike on the roof
    long: 15.7,
    build: (m) => {
      const hex = '#d3b56a';
      cut(m, [[0, 1], [0, 2.7], [0.3, 2.95], [4.6, 3.15], [15.5, 3.2], [15.7, 2.7], [15.7, 1]], 5.6, paint(hex));
      cut(m, [[4.4, 3.1], [6, 4.75], [14.7, 4.75], [15.6, 3.15]], 5.3, paint(hex), 3.1, 0.22);
      cut(m, [[4.45, 3.25], [5.85, 4.62], [6.3, 4.62], [5, 3.25]], 4.9, WINDOW, 3.1, 0.22);
      [[5.3, 8.3, 1.1, 0], [8.6, 11.3, 0, 0], [11.6, 14.9, 0, -0.5]].forEach(([a, b, s, e]) => cut(m, [[a, 3.3], [a + s, 4.55], [b + e, 4.55], [b, 3.3]], 5.4, WINDOW, 3.1, 0.22));
      cut(m, [[14.9, 3.3], [14.6, 4.6], [14.9, 4.6], [15.62, 3.3]], 4.5, WINDOW, 3.1, 0.22);
      wheels(m, 5.5, [2.9, 11.6]);
      lights(m, 5.6, 15.7, 1.9);
      bumpers(m, 5.7, 15.7, BLACK, 1.15);
      rack(m, 4.85, [7.5, 11.5], 4.6);
      bike(m, 0.9, 4.95, 9.6);
    },
  },
  {
    // The high-roofed four-wheel-drive van from Japan
    long: 15,
    build: (m) => {
      const body = [[0, 1.7], [0.05, 3.7], [1.9, 6.3], [2.5, 6.8], [14.3, 6.9], [14.9, 6.2], [15, 1.7]];
      cut(m, body, 5.6, paint('#2f5c57'), 3.9, 0.1);
      cut(m, [[0, 1.68], [0, 2.9], [15.03, 2.9], [15.03, 1.68]], 5.66, paint('#c6c5b8'));
      cut(m, [[0.18, 3.9], [1.65, 6], [2, 6], [0.7, 3.9]], 5.1, WINDOW, 3.9, 0.1);
      [[1.5, 4.4, 1.2], [4.8, 9, 0], [9.4, 14, 0]].forEach(([a, b, s]) => cut(m, [[a, 4], [a + s, 5.9], [b, 5.9], [b, 4]], 5.68, WINDOW, 3.9, 0.1));
      m.box(0, 4, 14.86, 4.4, 1.9, 0.3, WINDOW);
      wheels(m, 5.6, [2.6, 10.4], 1.25);
      lights(m, 5.6, 15, 2.95);
      bumpers(m, 5.6, 15, BLACK, 1.6);
      [-1.7, 0, 1.7].forEach((x) => m.tube([x, 2.1, -0.5], [x, 3.6, -0.5], 0.1, 0.1, CHROME, 6));
      m.tube([-1.7, 3.6, -0.5], [1.7, 3.6, -0.5], 0.1, 0.1, CHROME, 6);
      rack(m, 7, [4, 7.5, 11], 4.9);
      m.box(0.2, 7.15, 7.4, 3.6, 0.9, 5.2, paint('#33373a'));
    },
  },
  {
    // Subaru wagon and a kayak
    long: 15.4,
    build: (m) => {
      const hex = '#3f6b4a';
      cut(m, [[0, 1.2], [0, 2.4], [0.9, 2.95], [4.4, 3.35], [15, 3.45], [15.4, 2.7], [15.4, 1.2]], 5.7, paint(hex));
      cut(m, [[0, 1.18], [0, 1.95], [15.43, 1.95], [15.43, 1.18]], 5.76, paint('#a99e83'));
      cut(m, [[4.1, 3.3], [6.5, 4.95], [13.6, 5], [15.1, 3.4]], 5.4, paint(hex), 3.3, 0.24);
      cut(m, [[4.3, 3.42], [6.4, 4.82], [6.9, 4.82], [5, 3.42]], 4.9, WINDOW, 3.3, 0.24);
      [[5.4, 8.5, 1.5, 0], [8.8, 11.5, 0, 0], [11.8, 14.5, 0, -0.9]].forEach(([a, b, s, e]) => cut(m, [[a, 3.5], [a + s, 4.75], [b + e, 4.75], [b, 3.5]], 5.5, WINDOW, 3.3, 0.24));
      wheels(m, 5.7, [2.9, 11.5], 1.1);
      lights(m, 5.7, 15.4, 2.1);
      rack(m, 5.1, [7.2, 11.6], 4.7);
      kayak(m, -0.9, 5.2, 8.6, '#f0b429');
    },
  },
  { long: 11, build: keiTruck('#c3271d', fireGear) },
  {
    // Early nineties Japanese coupe, low, with a wing
    long: 14.9,
    build: (m) => {
      const hex = '#5b6f9c';
      cut(m, [[0, 0.75], [0, 2.1], [0.8, 2.5], [4.6, 2.9], [14.6, 3.05], [14.9, 2.5], [14.9, 0.75]], 5.75, paint(hex));
      cut(m, [[4.5, 2.85], [7, 4.3], [10.2, 4.3], [13, 3.02]], 5.2, paint(hex), 2.9, 0.34);
      cut(m, [[4.75, 2.98], [6.9, 4.18], [7.4, 4.18], [5.5, 2.98]], 4.8, WINDOW, 2.9, 0.34);
      cut(m, [[6, 3.05], [7.4, 4.1], [9.9, 4.1], [11.6, 3.05]], 5.3, WINDOW, 2.9, 0.34);
      cut(m, [[11.4, 3.15], [10, 4.2], [10.4, 4.2], [12.8, 3.06]], 4.6, WINDOW, 2.9, 0.34);
      [-2, 2].forEach((x) => m.box(x, 3, 14.1, 0.16, 0.9, 0.5, paint(hex)));
      m.box(0, 3.85, 14.2, 5.1, 0.14, 1, paint(hex));
      wheels(m, 5.75, [2.8, 11.4], 1.05, paint('#3b3d40'));
      lights(m, 5.75, 14.9, 1.75, { tall: 0.35 });
    },
  },
  {
    // A city bus
    long: 40,
    build: (m) => {
      cut(m, [[0, 1], [0, 3.4], [0.5, 9.4], [1, 10], [39.6, 10], [40, 9.6], [40, 1]], 8.5, paint('#e9ecea'));
      cut(m, [[-0.02, 1], [-0.02, 3.3], [40.03, 3.3], [40.03, 1]], 8.56, paint('#1f4f86'));
      cut(m, [[-0.03, 3.3], [-0.03, 3.65], [40.03, 3.65], [40.03, 3.3]], 8.57, paint('#e8862e'));
      cut(m, [[-0.05, 3.8], [0.36, 8.1], [0.8, 8.1], [0.5, 3.8]], 7.8, WINDOW);
      m.box(0, 8.4, 0.3, 5.6, 0.9, 0.2, { color: rgb('#20160a'), glow: rgb('#ff9a2e', 0.9) });
      for (let z = 1.8; z < 37; z += 4.4) m.box(0, 4.3, z + 1.95, 8.58, 3.5, 3.9, WINDOW);
      m.box(0, 10, 12, 6.4, 0.9, 7, paint('#d5d8d6'));
      wheels(m, 8.5, [7.5, 28.5], 1.65);
      lights(m, 8.4, 40, 2);
    },
  },
];

export function buildCars(material, keep, small) {
  const made = KINDS.map(({ build }) => {
    const m = createModel();
    build(m);
    return keep(m.build());
  });
  const traffic = createTraffic(KINDS.map(({ long }) => long * FOOT), small ? 20 : 30);
  const actors = traffic.cars.map((car) => {
    const mesh = new THREE.Mesh(made[car.kind], material);
    mesh.scale.setScalar(FOOT);
    mesh.rotation.order = 'YXZ';
    return mesh;
  });
  return {
    actors,
    move(dt) {
      traffic.step(dt);
      traffic.cars.forEach((car, i) => {
        const { z, x, away, long } = car;
        const back = z + (away ? long : -long);
        const [front, rear] = [deckAt(z), deckAt(back)];
        actors[i].position.set(AXIS + x, front + ROAD, z);
        actors[i].rotation.set(Math.atan2(front - rear, long), away ? 0 : Math.PI, 0);
      });
    },
  };
}
