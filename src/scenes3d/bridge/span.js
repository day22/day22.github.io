import * as THREE from 'three';
import { rgb } from '../shared/model';
import { AXIS } from './sky';

// The St. Johns Bridge: concrete piers with pointed arches on the park side, a
// green steel deck on trusses, and two Gothic towers carrying the cables.

const [CONCRETE, STEEL, PAINT] = [1, 2, 6];
export const PIERS = [2.35, 1.55, 0.75, -0.05, -0.85, -1.65];
export const TOWERS = [-2.9, -6.5];
export const DECK = 0.95;
const SEAT = 0.8; // where the approach trusses rest on the piers
const BESIDE = 0.15; // trusses, either side of the middle
const CABLE = 0.205;

// An opening with a pointed top, traced as a path.
const pointed = (path, x, half, foot, spring, apex) => {
  path.moveTo(x - half, foot);
  path.lineTo(x - half, spring);
  path.quadraticCurveTo(x - half * 0.86, spring + (apex - spring) * 0.62, x, apex);
  path.quadraticCurveTo(x + half * 0.86, spring + (apex - spring) * 0.62, x + half, spring);
  path.lineTo(x + half, foot);
  path.closePath();
  return path;
};

export function buildBridge(model, ground, small) {
  const concrete = { color: rgb('#b8a994'), kind: CONCRETE };
  const steel = { color: rgb('#4d8a73'), kind: STEEL };
  const tower = { color: rgb('#86bfae'), kind: PAINT };
  const here = new THREE.Matrix4();
  const curve = small ? 8 : 14;

  const slab = (shape, z, deep, look) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: curve });
    g.translate(AXIS, 0, z - deep / 2);
    model.add(g, here, look);
  };
  // A square post between two points, changing size on the way.
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const post = (a, b, [w0, d0], [w1, d1], look) =>
    model.add(cube, here, {
      ...look,
      shape: (v) => {
        const t = v.y + 0.5;
        const mix = (p, q) => p + (q - p) * t;
        v.set(mix(a[0], b[0]) + v.x * mix(w0, w1), mix(a[1], b[1]), mix(a[2], b[2]) + v.z * mix(d0, d1));
      },
    });

  // ---- Piers ----
  PIERS.forEach((z) => {
    const foot = ground(AXIS, z) - 0.05;
    const shape = new THREE.Shape();
    shape.moveTo(-0.225, foot);
    shape.lineTo(-0.195, SEAT - 0.012);
    shape.lineTo(0.195, SEAT - 0.012);
    shape.lineTo(0.225, foot);
    shape.lineTo(0.118, foot);
    shape.lineTo(0.112, 0.4);
    shape.quadraticCurveTo(0.098, 0.56, 0, 0.665);
    shape.quadraticCurveTo(-0.098, 0.56, -0.112, 0.4);
    shape.lineTo(-0.118, foot);
    shape.closePath();
    slab(shape, z, 0.085, concrete);
    [-1, 1].forEach((k) => {
      const x = (y) => AXIS + k * (0.172 - 0.018 * (y / SEAT));
      // The leg, a raised rib down its face, and the flare that takes the load
      post([x(foot), foot, z], [x(SEAT), SEAT - 0.09, z], [0.092, 0.145], [0.07, 0.112], concrete);
      post([x(foot), foot, z], [x(SEAT), SEAT - 0.09, z], [0.05, 0.166], [0.036, 0.13], concrete);
      post([x(foot), foot, z], [x(foot), foot + 0.1, z], [0.125, 0.185], [0.112, 0.172], concrete);
      post([x(SEAT), SEAT - 0.15, z], [x(SEAT), SEAT - 0.03, z], [0.07, 0.112], [0.104, 0.15], concrete);
      model.box(x(SEAT), SEAT - 0.03, z, 0.108, 0.026, 0.155, concrete);
      model.box(AXIS + k * BESIDE, SEAT - 0.006, z, 0.03, 0.014, 0.05, steel);
    });
    // A molding that follows the arch
    const rim = (t) => {
      const u = Math.abs(t);
      const q = (1 - u) ** 2 * 0.665 + 2 * u * (1 - u) * 0.56 + u * u * 0.4;
      return [AXIS + Math.sign(t) * (2 * u * (1 - u) * 0.098 + u * u * 0.112), q];
    };
    for (let i = -8; i < 8; i += 1) {
      [-1, 1].forEach((side) => model.tube([...rim(i / 8), z + side * 0.043], [...rim((i + 1) / 8), z + side * 0.043], 0.007, 0.007, concrete, 5));
    }
  });

  // ---- Deck ----
  const far = -9.4;
  model.box(AXIS, DECK, (3.1 + far) / 2, 0.385, 0.016, 3.1 - far, { color: rgb('#5d6a64'), kind: STEEL });
  [-1, 1].forEach((k) => {
    const x = AXIS + k * 0.196;
    model.box(x, DECK - 0.012, (3.1 + far) / 2, 0.01, 0.036, 3.1 - far, steel);
    model.box(x, DECK + 0.052, (3.1 + far) / 2, 0.006, 0.005, 3.1 - far, steel);
    const step = small ? 0.05 : 0.026;
    for (let z = 3; z > -5; z -= step) model.box(x, DECK + 0.02, z, 0.0026, 0.034, 0.0026, steel);
    for (let z = 2.75; z > -7; z -= 0.4) {
      // Lamp standards
      model.box(x, DECK + 0.016, z, 0.013, 0.05, 0.013, steel);
      model.tube([x, DECK + 0.06, z], [x, DECK + 0.158, z], 0.0036, 0.0022, { color: rgb('#24453a'), kind: STEEL }, 5);
      model.ball(x, DECK + 0.169, z, 0.0075, 0.0105, 0.0075, { color: rgb('#f5edda'), glow: rgb('#ffe9c0', 0.35) }, 7);
      model.tube([x, DECK + 0.178, z], [x, DECK + 0.19, z], 0.0065, 0.0008, { color: rgb('#24453a'), kind: STEEL }, 5);
    }
  });
  const truss = (from, to, foot, head, panel, thick) => {
    const count = Math.round((from - to) / panel);
    const step = (from - to) / count;
    for (let i = 0; i < count; i += 1) {
      const a = from - i * step;
      const b = a - step;
      const mid = (a + b) / 2;
      [-1, 1].forEach((k) => {
        const x = AXIS + k * BESIDE;
        // Bottom chord, uprights and diagonals
        model.box(x, foot, mid, thick * 2.6, thick * 2, step, steel);
        model.box(x, head - thick * 2, mid, thick * 2.6, thick * 2, step, steel);
        model.tube([x, foot, a], [x, head, a], thick, thick, steel, 4);
        model.tube([x, i % 2 ? foot : head, a], [x, i % 2 ? head : foot, b], thick * 0.9, thick * 0.9, steel, 4);
        // Brackets that carry the sidewalk out past the truss
        [a, mid].forEach((z) => {
          model.box(AXIS + k * 0.172, DECK - 0.012, z, 0.05, 0.012, 0.006, steel);
          model.tube([x, head - 0.028, z], [AXIS + k * 0.194, DECK - 0.01, z], 0.0024, 0.0024, steel, 4);
        });
      });
      // Floor beams above, and crossed bracing below
      [a, mid].forEach((z) => model.box(AXIS, DECK - 0.03, z, BESIDE * 2, 0.03, 0.007, steel));
      model.tube([AXIS - BESIDE, foot + thick, a], [AXIS + BESIDE, foot + thick, b], thick * 0.75, thick * 0.75, steel, 4);
      model.tube([AXIS + BESIDE, foot + thick, a], [AXIS - BESIDE, foot + thick, b], thick * 0.75, thick * 0.75, steel, 4);
      model.tube([AXIS - BESIDE, foot + thick, a], [AXIS + BESIDE, foot + thick, a], thick * 0.8, thick * 0.8, steel, 4);
    }
    for (let k = -2; k <= 2; k += 1) model.box(AXIS + k * 0.055, DECK - 0.012, (from + to) / 2, 0.008, 0.012, from - to, steel);
  };
  truss(2.35, -1.65, SEAT + 0.008, DECK - 0.004, 0.1, 0.0042);
  truss(-1.65, far, DECK - 0.066, DECK - 0.004, small ? 0.2 : 0.12, 0.003);

  // ---- Towers ----
  TOWERS.forEach((z) => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.275, -0.05);
    shape.lineTo(-0.21, 1.76);
    shape.quadraticCurveTo(-0.09, 1.775, 0, 1.865);
    shape.quadraticCurveTo(0.09, 1.775, 0.21, 1.76);
    shape.lineTo(0.275, -0.05);
    shape.closePath();
    shape.holes.push(
      pointed(new THREE.Path(), 0, 0.165, 0.1, 0.5, 0.78),
      pointed(new THREE.Path(), 0, 0.148, 0.88, 1.22, 1.43),
      pointed(new THREE.Path(), 0, 0.05, 1.52, 1.665, 1.765),
      pointed(new THREE.Path(), -0.112, 0.036, 1.52, 1.615, 1.695),
      pointed(new THREE.Path(), 0.112, 0.036, 1.52, 1.615, 1.695)
    );
    slab(shape, z, 0.07, tower);
    [-1, 1].forEach((k) => {
      const x = (y) => AXIS + k * (0.24 - 0.031 * y);
      post([x(-0.05), -0.05, z], [x(1.79), 1.79, z], [0.082, 0.17], [0.05, 0.098], tower);
      post([x(-0.05), -0.05, z], [x(1.79), 1.79, z], [0.044, 0.19], [0.026, 0.112], tower);
      [0.84, 1.47, 1.77].forEach((y) => model.box(x(y), y, z, 0.092 - y * 0.014, 0.018, 0.2 - y * 0.04, tower));
      // Finials: a stepped cap, a spire, and a mast with a red light
      model.box(x(1.8), 1.788, z, 0.056, 0.03, 0.1, tower);
      model.tube([x(1.8), 1.818, z], [x(1.8), 1.95, z], 0.027, 0.004, tower, 8);
      model.tube([x(1.8), 1.95, z], [x(1.8), 2.05, z], 0.003, 0.0012, tower, 5);
      model.ball(x(1.8), 2.052, z, 0.005, 0.005, 0.005, { glow: rgb('#ff4a35', 2.4) }, 6);
      // Its foot, in the river
      model.box(x(0), -0.12, z, 0.2, 0.15, 0.32, concrete);
    });
    // Ribs on the panels between the openings
    for (let i = -5; i <= 5; i += 1) model.box(AXIS + i * 0.026, 1.445, z, 0.005, 0.062, 0.082, tower);
    [1.435, 1.503].forEach((y) => model.box(AXIS, y, z, 0.4, 0.012, 0.09, tower));
  });

  // ---- Cables ----
  const cable = { color: rgb('#9cc9bb'), kind: PAINT };
  const [near, away] = TOWERS;
  const sag = (z) => {
    if (z < away) return 1.79 - (away - z) * 0.31;
    if (z < near) {
      const t = (z - (near + away) / 2) / ((near - away) / 2);
      return 1.02 + 0.77 * t * t;
    }
    // Down past the deck to a saddle, then straight to the ground
    const saddle = -1.62;
    if (z < saddle) {
      const t = (z - near) / (saddle - near);
      return 1.79 - 0.79 * t - 0.1 * Math.sin(t * Math.PI);
    }
    return 1.0 - ((z - saddle) / 0.62) * 0.95;
  };
  [-1, 1].forEach((k) => {
    const x = AXIS + k * CABLE;
    const line = [];
    for (let z = -1.0; z > far; z -= z > -1.62 ? 0.31 : 0.09) line.push([x, sag(z), z]);
    line.forEach((at, i) => {
      if (i) model.tube(line[i - 1], at, 0.0088, 0.0088, cable, 7);
      if (i > 2 && at[2] > away - 1.9 && at[1] > DECK + 0.05) {
        model.tube([x, DECK, at[2]], at, 0.0014, 0.0014, cable, 3);
        model.tube([x, at[1] - 0.012, at[2]], [x, at[1] + 0.006, at[2]], 0.0115, 0.0115, cable, 6);
      }
    });
    model.box(x, ground(x, -0.98) - 0.05, -0.98, 0.07, 0.11, 0.12, concrete);
  });
}
