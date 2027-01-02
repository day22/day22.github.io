import * as THREE from 'three';
import { rgb } from '../shared/model';
import { FOOT } from './game';
import { BENCHES, BUILDINGS, LOTS, PATHS, ROADS, TABLES } from './map';
import { KINDS } from './cars';

// What people have built around Cathedral Park: paths, streets, parking, docks,
// and the workshops and homes uphill. Places come from ./map.

const [STEEL, PAINT, PAVED, WALL] = [2, 6, 8, 9];
const here = new THREE.Matrix4();
const paint = (hex) => ({ color: rgb(hex), kind: PAINT });
const WOOD = { color: rgb('#8a7459'), kind: PAINT };
const GRAY = { color: rgb('#9a9890'), kind: PAVED };

// How far a point is from a line of points
const gap = (line, x, z) => {
  let best = 99;
  for (let i = 1; i < line.length; i += 1) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
};
const inside = (ring, x, z) =>
  ring.reduce((odd, [ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    return (az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !odd : odd;
  }, false);
const PATH = 0.072; // ten feet or so
// The red stone ribbon that runs from the big pier toward the river
const RIBBON = [[-0.5, 0.26], [-0.6, 0.12], [-0.8, -0.03], [-0.98, -0.07], [-1.15, -0.14], [-1.4, -0.24], [-1.66, -0.26]];

// Is there anything here but grass?
const bounded = (line, half, test) => {
  const [xs, zs] = [0, 1].map((k) => line.map((p) => p[k]));
  return { box: [Math.min(...xs) - half, Math.max(...xs) + half, Math.min(...zs) - half, Math.max(...zs) + half], test };
};
const strips = [...PATHS.map((line) => [PATH, line]), ...ROADS, [0.06, RIBBON]];
const PAVEMENT = [
  ...strips.map(([wide, line]) => bounded(line, wide / 2, (x, z, room) => gap(line, x, z) < wide / 2 + room)),
  ...[...LOTS, ...BUILDINGS.map(([, , ring]) => ring)].map((ring) => bounded(ring, 0, (x, z) => inside(ring, x, z))),
];
export const isPaved = (x, z, room = 0) =>
  PAVEMENT.some(({ box, test }) => x > box[0] - room && x < box[1] + room && z > box[2] - room && z < box[3] + room && test(x, z, room));

// How high you have to be to clear the nearest roof, easing off around it
export const roofs = (x, z) =>
  BUILDINGS.reduce((most, [tall, , ring]) => {
    const off = inside(ring, x, z) ? 0 : gap([...ring, ring[0]], x, z);
    return Math.max(most, (tall + 0.16) * (1 - off / 0.5));
  }, 0);

export function buildTown(model, ground, random, small) {
  // Lays flat triangles over the ground, cutting them small enough to follow it
  const drape = (triangles, lift, look) => {
    const out = [];
    const cut = (a, b, c) => {
      const sides = [[a, b, c], [b, c, a], [c, a, b]].map(([p, q, r]) => [Math.hypot(p[0] - q[0], p[1] - q[1]), p, q, r]);
      const [long, p, q, r] = sides.reduce((m, s) => (s[0] > m[0] ? s : m));
      if (long > 0.22) {
        const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        cut(p, mid, r);
        cut(mid, q, r);
      } else {
        // Face up, whichever way round they came
        const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        (turn > 0 ? [a, c, b] : [a, b, c]).forEach(([x, z]) => out.push(x, ground(x, z) + lift, z));
      }
    };
    triangles.forEach((t) => cut(...t));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    g.computeVertexNormals();
    model.add(g, here, look);
    g.dispose();
  };
  const fill = (ring) => {
    const flat = ring.map(([x, z]) => new THREE.Vector2(x, z));
    return THREE.ShapeUtils.triangulateShape(flat, []).map((t) => t.map((i) => ring[i]));
  };
  const ribbon = (line, wide, lift, look) => {
    const edge = line.map(([x, z], i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, nz] = [(-(b[1] - a[1]) / d) * (wide / 2), ((b[0] - a[0]) / d) * (wide / 2)];
      return [[x + nx, z + nz], [x - nx, z - nz]];
    });
    const list = [];
    for (let i = 1; i < edge.length; i += 1) {
      const [[a, b], [c, d]] = [edge[i - 1], edge[i]];
      list.push([a, b, c], [b, d, c]);
    }
    drape(list, lift, look);
  };

  // ---- Underfoot ----
  const asphalt = { color: rgb('#55565a'), kind: PAVED };
  LOTS.forEach((ring) => drape(fill(ring), 0.0054, asphalt));
  ROADS.forEach(([wide, line]) => ribbon(line, wide, 0.0058, asphalt));
  const walk = { color: rgb('#958f82'), kind: PAVED };
  PATHS.forEach((line) => {
    ribbon(line, PATH, 0.0046, walk);
    // Round off the ends and the corners, where paths meet
    line.forEach(([x, z]) => {
      const ring = Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * (PATH / 2), z + Math.sin(i * 0.628) * (PATH / 2)]);
      drape(ring.map((p, i) => [[x, z], p, ring[(i + 1) % 10]]), 0.0046, walk);
    });
  });
  ribbon(RIBBON, 0.045, 0.006, { color: rgb('#9c5138'), kind: PAVED });
  for (let i = 0; i < (small ? 30 : 90); i += 1) {
    const k = random() * (RIBBON.length - 1.01);
    const [a, b] = [RIBBON[Math.floor(k)], RIBBON[Math.floor(k) + 1]];
    const t = k % 1;
    const [x, z] = [a[0] + (b[0] - a[0]) * t + (random() - 0.5) * 0.04, a[1] + (b[1] - a[1]) * t + (random() - 0.5) * 0.04];
    model.box(x, ground(x, z), z, 0.012, 0.008 + random() * 0.006, 0.009, { color: rgb(['#a85a3e', '#8a4430', '#b56b4c'][i % 3]), kind: PAVED }, random() * 3);
  }
  // Two freight rails still run down Bradford Street
  [-0.0176, 0.0176].forEach((o) => ribbon([[-6.4, 2.72], [-4.95, 2.4], [-4.3, 2.2], [-2.3, 2.09], [1.82, 2.03], [3.83, 2.03], [7.01, 2.05], [9.4, 2.1]].map(([x, z]) => [x, z + o]), 0.003, 0.0074, { color: rgb('#2c2826'), kind: PAINT }));

  // ---- Buildings ----
  const WALLS = ['#b7b1a4', '#d8d5cc', '#8f8a82', '#a8856a', '#c4bda9'];
  const HOMES = ['#a7a497', '#8b9aa0', '#b8ab90', '#7f8a7a', '#c3bdb0'];
  const shell = (ring, low, high, inner, top, look) => {
    const at = [];
    ring.forEach(([ax, az], i) => {
      const j = (i + 1) % ring.length;
      const [bx, bz] = ring[j];
      const [[cx, cz], [dx, dz]] = [inner[j], inner[i]];
      at.push(ax, low, az, bx, low, bz, cx, high, cz, ax, low, az, cx, high, cz, dx, high, dz);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.computeVertexNormals();
    model.add(g, here, look);
    g.dispose();
    if (!top) return;
    const cap = new THREE.BufferGeometry();
    cap.setAttribute('position', new THREE.Float32BufferAttribute(fill(inner).flatMap(([a, b, c]) => {
      const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      return (turn > 0 ? [a, c, b] : [a, b, c]).flatMap(([x, z]) => [x, high, z]);
    }), 3));
    cap.computeVertexNormals();
    model.add(cap, here, top);
    cap.dispose();
  };
  BUILDINGS.forEach(([tall, home, outline], n) => {
    // Walls must all wind the same way, to face out
    const area = outline.reduce((sum, [x, z], i) => {
      const [u, v] = outline[(i + 1) % outline.length];
      return sum + x * v - u * z;
    }, 0);
    const ring = area > 0 ? [...outline].reverse() : outline;
    const middle = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
    const low = Math.min(...ring.map(([x, z]) => ground(x, z))) - 0.02;
    const high = low + 0.02 + tall;
    const red = ring.some(([x, z]) => x > 0.8 && x < 1.7 && z > 2 && z < 3.7);
    shell(ring, low, high, ring, home || red ? null : { color: rgb(['#d5d4cd', '#8c8b88', '#bdbab2'][n % 3]), kind: PAVED }, { color: rgb(red ? '#d6cfc0' : (home ? HOMES : WALLS)[n % 5]), kind: WALL });
    const toward = (k) => ring.map(([x, z]) => [middle[0] + (x - middle[0]) * k, middle[1] + (z - middle[1]) * k]);
    if (home || red) {
      const roof = { color: rgb(red ? '#a8322c' : ['#5b5a5c', '#6a655f', '#4d5257'][n % 3]), kind: PAVED };
      shell(toward(1.05), high - 0.004, high + 0.055, toward(red ? 0.55 : 0.12), roof, roof);
    } else {
      // A few vents
      for (let i = 0; i < 3; i += 1) model.box(middle[0] + (random() - 0.5) * 0.3, high, middle[1] + (random() - 0.5) * 0.3, 0.05, 0.022, 0.035, paint('#a7aaa9'));
    }
    // Windows, along every wall long enough to have them
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length];
      const long = Math.hypot(bx - ax, bz - az);
      const count = Math.floor(long / (small ? 0.16 : 0.1));
      for (let y = 0.03; y < tall - 0.03; y += 0.078) {
        for (let w = 0; w < count; w += 1) {
          const t = (w + 0.5) / count;
          model.box(ax + (bx - ax) * t, low + 0.02 + y, az + (bz - az) * t, 0.045, 0.034, 0.004, { color: rgb('#1c272d'), kind: 7 }, -Math.atan2(bz - az, bx - ax));
        }
      }
    });
  });

  // ---- In the park ----
  // The anchor pier, which holds the ends of the cables
  const restroom = [3.95, -1.26];
  const floor = ground(...restroom);
  model.box(restroom[0], floor - 0.01, restroom[1], 0.15, 0.085, 0.17, { color: rgb('#b3a58c'), kind: WALL });
  [-1, 1].forEach((k) => {
    const g = new THREE.BoxGeometry(0.115, 0.006, 0.21);
    model.add(g, new THREE.Matrix4().makeRotationZ(-k * 0.42).setPosition(restroom[0] + k * 0.05, floor + 0.094, restroom[1]), paint('#4b6a5c'));
    g.dispose();
    model.box(restroom[0] + k * 0.076, floor, restroom[1] + 0.04, 0.003, 0.05, 0.026, paint('#3c4a44'));
  });
  // An old round tank beside the tracks
  const [tx, tz] = [1.31, 1.58];
  const rim = new THREE.CylinderGeometry(0.092, 0.092, 0.075, 28, 1, true).translate(0, 0.03, 0);
  const wall = { color: rgb('#a79f91'), kind: PAVED };
  model.add(rim, new THREE.Matrix4().setPosition(tx, ground(tx, tz), tz), wall);
  rim.dispose();
  const lid = new THREE.CylinderGeometry(0.092, 0.092, 0.004, 28);
  model.add(lid, new THREE.Matrix4().setPosition(tx, ground(tx, tz) + 0.066, tz), { color: rgb('#6b5a45'), kind: PAVED });
  lid.dispose();
  // Picnic tables and benches, in feet
  const inFeet = (x, z, turn, draw) => {
    model.frame = new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(FOOT, FOOT, FOOT)).setPosition(x, ground(x, z), z);
    draw(model);
    model.frame = null;
  };
  TABLES.forEach(([x, z], i) => inFeet(x, z, i * 1.3, (m) => {
    m.box(0, 2.3, 0, 7, 0.25, 2.6, WOOD);
    [-1, 1].forEach((k) => {
      m.box(0, 1.35, k * 2.3, 7, 0.2, 0.9, WOOD);
      m.box(k * 2.3, 0, 0, 0.4, 2.3, 3.6, GRAY);
    });
  }));
  BENCHES.forEach(([x, z]) => inFeet(x, z, 0, (m) => {
    m.box(0, 1.3, 0, 6, 0.25, 1.5, WOOD);
    m.box(0, 1.9, 0.8, 6, 1.2, 0.2, WOOD);
    [-2.4, 2.4].forEach((k) => m.box(k, 0, 0, 0.3, 1.4, 1.5, GRAY));
  }));
  // Long steps to sit on, facing the water
  for (let i = 0; i < 4; i += 1) {
    const z = -1.1 - i * 0.04;
    const y = ground(-1.2, z);
    model.box(-1.2 - (i % 2) * 0.03, y - 0.01, z, 0.24, 0.022, 0.022, { color: rgb('#b4aa98'), kind: PAVED });
  }
  // The open-air stage across Crawford Street
  const stage = ground(-1.48, 4.83);
  model.box(-1.48, stage, 4.83, 0.3, 0.03, 0.22, { color: rgb('#9b9488'), kind: PAVED }, 0.7);
  model.box(-1.56, stage, 4.75, 0.3, 0.09, 0.02, { color: rgb('#9b9488'), kind: PAVED }, 0.7);

  // ---- On the water ----
  const plank = (a, b, wide, y0, y1, look = WOOD) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const g = new THREE.BoxGeometry(wide, 0.012, 1);
    model.add(g, here, {
      ...look,
      shape: (v) => {
        const t = v.z + 0.5;
        const [nx, nz] = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long];
        const s = v.x;
        v.set(a[0] + (b[0] - a[0]) * t + nx * s, v.y + y0 + (y1 - y0) * t, a[1] + (b[1] - a[1]) * t + nz * s);
      },
    });
    g.dispose();
  };
  const post = (x, z, tall = 0.16) => model.tube([x, -0.06, z], [x, tall, z], 0.0062, 0.0056, { color: rgb('#5a4a3b'), kind: PAINT }, 7);
  const rail = (a, b, y0, y1) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.ceil(long / 0.06);
    const at = (t, up) => [a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + up, a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i <= count; i += 1) model.tube(at(i / count, 0), at(i / count, 0.027), 0.0011, 0.0011, paint('#c8cdca'), 4);
    [0.014, 0.027].forEach((up) => model.tube(at(0, up), at(1, up), 0.0013, 0.0013, paint('#c8cdca'), 4));
  };
  const float_ = { color: rgb('#b9b3a4'), kind: PAVED };
  // The gangway and long floating dock beside the east tower
  const [top, foot, far] = [[-2.06, -1.12], [-1.68, -2.63], [-0.9, -2.84]];
  plank(top, foot, 0.045, ground(...top) + 0.004, 0.026, { color: rgb('#8f9794'), kind: STEEL });
  [-0.022, 0.022].forEach((o) => rail([top[0] + o, top[1]], [foot[0] + o, foot[1]], ground(...top) + 0.01, 0.032));
  plank([-1.8, -2.6], far, 0.085, 0.014, 0.014, float_);
  for (let i = 0; i <= 5; i += 1) post(-1.8 + i * 0.18 + 0.012, -2.6 - i * 0.048 - 0.052);
  // The boat ramp slopes under between two docks
  plank([4.71, -2.1], [4.7, -3.75], 0.36, ground(4.71, -2.1) + 0.003, -0.06, { color: rgb('#8f8b82'), kind: PAVED });
  plank([4.47, -2.45], [4.41, -4.25], 0.06, 0.05, 0.014, float_);
  plank([4.94, -2.45], [4.92, -4.04], 0.06, 0.05, 0.014, float_);
  plank([4.92, -3.95], [5.38, -4.19], 0.06, 0.014, 0.014, float_);
  [[4.37, -3.1], [4.36, -3.6], [4.35, -4.2], [4.97, -3.1], [4.97, -3.6], [5.4, -4.16]].forEach(([x, z]) => post(x, z));
  // Small boats, tied up
  const skiff = (x, z, turn, hex, long = 17) => {
    model.frame = new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(FOOT, FOOT, FOOT)).setPosition(x, 0.002, z);
    boat(model, hex, long);
    model.frame = null;
  };
  skiff(-1.35, -2.83, 1.31, '#e8e6df', 21);
  skiff(-1.62, -2.76, 1.31, '#a33a2c', 15);
  skiff(5.03, -3.45, 0, '#dfe3e2', 19);
  skiff(4.3, -3.9, 0.05, '#31556e', 17);

  // ---- Parked ----
  const park = (x, z, turn, kind, tow) => inFeet(x, z, turn, (m) => {
    KINDS[kind].build(m);
    if (!tow) return;
    const back = KINDS[kind].long;
    m.box(0, 1.2, back + 2, 0.3, 0.3, 5, paint('#8d9391'));
    [-1, 1].forEach((k) => m.tube([k * 2.6, 1, back + 14], [k * 3.2, 1, back + 14], 1, 1, paint('#17181a'), 10));
    m.box(0, 1.5, back + 12, 4.6, 0.3, 14, paint('#8d9391'));
  });
  const wagons = [2, 3, 4, 6, 1];
  // Trucks with empty boat trailers, out while someone is on the river
  const rows = small ? 1 : 3;
  for (let row = 0; row < rows; row += 1) {
    for (let i = 0; i < 6; i += 1) {
      if (random() < 0.2) continue;
      park(4.56 + row * 0.42, -1.25 + i * 0.4, 0.42, wagons[(i * 2 + row) % 5], (i + row) % 3);
    }
  }
  for (let i = 0; i < (small ? 2 : 6); i += 1) park(2.93 + i * 0.11, 1.24, 0, wagons[(i * 3) % 5]);
  for (let i = 0; i < (small ? 1 : 4); i += 1) park(-2.42, 0.9 - i * 0.32, 0, wagons[(i * 2 + 1) % 5]);
}

// An open boat with a small console, in feet, its bow toward -z
function boat(m, hex, long) {
  m.add(new THREE.BoxGeometry(1, 1, 1, 2, 1, 8), here, {
    ...paint(hex),
    shape: (v) => {
      const bow = Math.max(0, -v.z * 2) ** 2.4;
      v.set(v.x * 6.4 * (1 - bow * 0.96) * (v.y < 0 ? 0.7 : 1), (v.y + 0.35) * 2.4 + (v.y > 0 ? bow * 1.1 : 0), v.z * long);
    },
  });
  m.box(0, 2.05, long * 0.08, 4.6, 0.06, long * 0.66, paint('#5f6666'));
  m.box(0, 2, long * 0.05, 2.1, 2, 1.6, paint('#dfe2e0'));
  m.box(0, 4, long * 0.05 - 0.6, 2.1, 1, 0.1, { color: rgb('#131c22'), kind: 7 });
  m.box(0, 1.6, long * 0.5 + 0.4, 1.2, 2.6, 1.2, paint('#1d2023'));
}
