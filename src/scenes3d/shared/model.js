import * as THREE from 'three';

// Builds one mesh out of many simple parts, each with its own color, glow and
// kind. The kind tells the scene's surface() shader how to finish that part:
// brick, glass, grass and so on.

export const rgb = (hex, strength = 1) => {
  const color = new THREE.Color(hex);
  return [color.r * strength, color.g * strength, color.b * strength];
};

export function createModel() {
  const position = [];
  const normal = [];
  const tint = [];
  const glow = [];
  const kind = [];
  const index = [];
  const matrix = new THREE.Matrix4();
  const normals = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const place = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
  const UP = new THREE.Vector3(0, 1, 0);
  const framed = new THREE.Matrix4();

  const add = (geometry, local, { color: c = [0.5, 0.5, 0.5], glow: g = [0, 0, 0], kind: k = 0, shape, parts } = {}) => {
    const at = api.frame ? framed.multiplyMatrices(api.frame, local) : local;
    const first = position.length / 3;
    const p = geometry.attributes.position;
    const n = geometry.attributes.normal;
    normals.getNormalMatrix(at);
    for (let i = 0; i < p.count; i += 1) {
      v.fromBufferAttribute(p, i);
      if (shape) shape(v);
      v.applyMatrix4(at);
      if (api.bend) api.bend(v);
      position.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(normals).normalize();
      normal.push(v.x, v.y, v.z);
      tint.push(...c);
      glow.push(...g);
      kind.push(parts ? k + 0.25 : k);
    }
    const list = geometry.index;
    if (list) for (let i = 0; i < list.count; i += 1) index.push(first + list.getX(i));
    else for (let i = 0; i < p.count; i += 1) index.push(first + i);
  };

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const orbs = {};
  const tubes = {};
  const api = {
    add,
    frame: null, // set to a matrix to place whole things, such as a parked car
    bend: null, // set to (v) => ... to move every point added from then on
    // x and z are the middle; y is the bottom.
    box(x, y, z, w, h, d, look, turn = 0) {
      place.q.setFromAxisAngle(UP, turn);
      add(cube, matrix.compose(place.p.set(x, y + h / 2, z), place.q, place.s.set(w, h, d)), look);
    },
    ball(x, y, z, rx, ry, rz, look = {}, detail = 16) {
      orbs[detail] = orbs[detail] || new THREE.SphereGeometry(1, detail, Math.ceil(detail * 0.7));
      place.q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), look.turn || 0);
      add(orbs[detail], matrix.compose(place.p.set(x, y, z), place.q, place.s.set(rx, ry, rz)), look);
    },
    // A tapered rod between two points.
    tube(a, b, ra, rb, look, sides = 6) {
      const key = `${sides}/${(rb / ra).toFixed(2)}`;
      tubes[key] = tubes[key] || new THREE.CylinderGeometry(rb / ra, 1, 1, sides, 1, true);
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const long = dir.length();
      place.q.setFromUnitVectors(UP, dir.divideScalar(long || 1));
      place.p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      add(tubes[key], matrix.compose(place.p, place.q, place.s.set(ra, long, ra)), look);
    },
    // A sheet of ground: rings around the middle, shaped by height(x, z).
    ground(height, look, { reach = 14, rings = 90, spokes = 120 } = {}) {
      const first = position.length / 3;
      const e = 0.01;
      for (let j = 0; j <= rings; j += 1) {
        const r = reach * (j / rings) ** 2.1;
        for (let i = 0; i < spokes; i += 1) {
          const a = (i / spokes) * Math.PI * 2;
          const x = Math.cos(a) * r;
          const z = Math.sin(a) * r;
          const y = height(x, z);
          position.push(x, y, z);
          v.set((y - height(x + e, z)) / e, 1, (y - height(x, z + e)) / e).normalize();
          normal.push(v.x, v.y, v.z);
          tint.push(...look.color);
          glow.push(0, 0, 0);
          kind.push(look.kind || 0);
          if (j < rings) {
            const p = first + j * spokes + i;
            const q = first + j * spokes + ((i + 1) % spokes);
            index.push(p, q, p + spokes, q, q + spokes, p + spokes);
          }
        }
      }
    },
    build() {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(tint, 3));
      geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 3));
      geometry.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
      geometry.setIndex(index);
      [cube, ...Object.values(orbs), ...Object.values(tubes)].forEach((g) => g.dispose());
      return geometry;
    },
  };
  return api;
}

// Paints a model. The scene supplies:
//   void surface(int kind, vec3 p, inout vec3 n, inout vec3 color, inout vec3 glow, inout float gloss)
//   vec3 lamps(vec3 p, vec3 n)   light from anything other than the sun and sky
// Parts whose look has `parts: true` (branches) clear away right at the camera,
// so you never end up staring at the inside of a tree.
export const modelShader = (surface) => ({
  vertex: `in vec3 position; in vec3 normal; in vec3 aColor; in vec3 aGlow; in float aKind;
    out vec3 vPos; out vec3 vNormal; out vec3 vColor; flat out vec3 vGlow; flat out int vKind; flat out float vParts;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      mat3 m = mat3(modelMatrix);
      vNormal = m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])));
      vPos = p.xyz; vColor = aColor; vGlow = aGlow; vKind = int(aKind + 0.5); vParts = aKind - float(vKind);
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragment: `in vec3 vPos; in vec3 vNormal; in vec3 vColor; flat in vec3 vGlow; flat in int vKind; flat in float vParts;
    ${surface}
    void main() {
      if (uClip > 0.5 && vPos.y < 0.0) discard;
      if (vParts > 0.1 && smoothstep(0.26, 0.46, distance(vPos, cameraPosition)) < fract(52.983 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) * 0.98 + 0.01) discard;
      vec3 flat_ = normalize(vNormal);
      vec3 n = flat_, c = vColor, glow = vGlow;
      float gloss = 0.0;
      surface(vKind, vPos, n, c, glow, gloss);
      vec3 view = normalize(cameraPosition - vPos);
      float open = softSun(vPos + flat_ * 0.006, 0.003, 0.0016, hash(gl_FragCoord.xy));
      float ndl = max(dot(n, SUN), 0.0) * smoothstep(-0.02, 0.1, dot(flat_, SUN));
      vec3 lit = c * (SUNLIGHT * ndl * open + skyLight(n) + lamps(vPos, n));
      float edge = pow(clamp(1.0 - dot(view, n), 0.0, 1.0), 4.0);
      lit += SUNLIGHT * edge * open * pow(max(dot(-view, SUN), 0.0), 2.0) * 0.07;
      if (gloss > 0.001) lit += sky(reflect(-view, n)) * gloss * (0.06 + 0.94 * edge);
      lit += SUNLIGHT * open * gloss * pow(max(dot(n, normalize(view + SUN)), 0.0), 90.0);
      outColor = vec4(haze(lit + glow, vPos), 1.0);
    }`,
});
