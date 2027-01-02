import * as THREE from 'three';
import { rgb } from '../shared/model';
import { AXIS } from './sky';

// The St. Johns Bridge: concrete piers with pointed arches on the park side, a
// green steel deck on trusses, and two Gothic towers carrying the cables.

const [CONCRETE, STEEL, PAINT] = [1, 2, 6];
export const PIERS = [4.3, 3.4, 2.6, 1.8, 1.12, 0.45];
export const TOWERS = [-2.9, -8.5];
const ANCHOR = 0.45; // the last pier on land, which holds the ends of the cables
export const DECK = 0.95;
export const ROAD = 0.0185; // the road surface, above DECK
const NEAR = 4.6;
const FAR = -11.4;
const TOP = 2.9; // of the towers: 400 feet over the water, at 134 feet to a unit

// The deck climbs toward the river, to let ships under the middle of the span.
const lift = (z) => {
  const t = Math.min(1, Math.max(0, (NEAR - z) / (NEAR + 5.7)));
  const crest = Math.max(0, 1 - Math.abs(z + 5.7) / 2.8);
  return 0.36 * t - 0.02 * crest * crest;
};
export const deckAt = (z) => DECK + lift(z);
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

  // Everything is drawn level, then moved up with the deck. Piers stretch to meet it.
  const withDeck = (v) => {
    v.y += lift(v.z) * Math.min(1, Math.max(0, v.y / SEAT));
  };
  // Towers and cables also stretch above the deck, to their real height.
  const raised = (y, z) => {
    const deck = deckAt(z);
    return y < DECK ? y + lift(z) * Math.max(0, y / DECK) : deck + ((y - DECK) * (TOP - deck)) / (1.87 - DECK);
  };
  const withTowers = (v) => {
    v.y = raised(v.y, v.z);
  };
  // A long strip along the bridge, in pieces so it can follow the climb
  const strip = (x, y, w, h, look) => {
    for (let z = NEAR; z > FAR; z -= 0.4) model.box(x, y, z - 0.2, w, h, 0.401, look);
  };

  // ---- Piers ----
  model.bend = withDeck;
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

  // The anchor pier is a pair of great blocks
  [-1, 1].forEach((k) => {
    const foot = ground(AXIS, ANCHOR) - 0.05;
    post([AXIS + k * 0.215, foot, ANCHOR], [AXIS + k * 0.2, SEAT, ANCHOR], [0.17, 0.34], [0.13, 0.25], concrete);
    model.box(AXIS + k * 0.2, SEAT - 0.02, ANCHOR, 0.15, 0.03, 0.28, concrete);
    model.box(AXIS + k * 0.217, foot, ANCHOR, 0.2, 0.1, 0.38, concrete);
  });

  // ---- Deck ----
  const far = FAR;
  strip(AXIS, DECK, 0.385, 0.016, { color: rgb('#5d6a64'), kind: STEEL });
  strip(AXIS, DECK + 0.016, 0.3, 0.0025, { color: rgb('#3d4042') });
  [-1, 1].forEach((k) => {
    strip(AXIS + k * 0.171, DECK + 0.016, 0.042, 0.006, { color: rgb('#a9a89f') });
    strip(AXIS + k * 0.0022, DECK + 0.0185, 0.0018, 0.0004, { color: rgb('#d9a92c') });
    for (let z = NEAR - 0.1; z > FAR; z -= small ? 0.6 : 0.3) model.box(AXIS + k * 0.074, DECK + 0.0185, z, 0.0026, 0.0004, 0.075, { color: rgb('#dcdcd4') });
  });
  [-1, 1].forEach((k) => {
    const x = AXIS + k * 0.196;
    strip(x, DECK - 0.012, 0.01, 0.03, steel);
    strip(x, DECK + 0.0405, 0.0045, 0.0035, steel);
    const step = small ? 0.05 : 0.026;
    for (let z = 4.5; z > -6; z -= step) model.box(x, DECK + 0.018, z, 0.0018, 0.024, 0.0018, steel);
    for (let z = 4.35; z > -9; z -= 0.8) {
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
  };
  for (let k = -2; k <= 2; k += 1) strip(AXIS + k * 0.055, DECK - 0.012, 0.008, 0.012, steel);
  truss(NEAR, ANCHOR, SEAT + 0.008, DECK - 0.004, 0.1, 0.0042);
  truss(ANCHOR, far, DECK - 0.066, DECK - 0.004, small ? 0.2 : 0.12, 0.003);

  // ---- Towers ----
  model.bend = withTowers;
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
  model.bend = null;
  const cable = { color: rgb('#9cc9bb'), kind: PAINT };
  const [near, away] = TOWERS;
  const sag = (z) => {
    if (z < away) return 1.79 - (away - z) * 0.31;
    if (z < near) {
      const t = (z - (near + away) / 2) / ((near - away) / 2);
      return 1.02 + 0.77 * t * t;
    }
    // Down past the deck to the top of a pier, which holds the end
    const t = (z - near) / (ANCHOR - near);
    const [high, low] = [raised(1.79, near), SEAT + lift(ANCHOR) + 0.01];
    return high + (low - high) * t - 0.16 * Math.sin(t * Math.PI);
  };
  [-1, 1].forEach((k) => {
    const x = AXIS + k * CABLE;
    const line = [];
    for (let z = ANCHOR; z > far; z -= 0.095) line.push([x, z > near ? sag(z) : raised(sag(z), z), z]);
    line.forEach((at, i) => {
      if (i) model.tube(line[i - 1], at, 0.007, 0.007, cable, 7);
      if (at[2] > away - 1.9 && at[1] > deckAt(at[2]) + 0.05) {
        model.tube([x, deckAt(at[2]), at[2]], at, 0.0014, 0.0014, cable, 3);
        model.tube([x, at[1] - 0.012, at[2]], [x, at[1] + 0.006, at[2]], 0.0092, 0.0092, cable, 6);
      }
    });
    model.box(x, SEAT + lift(ANCHOR) - 0.02, ANCHOR, 0.05, 0.05, 0.12, concrete);
  });
}
