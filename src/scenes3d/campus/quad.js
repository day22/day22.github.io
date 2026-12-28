import * as THREE from 'three';
import { TRAIL_Y } from '../../scenes/arboretum/walker';
import { seeded } from '../../scenes/shared/random';
import { createModel, rgb } from '../shared/model';
import { growFir, growTree, leafCrown } from '../shared/trees';

// The Quad at the University of Washington with its cherry trees in bloom:
// brick Gothic halls down both sides, and Suzzallo Library at the far end.
// Crows on this campus learned to scold people by their masks.

const [BARK, LAWN, HALL, SLATE, STONE, IRON] = [1, 2, 3, 7, 8, 9];
const BLOSSOM = ['#f9cbd8', '#fde1e8', '#f4b3c8', '#fff1f3', '#f7c0d0'];

const ground = (x, z) => TRAIL_Y + 0.008 * Math.sin(x * 2.1 + z * 1.4) * Math.min(1, Math.max(0, Math.abs(z) - 0.14) * 3);
// Brick walks: one across for the walker, one up the middle to the library,
// and two that cut the corners. The shader in sky.js paints the same ones.
const offPath = (x, z) =>
  Math.min(
    Math.abs(z) - 0.085,
    z < 0 ? Math.abs(x) - 0.075 : 9,
    z < 0 ? Math.abs(Math.abs(x) + z * 0.75 - 0.05) - 0.045 : 9
  );

export function buildQuad(small) {
  const random = seeded(1895);
  const model = createModel();
  const leaves = [];
  const perches = [];
  const share = small ? 0.42 : 1;
  const leaf = small ? 1.45 : 1;
  const bark = { color: rgb('#46332e'), kind: BARK };
  const brick = { color: rgb('#a55440'), kind: HALL };
  const cream = { color: rgb('#e2cfae'), kind: STONE };
  const slate = { color: rgb('#5a6468'), kind: SLATE };
  const iron = { color: rgb('#1c2224'), kind: IRON };

  model.ground(ground, { color: rgb('#5b7d3c'), kind: LAWN }, { reach: 12 });

  // ---- The halls ----
  const base = TRAIL_Y - 0.01;
  const spin = new THREE.Matrix4();
  const step = new THREE.Matrix4();
  // A steep-roofed wing. It runs `long` along z, or along x if turned.
  const wing = (x, z, wide, wall, roof, long, turned, walls = brick) => {
    const shape = new THREE.Shape();
    shape.moveTo(-wide / 2, 0);
    shape.lineTo(wide / 2, 0);
    shape.lineTo(wide / 2, wall);
    shape.lineTo(0, wall + roof);
    shape.lineTo(-wide / 2, wall);
    const body = new THREE.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false });
    body.translate(0, 0, -long / 2);
    spin.makeRotationY(turned ? Math.PI / 2 : 0).setPosition(x, base, z);
    model.add(body, spin, walls);
    const slope = Math.hypot(wide / 2, roof);
    [-1, 1].forEach((k) => {
      const slab = new THREE.BoxGeometry(slope + 0.012, 0.009, long - 0.02);
      step.makeRotationZ(-k * Math.atan2(roof, wide / 2)).setPosition(k * wide * 0.25, wall + roof / 2 + 0.004, 0);
      model.add(slab, step.clone().premultiply(spin), slate);
      // Pale stone along the edge of each gable
      [-1, 1].forEach((end) => {
        const trim = new THREE.BoxGeometry(slope + 0.02, 0.016, 0.016);
        step.makeRotationZ(-k * Math.atan2(roof, wide / 2)).setPosition(k * wide * 0.25, wall + roof / 2 + 0.008, end * (long / 2 - 0.004));
        model.add(trim, step.clone().premultiply(spin), cream);
      });
    });
  };
  const finial = (x, y, z, tall = 0.05) => {
    model.box(x, y, z, 0.016, tall * 0.4, 0.016, cream);
    model.tube([x, y + tall * 0.4, z], [x, y + tall, z], 0.011, 0.0008, cream, 4);
  };
  const hall = (side, z0, z1, away = 1.17) => {
    const face = side * away;
    const x = face + side * 0.25;
    const long = z0 - z1;
    const mid = (z0 + z1) / 2;
    wing(x, mid, 0.5, 0.36, 0.2, long);
    // Bays step forward, each under its own gable
    const bays = [z0 - 0.15, mid, z1 + 0.15];
    bays.forEach((z, i) => {
      const big = i === 1;
      const wide = big ? 0.24 : 0.2;
      const wall = big ? 0.42 : 0.37;
      wing(face + side * 0.07, z, wide, wall, 0.15, 0.24, true);
      finial(face - side * 0.045, base + wall + 0.145, z);
      [-1, 1].forEach((k) => {
        model.box(face - side * 0.052, base, z + k * wide * 0.5, 0.022, wall + 0.02, 0.022, cream);
        finial(face - side * 0.052, base + wall + 0.02, z + k * wide * 0.5, 0.045);
      });
      if (big) {
        // The door, under a pointed stone arch
        model.box(face - side * 0.054, base, z, 0.012, 0.105, 0.085, cream);
        model.tube([face - side * 0.054, base + 0.1, z], [face - side * 0.054, base + 0.145, z], 0.05, 0.001, cream, 4);
        model.box(face - side * 0.062, base, z, 0.004, 0.09, 0.05, { color: rgb('#3b2419') });
      }
      perches.push({ x: face - side * 0.045, y: base + wall + 0.2, z: -z });
    });
    [z0 - 0.42, z1 + 0.4].forEach((z) => {
      model.box(x, base + 0.42, z, 0.06, 0.24, 0.045, { color: rgb('#8f4a3a'), kind: STONE });
      model.box(x, base + 0.66, z, 0.07, 0.012, 0.055, cream);
    });
  };
  hall(-1, -0.45, -1.55);
  hall(-1, -1.75, -2.75);
  hall(1, -0.55, -1.65);
  hall(1, -1.85, -2.75);
  // These two only come into view as you swing around.
  hall(-1, 1.35, 0.1, 2.5);
  hall(1, 1.35, 0.1, 2.5);

  // ---- Suzzallo Library: a stone cathedral of books ----
  {
    const z = -3.05;
    const stone = { color: rgb('#e3c69a'), kind: STONE };
    const glass = { color: rgb('#22323e'), glow: rgb('#ffb765', 0.035), kind: 10 };
    const wide = 1.56;
    const tall = 0.62;
    model.box(0, base, z - 0.2, wide, tall, 0.4, stone);
    model.box(0, base + tall, z + 0.005, wide + 0.02, 0.022, 0.03, cream);
    [-1, 1].forEach((k) => {
      const slab = new THREE.BoxGeometry(wide, 0.012, 0.3);
      model.add(slab, new THREE.Matrix4().makeRotationX(k * 0.86).setPosition(0, base + tall + 0.1, z - 0.2 + k * 0.1), slate);
    });
    const bays = 7;
    const bay = wide / bays;
    // One pointed window, as glass with stone tracery over it
    const lancet = (x, y, w, h, at) => {
      const arch = new THREE.Shape();
      arch.moveTo(-w / 2, 0);
      arch.lineTo(w / 2, 0);
      arch.lineTo(w / 2, h * 0.68);
      arch.quadraticCurveTo(w / 2, h * 0.88, 0, h);
      arch.quadraticCurveTo(-w / 2, h * 0.88, -w / 2, h * 0.68);
      const pane = new THREE.ExtrudeGeometry(arch, { depth: 0.006, bevelEnabled: false, curveSegments: 6 });
      model.add(pane, new THREE.Matrix4().makeTranslation(x, y, at), glass);
      [-0.17, 0.17].forEach((o) => model.box(x + o * w, y, at + 0.008, 0.004, h * 0.82, 0.005, cream));
      [0.3, 0.6].forEach((k) => model.box(x, y + h * k, at + 0.008, w, 0.004, 0.005, cream));
      [-1, 1].forEach((k) => {
        model.tube([x + (k * w) / 2, y + h * 0.66, at + 0.008], [x + k * w * 0.36, y + h * 0.88, at + 0.008], 0.005, 0.005, cream, 4);
        model.tube([x + k * w * 0.36, y + h * 0.88, at + 0.008], [x, y + h * 1.01, at + 0.008], 0.005, 0.005, cream, 4);
        model.box(x + (k * w) / 2, y, at + 0.008, 0.007, h * 0.68, 0.008, cream);
      });
    };
    for (let i = 0; i < bays; i += 1) {
      const x = (i - (bays - 1) / 2) * bay;
      lancet(x, base + 0.2, bay * 0.6, 0.37, z);
      if (i > 1 && i < 5) {
        // Three doorways
        lancet(x, base, bay * 0.5, 0.16, z + 0.001);
        model.box(x, base, z + 0.012, bay * 0.24, 0.1, 0.004, { color: rgb('#4a2c1c') });
      }
    }
    // Buttresses between the windows, each ending in a pinnacle
    for (let i = 0; i <= bays; i += 1) {
      const x = (i - bays / 2) * bay;
      model.box(x, base, z + 0.03, 0.036, tall * 0.62, 0.075, stone);
      model.box(x, base + tall * 0.62, z + 0.018, 0.03, tall * 0.42, 0.046, stone);
      model.box(x, base + tall * 1.04, z + 0.018, 0.024, 0.05, 0.03, cream);
      model.tube([x, base + tall * 1.04 + 0.05, z + 0.018], [x, base + tall * 1.04 + 0.14, z + 0.018], 0.017, 0.0008, cream, 4);
    }
    for (let i = 0; i < 4; i += 1) model.box(0, base + i * 0.007 - 0.004, z + 0.1 + (3 - i) * 0.02, bay * 3.4, 0.01, 0.12, stone);
  }

  // ---- Cherry trees: short trunks, wide old limbs, clouds of bloom ----
  const cherry = ([x, z], tall, count, roost, lean = [0, 0, 0]) => {
    const at = [x, ground(x, z), z];
    const { perches: spots, tips } = growTree(model, { at, tall, thick: 0.042, levels: 4, spread: 1.0, lean, look: bark, random, sides: 9 });
    leafCrown(leaves, { centres: tips, reach: tall * 0.135, count: Math.round(count * share), size: 0.0128 * leaf * (tall / 0.62), tints: BLOSSOM.map((c) => rgb(c)), random, flat: 0.72 });
    if (!roost) return;
    spots
      .filter(({ level, at: [, y] }) => level >= 2 && y < at[1] + tall * 0.95)
      .forEach(({ at: [px, py, pz] }) => perches.push({ x: px, y: py, z: -pz }));
    // And the crown itself, just outside the flowers
    tips.forEach(([px, py, pz], i) => {
      if (i % 2) return;
      const out = [px - x, py - at[1] - tall * 0.55, pz - z];
      const d = Math.hypot(...out) || 1;
      const k = (tall * 0.15) / d;
      perches.push({ x: px + out[0] * k, y: py + out[1] * k, z: -(pz + out[2] * k) });
    });
  };
  const wide = small ? 0.8 : 1;
  cherry([-0.7 * wide, -0.2], 0.66, 19000, true, [0.1, 0, 0]);
  cherry([0.72 * wide, -0.23], 0.64, 19000, true, [-0.1, 0, 0]);
  cherry([-0.46, -0.98], 0.5, 9000, true);
  cherry([0.48, -1.02], 0.5, 9000, true);
  cherry([-0.5, -1.72], 0.48, 6000, false);
  cherry([0.52, -1.76], 0.48, 6000, false);
  cherry([-1.3, 0.55], 0.54, 7000, false);
  cherry([1.32, 0.6], 0.54, 7000, false);

  // Old evergreens behind the roofs
  const firs = ['#2b4a3c', '#345a47', '#23402f'].map((c) => rgb(c));
  [[-2.1, -1.0], [-2.2, -2.2], [-1.25, -3.6], [-0.95, -3.9], [1.2, -3.6], [2.15, -1.3], [2.1, -2.5], [1.6, -3.8]].forEach(([x, z]) =>
    growFir(model, leaves, { at: [x, base, z], tall: 0.95 + random() * 0.35, wide: 0.19, count: small ? 420 : 1100, look: bark, tints: firs, random }));

  // Lamp posts and benches along the walk
  [-0.36, 0.36].forEach((x) => {
    const y = ground(x, -0.13);
    model.tube([x, y, -0.13], [x, y + 0.2, -0.13], 0.0042, 0.003, iron, 7);
    model.ball(x, y + 0.005, -0.13, 0.009, 0.012, 0.009, iron, 8);
    model.ball(x, y + 0.216, -0.13, 0.0125, 0.016, 0.0125, { color: rgb('#fff3da'), glow: rgb('#fff0cf', 0.5) }, 10);
    model.tube([x, y + 0.23, -0.13], [x, y + 0.245, -0.13], 0.011, 0.001, iron, 7);
    perches.push({ x, y: y + 0.262, z: 0.13 });
  });
  [-0.2, 0.2].forEach((x) => {
    const y = ground(x, -0.15);
    const wood = { color: rgb('#8a5a36'), kind: BARK };
    [0.038, 0.052, 0.066].forEach((h) => model.box(x, y + h, -0.172, 0.13, 0.009, 0.004, wood));
    [-0.158, -0.146, -0.134].forEach((z) => model.box(x, y + 0.03, z, 0.13, 0.004, 0.009, wood));
    [-0.055, 0.055].forEach((o) => {
      model.box(x + o, y, -0.15, 0.005, 0.032, 0.04, iron);
      model.box(x + o, y + 0.03, -0.174, 0.005, 0.048, 0.004, iron);
    });
  });

  // Grass, except on the walks
  const blades = small ? 12000 : 46000;
  for (let i = 0; i < blades; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.1 + random() ** 0.7 * 1.9;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (offPath(x, z) < 0.006 + random() * 0.01 || (Math.abs(x) > 1.08 && z < -0.4)) continue;
    leaves.push({
      at: [x, ground(x, z) + 0.004, z], out: [0, 1, 0], long: 2.2 + random() * 1.6,
      size: 0.0042 * leaf, tint: rgb(random() < 0.2 ? '#8a9c50' : '#587d3c', 0.6 + random() * 0.5),
    });
  }
  // Petals on the ground, thickest under the trees
  const petals = small ? 4200 : 15000;
  const pink = BLOSSOM.map((c) => rgb(c, 0.9));
  for (let i = 0; i < petals; i += 1) {
    const near = random() < 0.7;
    const cx = near ? (random() < 0.5 ? -0.7 : 0.72) * wide : 0;
    const cz = near ? -0.2 : -0.3;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * (near ? 0.55 : 1.7);
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    leaves.push({ at: [x, ground(x, z) + 0.003, z], out: [0, 1, 0], size: 0.0058 * leaf, tint: pink[Math.floor(random() * pink.length)] });
  }
  // Shrubs at the feet of the halls
  const green = ['#3f6b35', '#4e7d3d'].map((c) => rgb(c));
  [-1, 1].forEach((side) => {
    for (let i = 0; i < (small ? 1500 : 4200); i += 1) {
      const z = -0.5 - random() * 2.2;
      const lump = 0.5 + 0.5 * Math.sin(z * 31 + side);
      const h = random() * (0.02 + 0.045 * lump);
      leaves.push({ at: [side * (1.13 - random() * 0.055), base + 0.01 + h, z], out: [-side * 0.8, 0.5, 0], size: 0.011 * leaf, tint: green[i % 2] });
    }
  });
  return { model, leaves, perches };
}

// Petals on their way down, moved entirely by the shader.
export function fallingPetals(count, { paint, keep }) {
  const random = seeded(12);
  const seeds = new Float32Array(count * 4).map(() => random());
  const tints = new Float32Array(count * 3);
  const all = BLOSSOM.map((c) => rgb(c));
  for (let i = 0; i < count; i += 1) tints.set(all[Math.floor(random() * all.length)], i * 3);
  const geometry = keep(new THREE.InstancedBufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 0.36, 0, 0.06, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -0.36, 0, 0.06], 3));
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
  geometry.instanceCount = count;
  const mesh = new THREE.Mesh(
    geometry,
    paint({
      side: THREE.DoubleSide,
      vertex: `in vec3 position; in vec4 aSeed; in vec3 aTint; out vec3 vColor;
        void main() {
          float t = fract(aSeed.x + uTime * (0.04 + aSeed.y * 0.03));
          float swing = sin(uTime * 1.7 + aSeed.z * 30.0);
          vec3 at = vec3((aSeed.y - 0.5) * 2.4, 0.55 - t * 0.69, (aSeed.z - 0.5) * 1.8);
          at.x += swing * 0.035 - t * 0.2;
          at.z += cos(uTime * 1.3 + aSeed.w * 20.0) * 0.03;
          float a = uTime * (1.0 + aSeed.w * 2.0) + aSeed.x * 20.0;
          vec3 side = normalize(vec3(cos(a), swing * 0.5, sin(a)));
          vec3 up = normalize(cross(side, vec3(sin(a * 0.7), 0.8, cos(a))));
          vec3 p = at + (side * position.x + up * position.y + cross(side, up) * position.z) * 0.0092 * smoothstep(0.12, 0.55, distance(at, cameraPosition));
          vec3 n = cross(side, up);
          vec3 view = normalize(p - cameraPosition);
          float through = abs(dot(n, SUN)) * (0.4 + pow(max(dot(view, SUN), 0.0), 3.0));
          vColor = haze(aTint * (skyLight(vec3(0.0, 1.0, 0.0)) + SUNLIGHT * sunAt(p, 0.004) * through), p);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragment: 'in vec3 vColor; void main() { outColor = vec4(vColor, 1.0); }',
    })
  );
  mesh.frustumCulled = false;
  return { mesh, caster: new THREE.Object3D() };
}
