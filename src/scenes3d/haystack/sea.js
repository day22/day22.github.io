import * as THREE from 'three';
import { ROCKS } from './rock';

// Sea and beach as one surface. The sand rises toward us, the water lies over
// it, and wherever the sand is still wet it holds a mirror of the sky.

const FEET = ROCKS.map(({ x, z, outline, deep }) => {
  const [, l, r] = outline[1];
  return [x + (l + r) / 2, z, (r - l) / 2, ((r - l) / 2) * deep];
});

// Rings that widen with distance, so detail sits where the camera is.
export function seaGeometry(small) {
  const spokes = small ? 160 : 288;
  const rings = small ? 130 : 230;
  const points = [];
  const index = [];
  for (let j = 0; j <= rings; j += 1) {
    const r = 0.015 + 3.4 * (j / rings) ** 1.25 + (j > rings - 14 ? ((j - rings + 14) / 14) ** 2.6 * 46 : 0);
    for (let i = 0; i < spokes; i += 1) {
      const a = ((i + (j % 2) * 0.5) / spokes) * Math.PI * 2;
      points.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      if (j < rings) {
        const p = j * spokes + i;
        const q = j * spokes + ((i + 1) % spokes);
        index.push(p, q, p + spokes, q, q + spokes, p + spokes);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
  return geometry;
}

const SHAPE = `
uniform float uSwash;
float sandAt(vec2 p) {
  float line = p.y - 0.70 - 0.12 * sin(p.x * 1.1 + 0.4) - (noise(p * vec2(2.4, 1.2)) - 0.5) * 0.16;
  float h = line * 0.062;
  return h > 0.0 ? 0.055 * (1.0 - exp(-h / 0.055)) : h;
}
float levelAt() { return -0.001 + uSwash * 0.0095; }
// Four swells crossing, flattening out as they reach the sand
float swell(vec2 p) {
  float t = uTime;
  return (sin(dot(p, vec2(2.1, 7.4)) - t * 0.95) * 0.42 + sin(dot(p, vec2(-4.6, 11.3)) - t * 1.25) * 0.26
        + sin(dot(p, vec2(9.7, 15.1)) - t * 1.6) * 0.17 + sin(dot(p, vec2(-19.0, 12.0)) - t * 2.0) * 0.10) * 0.0072;
}
float heightAt(vec2 p) {
  float sand = sandAt(p);
  float deep = clamp((levelAt() - sand) * 26.0, 0.0, 1.0);
  return max(sand, levelAt() + swell(p) * deep * exp(-dot(p, p) * 0.02));
}
`;

export const seaShader = {
  vertex: `in vec3 position; out vec3 vPos; ${SHAPE}
    void main() { vec3 p = position; p.y = heightAt(p.xz); vPos = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragment: `in vec3 vPos;
    uniform sampler2D uMirror; uniform mat4 uMirrorMatrix;
    ${SHAPE}
    const vec4 FEET[3] = vec4[3](${FEET.map((f) => `vec4(${f.map((n) => n.toFixed(4)).join(', ')})`).join(', ')});
    vec3 mirrorAt(vec3 p, vec2 push) {
      vec4 s = uMirrorMatrix * vec4(p.x, 0.0, p.z, 1.0);
      return min(texture(uMirror, clamp(s.xy / s.w + push, 0.002, 0.998)).rgb, vec3(26.0));
    }
    // Rough water smears a reflection upright, toward the viewer.
    vec3 smear(vec3 p, vec2 push, float tall) {
      vec3 c = mirrorAt(p, push) * 0.4;
      c += mirrorAt(p, push + vec2(0.0, tall)) * 0.2 + mirrorAt(p, push - vec2(0.0, tall)) * 0.2;
      c += mirrorAt(p, push + vec2(0.0, tall * 2.3)) * 0.1 + mirrorAt(p, push - vec2(0.0, tall * 2.3)) * 0.1;
      return c;
    }
    float chop(vec2 p) {
      float t = uTime;
      return noise(p * vec2(9.0, 21.0) + vec2(t * 0.3, -t * 0.9)) * 0.5 + noise(p * vec2(23.0, 47.0) + vec2(-t * 0.6, -t * 1.3)) * 0.3
           + noise(p * vec2(61.0, 97.0) + vec2(t * 0.8, -t * 2.0)) * 0.2;
    }
    void main() {
      vec2 p = vPos.xz;
      vec3 ray = vPos - cameraPosition;
      float far = length(ray);
      vec3 view = -ray / far;
      float sand = sandAt(p);
      float level = levelAt();
      float deep = level - sand;
      float turn = hash(gl_FragCoord.xy);
      float open = softSun(vPos + vec3(0.0, 0.003, 0.0), 0.002, 0.003, turn);

      // Water
      float e = 0.004 + far * 0.0015;
      float calm = smoothstep(0.0, 0.02, deep) / (1.0 + far * 0.16);
      float k0 = chop(p) * 0.0052 * calm + swell(p) * calm;
      vec2 slope = vec2(chop(p + vec2(e, 0)) * 0.0052 * calm + swell(p + vec2(e, 0)) * calm, chop(p + vec2(0, e)) * 0.0052 * calm + swell(p + vec2(0, e)) * calm) - k0;
      vec3 n = normalize(vec3(-slope.x / e, 1.0, -slope.y / e));
      float face = max(dot(n, view), 0.02);
      float fresnel = 0.02 + 0.98 * pow(clamp(1.0 - face, 0.0, 1.0), 5.0);
      fresnel = mix(fresnel, 0.42, smoothstep(0.5, 3.5, far) * 0.35);
      vec3 seen = smear(vPos, n.xz * vec2(0.10, 0.17) / (0.6 + far * 0.3), 0.007 + 0.02 * calm);
      vec3 depths = mix(vec3(0.055, 0.075, 0.095), vec3(0.010, 0.020, 0.045), smoothstep(0.0, 0.045, deep));
      depths = depths * (0.65 + open * 0.8) + vec3(0.10, 0.055, 0.035) * open * smoothstep(0.0, 0.006, swell(p) * calm + 0.001);
      vec3 water = mix(depths, seen, fresnel);
      vec3 half_ = normalize(view + SUN);
      water += SUNLIGHT * open * pow(max(dot(n, half_), 0.0), 420.0) * 1.7;

      // Foam: breakers over the shallows, a collar round each rock, the edge
      float web = fbm(p * vec2(26.0, 34.0) + vec2(uTime * 0.05, -uTime * 0.16));
      float lace = smoothstep(0.42, 0.70, web);
      float shallow = smoothstep(0.046, 0.008, deep) * smoothstep(0.0, 0.004, deep);
      float roll = sin(deep * 300.0 + uTime * 0.6 + noise(p * vec2(2.6, 1.0)) * 5.0);
      float foam = smoothstep(0.80, 1.0, roll) * shallow * smoothstep(0.32, 0.60, noise(p * vec2(4.0, 2.0) + uTime * 0.05) + 0.12) * (0.5 + lace);
      foam += smoothstep(0.2, 1.0, roll) * shallow * lace * 0.32;
      for (int i = 0; i < 3; i++) {
        float d = (length((p - FEET[i].xy) / FEET[i].zw) - 1.0) * FEET[i].w;
        float a = atan(p.y - FEET[i].y, p.x - FEET[i].x);
        float surge = 0.010 + 0.017 * (0.5 + 0.5 * sin(uTime * 0.62 + a * 2.0 + float(i) * 2.0)) * (0.5 + noise(vec2(a * 4.0, uTime * 0.2)));
        foam += smoothstep(surge, surge * 0.25, d) * (0.35 + lace * 0.9);
        foam += smoothstep(0.11, 0.0, d) * lace * 0.30;
      }
      foam += smoothstep(0.0024, 0.0004, abs(deep - 0.0009)) * (0.55 + 0.45 * web);
      foam = clamp(foam, 0.0, 1.0);
      vec3 white = vec3(0.86, 0.80, 0.80) * (skyLight(vec3(0.0, 1.0, 0.0)) * 1.25 + SUNLIGHT * open * 0.16);
      water = mix(water, white, foam * 0.92);

      // Sand: dark and mirror-bright where a wave has just been
      float dryness = smoothstep(0.002, 0.026, sand - 0.0085);
      float ripple = noise(p * vec2(30.0, 120.0)) * 0.6 + noise(p * vec2(80.0, 260.0)) * 0.4;
      float speck = noise(p * 900.0);
      vec3 grit = mix(vec3(0.145, 0.098, 0.090), vec3(0.40, 0.285, 0.225), dryness) * (0.86 + ripple * 0.18 + speck * 0.10);
      float graze = 0.13 + (ripple - 0.5) * 0.16 * dryness;
      vec3 beach = grit * (SUNLIGHT * open * graze + skyLight(vec3(0.0, 1.0, 0.0)));
      float film = (1.0 - dryness) * (0.05 + 0.95 * pow(1.0 - clamp(view.y, 0.0, 1.0), 4.0));
      vec3 gleam = smear(vPos, vec2(ripple - 0.5, (ripple - 0.5) * 0.6) * 0.012, 0.005);
      beach = mix(beach, gleam, clamp(film, 0.0, 0.86));

      vec3 c = mix(beach, water, smoothstep(0.0, 0.0007, deep));
      outColor = vec4(haze(c, vPos), 1.0);
    }`,
};
