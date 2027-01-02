// Sunset over the Pacific. The sun is low, behind the rock and to the left, so
// the beach side is all silhouette and rim light, and the sea side is gold.

export const SUN = [-0.56, 0.125, -0.82];

export const SKY = `
const vec3 SUNLIGHT = vec3(6.6, 2.55, 0.92);

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float mu = dot(d, SUN);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.235, 0.105, 0.200), vec3(1.02, 0.250, 0.085), pow(side, 2.6));
  vec3 mid = mix(vec3(0.115, 0.075, 0.205), vec3(0.42, 0.100, 0.165), pow(side, 1.8));
  vec3 high = mix(vec3(0.016, 0.022, 0.078), vec3(0.040, 0.031, 0.118), side);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.20, h));
  c = mix(c, high, smoothstep(0.10, 0.62, h));
  c += vec3(1.3, 0.33, 0.08) * pow(max(mu, 0.0), 12.0) * 0.34;
  c += vec3(2.4, 0.95, 0.28) * pow(max(mu, 0.0), 130.0) * 0.75;
  return c;
}

vec3 sky(vec3 d) {
  vec3 c = air(d);
  float h = max(d.y, 0.0);
  float mu = dot(d, SUN);
  // The first stars, away from the sun
  vec2 cell = d.xz / (0.35 + h) * 90.0;
  float star = step(0.9965, hash(floor(cell))) * smoothstep(0.13, 0.03, length(fract(cell) - 0.5)) * (0.7 + 0.3 * sin(uTime * 2.0 + cell.x * 3.0));
  c += star * smoothstep(0.35, 0.75, h) * 1.1;
  // The sun, squashed a touch by the air
  float disc = smoothstep(0.99952, 0.99966, dot(normalize(d * vec3(1.0, 1.06, 1.0)), normalize(SUN * vec3(1.0, 1.06, 1.0))));
  c += vec3(26.0, 11.0, 3.6) * disc;
  // High cloud in long wind-combed sheets, lit from underneath
  vec2 p = d.xz / (h + 0.13);
  vec2 q = mat2(0.86, 0.5, -0.5, 0.86) * p * vec2(0.55, 1.35) + uTime * vec2(0.0035, 0.001);
  float warp = fbm(q * 0.7 + 3.1);
  float n = fbm(q * 1.35 + warp * 1.5);
  float toSun = fbm((q + normalize(SUN.xz) * 0.16) * 1.35 + warp * 1.5);
  float body = smoothstep(0.44, 0.74, n) * smoothstep(0.015, 0.13, h);
  float lit = clamp(0.55 + (n - toSun) * 3.2, 0.0, 1.0);
  float near = pow(max(mu * 0.5 + 0.5, 0.0), 4.0);
  vec3 ember = mix(vec3(0.27, 0.085, 0.165), vec3(1.75, 0.40, 0.17), near);
  vec3 dusk = mix(vec3(0.050, 0.040, 0.115), vec3(0.24, 0.075, 0.135), near);
  c = mix(c, mix(dusk, ember, lit), body * 0.72);
  // Coast hills behind the beach, fading round to the headland on the left
  float around = atan(d.x, d.z);
  float land = smoothstep(2.05, 1.5, abs(around + 0.12));
  float ridge = land * (0.006 + 0.044 * fbm(vec2(around * 3.4 + 4.0, 1.0)) + 0.005 * noise(vec2(around * 90.0, 2.0)));
  float hills = smoothstep(0.0022, -0.0022, d.y - ridge);
  c = mix(c, mix(air(vec3(d.x, 0.03, d.z)) * 0.55, vec3(0.050, 0.034, 0.080), 0.45), hills * smoothstep(0.0, 0.008, ridge));
  return c;
}

// Soft light from the whole sky, by the way a surface faces
vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.105, 0.088, 0.225);
  vec3 warm = vec3(0.46, 0.130, 0.105) * pow(max(dot(n, normalize(vec3(SUN.x, 0.12, SUN.z))) * 0.5 + 0.5, 0.0), 2.0);
  vec3 floor_ = vec3(0.085, 0.038, 0.060) * max(-n.y * 0.5 + 0.5, 0.0);
  return up * (n.y * 0.5 + 0.5) + warm + floor_;
}

vec3 haze(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  return mix(c, air(normalize(vec3(d.x, 0.02, d.z))), 1.0 - exp(-far * 0.030));
}
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y, 0.0) * 6.5);
  float drift = 0.55 + 0.9 * noise3(p * vec3(2.6, 5.0, 2.6) + vec3(uTime * 0.05, 0.0, uTime * 0.02));
  return low * drift * 0.30 + 0.030;
}
`;
