import { NOISE } from '../shared/glsl';

export const HORIZON = 0.215; // the foot of the school, as a fraction of the picture

export const sceneFragment = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScale;
uniform float uHalf;
uniform float uTime;
uniform vec2 uPan;
uniform vec4 uSchoolBox;
uniform vec4 uHillBox;
uniform sampler2D uSchoolMap;
uniform sampler2D uHillMap;
uniform vec4 uFansBox;
uniform vec4 uHawkBox;
uniform sampler2D uFansMap;
uniform sampler2D uHawkMap;
out vec4 outColor;
${NOISE}
const float HORIZON = ${HORIZON};

vec4 layer(sampler2D map, vec4 box, vec2 q) {
  vec2 uv = (q - box.xy) * box.zw;
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  return textureLod(map, uv, 0.0) * inside.x * inside.y;
}

// Dusk in September: apricot low down, then straw, sea green and deep teal.
vec3 ramp(float f) {
  vec3 c = mix(vec3(0.98, 0.58, 0.42), vec3(0.98, 0.72, 0.48), smoothstep(0.0, 0.16, f));
  c = mix(c, vec3(0.86, 0.79, 0.60), smoothstep(0.12, 0.34, f));
  c = mix(c, vec3(0.48, 0.68, 0.66), smoothstep(0.28, 0.56, f));
  c = mix(c, vec3(0.20, 0.42, 0.53), smoothstep(0.5, 0.8, f));
  return mix(c, vec3(0.08, 0.20, 0.34), smoothstep(0.74, 1.06, f));
}

void main() {
  vec2 frag = gl_FragCoord.xy / uRes;
  vec2 q = vec2((frag.x - 0.5) * 2.0 * uHalf, (frag.y - HORIZON) / uScale);
  float f = max(q.y, 0.0) * uScale / (1.0 - HORIZON);
  vec3 c = ramp(f);

  // The sun has just gone, off to the left.
  vec2 gone = q - vec2(-0.75, -0.02);
  c += vec3(0.75, 0.30, 0.12) * exp(-length(gone * vec2(0.6, 1.2)) * 2.6) * 0.45;

  // Mackerel cloud: small ripples in long soft bands.
  vec2 p = vec2(q.x * 1.1 + uTime * 0.005 - uPan.x * 0.005, q.y * 3.2);
  float bands = fbm(p + vec2(3.7, 1.3));
  float scales = noise(vec2(q.x * 16.0 + bands * 7.0 + uTime * 0.03, q.y * 46.0 + bands * 9.0));
  float cloud = smoothstep(0.46, 0.72, bands) * smoothstep(0.32, 0.66, scales) * smoothstep(0.1, 0.3, f);
  vec3 lit = mix(vec3(1.0, 0.70, 0.52), vec3(0.56, 0.62, 0.70), smoothstep(0.25, 0.9, f));
  c = mix(c, lit, cloud * 0.5);
  float streak = smoothstep(0.56, 0.68, fbm(vec2(q.x * 0.9 - uTime * 0.004 + 9.0, q.y * 13.0)));
  c = mix(c, vec3(0.96, 0.52, 0.45), streak * 0.42 * smoothstep(0.42, 0.08, f));

  // A thin new moon and the first stars.
  vec2 m = q - vec2(min(uHalf - 0.2, 0.62), 0.56 + (1.0 / uScale - 1.0) * 0.42) - uPan * 0.003;
  float disc = smoothstep(0.0275, 0.0262, length(m));
  float bite = smoothstep(0.0275, 0.0262, length(m - vec2(0.0125, 0.0075)));
  c = mix(c, vec3(1.0, 0.95, 0.82), disc * (1.0 - bite));
  c += vec3(0.5, 0.45, 0.35) * exp(-length(m) * 22.0) * 0.22;
  vec2 cell = floor(q * 70.0);
  float star = step(0.9955, hash(cell)) * smoothstep(0.3, 0.05, length(fract(q * 70.0) - 0.5));
  c += star * smoothstep(0.7, 1.0, f) * (0.4 + 0.25 * sin(uTime * 1.2 + hash(cell + 3.0) * 40.0));

  vec4 school = layer(uSchoolMap, uSchoolBox, q - vec2(uPan.x * 0.008, 0.0));
  c = c * (1.0 - school.a) + school.rgb;
  c += vec3(0.65, 0.32, 0.16) * exp(-abs(q.y - 0.02) * 16.0) * 0.12;

  vec4 hawk = layer(uHawkMap, uHawkBox, q - vec2(uPan.x * 0.008, 0.0));
  c = c * (1.0 - hawk.a) + hawk.rgb;

  vec2 near = q - vec2(uPan.x * 0.018, uPan.y * 0.004);
  vec4 hill = layer(uHillMap, uHillBox, near);
  if (near.y < uHillBox.y + 0.001) hill = vec4(vec3(0.063, 0.125, 0.184) * mix(1.0, 0.72, smoothstep(0.0, 0.4, uHillBox.y - near.y)), 1.0);
  c = c * (1.0 - hill.a) + hill.rgb;
  vec4 fans = layer(uFansMap, uFansBox, near);
  c = c * (1.0 - fans.a) + fans.rgb;
  // Grass, just enough to feel it.
  if (near.y < -0.09) c += (noise(vec2(near.x * 260.0, near.y * 90.0)) - 0.5) * 0.022;

  vec2 centre = frag - vec2(0.5, 0.5);
  c *= 1.0 - dot(centre, centre) * 0.4;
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
out vec4 vColor;
const float HORIZON = ${HORIZON};
const float EYE = 2.5;

void main() {
  vec3 pos = aPos + aVel * uAhead;
  // Pivot the depth around the chimney top, so the funnel lines up with it.
  float near = EYE / (EYE + pos.z);
  vec2 pivot = vec2(-0.06, 0.336);
  vec2 at = pivot + (pos.xy - pivot) * near;
  at.x += uPan.x * (0.008 - pos.z * 0.05);

  // Swifts flicker their wings, then glide on stiff ones.
  float glide = smoothstep(-0.2, 0.5, sin(uTime * 1.7 + aTrait * 90.0));
  float flap = sin(uTime * (46.0 + aTrait * 14.0) + aTrait * 80.0) * glide;
  vec2 dir = normalize(aVel.xy + vec2(1e-4, 0.0));
  float along = mix(0.55, 1.0, clamp(length(aVel.xy) / (length(aVel) + 1e-4), 0.0, 1.0));
  vec2 side = vec2(-dir.y, dir.x);
  float size = uSize * near * near * (0.85 + aTrait * 0.3);
  vec2 q = at + (dir * aCorner.y * along + side * aCorner.x * (0.82 + 0.18 * flap)
                 + vec2(0.0, abs(aCorner.x) * flap * 0.5)) * size;

  float far = smoothstep(-0.5, 0.6, pos.z);
  float high = smoothstep(0.3, 0.9, at.y * uScale / (1.0 - HORIZON));
  vec3 ink = mix(vec3(0.07, 0.08, 0.15), mix(vec3(0.27, 0.22, 0.29), vec3(0.09, 0.17, 0.26), high), far);
  float alpha = 0.9;
  // Once inside, birds are behind the chimney's front wall.
  if (abs(at.x - pivot.x) < 0.045 && at.y < pivot.y + 0.0015 && at.y > 0.2) alpha = 0.0;
  vColor = vec4(ink * alpha, alpha);
  gl_Position = vec4(q.x / uHalf, (q.y * uScale + HORIZON) * 2.0 - 1.0, 0.0, 1.0);
}`;
