import * as THREE from 'three';

// Leaves, needles and grass: thousands of small cards that sway, cast shadows,
// and light up when the sun is behind them.

// Corners are [across, along, up]. Blades are two triangles. Leaves and petals
// are folded down the middle, so each half catches the light its own way.
const BLADE = [[0, -0.5, 0], [0.36, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0.5, 0], [-0.36, 0, 0]];
const folded = (low, high, tip) =>
  [1, -1].flatMap((k) => {
    const [a, b] = [[low[0] * k, low[1], low[2]], [high[0] * k, high[1], high[2]]];
    return [[0, -0.5, 0], a, b, [0, -0.5, 0], b, [0, tip, 0]];
  });
const LEAF = folded([0.3, -0.16, 0.1], [0.25, 0.16, 0.09], 0.52);
const PETAL = folded([0.34, -0.2, 0.12], [0.42, 0.2, 0.17], 0.36);

// list: { at: [x, y, z], out: [x, y, z], tint: [r, g, b], size, long }
// "out" is the way the crown faces there, so a tree shades like one round shape.
// Cards with long above 1 stretch along it, for needles and grass.
export function createLeaves(all, tools, petals = false) {
  const mesh = new THREE.Group();
  const caster = new THREE.Group();
  const add = (list, card) => {
    if (!list.length) return;
    const made = createCards(list, card, tools);
    mesh.add(made.mesh);
    caster.add(made.caster);
  };
  add(all.filter(({ long }) => !long), petals ? PETAL : LEAF);
  add(all.filter(({ long }) => long), BLADE);
  return { mesh, caster };
}

function createCards(list, card, { paint, keep, still = false }) {
  const n = list.length;
  const at = new Float32Array(n * 4);
  const out = new Float32Array(n * 4);
  const tint = new Float32Array(n * 3);
  list.forEach((leaf, i) => {
    at.set([...leaf.at, leaf.size], i * 4);
    out.set([...leaf.out, leaf.long || 0], i * 4);
    tint.set(leaf.tint, i * 3);
  });
  const geometry = keep(new THREE.InstancedBufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(card.flat(), 3));
  geometry.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  geometry.setAttribute('aOut', new THREE.InstancedBufferAttribute(out, 4));
  geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
  geometry.instanceCount = n;
  const shape = `in vec3 position; in vec4 aAt; in vec4 aOut; in vec3 aTint;
    vec3 card(out float seed) {
      seed = fract(sin(dot(aAt.xyz, vec3(127.1, 311.7, 74.7))) * 4375.5);
      float turn = seed * 6.283;
      vec3 way = normalize(vec3(cos(turn), fract(seed * 57.0) * 1.6 - 0.9, sin(turn)));
      if (aOut.w > 0.0) way = normalize(aOut.xyz + vec3(cos(turn), 0.0, sin(turn)) * 0.22);
      vec3 side = normalize(cross(way, vec3(sin(turn * 3.0), 0.35, cos(turn * 5.0))));
      float sway = sin(uTime * 1.3 + dot(aAt.xyz, vec3(3.0, 1.0, 2.0))) + 0.5 * sin(uTime * 2.9 + seed * 30.0);
      vec3 p = aAt.xyz + side * position.x * aAt.w + way * position.y * aAt.w * max(1.0, aOut.w)
             + cross(side, way) * position.z * aAt.w;
      float loose = aOut.w > 0.0 ? position.y + 0.5 : 1.0;
      return p + vec3(0.004, 0.0015, 0.002) * sway * loose * ${still ? '0.3' : '1.0'};
    }`;
  const mesh = new THREE.Mesh(
    geometry,
    paint({
      side: THREE.DoubleSide,
      vertex: `${shape} out vec3 vColor; out float vHeight;
        void main() {
          float seed; vec3 p = card(seed);
          // Leaves right against the camera shrink away, so none fills the view.
          p = mix(aAt.xyz, p, smoothstep(0.22, 0.6, distance(aAt.xyz, cameraPosition)));
          vHeight = p.y;
          vec3 n = normalize(aOut.xyz + vec3(0.0, 0.15, 0.0));
          vec3 view = normalize(p - cameraPosition);
          float open = 0.0;
          for (int i = 0; i < 4; i++) {
            float a = float(i) * 1.571 + seed * 6.0;
            open += sunAt(p + vec3(cos(a), sin(a * 2.0) * 0.5, sin(a)) * 0.012 + SUN * 0.012, 0.004) * 0.25;
          }
          float through = 0.35 + 0.95 * pow(max(dot(view, SUN), 0.0), 3.0);
          // A little deeper at the stem, paler at the edge
          vec3 c = aTint * (0.75 + 0.5 * fract(seed * 91.0)) * (0.94 + position.y * 0.3 + position.z * 0.9);
          c = c * (skyLight(n) * (0.75 + 0.25 * n.y) + lamps(p, n) + SUNLIGHT * open * (max(dot(n, SUN), 0.0) * 0.55 + through * 0.42));
          vColor = haze(c, p);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragment: 'in vec3 vColor; in float vHeight; void main() { if (uClip > 0.5 && vHeight < 0.0) discard; outColor = vec4(vColor, 1.0); }',
    })
  );
  mesh.frustumCulled = false;
  const caster = new THREE.Mesh(
    geometry,
    paint({
      side: THREE.DoubleSide,
      vertex: `${shape} void main() { float s; gl_Position = projectionMatrix * viewMatrix * vec4(card(s), 1.0); }`,
      fragment: 'void main() { outColor = vec4(1.0); }',
    })
  );
  caster.frustumCulled = false;
  return { mesh, caster };
}
