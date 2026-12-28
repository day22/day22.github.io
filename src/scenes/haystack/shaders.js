import { NOISE } from '../shared/glsl';

export const HORIZON = 0.34; // fraction of the picture's height

// Sky, headlands, ocean, rocks and wet sand, all in one pass.
export const sceneFragment = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScale;   // scene unit as a fraction of picture height
uniform float uHalf;    // half the picture's width in scene units
uniform float uTime;
uniform float uSwash;   // 0 to 1, how far the last wave has run up the sand
uniform vec2 uPan;
uniform vec4 uRockBox;    // left, bottom, 1/width, 1/height
uniform sampler2D uRockMap;
uniform vec4 uWalkBox;
uniform sampler2D uWalkMap;
out vec4 outColor;

const float HORIZON = ${HORIZON};
const vec2 SUN = vec2(-0.33, 0.082);
const vec3 FOAM = vec3(1.0, 0.87, 0.79);

${NOISE}
vec3 ramp(float f) {
  vec3 c = mix(vec3(1.0, 0.80, 0.55), vec3(0.98, 0.62, 0.45), smoothstep(0.0, 0.12, f));
  c = mix(c, vec3(0.88, 0.46, 0.50), smoothstep(0.08, 0.32, f));
  c = mix(c, vec3(0.55, 0.36, 0.57), smoothstep(0.26, 0.58, f));
  c = mix(c, vec3(0.28, 0.27, 0.52), smoothstep(0.5, 0.82, f));
  return mix(c, vec3(0.14, 0.17, 0.38), smoothstep(0.74, 1.05, f));
}

vec3 sky(vec2 q, bool detail) {
  float f = max(q.y, 0.0) * uScale / (1.0 - HORIZON);
  vec3 c = ramp(f);
  vec2 toSun = q - SUN - uPan * 0.004;
  float d = length(toSun * vec2(0.8, 1.0));
  c += vec3(0.95, 0.42, 0.16) * exp(-d * 3.4) * 0.42;
  c += vec3(1.0, 0.52, 0.30) * exp(-d * 11.0) * 0.36;
  if (detail) {
    // Two sheets of cloud, long and flat, warm where the sun is under them.
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      vec2 p = vec2((q.x - uPan.x * 0.006) * (0.75 + k * 0.4) + uTime * (0.007 - k * 0.003) + k * 9.0,
                    q.y * (10.0 - k * 2.0) + k * 4.0);
      p.y += (noise(vec2(p.x * 1.5, k)) - 0.5) * 0.8;
      float n = fbm(p);
      float body = smoothstep(0.53, 0.60, n) * smoothstep(0.03, 0.12, q.y);
      float edge = smoothstep(0.53, 0.56, n) - smoothstep(0.56, 0.66, n);
      vec3 warm = mix(vec3(0.99, 0.60, 0.47), vec3(0.62, 0.36, 0.56), smoothstep(0.1, 0.55, d));
      vec3 cool = mix(warm, vec3(0.30, 0.25, 0.48), smoothstep(0.2, 0.7, f));
      c = mix(c, cool, body * (0.52 - k * 0.14));
      c += vec3(1.0, 0.55, 0.35) * edge * exp(-d * 2.6) * 0.35;
    }
    // The sun: warmer toward its foot, with thin bars of cloud across it.
    float bar = noise(vec2(q.x * 7.0 + uTime * 0.02, q.y * 120.0));
    float veil = smoothstep(0.52, 0.72, bar) * smoothstep(0.035, -0.04, toSun.y);
    vec3 disc = mix(vec3(1.0, 0.76, 0.48), vec3(1.0, 0.96, 0.84), smoothstep(-0.05, 0.03, toSun.y));
    c = mix(c, disc, smoothstep(0.0545, 0.0505, length(toSun)) * (1.0 - veil * 0.6));
    vec2 cell = floor(q * 95.0);
    float star = step(0.9965, hash(cell));
    float shape = smoothstep(0.35, 0.05, length(fract(q * 95.0) - 0.5));
    c += star * shape * smoothstep(0.62, 1.0, f) * (0.35 + 0.25 * sin(uTime * 1.3 + hash(cell + 3.0) * 40.0));
  }
  return c;
}

// The rocks strip; premultiplied, clear outside its box.
vec4 rocks(vec2 q) {
  vec2 uv = vec2((q.x - uPan.x * 0.012 - uRockBox.x) * uRockBox.z, (q.y - uRockBox.y) * uRockBox.w);
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(uRockMap, uv, 0.0) * inside.x * inside.y;
}

float headland(float e, float reach, float height, float seed, float rough) {
  float slope = 1.0 - smoothstep(0.0, reach, e);
  float h = height * pow(slope, 0.8);
  h += (fbm(vec2(e * 9.0 + seed, seed)) - 0.45) * rough * smoothstep(0.0, 0.35, slope);
  h += noise(vec2(e * 130.0, seed)) * 0.006 * smoothstep(0.05, 0.3, slope);
  return h * step(e, reach);
}

void main() {
  vec2 frag = gl_FragCoord.xy / uRes;
  vec2 q = vec2((frag.x - 0.5) * 2.0 * uHalf, (frag.y - HORIZON) / uScale);
  float px = 1.0 / (uRes.y * uScale);
  float left = q.x + uHalf;      // distance from the left edge
  float bottom = HORIZON / uScale;
  vec3 c;

  // The beach curves round to meet the headland on the left.
  float curve = smoothstep(0.72, 0.0, left);
  float shoreRest = -0.135 + curve * 0.13;
  float ragged = (fbm(vec2(q.x * 3.2 + 3.017, 0.37)) - 0.5) * 0.05
               + (noise(vec2(q.x * 17.0 + 0.313, 2.4)) - 0.5) * 0.007;
  float shore = shoreRest + (ragged - uSwash * 0.052) * (1.0 - curve);

  if (q.y >= 0.0) {
    c = sky(q, true);
  } else {
    float d = -q.y;
    float v = 1.0 / (d + 0.018);

    // Ocean: the sky's colors broken up by ripples that tighten with distance.
    float r1 = noise(vec2(q.x * v * 0.55, v * 1.7 + uTime * 0.55));
    float r2 = noise(vec2(q.x * v * 1.5 + 7.0, v * 4.2 - uTime * 0.8));
    float rip = r1 * 0.6 + r2 * 0.4;
    vec3 sea = sky(vec2(q.x, d * 2.3 + (rip - 0.5) * 0.22 + 0.05), false);
    sea = mix(sea, vec3(0.27, 0.25, 0.47), 0.42 + 0.22 * smoothstep(0.0, 0.12, d));
    sea = mix(sea, vec3(0.20, 0.19, 0.40), smoothstep(0.52, 0.60, rip) * 0.38);
    float path = abs(q.x - SUN.x + (r1 - 0.5) * 0.05) / (0.045 + d * 0.62);
    float glint = smoothstep(0.50, 0.58, rip + 0.20 * (1.0 - path)) * smoothstep(1.0, 0.25, path);
    sea = mix(sea, vec3(1.0, 0.80, 0.55), glint * 0.85);

    // Breakers rolling in, growing as they come.
    for (int i = 0; i < 4; i++) {
      float k = fract(uTime / 21.0 + float(i) * 0.25);
      float id = floor(uTime / 21.0 + float(i) * 0.25) * 4.0 + float(i);
      float y = -mix(0.022, 0.125, pow(k, 1.45));
      y += (noise(vec2(q.x * 2.2 + id * 3.7, id)) - 0.5) * 0.026 * k;
      float thick = 0.0012 + 0.0085 * k;
      float broken = smoothstep(0.36, 0.60, noise(vec2(q.x * 3.4 - id * 5.1, id + uTime * 0.07)) + k * 0.25);
      float froth = noise(vec2(q.x * 60.0, q.y * 190.0 + uTime * 1.5));
      float line = smoothstep(thick, thick * 0.35, abs(q.y - y) + froth * thick * 0.6);
      float face = smoothstep(thick * 3.2, 0.0, q.y - y) * step(y, q.y);
      float show = smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.86, k);
      sea = mix(sea, vec3(0.19, 0.17, 0.37), face * 0.42 * show);
      sea = mix(sea, FOAM, line * broken * show * 0.92);
    }

    // Wet sand: a dim mirror, drying toward the viewer.
    float grain = noise(vec2(q.x * 26.0, q.y * 150.0));
    float ripple = (noise(vec2(q.x * 7.0, q.y * 46.0 + uTime * 0.12)) - 0.5) * 0.05;
    float down = clamp((shore - q.y) / (bottom + shore), 0.0, 1.0);
    vec3 mirror = sky(vec2(q.x + ripple * 0.5, d * 1.35 + ripple), false);
    vec3 dry = mix(vec3(0.42, 0.29, 0.40), vec3(0.17, 0.14, 0.28), smoothstep(0.0, 1.0, down));
    float patches = smoothstep(0.35, 0.62, fbm(vec2(q.x * 2.4 + 5.0137, q.y * 13.0)));
    float wet = clamp(mix(0.74, 0.12, smoothstep(0.0, 0.95, down)) + patches * 0.17, 0.0, 0.8);
    vec3 sand = mix(dry, mirror * vec3(0.84, 0.76, 0.86), wet);
    sand -= (grain - 0.5) * 0.028;
    float sunOnSand = exp(-pow((q.x - SUN.x + ripple) / (0.07 + d * 0.22), 2.0));
    sand += vec3(0.75, 0.40, 0.20) * sunOnSand * wet * 0.42;

    float onSand = smoothstep(px, -px, q.y - shore);
    c = mix(sea, sand, onSand);

    // Rocks mirrored in the water and the wet sand.
    float wobble = (onSand > 0.5 ? ripple * 0.35 : (rip - 0.5) * 0.045) * smoothstep(0.045, 0.12, d);
    vec4 mirrored = rocks(vec2(q.x + wobble, 2.0 * uRockBox.y - q.y * 1.0));
    float strength = mix(0.62, wet * 0.98, onSand) * smoothstep(0.5, 0.1, d);
    c = mix(c, mirrored.rgb / max(mirrored.a, 0.001) * 0.9, mirrored.a * strength);

    // The last wave's thin edge and the lace it leaves behind.
    float gap = q.y - shore;
    float lace = noise(vec2(q.x * 34.0, q.y * 120.0));
    float rim = smoothstep(0.0052, 0.001, abs(gap - 0.0028) + lace * 0.0022);
    float sheet = smoothstep(0.045, 0.0, gap) * step(0.0, gap)
                * smoothstep(0.50, 0.62, noise(vec2(q.x * 19.0 + uTime * 0.1, q.y * 88.0)));
    c = mix(c, FOAM, (rim * 0.85 + sheet * 0.34) * (1.0 - curve * 0.8));
    // Damp line the wave has just left.
    float left2 = shoreRest + (ragged - 0.056) * (1.0 - curve);
    c *= 1.0 - 0.07 * smoothstep(0.0, 0.016, left2 - q.y + 0.016) * smoothstep(-0.002, 0.004, q.y - left2) * onSand;
  }

  // Headlands stepping back down the coast.
  float e = left - uPan.x * 0.006;
  float aa = px * 1.2;
  float h3 = headland(e, 0.92, 0.070, 3.0, 0.035);
  float h2 = headland(e + uPan.x * 0.003, 0.62, 0.128, 11.0, 0.055);
  float h1 = headland(e - uPan.x * 0.004, 0.34, 0.205, 23.0, 0.075);
  float base = step(0.0, q.y);
  float haze = smoothstep(0.10, 0.0, q.y);
  c = mix(c, mix(vec3(0.80, 0.45, 0.50), vec3(0.96, 0.62, 0.50), haze), smoothstep(aa, -aa, q.y - h3) * base);
  c = mix(c, mix(vec3(0.53, 0.32, 0.48), vec3(0.80, 0.47, 0.50), haze), smoothstep(aa, -aa, q.y - h2) * base);
  float foot = -0.026 * smoothstep(0.30, 0.0, e);
  c = mix(c, mix(vec3(0.29, 0.21, 0.40), vec3(0.50, 0.31, 0.45), haze), smoothstep(aa, -aa, q.y - h1) * step(foot, q.y) * step(0.0005, h1));

  // Low haze where the sea meets the sky.
  c += vec3(0.55, 0.26, 0.14) * exp(-abs(q.y) * 34.0) * 0.28;

  vec4 stone = rocks(q);
  c = c * (1.0 - stone.a) + stone.rgb;
  // Surf around their feet.
  float around = rocks(vec2(q.x, uRockBox.y + 0.004)).a;
  float beat = 0.5 + 0.5 * sin(uTime * 0.6 + q.x * 6.0);
  float splash = noise(vec2(q.x * 42.0, q.y * 90.0 - uTime * 0.5));
  float heave = (noise(vec2(q.x * 8.0, uTime * 0.3)) - 0.5) * 0.013 + (noise(vec2(q.x * 31.0, uTime * 0.5)) - 0.5) * 0.005;
  float rise = q.y - uRockBox.y - 0.001 - heave;
  float surf = smoothstep(0.006 + 0.007 * beat, 0.0, abs(rise) + splash * 0.008);
  // Now and then a wave breaks against the rock and throws up spray.
  float hit = pow(0.5 + 0.5 * sin(uTime * 0.55 + noise(vec2(q.x * 5.0, 7.0)) * 9.0), 9.0);
  float plume = hit * (0.012 + 0.05 * noise(vec2(q.x * 38.0, floor(uTime * 0.0875) + 3.0)));
  float mistiness = fbm(vec2(q.x * 60.0, q.y * 48.0 - uTime * 1.1));
  float spray = smoothstep(plume, 0.0, rise + (0.5 - mistiness) * plume) * step(0.0, rise) * smoothstep(0.25, 0.75, mistiness);
  surf = max(surf, spray * 0.8);
  c = mix(c, FOAM, surf * around * 0.8);

  vec2 uv = (q - vec2(uPan.x * 0.02, 0.0) - uWalkBox.xy) * uWalkBox.zw;
  if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
    vec4 walk = textureLod(uWalkMap, uv, 0.0);
    c = c * (1.0 - walk.a) + walk.rgb;
  }

  vec2 centre = frag - vec2(0.5, 0.46);
  c *= 1.0 - dot(centre, centre) * 0.42;
  c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 160.0;
  outColor = vec4(c, 1.0);
}`;

// One bird: two wings and a body, drawn thousands of times.
export const birdVertex = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;  // x across the wings, y along the body
layout(location = 1) in vec3 aPos;
layout(location = 2) in vec3 aVel;
layout(location = 3) in float aTrait;
uniform vec2 uRes;
uniform float uScale;
uniform float uHalf;
uniform float uTime;
uniform float uSize;
uniform float uAhead;    // seconds since the positions were worked out
uniform float uMirror;   // 1 when drawing the reflection
uniform vec2 uPan;
uniform vec4 uRockBox;
uniform sampler2D uRockMap;
out vec4 vColor;

const float HORIZON = ${HORIZON};
const float EYE = 2.3;

void main() {
  vec3 pos = aPos + aVel * uAhead;
  float near = EYE / (EYE + pos.z);
  vec2 at = pos.xy * near;
  at.x += uPan.x * (0.010 - pos.z * 0.05);
  at.y += uPan.y * (0.004 - pos.z * 0.02);

  // Bands of birds roll together, showing more wing and then less. These are
  // the dark ripples that run through a real flock.
  float wave = sin(dot(pos, vec3(7.0, 4.5, 5.5)) - uTime * 2.6 + sin(uTime * 0.31) * 3.0);
  float show = 1.0 + wave * 0.34;

  float flap = sin(uTime * (17.0 + aTrait * 9.0) + aTrait * 80.0);
  vec2 dir = normalize(aVel.xy + vec2(1e-4, 0.0));
  // Seen head-on, a bird is shorter.
  float along = mix(0.5, 1.0, clamp(length(aVel.xy) / (length(aVel) + 1e-4), 0.0, 1.0));
  vec2 side = vec2(-dir.y, dir.x);
  float size = uSize * near * show * (0.8 + aTrait * 0.4);
  float lift = abs(aCorner.x) * flap * 0.55;
  vec2 q = at + (dir * aCorner.y * along + side * aCorner.x * (0.72 + 0.28 * flap) + vec2(0.0, lift)) * size;

  // Hide birds that are behind the rocks.
  float alpha = 0.88;
  if (pos.z > 0.06) {
    vec2 uv = vec2((at.x - uPan.x * 0.012 - uRockBox.x) * uRockBox.z, (at.y - uRockBox.y) * uRockBox.w);
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) alpha *= 1.0 - textureLod(uRockMap, uv, 0.0).a;
  }

  float far = smoothstep(-0.5, 0.6, pos.z);
  vec3 ink = mix(vec3(0.10, 0.07, 0.19), vec3(0.33, 0.20, 0.36), far);
  // Birds in front of the dark rock catch the last light.
  vec2 sunward = at - vec2(-0.33, 0.082);
  ink += vec3(0.42, 0.16, 0.06) * exp(-dot(sunward, sunward) * 18.0) * 0.6;

  if (uMirror > 0.5) {
    q.y = 2.0 * uRockBox.y - q.y * 0.94;
    float depth = -q.y * uScale / HORIZON;
    alpha *= 0.30 * smoothstep(0.30, 0.42, depth) * smoothstep(1.0, 0.5, depth);
    q.x += sin(q.y * 90.0 + uTime) * 0.004;
  }
  vColor = vec4(ink * alpha, alpha);
  gl_Position = vec4(q.x / uHalf, (q.y * uScale + HORIZON) * 2.0 - 1.0, 0.0, 1.0);
}`;
