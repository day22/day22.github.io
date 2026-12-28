import * as THREE from 'three';

// The flock as thousands of small winged models, each pointed along its own
// flight. Positions come from the simulation; the shader adds the wingbeat, the
// roll, and the light. Birds deep in the flock sit in the shade of the others.

const HEAD = 0.8;
const TAIL = -0.75;
// x: along the wing, y: along the body, z: up
const CORNERS = [
  [0, 0.34, 0], [1, -0.3, 0], [0, -0.16, 0],
  [0, 0.34, 0], [0, -0.16, 0], [-1, -0.3, 0],
  [0, HEAD, 0], [-0.13, 0.1, 0], [0.13, 0.1, 0],
  [-0.13, 0.1, 0], [0, TAIL, 0], [0.13, 0.1, 0],
  [0, HEAD, 0], [0, 0.05, 0.13], [0, TAIL, 0],
].flat();

const MOVE = `
in vec3 position;
in vec3 aPos;
in vec3 aVel;
in float aTrait;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 cameraPosition;
uniform float uTime;
uniform float uAhead;
uniform float uSize;
uniform float uPixel;   // how far one pixel reaches at a distance of one
uniform float uRoll;
vec3 lift;
vec3 place(out vec3 centre) {
  // The simulation counts depth out to sea; the camera counts it toward us.
  vec3 v = vec3(aVel.xy, -aVel.z);
  centre = vec3(aPos.xy, -aPos.z) + v * uAhead;
  vec3 ahead = normalize(v + vec3(1e-5, 0.0, 0.0));
  vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.001)));
  vec3 up = cross(side, ahead);
  // Whole bands of birds bank together, which sends dark ripples through.
  float wave = sin(dot(centre, vec3(7.0, 4.5, 5.5)) - uTime * 2.6 + sin(uTime * 0.31) * 3.0);
  float roll = wave * uRoll + (aTrait - 0.5) * 0.5;
  vec3 wing = side * cos(roll) + up * sin(roll);
  lift = up * cos(roll) - side * sin(roll);
  float beat = sin(uTime * (17.0 + aTrait * 9.0) + aTrait * 80.0);
  float far = distance(centre, cameraPosition);
  float size = max(uSize, uPixel * far * 1.15) * (0.82 + aTrait * 0.36);
  float out_ = abs(position.x);
  return centre + size * (wing * position.x * (0.86 + 0.14 * beat) + ahead * position.y
       + lift * (position.z + out_ * (0.12 + beat * 0.52)));
}
`;

export function createBirds({ flock, count, size, roll = 0.75, color, glow, shared, sky }) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(CORNERS, 3));
  const pos = new THREE.InstancedBufferAttribute(flock.pos, 3).setUsage(THREE.DynamicDrawUsage);
  const vel = new THREE.InstancedBufferAttribute(flock.vel, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('aPos', pos);
  geometry.setAttribute('aVel', vel);
  geometry.setAttribute('aTrait', new THREE.InstancedBufferAttribute(flock.trait, 1));
  geometry.instanceCount = count;

  const own = { uAhead: { value: 0 }, uSize: { value: size }, uRoll: { value: roll } };
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: { ...shared, ...own },
    vertexShader: `precision highp float; precision highp sampler2D;
      ${MOVE}
      ${sky}
      uniform float uClip;
      out vec3 vColor;
      out float vHeight;
      void main() {
        vec3 centre;
        vec3 p = place(centre);
        vHeight = uClip > 0.5 ? p.y : 1.0;
        vec3 view = normalize(p - cameraPosition);
        float open = 0.0;
        // Three taps, one just toward the sun: soft shade inside the flock.
        open += sunAt(centre, 0.004);
        open += sunAt(centre + vec3(0.011, 0.007, -0.006), 0.004);
        open += sunAt(centre + vec3(-0.009, -0.008, 0.008), 0.004);
        open /= 3.0;
        float facing = abs(dot(lift, SUN));
        float behind = pow(max(dot(view, SUN), 0.0), 5.0);
        vec3 c = ${color} * (skyLight(vec3(0.0, 1.0, 0.0)) * 0.55 + SUNLIGHT * open * (0.18 + facing * 0.7) * (1.0 - behind * 0.8));
        // Light through the feathers when the sun is behind them.
        c += SUNLIGHT * ${glow} * behind * open * abs(position.x);
        vColor = haze(c, p);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `precision highp float;
      in vec3 vColor; in float vHeight; out vec4 outColor;
      void main() { if (vHeight < 0.0) discard; outColor = vec4(vColor, 1.0); }`,
  });
  const dark = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: { ...shared, ...own, uPixel: { value: 0 } },
    vertexShader: `precision highp float;
      ${MOVE}
      void main() { vec3 c; gl_Position = projectionMatrix * viewMatrix * vec4(place(c), 1.0); }`,
    fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.0); }',
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const caster = new THREE.Mesh(geometry, dark);
  caster.frustumCulled = false;

  return {
    mesh,
    caster,
    moved() {
      pos.needsUpdate = true;
      vel.needsUpdate = true;
      geometry.instanceCount = flock.active;
      own.uSize.value = size * Math.min(1.5, Math.sqrt(count / flock.active));
    },
    ahead(seconds) {
      own.uAhead.value = seconds;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      dark.dispose();
    },
  };
}
