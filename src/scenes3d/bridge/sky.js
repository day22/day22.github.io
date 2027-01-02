// A bright, misty fall morning under the bridge. The sun sits behind the deck,
// so everything ahead is a silhouette and light falls through the arches.

export const SUN = [-0.37, 0.5, -0.785];

// The bridge runs straight away from us, a little left of the middle.
export const AXIS = -0.25;

export const SKY = `
const vec3 SUNLIGHT = vec3(6.4, 5.2, 3.7);

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float mu = max(dot(d, SUN), 0.0);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.30, 0.46, 0.66), vec3(0.66, 0.82, 0.98), pow(side, 1.8));
  vec3 high = mix(vec3(0.13, 0.30, 0.56), vec3(0.46, 0.66, 0.90), pow(side, 2.0));
  vec3 c = mix(low, high, smoothstep(0.0, 0.75, h));
  c += vec3(1.15, 0.92, 0.62) * (pow(mu, 5.0) * 0.30 + pow(mu, 40.0) * 0.55);
  return c;
}

vec3 sky(vec3 d) {
  vec3 c = air(d);
  c += vec3(30.0, 25.0, 17.0) * smoothstep(0.99965, 0.99985, dot(d, SUN));
  float h = max(d.y, 0.0);
  vec2 p = d.xz / (h + 0.25) * vec2(0.7, 1.0) + uTime * vec2(0.004, 0.002);
  float n = fbm(p + fbm(p * 0.8 + 4.0) * 1.2);
  c = mix(c, c * 1.12 + 0.07, smoothstep(0.45, 0.8, n) * smoothstep(0.05, 0.3, h));
  // Forest Park, ridge behind ridge
  float around = atan(d.x, -d.z);
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 q = vec2(around * (120.0 - k * 30.0) + k * 9.0, k * 7.0);
    float spire = pow(1.0 - abs(noise(q) * 2.0 - 1.0), 2.0) * noise(q * 0.31 + 5.0) + 0.35 * noise(q * 2.7);
    float ridge = 0.195 - k * 0.055 + 0.16 * (fbm(vec2(around * 2.2 + k * 5.0, k + 1.0)) - 0.5) + 0.016 * spire;
    c = mix(c, mix(air(vec3(d.x, 0.05, d.z)), vec3(0.13, 0.25, 0.31), 0.24 + k * 0.16), smoothstep(0.0015, -0.0015, d.y - ridge));
  }
  return c;
}

vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.36, 0.45, 0.56);
  vec3 warm = vec3(0.55, 0.50, 0.40) * pow(max(dot(n, normalize(vec3(SUN.x, 0.25, SUN.z))) * 0.5 + 0.5, 0.0), 2.0);
  vec3 ground = vec3(0.24, 0.24, 0.13) * max(0.5 - n.y * 0.5, 0.0);
  return up * (n.y * 0.36 + 0.62) + warm * 0.6 + ground;
}

vec3 lamps(vec3 p, vec3 n) { return vec3(0.0); }

vec3 haze(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  float thick = 1.0 - exp(-pow(far * 0.108, 1.9));
  thick *= mix(1.0, 0.86, smoothstep(0.5, 2.0, p.y));
  return mix(c, air(normalize(vec3(d.x, 0.09, d.z))) * 0.92, thick);
}
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y, 0.0) * 0.9);
  float drift = 0.35 + 1.3 * noise3(p * vec3(1.9, 2.2, 1.9) + vec3(uTime * 0.07, -uTime * 0.01, uTime * 0.04));
  return low * drift * 0.19;
}
`;

export const SURFACE = `
const int CONCRETE = 1; const int STEEL = 2; const int LAWN = 3; const int BARK = 4; const int FOREST = 5; const int PAINT = 6; const int GLASS = 7; const int PAVED = 8; const int WALL = 9;
void surface(int kind, vec3 p, inout vec3 n, inout vec3 c, inout vec3 glow, inout float gloss) {
  if (kind == CONCRETE) {
    // Poured in wooden forms ninety years ago, and rained on ever since
    float u = abs(n.x) > abs(n.z) ? p.z * 1.0 + 7.0 : p.x + p.z * 3.0;
    float away = distance(p, cameraPosition) - uExtra;
    float near = smoothstep(4.0, 1.0, away);
    float board = p.y * 95.0;
    float seam = smoothstep(0.0, 0.16, abs(fract(board) - 0.5) * 2.0);
    float tone = fbm(vec2(u * 9.0, p.y * 5.0));
    c *= 0.72 + 0.62 * tone;
    c *= 1.0 + (hash(vec2(floor(board), floor(u * 6.0))) - 0.5) * 0.13 * near;
    c *= mix(1.0, 0.86 + 0.14 * seam, near);
    float run = fbm(vec2(u * 44.0, p.y * 2.6 + 3.0));
    float streak = smoothstep(0.54, 0.74, run) * (0.35 + 0.65 * fbm(vec2(u * 12.0, p.y * 9.0 + 8.0)));
    float speck = smoothstep(0.56, 0.76, fbm(vec2(u * 260.0, p.y * 210.0))) * smoothstep(0.42, 0.62, fbm(vec2(u * 11.0, p.y * 3.0 + 20.0)));
    c = mix(c, vec3(0.045, 0.043, 0.038), clamp(streak * 0.75 + speck * near * 0.2, 0.0, 0.8));
    c = mix(c, vec3(0.62, 0.59, 0.53), smoothstep(0.66, 0.76, fbm(vec2(u * 6.0 + 40.0, p.y * 7.0))) * 0.35);
    c = mix(c, vec3(0.13, 0.17, 0.06), smoothstep(0.30, 0.05, p.y + 0.12 * tone) * 0.5);
  } else if (kind == STEEL) {
    c *= 0.86 + 0.28 * noise(p.xz * 40.0 + p.y * 33.0);
    c = mix(c, vec3(0.20, 0.13, 0.08), smoothstep(0.66, 0.8, fbm(p.zy * 38.0 + p.x * 20.0)) * 0.35);
    gloss = 0.10;
  } else if (kind == PAINT) gloss = 0.12;
  else if (kind == GLASS) gloss = 0.7;
  else if (kind == PAVED) c *= 0.72 + 0.4 * fbm(p.xz * 14.0) + 0.16 * noise(p.xz * 190.0);
  else if (kind == WALL) c *= 0.8 + 0.3 * fbm(vec2((p.x + p.z) * 9.0, p.y * 14.0));
  else if (kind == LAWN) {
    float near = smoothstep(3.4, 0.8, distance(p, cameraPosition) - uExtra);
    float g = mix(0.5, fbm(p.xz * 26.0) * 0.6 + noise(p.xz * 220.0) * 0.4, 0.3 + 0.7 * near);
    c *= 0.38 + 0.9 * g;
    // Worn and dry in places
    c = mix(c, vec3(0.20, 0.17, 0.07) * (0.6 + 0.8 * g), smoothstep(0.5, 0.78, fbm(p.xz * 2.3 + 7.0)) * 0.6);
    c *= 0.84 + 0.3 * fbm(p.xz * 5.0);
    // A strip of sandy beach, dark where the river has just been
    vec3 sand = vec3(0.40, 0.33, 0.24) * (0.75 + 0.45 * g);
    c = mix(c, mix(vec3(0.17, 0.15, 0.12), sand, smoothstep(0.003, 0.016, p.y)), smoothstep(0.058, 0.044, p.y + (noise(p.xz * 30.0) - 0.5) * 0.016));
    if (p.z < -7.5) c = vec3(0.050, 0.085, 0.045);
    n = normalize(n + vec3(noise(p.xz * 180.0) - 0.5, 0.0, noise(p.xz * 180.0 + 40.0) - 0.5) * 0.6 * near);
  } else if (kind == BARK) c *= 0.55 + 0.95 * fbm(vec2(atan(n.x, n.z) * 4.0, p.y * 22.0));
  else if (kind == FOREST) c *= 0.7 + 0.6 * noise(p.xy * 60.0);
}
`;

// The Willamette here is wide and slow.
export const RIVER = {
  vertex: `in vec3 position; out vec3 vPos;
    void main() { vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragment: (mirror) => `in vec3 vPos;
    ${mirror}
    float chop(vec2 p) {
      float t = uTime;
      return noise(p * vec2(6.0, 15.0) + vec2(t * 0.2, -t * 0.4)) * 0.5 + noise(p * vec2(17.0, 38.0) + vec2(-t * 0.4, t * 0.6)) * 0.3
           + noise(p * vec2(44.0, 85.0) + vec2(t * 0.6, -t)) * 0.2;
    }
    void main() {
      vec2 p = vPos.xz;
      vec3 ray = vPos - cameraPosition;
      float far = length(ray);
      vec3 view = -ray / far;
      float e = 0.004 + far * 0.0012;
      float k = chop(p);
      vec3 n = normalize(vec3((k - chop(p + vec2(e, 0.0))) * 0.0045 / e, 1.0, (k - chop(p + vec2(0.0, e))) * 0.0045 / e));
      float face = clamp(dot(n, view), 0.02, 1.0);
      float fresnel = 0.05 + 0.95 * pow(1.0 - face, 3.4);
      vec3 seen = smear(vPos, n.xz * vec2(0.08, 0.2) / (0.7 + far * 0.25), 0.02);
      vec3 c = mix(vec3(0.045, 0.085, 0.085), seen, fresnel);
      c += SUNLIGHT * sunAt(vPos, 0.004) * pow(max(dot(n, normalize(view + SUN)), 0.0), 500.0) * 0.8;
      outColor = vec4(haze(c, vPos), 1.0);
    }`,
};
