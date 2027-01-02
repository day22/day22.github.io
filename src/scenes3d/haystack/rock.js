import * as THREE from 'three';
import { seeded } from '../../scenes/shared/random';

// Haystack Rock and the Needles, modelled from their outlines: each height has
// a left and right edge seen from the beach, and a depth. Gullies and ledges are
// carved in, and the finest grain is left to the shader.

// [height, left edge, right edge]
const HAYSTACK = [
  [-0.05, -0.36, 0.37], [0, -0.335, 0.345], [0.04, -0.318, 0.3], [0.09, -0.3, 0.275], [0.15, -0.283, 0.262],
  [0.21, -0.268, 0.245], [0.27, -0.25, 0.225], [0.32, -0.228, 0.2], [0.36, -0.198, 0.162], [0.4, -0.16, 0.108],
  [0.428, -0.128, 0.072], [0.444, -0.1, 0.044], [0.452, -0.074, 0.018], [0.456, -0.04, -0.016],
];
const NEEDLE_A = [
  [-0.05, -0.085, 0.08], [0, -0.072, 0.07], [0.04, -0.058, 0.044], [0.09, -0.046, 0.026], [0.14, -0.032, 0.012],
  [0.17, -0.018, 0.001], [0.182, -0.01, -0.007],
];
const NEEDLE_B = [
  [-0.05, -0.055, 0.052], [0, -0.042, 0.04], [0.04, -0.03, 0.026], [0.08, -0.018, 0.013], [0.105, -0.005, -0.002],
];

export const ROCKS = [
  { x: 0.14, z: 0, outline: HAYSTACK, deep: 0.8, seed: 3, fine: 1 },
  { x: -0.35, z: 0.1, outline: NEEDLE_A, deep: 0.85, seed: 8, fine: 0.42 },
  { x: -0.53, z: -0.09, outline: NEEDLE_B, deep: 0.9, seed: 15, fine: 0.3 },
];

const makeNoise = (seed) => {
  const random = seeded(seed * 97 + 11);
  const table = Float32Array.from({ length: 4096 }, random);
  const at = (x, y, z) => table[(x * 73 + y * 179 + z * 283) & 4095];
  const soft = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, k) => a + (b - a) * k;
  return (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, w] = [soft(x - i), soft(y - j), soft(z - k)];
    const edge = (b, c) => mix(at(i, j + b, k + c), at(i + 1, j + b, k + c), u);
    return mix(mix(edge(0, 0), edge(1, 0), v), mix(edge(0, 1), edge(1, 1), v), w);
  };
};

// Flat broken faces: space is split into cells, and each cell tilts its own way.
const makePlates = (seed) => {
  const random = seeded(seed * 53 + 7);
  const table = Float32Array.from({ length: 4096 }, random);
  const at = (i, j, k, n) => table[(i * 73 + j * 179 + k * 283 + n * 997) & 4095];
  return (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    let total = 0;
    let value = 0;
    for (let a = i - 1; a <= i + 1; a += 1) {
      for (let b = j - 1; b <= j + 1; b += 1) {
        for (let c = k - 1; c <= k + 1; c += 1) {
          const dx = x - a - at(a, b, c, 0);
          const dy = y - b - at(a, b, c, 1);
          const dz = z - c - at(a, b, c, 2);
          // The nearest cell wins, with a narrow blend so edges are worn, not torn.
          const w = Math.exp(-11 * (dx * dx + dy * dy + dz * dz));
          total += w;
          value += w * (at(a, b, c, 3) - 0.5 + dx * (at(a, b, c, 4) - 0.5) * 1.2 + dy * (at(a, b, c, 5) - 0.65) * 1.2 + dz * (at(a, b, c, 6) - 0.5) * 1.2);
        }
      }
    }
    return value / total;
  };
};

export function rockGeometry({ outline, deep, seed, fine }, small) {
  const noise = makeNoise(seed);
  const plates = makePlates(seed);
  // The Needles are small in the picture, so they need fewer points.
  const share = Math.max(0.5, Math.sqrt(fine));
  const around = Math.round((small ? 180 : 300) * share);
  const rows = Math.round((small ? 120 : 200) * share);
  const foot = outline[0][0];
  const top = outline[outline.length - 1][0];
  const edges = (y) => {
    let i = 0;
    while (i < outline.length - 2 && outline[i + 1][0] < y) i += 1;
    const [y0, l0, r0] = outline[i];
    const [y1, l1, r1] = outline[i + 1];
    const k = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    return [l0 + (l1 - l0) * k, r0 + (r1 - r0) * k];
  };
  const points = [];
  const hollow = [];
  for (let j = 0; j <= rows; j += 1) {
    // More rows near the rounded top
    const k = 1 - (1 - j / rows) ** 1.35;
    const y = foot + (top - foot) * k;
    const [l, r] = edges(y);
    const mid = (l + r) / 2;
    const half = (r - l) / 2;
    for (let i = 0; i <= around; i += 1) {
      const a = ((i % around) / around) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // Squarer than an ellipse, so it has shoulders and faces.
      const square = 1 / (Math.abs(c) ** 2.5 + Math.abs(s) ** 2.5) ** 0.4;
      const f = fine;
      // Work in real positions, so the carving does not pinch toward the top.
      const px = (mid + c * half * square) / f;
      const py = y / f;
      const pz = (s * half * deep * square) / f + seed * 3.37;
      const lean = noise(px * 4 + 9, py * 4, pz * 4) - 0.5;
      // Big broken slabs, smaller ones on top, then upright gullies and ledges
      const slabs = plates(px * 7.5, py * 4.6, pz * 7.5) * 0.052 + plates(px * 17 + 40, py * 11, pz * 17) * 0.02;
      const gully = 1 - Math.abs(noise(px * 10 + lean * 2, py * 2.6, pz * 10) * 2 - 1);
      const ledge = noise(px * 5 + 40, py * 30, pz * 5) - 0.5;
      const chip = noise(px * 46, py * 40, pz * 46) - 0.5;
      const cut = (slabs - gully ** 4 * 0.034 + ledge * 0.013 + chip * 0.009 + lean * 0.05 + 0.006) * f;
      const body = Math.min(1, half / (0.09 * f));
      const reach = half * square + cut * body;
      const x = mid + c * reach;
      const z = s * (half * deep * square + cut * body) - mid * 0.25;
      const crown = (noise(x * 22 + 7, 3, z * 22) - 0.5) * 0.022 * f * Math.min(1, Math.max(0, (y - top * 0.55) / (top * 0.3)));
      points.push(x, y + crown, z);
      hollow.push(Math.min(1, Math.max(0, 0.55 + (cut / f) * 13)));
    }
  }
  const index = [];
  const wide = around + 1;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < around; i += 1) {
      const p = j * wide + i;
      index.push(p, p + wide, p + 1, p + 1, p + wide, p + wide + 1);
    }
  }
  const cap = points.length / 3;
  let [sx, sy, sz] = [0, 0, 0];
  for (let i = 0; i < around; i += 1) {
    const p = (rows * wide + i) * 3;
    sx += points[p];
    sy += points[p + 1];
    sz += points[p + 2];
  }
  points.push(sx / around, sy / around + 0.002, sz / around);
  hollow.push(0.8);
  for (let i = 0; i < around; i += 1) index.push(rows * wide + i, cap, rows * wide + i + 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('aOpen', new THREE.Float32BufferAttribute(hollow, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  // Close the seam where the outline meets itself.
  const n = geometry.attributes.normal;
  for (let j = 0; j <= rows; j += 1) {
    const [p, q] = [j * wide, j * wide + around];
    const v = new THREE.Vector3(n.getX(p) + n.getX(q), n.getY(p) + n.getY(q), n.getZ(p) + n.getZ(q)).normalize();
    n.setXYZ(p, v.x, v.y, v.z);
    n.setXYZ(q, v.x, v.y, v.z);
  }
  return geometry;
}

export const rockShader = {
  vertex: `in vec3 position; in vec3 normal; in float aOpen; out vec3 vPos; out vec3 vNormal; out float vOpen;
    void main() { vOpen = aOpen; vec4 p = modelMatrix * vec4(position, 1.0); vPos = p.xyz; vNormal = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragment: `in vec3 vPos; in vec3 vNormal; in float vOpen;
    float grain(vec3 p) { return fbm3(p * vec3(46.0, 26.0, 46.0)) * 0.7 + fbm3(p * vec3(120.0, 90.0, 120.0)) * 0.3; }
    void main() {
      if (uClip > 0.5 && vPos.y < 0.0) discard;
      vec3 n = normalize(vNormal);
      float e = 0.0022;
      float g = grain(vPos);
      vec3 bump = vec3(grain(vPos + vec3(e, 0, 0)), grain(vPos + vec3(0, e, 0)), grain(vPos + vec3(0, 0, e))) - g;
      vec3 m = normalize(n - (bump - n * dot(bump, n)) * 3.4);

      vec3 stone = mix(vec3(0.115, 0.088, 0.085), vec3(0.30, 0.225, 0.19), smoothstep(0.3, 0.72, g));
      float seam = fbm3(vPos * vec3(7.0, 38.0, 7.0));
      stone *= mix(0.66, 1.24, smoothstep(0.35, 0.65, seam));
      // Deep cracks, running mostly up and down
      float crack = abs(fbm3(vPos * vec3(13.0, 4.5, 13.0) + 9.0) - 0.48);
      stone *= mix(0.62, 1.0, smoothstep(0.0, 0.06, crack));
      // Grass on the shoulders, pale where the seabirds roost
      float top = smoothstep(0.42, 0.72, n.y + (g - 0.5) * 0.6) * smoothstep(0.24, 0.36, vPos.y);
      stone = mix(stone, mix(vec3(0.085, 0.11, 0.045), vec3(0.17, 0.17, 0.07), g), top * 0.92);
      float roost = smoothstep(0.60, 0.74, fbm3(vPos * vec3(70.0, 9.0, 70.0) + 4.0)) * smoothstep(0.24, 0.42, vPos.y) * (1.0 - top);
      stone = mix(stone, vec3(0.50, 0.46, 0.43), roost * 0.38);
      float wet = smoothstep(0.05, 0.008, vPos.y + (g - 0.5) * 0.035);
      stone *= mix(1.0, 0.36, wet);

      vec3 view = normalize(cameraPosition - vPos);
      float turn = hash(gl_FragCoord.xy);
      float open = softSun(vPos + n * 0.008, 0.0045, 0.0022, turn);
      float ndl = max(dot(m, SUN), 0.0) * smoothstep(-0.05, 0.12, dot(n, SUN));
      float hollow = mix(0.6, 1.0, smoothstep(0.28, 0.62, g)) * mix(0.6, 1.0, smoothstep(0.0, 0.16, vPos.y)) * mix(0.3, 1.25, vOpen);
      // The bright sea throws some of the sunset back up at the foot.
      vec3 bounce = vec3(0.42, 0.135, 0.10) * (0.55 - 0.45 * m.y) * exp(-max(vPos.y, 0.0) * 5.5);
      vec3 c = stone * (SUNLIGHT * ndl * open + skyLight(m) * hollow * 1.25 + bounce * hollow);
      // Light skimming the edge, and a wet gleam at the foot
      float edge = pow(1.0 - clamp(dot(view, m), 0.0, 1.0), 3.2);
      c += SUNLIGHT * edge * open * pow(max(dot(-view, SUN), 0.0), 2.0) * 0.16;
      vec3 half_ = normalize(view + SUN);
      c += SUNLIGHT * wet * open * pow(max(dot(m, half_), 0.0), 60.0) * 0.5;
      if (wet > 0.01) c += sky(reflect(-view, m)) * wet * 0.06;
      outColor = vec4(haze(c, vPos), 1.0);
    }`,
};
