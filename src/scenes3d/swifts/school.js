import * as THREE from 'three';
import { MOUTH } from '../../scenes/swifts/school';
import { seeded } from '../../scenes/shared/random';
import { createModel, rgb } from '../shared/model';
import { growFir, growTree, leafCrown } from '../shared/trees';

// Chapman Elementary: a long tan brick school with its tall chimney, on a lawn
// ringed with trees. Everything else is left out, so the chimney carries it.

const [BRICK, GLASS, GRASS, ROOF, METAL] = [1, 2, 3, 4, 5];

export const lawn = (x, z) => {
  const r = Math.hypot(x, z);
  const front = Math.max(0, z - 0.3);
  return -front * 0.09 - Math.max(0, r - 1.6) * 0.012 + Math.sin(x * 2.1 + z) * 0.004 * Math.min(1, r);
};

export function buildSchool(small) {
  const random = seeded(33);
  const model = createModel();
  const leaves = [];
  const tan = { color: rgb('#c39a78'), kind: BRICK };
  const deep = { color: rgb('#a87a62'), kind: BRICK };
  const stone = { color: rgb('#d9c4a6') };
  const roof = { color: rgb('#57504f'), kind: ROOF };
  const frame = { color: rgb('#cfc3ad') };

  model.ground(lawn, { color: rgb('#3f5f36'), kind: GRASS });

  // A sash window: stone sill, frame, and panes of glass, on wall z facing out.
  const windowAt = (x, y, z, w, h, out, lit) => {
    const glass = lit
      ? { color: rgb('#2b2018'), glow: rgb('#ff9a38', 0.8 + random() * 0.7), kind: GLASS }
      : { color: rgb('#10202a'), kind: GLASS };
    model.box(x, y - 0.0045, z + out * 0.002, w + 0.012, 0.0045, 0.009, stone);
    model.box(x, y, z, w, h, 0.004, frame);
    const across = Math.max(2, Math.round(w / 0.024));
    const pane = w / across;
    for (let i = 0; i < across; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        model.box(x - w / 2 + pane * (i + 0.5), y + 0.003 + (j * h) / 2, z + out * 0.0017, pane - 0.0042, h / 2 - 0.005, 0.003, glass);
      }
    }
  };
  const block = (x0, x1, back, front, tall, look, floors, columns, lights) => {
    const mid = (x0 + x1) / 2;
    const w = x1 - x0;
    model.box(mid, -0.03, (back + front) / 2, w, tall + 0.03, front - back, look);
    model.box(mid, tall - 0.012, (back + front) / 2, w + 0.016, 0.009, front - back + 0.016, stone);
    model.box(mid, tall, (back + front) / 2, w + 0.006, 0.008, front - back + 0.006, look);
    model.box(mid, tall + 0.0065, (back + front) / 2, w - 0.014, 0.002, front - back - 0.014, roof);
    model.box(mid, -0.03, (back + front) / 2, w + 0.01, 0.043, front - back + 0.01, stone);
    const step = w / columns;
    const high = (tall - 0.03) / floors;
    for (let f = 0; f < floors; f += 1) {
      for (let i = 0; i < columns; i += 1) {
        const x = x0 + step * (i + 0.5);
        const y = 0.026 + f * high;
        if (!(lights === 'door' && f === 0)) windowAt(x, y, front, step * 0.68, high * 0.62, 1, random() < 0.42);
        windowAt(x, y, back, step * 0.68, high * 0.62, -1, random() < 0.3);
      }
    }
    // Brick piers between the windows
    for (let i = 0; i <= columns; i += 1) {
      const x = x0 + step * i;
      [front, back].forEach((z) => model.box(x, 0, z, 0.012, tall - 0.013, 0.012, look));
    }
  };
  block(-0.72, -0.25, -0.13, 0.13, 0.118, deep, 1, 6);
  block(0.13, 0.96, -0.13, 0.13, 0.166, deep, 2, 10);
  block(-0.25, 0.13, -0.15, 0.155, 0.186, tan, 2, 3, 'door');

  // The entrance: three glowing doors under a stone lintel, with steps
  const door = { color: rgb('#2b2018'), glow: rgb('#ffa848', 1.7), kind: GLASS };
  model.box(MOUTH.x, 0.004, 0.158, 0.126, 0.085, 0.012, stone);
  [-1, 0, 1].forEach((i) => model.box(MOUTH.x + i * 0.034, 0.01, 0.1645, 0.029, 0.062, 0.003, door));
  [0, 1, 2].forEach((i) => model.box(MOUTH.x, -0.012 + i * 0.006, 0.19 - i * 0.008, 0.16 - i * 0.012, 0.007, 0.05, stone));

  // The chimney: tapered brick, banded in metal, with a corbelled crown and a
  // dark throat the birds can fall into.
  const base = 0.186;
  const lip = MOUTH.y;
  const half = (y) => 0.05 - 0.009 * ((y - base) / (lip - base));
  const shaft = new THREE.CylinderGeometry(half(lip - 0.02) * Math.SQRT2, half(base) * Math.SQRT2, lip - base - 0.02, 4, 1, true, Math.PI / 4);
  const flat = shaft.toNonIndexed();
  flat.computeVertexNormals();
  model.add(flat, new THREE.Matrix4().makeTranslation(MOUTH.x, (base + lip - 0.02) / 2, 0), tan);
  [[0.0, 0.006], [0.006, 0.011], [0.012, 0.0155]].forEach(([y, out]) => {
    const r = half(lip) + out - 0.004;
    const wall = r - MOUTH.radius;
    [-1, 1].forEach((k) => {
      model.box(MOUTH.x + k * (r - wall / 2), lip - 0.021 + y, 0, wall, 0.0065, r * 2, y > 0.01 ? stone : tan);
      model.box(MOUTH.x, lip - 0.021 + y, k * (r - wall / 2), MOUTH.radius * 2, 0.0065, wall, y > 0.01 ? stone : tan);
    });
  });
  // The throat is a box seen from inside, unlit.
  const soot = { color: rgb('#0b0807') };
  [-1, 1].forEach((k) => {
    model.box(MOUTH.x + k * (MOUTH.radius + 0.001), lip - 0.1, 0, 0.002, 0.096, MOUTH.radius * 2, soot);
    model.box(MOUTH.x, lip - 0.1, k * (MOUTH.radius + 0.001), MOUTH.radius * 2, 0.096, 0.002, soot);
  });
  model.box(MOUTH.x, lip - 0.1, 0, MOUTH.radius * 2, 0.002, MOUTH.radius * 2, soot);
  [0.245, 0.262].forEach((y) => model.box(MOUTH.x, y, 0, half(y) * 2 + 0.005, 0.01, half(y) * 2 + 0.005, { color: rgb('#8f9296'), kind: METAL }));
  const wire = { color: rgb('#2a2a2c'), kind: METAL };
  [[-0.5, -0.1, 0.12], [-0.5, 0.1, 0.12], [0.55, -0.1, 0.17], [0.55, 0.1, 0.17]].forEach(([x, z, y]) => {
    model.tube([MOUTH.x + Math.sign(x) * 0.045, 0.268, z * 0.4], [x, y, z], 0.0007, 0.0007, wire, 3);
  });

  // Trees, thickest behind the school
  const bark = { color: rgb('#33261f') };
  const firs = ['#1d3a30', '#234437', '#16302b'].map((c) => rgb(c, 0.6));
  const greens = ['#33502c', '#41602f', '#2a4530', '#4c6030'].map((c) => rgb(c, 0.55));
  growFir(model, leaves, { at: [1.02, lawn(1.02, 0.34), 0.34], tall: 0.68, wide: 0.2, count: small ? 1500 : 3600, look: bark, tints: firs, random });
  growFir(model, leaves, { at: [-0.98, 0, -0.42], tall: 0.52, wide: 0.2, count: small ? 700 : 1800, look: bark, tints: firs, random });
  const maple = growTree(model, { at: [-0.93, lawn(-0.93, 0.2), 0.2], tall: 0.3, levels: 3, look: bark, random, sides: 6 });
  leafCrown(leaves, { centres: maple.tips, reach: 0.062, count: small ? 2200 : 7000, size: small ? 0.016 : 0.0115, tints: greens, random });
  const far = small ? 46 : 84;
  for (let i = 0; i < far; i += 1) {
    const a = (i / far) * Math.PI * 2 + random() * 0.1;
    const r = (small ? 3.7 : 2.5) + (i % 2) * 0.6 + random() * 1.0;
    const x = Math.sin(a) * r;
    const z = -Math.cos(a) * r;
    const y = lawn(x, z);
    if (random() < 0.45) {
      growFir(model, leaves, { at: [x, y, z], tall: 0.4 + random() * 0.32, wide: 0.19, count: small ? 260 : 620, look: bark, tints: firs, random });
    } else {
      const tall = 0.2 + random() * 0.16;
      model.tube([x, y, z], [x, y + tall, z], 0.012, 0.007, bark, 5);
      const centres = [0, 1, 2, 3].map(() => [x + (random() - 0.5) * 0.2, y + tall * (0.9 + random() * 0.6), z + (random() - 0.5) * 0.2]);
      leafCrown(leaves, { centres, reach: 0.12, count: small ? 330 : 1000, size: small ? 0.032 : 0.021, tints: greens, random });
    }
  }
  // Clipped shrubs along the front
  for (let i = 0; i < 15; i += 1) {
    const x = -0.7 + i * 0.115;
    if (Math.abs(x - MOUTH.x) < 0.11) continue;
    leafCrown(leaves, { centres: [[x, 0.006, 0.168]], reach: 0.026, count: small ? 40 : 110, size: 0.011, tints: greens, random });
  }
  // Grass, thickest where the camera sits
  const blades = small ? 9000 : 34000;
  for (let i = 0; i < blades; i += 1) {
    const x = (random() * 2 - 1) * 1.7;
    const z = 0.19 + random() ** 0.62 * 1.75;
    const green = 0.75 + random() * 0.5;
    leaves.push({
      at: [x, lawn(x, z) + 0.004, z], out: [0, 1, 0], long: 3 + random() * 2,
      size: 0.0034, tint: rgb(random() < 0.12 ? '#6f7440' : '#3f6234', green),
    });
  }
  return { model, leaves };
}

// The Cooper's hawk that cuts through the birds. It flies toward +x.
export function buildHawk(material, keep) {
  const hawk = new THREE.Group();
  const body = createModel();
  const brown = { color: rgb('#5a4038') };
  const pale = { color: rgb('#b08a70') };
  body.ball(0, 0, 0, 0.3, 0.085, 0.085, pale, 10);
  body.ball(0.05, 0.02, 0, 0.27, 0.08, 0.082, brown, 10);
  body.ball(0.31, 0.02, 0, 0.09, 0.07, 0.065, brown, 10);
  body.ball(0.41, 0.0, 0, 0.045, 0.022, 0.02, { color: rgb('#d9a441') }, 6);
  // Wings and tail are cut from sheets: [forward, out] around the outline.
  const turn = new THREE.Matrix4();
  const sheet = (model, points, y, k, look) => {
    const outline = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)));
    const cut = new THREE.ExtrudeGeometry(outline, { depth: 0.012, bevelEnabled: false });
    model.add(cut, turn.makeRotationX((k * Math.PI) / 2).setPosition(0, y + k * 0.006, 0), look);
  };
  const dark = { color: rgb('#2f2224') };
  const fan = (x0, x1, y, look) => {
    const half = (x) => 0.06 + (-0.2 - x) * 0.16;
    sheet(body, [[x0, -half(x0)], [x0, half(x0)], [x1, half(x1)], [x1 - 0.012, 0], [x1, -half(x1)]], y, 1, look);
  };
  fan(-0.2, -0.82, 0, pale);
  [-0.4, -0.56, -0.74].forEach((x) => fan(x, x - 0.07, 0.003, dark));
  hawk.add(new THREE.Mesh(keep(body.build()), material));
  const wings = [1, -1].map((k) => {
    const wing = createModel();
    // Broad and short, with the long feathers spread at the tip
    sheet(wing, [[0.24, 0.03], [0.34, 0.3], [0.3, 0.5], [0.24, 0.66], [0.2, 0.88], [0.15, 0.74], [0.11, 0.92], [0.07, 0.75], [0.02, 0.9], [-0.01, 0.72], [-0.07, 0.83], [-0.09, 0.64], [-0.19, 0.5], [-0.22, 0.25], [-0.2, 0.03]], 0, k, pale);
    sheet(wing, [[0.24, 0.03], [0.34, 0.3], [0.3, 0.5], [0.24, 0.66], [0.14, 0.62], [0.1, 0.3], [0.08, 0.03]], 0.006, k, brown);
    [[0.3, 0.02], [0.45, 0.0], [0.6, 0.02]].forEach(([z, x]) => sheet(wing, [[x + 0.06, z], [x + 0.05, z + 0.05], [-0.19, z + 0.03], [-0.19, z - 0.02]], 0.003, k, dark));
    const pivot = new THREE.Group();
    pivot.add(new THREE.Mesh(keep(wing.build()), material));
    hawk.add(pivot);
    return pivot;
  });
  hawk.scale.setScalar(0.055);
  return {
    actor: hawk,
    move(time, sim) {
      hawk.visible = sim.flying;
      hawk.position.set(sim.x, sim.y, 0);
      hawk.rotation.set(Math.sin(time * 0.9) * 0.35, sim.vx < 0 ? Math.PI : 0, Math.atan2(sim.vy, Math.abs(sim.vx) + 1e-4));
      const beat = Math.sin(time * 21) * 0.5 * Math.max(0, Math.sin(time * 1.9)) ** 0.5 + 0.12;
      wings[0].rotation.x = -beat;
      wings[1].rotation.x = beat;
    },
  };
}
