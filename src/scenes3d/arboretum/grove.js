import * as THREE from 'three';
import { TRAIL_Y } from '../../scenes/arboretum/walker';
import { seeded } from '../../scenes/shared/random';
import { createModel, rgb } from '../shared/model';
import { growFir, growTree, leafCrown } from '../shared/trees';

// An October glade in the Washington Park Arboretum: maples in full color, a
// trail between them, and the old brick aqueduct in the mist.

const [BARK, GRASS, STONE] = [1, 2, 3];

const ground = (x, z) => {
  const off = Math.max(0, Math.abs(z) - 0.12);
  return TRAIL_Y + Math.min(0.09, off * off * 0.09) + Math.sin(x * 2.6 + z * 1.7) * 0.012 * Math.min(1, off * 3);
};

const ORANGE = ['#e2661c', '#d94f14', '#ee8a2a', '#c23d12'];
const GOLD = ['#eab32a', '#f0c443', '#dc951c', '#e8a01f'];
const RED = ['#c22a1e', '#a81f22', '#d8492a', '#8f1d24'];

export function buildGrove(small) {
  const random = seeded(77);
  const model = createModel();
  const leaves = [];
  const perches = [];
  const bark = { color: rgb('#4a3428'), kind: BARK };
  const share = small ? 0.42 : 1;
  const leaf = small ? 1.45 : 1;

  model.ground(ground, { color: rgb('#55752f'), kind: GRASS }, { reach: 12 });

  const maple = ([x, z], tall, colors, count, roost) => {
    const at = [x, ground(x, z), z];
    const { perches: spots, tips } = growTree(model, { at, tall, thick: 0.03, levels: 4, spread: 0.78, look: bark, random, sides: 9 });
    leafCrown(leaves, { centres: tips, reach: tall * 0.13, count: Math.round(count * share), size: 0.0165 * leaf * (tall / 0.7), tints: colors.map((c) => rgb(c)), random });
    // Crows like the lower outside limbs, where they can see.
    if (roost) {
      spots
        .filter(({ level, at: [, y] }) => level >= 2 && y < at[1] + tall * 0.95)
        .forEach(({ at: [px, py, pz] }) => perches.push({ x: px, y: py, z: -pz }));
      // And the crown itself, just outside the leaves.
      tips.forEach(([px, py, pz], i) => {
        if (i % 2) return;
        const out = [px - x, py - at[1] - tall * 0.7, pz - z];
        const d = Math.hypot(...out) || 1;
        const k = (tall * 0.155) / d;
        perches.push({ x: px + out[0] * k, y: py + out[1] * k, z: -(pz + out[2] * k) });
      });
    }
  };
  const wide = small ? 0.8 : 1;
  maple([-0.68 * wide, -0.2], 0.72, ORANGE, 15000, true);
  maple([0.7 * wide, -0.24], 0.7, GOLD, 15000, true);
  maple([-0.3, -0.98], 0.52, RED, 7000, true);
  maple([0.36, -1.02], 0.5, ORANGE, 6500, true);
  maple([-1.32, -0.7], 0.62, GOLD, 6000, false);
  maple([1.36, -0.72], 0.6, RED, 6000, false);
  maple([-1.25, 0.72], 0.56, RED, 5000, false);
  maple([1.3, 0.78], 0.58, ORANGE, 5000, false);

  const firs = ['#24423a', '#2d5044', '#1d382f'].map((c) => rgb(c));
  const back = small ? 12 : 26;
  for (let i = 0; i < back; i += 1) {
    const a = (i / back) * Math.PI * 2 + random() * 0.15;
    const r = (small ? 3.9 : 2.7) + random() * 1.4;
    const [x, z] = [Math.sin(a) * r, -Math.cos(a) * r];
    growFir(model, leaves, { at: [x, ground(x, z), z], tall: 0.75 + random() * 0.5, wide: 0.17, count: small ? 380 : 800, look: bark, tints: firs, random });
  }

  // The Arboretum Aqueduct: brick arches under a parapet
  const brick = { color: rgb('#b0705a'), kind: STONE };
  const trim = { color: rgb('#d9b79a'), kind: STONE };
  const z = -1.75;
  const span = 0.36;
  const base = ground(0, z) - 0.03;
  const spring = base + 0.17;
  const arch = new THREE.Shape();
  arch.moveTo(-span / 2, 0);
  arch.lineTo(-span / 2, 0.36);
  arch.lineTo(span / 2, 0.36);
  arch.lineTo(span / 2, 0);
  arch.lineTo(span * 0.39, 0);
  arch.lineTo(span * 0.39, 0.17);
  arch.absarc(0, 0.17, span * 0.39, 0, Math.PI, false);
  arch.lineTo(-span * 0.39, 0);
  const solid = new THREE.ExtrudeGeometry(arch, { depth: 0.13, bevelEnabled: false, curveSegments: small ? 12 : 22 });
  for (let i = -5; i <= 5; i += 1) {
    model.add(solid, new THREE.Matrix4().makeTranslation(i * span, base, z - 0.065), brick);
    // A pale ring of brick around each arch
    for (let k = 0; k < 14; k += 1) {
      const rim = (n) => [i * span + Math.cos((n / 14) * Math.PI) * span * 0.4, spring + Math.sin((n / 14) * Math.PI) * span * 0.4, z + 0.064];
      model.tube(rim(k), rim(k + 1), 0.0095, 0.0095, trim, 4);
    }
  }
  model.box(0, base + 0.36, z, span * 11, 0.018, 0.16, trim);
  for (let i = -46; i <= 46; i += 1) [-1, 1].forEach((k) => model.box(i * 0.0425, base + 0.378, z + k * 0.066, 0.016, 0.045, 0.014, trim));
  [-1, 1].forEach((k) => model.box(0, base + 0.423, z + k * 0.066, span * 11, 0.012, 0.024, trim));

  // A few crows keep watch from the parapet.
  for (let i = -34; i <= 34; i += 1) if (random() < 0.45) perches.push({ x: i * 0.0425, y: base + 0.436, z: -(z + 0.066) });

  // Grass, except on the trail
  const blades = small ? 12000 : 46000;
  for (let i = 0; i < blades; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 0.1 + random() ** 0.7 * 1.9;
    const x = Math.cos(a) * r;
    const pz = Math.sin(a) * r;
    if (Math.abs(pz - 0.012 * Math.sin(x * 6) - 0.02 * Math.sin(x * 2.3 + 1)) < 0.088 + random() * 0.015) continue;
    leaves.push({
      at: [x, ground(x, pz) + 0.005, pz], out: [0, 1, 0], long: 2.6 + random() * 2.2,
      size: 0.0048 * leaf, tint: rgb(random() < 0.15 ? '#93884a' : '#567a36', 0.6 + random() * 0.5),
    });
  }
  // Fallen leaves, thickest under the trees
  const fallen = small ? 2600 : 8000;
  const all = [...ORANGE, ...GOLD, ...RED].map((c) => rgb(c, 0.85));
  for (let i = 0; i < fallen; i += 1) {
    const near = random() < 0.6;
    const cx = near ? (random() < 0.5 ? -0.68 : 0.7) * wide : 0;
    const cz = near ? -0.2 : 0;
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * (near ? 0.55 : 1.7);
    const x = cx + Math.cos(a) * r;
    const pz = cz + Math.sin(a) * r;
    leaves.push({ at: [x, ground(x, pz) + 0.0035, pz], out: [0, 1, 0], size: 0.0105 * leaf, tint: all[Math.floor(random() * all.length)] });
  }
  // Ferns at the feet of the trees
  const fern = ['#3f6b2c', '#527d33'].map((c) => rgb(c));
  [[-0.68 * wide, -0.2], [0.7 * wide, -0.24], [-0.46, 0.4], [0.55, 0.44], [-0.95, 0.3], [0.98, 0.2], [0.1, -0.6]].forEach(([fx, fz]) => {
    for (let k = 0; k < 4; k += 1) {
      const [x, pz] = [fx + (random() - 0.5) * 0.24, fz + (random() - 0.5) * 0.16];
      if (Math.abs(pz) < 0.13) continue;
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * Math.PI * 2 + random() * 0.3;
        for (let s = 1; s <= 7; s += 1) {
          const reach = (s / 7) * 0.062;
          leaves.push({
            at: [x + Math.cos(a) * reach, ground(x, pz) + 0.006 + Math.sin((s / 7) * 2.4) * 0.034, pz + Math.sin(a) * reach],
            out: [Math.cos(a), 0.5 - s * 0.13, Math.sin(a)], long: 1.7, size: 0.0115 * (1.1 - s * 0.09), tint: fern[(i + k) % 2],
          });
        }
      }
    }
  });
  return { model, leaves, perches };
}

// Leaves on their way down, moved entirely by the shader.
export function fallingLeaves(count, { paint, keep }) {
  const random = seeded(12);
  const seeds = new Float32Array(count * 4).map(() => random());
  const tints = new Float32Array(count * 3);
  const all = [...ORANGE, ...GOLD, ...RED].map((c) => rgb(c));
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
          float t = fract(aSeed.x + uTime * (0.045 + aSeed.y * 0.03));
          float swing = sin(uTime * 1.7 + aSeed.z * 30.0);
          vec3 at = vec3((aSeed.y - 0.5) * 2.3, 0.62 - t * 0.76, (aSeed.z - 0.5) * 1.7);
          at.x += swing * 0.035 - t * 0.12;
          at.z += cos(uTime * 1.3 + aSeed.w * 20.0) * 0.03;
          float a = uTime * (1.0 + aSeed.w * 2.0) + aSeed.x * 20.0;
          vec3 side = normalize(vec3(cos(a), swing * 0.5, sin(a)));
          vec3 up = normalize(cross(side, vec3(sin(a * 0.7), 0.8, cos(a))));
          vec3 p = at + (side * position.x + up * position.y + cross(side, up) * position.z) * 0.0165;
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
