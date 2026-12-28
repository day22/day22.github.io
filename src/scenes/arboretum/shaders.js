import { NOISE } from '../shared/glsl';

export const HORIZON = 0.35; // the far edge of the meadow, as a fraction of the picture

const STIR = `
// The big trees stir in the breeze, and the crows in them.
vec2 stir(vec2 q) {
  float a = uTime * 0.9 + q.x * 5.0 + q.y * 3.0;
  return vec2(sin(a) + 0.4 * sin(a * 2.3), 0.35 * sin(a * 1.4)) * 0.0022 * smoothstep(0.08, 0.45, q.y);
}
`;

export const sceneFragment = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScale;
uniform float uHalf;
uniform float uTime;
uniform vec2 uPan;
uniform vec4 uBackBox;
uniform vec4 uGroundBox;
uniform vec4 uTreeLBox;
uniform vec4 uTreeRBox;
uniform vec4 uWalkerBox;
uniform vec4 uFernsBox;
uniform sampler2D uBackMap;
uniform sampler2D uGroundMap;
uniform sampler2D uTreeLMap;
uniform sampler2D uTreeRMap;
uniform sampler2D uWalkerMap;
uniform sampler2D uFernsMap;
out vec4 outColor;
${NOISE}
const float HORIZON = ${HORIZON};

${STIR}
vec3 over(vec3 c, sampler2D map, vec4 box, vec2 q) {
  vec2 uv = (q - box.xy) * box.zw;
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  vec4 t = textureLod(map, uv, 0.0) * inside.x * inside.y;
  return c * (1.0 - t.a) + t.rgb;
}

void main() {
  vec2 frag = gl_FragCoord.xy / uRes;
  vec2 q = vec2((frag.x - 0.5) * 2.0 * uHalf, (frag.y - HORIZON) / uScale);
  vec2 near = q - vec2(uPan.x * 0.016, 0.0);

  // An October afternoon, sun low on the right.
  float f = clamp(q.y * uScale / (1.0 - HORIZON), 0.0, 1.0);
  vec3 c = mix(vec3(0.99, 0.90, 0.69), vec3(0.93, 0.88, 0.74), smoothstep(0.1, 0.4, f));
  c = mix(c, vec3(0.55, 0.74, 0.76), smoothstep(0.3, 1.0, f));
  float puff = fbm(vec2(q.x * 1.6 + uTime * 0.008, q.y * 5.0) + 7.3);
  c = mix(c, vec3(1.0, 0.96, 0.86), smoothstep(0.5, 0.72, puff) * 0.55 * smoothstep(0.1, 0.4, f));
  vec2 sun = vec2(uHalf * 0.42, 0.42);
  float away = length(q - sun);
  c += vec3(0.30, 0.20, 0.06) * exp(-away * 3.4);
  c = mix(c, vec3(1.0, 0.97, 0.85), smoothstep(0.056, 0.036, away) * 0.9);

  c = over(c, uBackMap, uBackBox, q - vec2(uPan.x * 0.005, 0.0));
  // Mist low between the far trees
  float drift = noise(vec2(q.x * 3.0 - uTime * 0.05, q.y * 9.0));
  c = mix(c, vec3(0.99, 0.91, 0.73), exp(-abs(q.y - 0.05) * 13.0) * (0.24 + drift * 0.34));

  vec2 field = vec2(near.x, max(near.y, uGroundBox.y + 0.004));
  c = over(c, uGroundMap, uGroundBox, field);
  c = over(c, uTreeLMap, uTreeLBox, near - stir(near));
  c = over(c, uTreeRMap, uTreeRBox, near - stir(near));

  // Sunbeams slanting through the leaves
  vec2 ray = q - sun;
  float slant = atan(ray.x, -ray.y);
  float beams = noise(vec2(slant * 9.0, uTime * 0.12)) * noise(vec2(slant * 21.0 + 4.0, uTime * 0.09));
  c += vec3(1.0, 0.80, 0.42) * smoothstep(0.22, 0.7, beams) * smoothstep(3.1, 2.6, abs(slant)) * mix(0.10, 0.26, smoothstep(-0.05, 0.3, q.y)) * smoothstep(1.1, 0.2, away) * smoothstep(0.03, 0.2, away);

  c = over(c, uWalkerMap, uWalkerBox, near);
  // Shade gathering at our feet, then the ferns
  c = mix(c, vec3(0.07, 0.14, 0.11), smoothstep(0.62, 1.0, (HORIZON - frag.y) / HORIZON) * 0.75);
  c = over(c, uFernsMap, uFernsBox, q - vec2(uPan.x * 0.03, 0.0));

  vec2 centre = frag - vec2(0.5, 0.48);
  c *= 1.0 - dot(centre, centre) * 0.34;
  // The site's header sits over the sky in pale letters.
  c *= mix(vec3(1.0), vec3(0.36, 0.44, 0.50), smoothstep(0.80, 1.0, frag.y));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 170.0;
  outColor = vec4(c, 1.0);
}`;

// A crow in profile, built from parts. The part number travels in the tens of
// a corner's x: see corners in crow.js.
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
uniform float uWalkerX;
out vec4 vColor;
const float HORIZON = ${HORIZON};

${STIR}
vec2 turn(vec2 p, float a) { float s = sin(a), c = cos(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }

void main() {
  float part = floor((aCorner.x + 5.0) / 10.0);
  vec2 p = vec2(aCorner.x - part * 10.0, aCorner.y);
  vec3 pos = aPos + aVel * uAhead;
  float speed = length(aVel.xy);
  bool leaf = aTrait >= 2.0;
  bool sitting = !leaf && speed < 0.004;
  float size = uSize * (0.92 + fract(aTrait) * 0.2) / (1.0 + max(pos.z, 0.0) * 1.1);
  vec3 ink = mix(vec3(0.075, 0.075, 0.115), vec3(0.42, 0.40, 0.38), clamp(pos.z, 0.0, 1.0) * 0.5);
  vec3 tone = ink;
  vec2 q = vec2(0.0);
  float show = 0.0;

  if (leaf) {
    show = part == 6.0 ? 1.0 : 0.0;
    float k = uTime * (1.6 + fract(aTrait)) + aTrait * 50.0;
    q = turn(vec2(p.x, p.y * (0.35 + 0.65 * abs(sin(k)))), sin(k * 0.7) * 1.3) * 0.32;
    float pick = fract(aTrait * 7.0);
    tone = pick < 0.35 ? vec3(0.91, 0.53, 0.19) : pick < 0.65 ? vec3(0.95, 0.75, 0.32) : vec3(0.78, 0.27, 0.20);
  } else if (sitting) {
    show = part == 3.0 || part == 4.0 ? 1.0 : 0.0;
    if (part == 4.0) tone = vec3(0.86, 0.84, 0.74);
    // Everyone watches the walker. Now and then one leans out and caws.
    float beat = uTime * 0.55 + aTrait * 40.0;
    float caw = pow(max(0.0, sin(beat)), 12.0) * abs(sin(uTime * 9.0));
    float idle = sin(uTime * 0.9 + aTrait * 30.0) * 0.06;
    float up = smoothstep(0.1, 0.9, p.y);
    q = turn(p, -(caw * 0.45 + idle) * up);
    q.x *= uWalkerX > pos.x ? 1.0 : -1.0;
  } else {
    show = part < 3.0 || part == 5.0 ? 1.0 : 0.0;
    if (part == 5.0) tone = vec3(0.86, 0.84, 0.74);
    vec2 dir = aVel.xy / max(speed, 1e-4);
    float face = dir.x < 0.0 ? -1.0 : 1.0;
    // Wings beat hard on the way up and tuck back in a dive.
    float tuck = smoothstep(0.12, 0.34, -aVel.y);
    float flap = sin(uTime * (17.0 + fract(aTrait) * 5.0) + aTrait * 80.0);
    if (part == 1.0 || part == 2.0) {
      float s = p.y;
      float lift = part == 1.0 ? flap * 0.95 - 0.10 : flap * 0.85 + 0.22;
      vec2 open = vec2(p.x - 0.18 * s, 0.05 + s * lift);
      vec2 shut = vec2(p.x * (1.0 - s * 0.5) - 0.95 * s, 0.06 + s * (part == 1.0 ? 0.16 : 0.42) + p.x * s * 0.25);
      p = mix(open, shut, tuck);
      tone = part == 1.0 ? ink + vec3(0.055, 0.055, 0.075) : ink * 0.8;
    }
    // Keep the body fairly level unless it is really moving.
    vec2 heading = normalize(mix(vec2(face, 0.0), dir, smoothstep(0.03, 0.2, speed) * 0.9));
    q = heading * p.x + vec2(-heading.y, heading.x) * face * p.y;
  }

  vec2 at = pos.xy + q * size * show;
  if (sitting && pos.z < 0.3) at += stir(pos.xy);
  at.x += uPan.x * mix(0.016, 0.005, clamp(pos.z, 0.0, 1.0));
  vColor = vec4(tone, 1.0);
  gl_Position = vec4(at.x / uHalf, (at.y * uScale + HORIZON) * 2.0 - 1.0, 0.0, 1.0);
}`;
