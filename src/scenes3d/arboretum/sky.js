// A misty October morning: low sun behind the maples, shafts between them.

export const SUN = [-0.11, 0.2, -0.97];

export const SKY = `
const vec3 SUNLIGHT = vec3(6.2, 4.1, 2.0);

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float mu = max(dot(d, SUN), 0.0);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.36, 0.44, 0.42), vec3(0.62, 0.42, 0.20), pow(side, 2.6));
  vec3 high = mix(vec3(0.020, 0.090, 0.135), vec3(0.030, 0.125, 0.165), side);
  vec3 c = mix(low, high, smoothstep(0.03, 0.25, h));
  c += vec3(1.1, 0.74, 0.32) * (pow(mu, 40.0) * 0.26 + pow(mu, 260.0) * 1.1);
  return c;
}

vec3 sky(vec3 d) {
  vec3 c = air(d);
  float h = max(d.y, 0.0);
  c += vec3(26.0, 18.0, 9.0) * smoothstep(0.99945, 0.9997, dot(d, SUN));
  vec2 p = d.xz / (h + 0.2) * vec2(0.7, 1.1) + uTime * vec2(0.004, 0.001);
  float n = fbm(p + fbm(p * 0.9 + 2.0));
  c = mix(c, c * 1.18 + vec3(0.08, 0.07, 0.05), smoothstep(0.45, 0.8, n) * smoothstep(0.03, 0.2, h) * 0.6);
  // Rows of misty treetops, each paler than the one in front
  float around = atan(d.x, -d.z);
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float lumps = fbm(vec2(around * (5.0 + k * 3.0) + k * 9.0, k));
    float spikes = pow(1.0 - abs(fract(around * (34.0 + k * 9.0)) * 2.0 - 1.0), 1.4) * hash(vec2(floor(around * (34.0 + k * 9.0)), k));
    float ridge = 0.118 - k * 0.032 + 0.045 * lumps + 0.05 * spikes;
    float wood = smoothstep(0.004, -0.004, d.y - ridge);
    c = mix(c, mix(air(vec3(d.x, 0.06, d.z)) * 0.78, vec3(0.10, 0.17, 0.15), 0.18 + k * 0.17), wood * 0.72);
  }
  return c;
}

vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.21, 0.29, 0.33);
  vec3 warm = vec3(0.62, 0.43, 0.20) * pow(max(dot(n, normalize(vec3(SUN.x, 0.2, SUN.z))) * 0.5 + 0.5, 0.0), 2.0);
  vec3 ground = vec3(0.17, 0.13, 0.05) * max(0.5 - n.y * 0.5, 0.0);
  return up * (n.y * 0.42 + 0.62) + warm * 0.7 + ground;
}

vec3 lamps(vec3 p, vec3 n) { return vec3(0.0); }

vec3 haze(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  return mix(c, air(normalize(vec3(d.x, 0.07, d.z))) * 0.8, 1.0 - exp(-pow(far * 0.21, 2.2)));
}
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y + 0.14, 0.0) * 3.0);
  float drift = 0.45 + 1.1 * noise3(p * vec3(2.6, 3.5, 2.6) + vec3(uTime * 0.06, 0.0, uTime * 0.03));
  return low * drift * 0.12;
}
`;

export const SURFACE = `
const int BARK = 1; const int GRASS = 2; const int STONE = 3; const int RUBBER = 4; const int CLOTH = 5; const int GLASS = 6;
void surface(int kind, vec3 p, inout vec3 n, inout vec3 c, inout vec3 glow, inout float gloss) {
  if (kind == BARK) {
    float a = atan(n.x, n.z);
    float g = fbm(vec2(a * 5.0, p.y * 14.0)) * 0.7 + fbm(p.xy * 90.0) * 0.3;
    c *= 0.55 + g * 0.95;
    c = mix(c, vec3(0.10, 0.15, 0.04), smoothstep(0.52, 0.72, fbm(p.xz * 14.0 + p.y * 7.0)) * 0.55 * smoothstep(0.25, -0.12, p.y));
  } else if (kind == GRASS) {
    // The trail is part of the ground: packed grit with leaves blown along it.
    float edge = p.z - 0.012 * sin(p.x * 6.0) - 0.02 * sin(p.x * 2.3 + 1.0);
    float path = smoothstep(0.098, 0.082, abs(edge) + (noise(p.xz * 60.0) - 0.5) * 0.02);
    float near = smoothstep(3.2, 0.8, distance(p, cameraPosition) - uExtra);
    float g = mix(0.5, fbm(p.xz * 28.0) * 0.6 + noise(p.xz * 230.0) * 0.4, 0.3 + 0.7 * near);
    vec3 turf = c * (0.45 + 1.05 * g);
    vec3 grit = vec3(0.42, 0.30, 0.18) * (0.72 + 0.4 * g + 0.12 * noise(p.xz * 420.0) * near);
    c = mix(turf, grit, path);
    n = normalize(n + vec3(noise(p.xz * 180.0) - 0.5, 0.0, noise(p.xz * 180.0 + 40.0) - 0.5) * mix(0.8, 0.25, path) * near);
  } else if (kind == STONE) {
    vec2 q = vec2(p.x + p.z, p.y) * vec2(46.0, 90.0);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 f = fract(q);
    float joint = smoothstep(0.0, 0.1, f.x) * smoothstep(0.0, 0.16, f.y);
    c *= (0.75 + 0.4 * hash(floor(q))) * mix(0.75, 1.0, joint);
  } else if (kind == RUBBER) {
    gloss = 0.14;
    glow = c * SUNLIGHT * 0.018; // light bleeding through the rubber
  } else if (kind == CLOTH) gloss = 0.05;
  else if (kind == GLASS) gloss = 1.0;
}
`;
