// Pieces every 3D scene's shaders share.

// Random numbers for noise(), worked out once. Clouds, stone and water ask for
// them dozens of times a pixel, and looking them up halves the cost of a frame.
export function noiseTable(toHalf) {
  const SIZE = 256;
  const value = (x, y) => {
    const fract = (n) => n - Math.floor(n);
    const [a, b] = [fract(x * 0.1031), fract(y * 0.1031)];
    const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33);
    return fract((a + b + d * 2) * (a + d));
  };
  const table = new Uint16Array(SIZE * SIZE * 2);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const k = (y * SIZE + x) * 2;
      table[k] = toHalf(value(x, y));
      table[k + 1] = toHalf(value((x + 37) % SIZE, (y + 113) % SIZE));
    }
  }
  return table;
}

export const NOISE = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
uniform sampler2D uNoise;
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r;
}
// Green holds the layer one step further along z, so a single look does for both.
float noise3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 two = textureLod(uNoise, (i.xy + mod(i.z, 256.0) * vec2(37.0, 113.0) + f.xy + 0.5) / 256.0, 0.0).rg;
  return mix(two.r, two.g, f.z);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; }
  return v;
}
float fbm3(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise3(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
`;

// How much sun reaches a point, read from the shadow map.
export const SHADOW = `
uniform mat4 uSunMatrix;
uniform highp sampler2D uSunMap;
vec3 sunSpot(vec3 p) { return (uSunMatrix * vec4(p, 1.0)).xyz * 0.5 + 0.5; }
float sunAt(vec3 p, float bias) {
  vec3 s = sunSpot(p);
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  return step(s.z - bias, textureLod(uSunMap, s.xy, 0.0).r);
}
float softSun(vec3 p, float bias, float spread, float turn) {
  vec3 s = sunSpot(p);
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  float sum = 0.0;
  for (int i = 0; i < 20; i++) {
    // Four looks around the rim and one in the middle. If they agree, as they
    // do nearly everywhere, there is no shadow edge here and that settles it.
    if (i == 5 && (sum < 0.5 || sum > 4.5)) return sum / 5.0;
    float k = float(i < 4 ? i + 16 : i - 4);
    float a = k * 2.39996 + turn * 6.2832;
    vec2 o = vec2(cos(a), sin(a)) * sqrt((k + 0.5) / 20.0) * spread;
    sum += step(s.z - bias, textureLod(uSunMap, s.xy + o, 0.0).r);
  }
  return sum / 20.0;
}
`;

// Reads the mirrored view, for water at a height of zero.
export const MIRROR = `
uniform sampler2D uMirror; uniform mat4 uMirrorMatrix;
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
`;
