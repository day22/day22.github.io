import { NOISE } from '../shared/glsl';

export const HORIZON = 0.31; // the far waterline, as a fraction of the picture

export const sceneFragment = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScale;
uniform float uHalf;
uniform float uTime;
uniform vec2 uPan;
uniform vec4 uCityBox;
uniform vec4 uBankBox;
uniform vec4 uTreeLBox;
uniform vec4 uTreeRBox;
uniform sampler2D uCityMap;
uniform sampler2D uBankMap;
uniform sampler2D uTreeLMap;
uniform sampler2D uTreeRMap;
out vec4 outColor;
${NOISE}
const float HORIZON = ${HORIZON};

vec4 layer(sampler2D map, vec4 box, vec2 q) {
  vec2 uv = (q - box.xy) * box.zw;
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(map, uv, 0.0) * inside.x * inside.y;
}

// Blue hour in December: a last band of coral behind the hills.
vec3 ramp(float f) {
  vec3 c = mix(vec3(0.99, 0.62, 0.48), vec3(0.87, 0.52, 0.56), smoothstep(0.14, 0.34, f));
  c = mix(c, vec3(0.53, 0.42, 0.64), smoothstep(0.28, 0.5, f));
  c = mix(c, vec3(0.25, 0.30, 0.57), smoothstep(0.44, 0.72, f));
  return mix(c, vec3(0.08, 0.11, 0.28), smoothstep(0.66, 1.05, f));
}

vec3 sky(vec2 q) {
  float f = max(q.y, 0.0) * uScale / (1.0 - HORIZON);
  // Tall screens have more sky; keep the glow near the city.
  vec3 c = ramp(mix(f, f * 1.25, 1.0 - uScale));
  vec2 p = vec2(q.x * 0.8 + uTime * 0.006 - uPan.x * 0.004, q.y * 6.0);
  p.y += (noise(vec2(p.x * 1.7, 4.2)) - 0.5) * 0.9;
  float n = fbm(p + 21.3);
  float body = smoothstep(0.47, 0.64, n) * smoothstep(0.08, 0.3, f);
  c = mix(c, mix(vec3(0.42, 0.31, 0.50), vec3(0.12, 0.14, 0.32), smoothstep(0.35, 0.85, f)), body * 0.62);
  float under = smoothstep(0.45, 0.50, n) - smoothstep(0.50, 0.60, n);
  c += vec3(0.75, 0.30, 0.26) * under * smoothstep(0.75, 0.2, f) * 0.3;
  vec2 cell = floor(q * 80.0);
  float star = step(0.9965, hash(cell)) * smoothstep(0.3, 0.05, length(fract(q * 80.0) - 0.5));
  c += star * (1.0 - body) * smoothstep(0.66, 1.0, f) * (0.35 + 0.22 * sin(uTime * 1.1 + hash(cell + 3.0) * 40.0));
  return c;
}

// Headlights and tail lights: over the bridge, and along the waterfront.
vec3 traffic(vec2 p) {
  vec3 light = vec3(0.0);
  if (p.y > 0.09 || p.y < 0.0) return light;
  for (int i = 0; i < 4; i++) {
    float lane = float(i);
    bool bridge = i < 2;
    if (bridge == (p.x > -0.47)) continue;
    float way = mod(lane, 2.0) * 2.0 - 1.0;
    float gap = bridge ? 0.085 : 0.12;
    float along = p.x / gap - way * uTime * (bridge ? 0.30 : 0.36) + lane * 3.7;
    float id = floor(along);
    if (hash(vec2(id, lane + 2.0)) < 0.42) continue;
    vec2 d = vec2((fract(along) - 0.5) * gap, p.y - (bridge ? 0.0605 : 0.0285) - way * 0.0012);
    float r = dot(d, d);
    vec3 tint = way > 0.0 ? vec3(1.0, 0.88, 0.66) : vec3(1.0, 0.24, 0.16);
    light += tint * (exp(-r * 260000.0) + exp(-r * 14000.0) * 0.28);
  }
  return light;
}

// Red lamps on the tallest roofs, blinking out of step.
vec3 beacons(vec2 p) {
  float a = exp(-dot(p - vec2(-0.353, 0.469), p - vec2(-0.353, 0.469)) * 26000.0) * smoothstep(0.1, 0.8, sin(uTime * 1.9));
  float b = exp(-dot(p - vec2(-0.1935, 0.458), p - vec2(-0.1935, 0.458)) * 26000.0) * smoothstep(0.1, 0.8, sin(uTime * 1.6 + 2.0));
  float e = exp(-dot(p - vec2(0.399, 0.433), p - vec2(0.399, 0.433)) * 26000.0) * smoothstep(0.1, 0.8, sin(uTime * 1.7 + 4.0));
  return vec3(1.0, 0.22, 0.18) * (a + b + e);
}

void main() {
  vec2 frag = gl_FragCoord.xy / uRes;
  vec2 q = vec2((frag.x - 0.5) * 2.0 * uHalf, (frag.y - HORIZON) / uScale);
  vec2 back = q - vec2(uPan.x * 0.004, 0.0);
  vec3 c;

  if (q.y >= 0.0) {
    c = sky(q);
    vec4 city = layer(uCityMap, uCityBox, back);
    c = c * (1.0 - city.a) + city.rgb;
    c += traffic(back) + beacons(back);
    // City glow on the damp air.
    c += vec3(0.60, 0.33, 0.22) * exp(-q.y * 9.0) * 0.10;
  } else {
    float d = -q.y;
    float v = 1.0 / (d + 0.03);
    float r1 = noise(vec2(q.x * v * 0.5, v * 2.6 + uTime * 0.5));
    float r2 = noise(vec2(q.x * v * 1.3 + 5.0, v * 6.5 - uTime * 0.75));
    float rip = r1 * 0.55 + r2 * 0.45 - 0.5;
    float jitter = rip * (0.012 + d * 0.13);
    c = sky(vec2(q.x, d * 1.5 + rip * 0.12)) * vec3(0.62, 0.62, 0.76);
    // Lights smear into long streaks: average a few heights of the city.
    vec4 smear = vec4(0.0);
    vec3 cars = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float k = (float(i) + 0.5) / 6.0;
      float y = d * (0.55 + k * 1.3) + rip * 0.05;
      vec2 seen = vec2(back.x + jitter * (0.45 + k * 0.9), max(y, 0.001));
      smear += layer(uCityMap, uCityBox, seen);
      cars += traffic(seen);
    }
    smear /= 6.0;
    float light = smoothstep(0.35, 0.9, max(smear.r, max(smear.g, smear.b)));
    c = c * (1.0 - smear.a * 0.86) + smear.rgb * (0.80 + light * 0.9);
    c += cars * 0.4;
    c = mix(c, vec3(0.10, 0.11, 0.27), smoothstep(0.03, 0.10, -rip) * 0.5);
    c += vec3(0.34, 0.24, 0.32) * smoothstep(0.16, 0.24, rip) * 0.3;
    c = mix(c, vec3(0.05, 0.06, 0.15), smoothstep(0.02, 0.32, d) * 0.45);
  }

  vec2 close = q - vec2(uPan.x * 0.0184, 0.0);
  vec4 bank = layer(uBankMap, uBankBox, close);
  if (close.y < uBankBox.y + 0.001) bank = vec4(0.035, 0.043, 0.11, 1.0);
  c = c * (1.0 - bank.a) + bank.rgb;
  vec4 tree = layer(uTreeLMap, uTreeLBox, close);
  c = c * (1.0 - tree.a) + tree.rgb;
  tree = layer(uTreeRMap, uTreeRBox, close);
  c = c * (1.0 - tree.a) + tree.rgb;

  vec2 centre = frag - vec2(0.5, 0.45);
  c *= 1.0 - dot(centre, centre) * 0.45;
  c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 160.0;
  outColor = vec4(c, 1.0);
}`;

export const birdVertex = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPos;
layout(location = 2) in vec3 aVel;
layout(location = 3) in float aTrait;
uniform float uScale;
uniform float uHalf;
uniform float uTime;
uniform float uSize;
uniform float uAhead;
uniform vec2 uPan;
uniform vec4 uTreeLBox;
uniform vec4 uTreeRBox;
uniform sampler2D uTreeLMap;
uniform sampler2D uTreeRMap;
out vec4 vColor;
const float HORIZON = ${HORIZON};
const float EYE = 2.0;  // same as in flock.js

float covered(sampler2D map, vec4 box, vec2 q) {
  vec2 uv = (q - box.xy) * box.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return textureLod(map, uv, 0.0).a;
}

void main() {
  vec3 pos = aPos + aVel * uAhead;
  float near = EYE / (EYE + pos.z);
  vec2 at = pos.xy * near;
  at.x += uPan.x * (0.014 - pos.z * 0.0125);
  float speed = length(aVel);
  float sitting = 1.0 - step(0.004, speed);
  float size = uSize * near * near * (0.85 + aTrait * 0.3);

  // Slow, deep wingbeats, with a short glide now and then.
  float beat = uTime * (20.0 + aTrait * 7.0) + aTrait * 80.0;
  float glide = smoothstep(0.55, 0.9, sin(uTime * 0.9 + aTrait * 60.0));
  float flap = mix(sin(beat), 0.25, glide);
  vec2 dir = normalize(aVel.xy + vec2(1e-4, 0.0));
  float along = mix(0.6, 1.0, clamp(length(aVel.xy) / (speed + 1e-4), 0.0, 1.0));
  vec2 side = vec2(-dir.y, dir.x);
  vec2 fly = dir * aCorner.y * along
           + side * aCorner.x * (0.78 + 0.22 * flap)
           + vec2(0.0, pow(abs(aCorner.x), 1.4) * flap * 0.6);

  // At rest the wings fold and the bird leans forward on its branch.
  float facing = aTrait > 0.5 ? 1.0 : -1.0;
  float nod = 0.62 + 0.14 * sin(uTime * 0.7 + aTrait * 50.0);
  vec2 lean = vec2(sin(nod) * facing, cos(nod));
  vec2 perch = (lean * (aCorner.y - abs(aCorner.x) * 0.25) * 0.8 + vec2(lean.y, -lean.x) * aCorner.x * 0.24
                + vec2(0.0, 0.42)) * 1.25;

  vec2 q = at + mix(fly, perch, sitting) * size;
  float far = smoothstep(-0.4, 1.0, pos.z);
  vec3 ink = mix(vec3(0.030, 0.034, 0.085), vec3(0.13, 0.13, 0.27), far);
  float alpha = 0.95;
  // Birds over the far bank pass behind the near trees.
  if (pos.z > 0.1) {
    vec2 close = at - vec2(uPan.x * 0.0184, 0.0);
    alpha *= 1.0 - max(covered(uTreeLMap, uTreeLBox, close), covered(uTreeRMap, uTreeRBox, close));
  }
  vColor = vec4(ink * alpha, alpha);
  gl_Position = vec4(q.x / uHalf, (q.y * uScale + HORIZON) * 2.0 - 1.0, 0.0, 1.0);
}`;
