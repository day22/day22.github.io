import * as THREE from 'three';
import { STARLING } from './wings';

// The flock as thousands of small winged models, each pointed along its own
// flight. Positions come from the simulation; the shader adds the wingbeat, the
// roll, and the light. Birds deep in the flock sit in the shade of the others.

// `swell` makes some birds bigger, as a number for a bird at `at`.
const move = (swell) => `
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
uniform vec2 uBeat;     // slowest wingbeat, and how much quicker some birds are
uniform float uPerch;   // 1 when birds that stop are sitting on something
in vec3 aOut;
in float aWing;
vec3 lift;              // the way this corner of the bird faces
vec3 place(out vec3 centre) {
  // The simulation counts depth out to sea; the camera counts it toward us.
  vec3 v = vec3(aVel.xy, -aVel.z);
  float sit = uPerch * (1.0 - smoothstep(0.004, 0.03, length(v)));
  centre = vec3(aPos.xy, -aPos.z) + v * uAhead * (1.0 - sit);
  float turn = aTrait * 40.0 + floor(uTime * 0.12 + aTrait * 9.0) * 1.7;
  vec3 ahead = normalize(mix(normalize(v + vec3(1e-5, 0.0, 0.0)), normalize(vec3(cos(turn), 0.55, sin(turn))), sit));
  vec3 side = normalize(cross(ahead, vec3(0.0, 1.0, 0.001)));
  vec3 up = cross(side, ahead);
  // Whole bands of birds bank together, which sends dark ripples through.
  float wave = sin(dot(centre, vec3(7.0, 4.5, 5.5)) - uTime * 2.6 + sin(uTime * 0.31) * 3.0);
  float roll = (wave * uRoll + (aTrait - 0.5) * 0.5) * (1.0 - sit);
  vec3 wing = side * cos(roll) + up * sin(roll);
  vec3 top = up * cos(roll) - side * sin(roll);
  lift = normalize(wing * aOut.x + ahead * aOut.y + top * aOut.z);
  float beat = sin(uTime * (uBeat.x + aTrait * uBeat.y) + aTrait * 80.0 - aWing * 0.6 * uPerch);
  float far = distance(centre, cameraPosition);
  float size = max(uSize, uPixel * far * 1.15) * (0.82 + aTrait * 0.36);
  { vec3 at = centre; size *= mix(${swell}, 1.0, sit); }
  // Sitting birds tuck their wings along their sides.
  vec3 q = position;
  float tuck = sit * step(0.001, aWing);
  q.x = mix(q.x * (0.86 + 0.14 * beat), sign(q.x) * (0.125 - aWing * 0.07), tuck);
  q.y -= aWing * 0.5 * tuck;
  q.z += aWing * (0.12 + beat * 0.52) * (1.0 - tuck) + tuck * 0.03;
  // Stand on the perch, not in it.
  centre += vec3(0.0, size * 0.14 * sit, 0.0);
  return centre + size * (wing * q.x + ahead * q.y + top * q.z);
}
`;

export function createBirds({ flock, count, size, roll = 0.75, beat = [17, 9], perch = false, model = STARLING, plain: plainly, color, glow, gloss = 0, swell = '1.0', air = 'haze', shared, sky }) {
  const MOVE = move(swell);
  const pos = new THREE.InstancedBufferAttribute(flock.pos, 3).setUsage(THREE.DynamicDrawUsage);
  const vel = new THREE.InstancedBufferAttribute(flock.vel, 3).setUsage(THREE.DynamicDrawUsage);
  const trait = new THREE.InstancedBufferAttribute(flock.trait, 1);
  const shape = (corners) => {
    const made = new THREE.InstancedBufferGeometry();
    made.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(({ at }) => at), 3));
    made.setAttribute('aOut', new THREE.Float32BufferAttribute(corners.flatMap(({ out }) => out), 3));
    made.setAttribute('aWing', new THREE.Float32BufferAttribute(corners.map(({ wing }) => wing), 1));
    made.setAttribute('aPos', pos);
    made.setAttribute('aVel', vel);
    made.setAttribute('aTrait', trait);
    made.instanceCount = count;
    return made;
  };
  const geometry = shape(model);
  // Shadows and reflections get by with a plainer bird.
  const plain = plainly ? shape(plainly) : geometry;

  const own = { uAhead: { value: 0 }, uSize: { value: size }, uRoll: { value: roll }, uBeat: { value: new THREE.Vector2(...beat) }, uPerch: { value: perch ? 1 : 0 } };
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
        vec3 c = ${color} * (skyLight(${perch ? 'lift' : 'vec3(0.0, 1.0, 0.0)'}) * 0.55 + SUNLIGHT * open * (0.18 + facing * 0.7) * (1.0 - behind * 0.8));
        // Light through the feathers when the sun is behind them.
        c += SUNLIGHT * ${glow} * behind * open * aWing;
        c += (skyLight(reflect(view, lift)) * 0.5 + SUNLIGHT * open * pow(max(dot(reflect(view, lift), SUN), 0.0), 12.0) * 0.5) * ${gloss.toFixed(3)};
        vColor = ${air}(c, p);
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
  const caster = new THREE.Mesh(plain, dark);
  caster.frustumCulled = false;

  return {
    mesh,
    caster,
    moved() {
      pos.needsUpdate = true;
      vel.needsUpdate = true;
      geometry.instanceCount = flock.active;
      plain.instanceCount = flock.active;
      own.uSize.value = size * Math.min(1.5, Math.sqrt(count / flock.active));
    },
    simple(on) {
      mesh.geometry = on ? plain : geometry;
    },
    ahead(seconds) {
      own.uAhead.value = seconds;
    },
    dispose() {
      geometry.dispose();
      plain.dispose();
      material.dispose();
      dark.dispose();
    },
  };
}
