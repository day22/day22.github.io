import * as THREE from 'three';
import { seeded } from '../../scenes/shared/random';

// Petals or leaves on their way down, moved entirely by the shader. They fall
// from `top` through `fall`, over a patch `wide` by `deep` around `at`.
export function createDrift(count, { paint, keep }, { tints: all, size, top, fall, wide, deep, at = [0, 0] }) {
  const random = seeded(12);
  const seeds = new Float32Array(count * 4).map(() => random());
  const tints = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) tints.set(all[Math.floor(random() * all.length)], i * 3);
  const geometry = keep(new THREE.InstancedBufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([1, -1].flatMap((k) => [0, -0.5, 0, 0.32 * k, -0.18, 0.1, 0.34 * k, 0.18, 0.13, 0, -0.5, 0, 0.34 * k, 0.18, 0.13, 0, 0.45, 0]), 3));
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
          vec3 at = vec3(${at[0].toFixed(3)} + (aSeed.y - 0.5) * ${wide.toFixed(3)}, ${top.toFixed(3)} - t * ${fall.toFixed(3)}, ${at[1].toFixed(3)} + (aSeed.z - 0.5) * ${deep.toFixed(3)});
          at.x += swing * 0.035 - t * 0.2;
          at.z += cos(uTime * 1.3 + aSeed.w * 20.0) * 0.03;
          float a = uTime * (1.0 + aSeed.w * 2.0) + aSeed.x * 20.0;
          vec3 side = normalize(vec3(cos(a), swing * 0.5, sin(a)));
          vec3 up = normalize(cross(side, vec3(sin(a * 0.7), 0.8, cos(a))));
          vec3 p = at + (side * position.x + up * position.y + cross(side, up) * position.z) * ${size.toFixed(5)} * smoothstep(0.12, 0.55, distance(at, cameraPosition));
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
