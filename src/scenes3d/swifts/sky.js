// Ten minutes after a September sunset: amber on the horizon, teal overhead.

export const SUN = [-0.55, 0.055, -0.83];

export const SKY = `
const vec3 SUNLIGHT = vec3(2.5, 0.98, 0.36);
const vec3 MOON = normalize(vec3(0.42, 0.36, -0.83));

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.085, 0.115, 0.150), vec3(0.90, 0.330, 0.090), pow(side, 3.5));
  vec3 mid = mix(vec3(0.030, 0.082, 0.115), vec3(0.105, 0.185, 0.170), pow(side, 1.8));
  vec3 high = mix(vec3(0.006, 0.020, 0.044), vec3(0.011, 0.044, 0.076), side);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.15, h));
  c = mix(c, high, smoothstep(0.08, 0.50, h));
  float mu = max(dot(d, SUN), 0.0);
  c += vec3(1.4, 0.44, 0.09) * pow(mu, 22.0) * 0.42;
  return c;
}

vec3 sky(vec3 d) {
  vec3 c = air(d);
  float h = max(d.y, 0.0);
  float mu = dot(d, SUN);
  vec2 cell = d.xz / (0.35 + h) * 80.0;
  float star = step(0.9955, hash(floor(cell))) * smoothstep(0.13, 0.03, length(fract(cell) - 0.5)) * (0.7 + 0.3 * sin(uTime * 2.0 + cell.x * 3.0));
  c += star * smoothstep(0.22, 0.6, h) * 1.1;
  // Thin cloud, still catching light from below
  vec2 p = d.xz / (h + 0.12);
  vec2 q = mat2(0.94, 0.34, -0.34, 0.94) * p * vec2(0.5, 1.5) + uTime * vec2(0.003, 0.001);
  float warp = fbm(q * 0.8 + 7.4);
  float n = fbm(q * 1.3 + warp * 1.4);
  float body = smoothstep(0.46, 0.78, n) * smoothstep(0.02, 0.14, h);
  float near = pow(max(mu * 0.5 + 0.5, 0.0), 16.0);
  c = mix(c, mix(vec3(0.024, 0.052, 0.075), vec3(0.62, 0.21, 0.13), near), body * 0.5);
  // A thin moon
  float m = dot(d, MOON);
  float disc = smoothstep(0.99972, 0.99978, m);
  float bite = smoothstep(0.99970, 0.99978, dot(d, normalize(MOON + vec3(0.0105, 0.0065, 0.0))));
  c += vec3(2.6, 2.3, 1.8) * disc * (1.0 - bite) + vec3(0.06, 0.06, 0.055) * pow(max(m, 0.0), 700.0);
  // Forest Park, a dark ridge behind the school
  float around = atan(d.x, -d.z);
  float ridge = 0.012 + 0.125 * fbm(vec2(around * 2.2 + 9.0, 3.0)) * smoothstep(1.9, 0.5, abs(around + 0.1)) + 0.007 * noise(vec2(around * 70.0, 2.0));
  float hills = smoothstep(0.002, -0.002, d.y - ridge);
  c = mix(c, mix(air(vec3(d.x, 0.03, d.z)) * 0.42, vec3(0.014, 0.034, 0.042), 0.6), hills);
  return c;
}

vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.050, 0.098, 0.138);
  vec3 warm = vec3(0.36, 0.130, 0.045) * pow(max(dot(n, normalize(vec3(SUN.x, 0.12, SUN.z))) * 0.5 + 0.5, 0.0), 2.2);
  vec3 ground = vec3(0.028, 0.040, 0.026) * max(0.5 - n.y * 0.5, 0.0);
  return up * (n.y * 0.42 + 0.62) + warm + ground;
}

// Warm light spilling out of the windows and the front door
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  vec3 door = vec3(-0.06, 0.05, 0.19) - p;
  float d = dot(door, door);
  sum += vec3(1.0, 0.50, 0.16) * 0.0085 / (d + 0.004) * max(dot(n, normalize(door)) * 0.7 + 0.3, 0.0);
  float reach = max(p.z - 0.15, 0.0);
  sum += vec3(1.0, 0.52, 0.18) * 0.17 * exp(-reach * 7.0) * step(0.149, p.z) * smoothstep(0.95, 0.5, abs(p.x - 0.1)) * max(n.y, 0.25);
  return sum;
}

vec3 haze(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  return mix(c, air(normalize(vec3(d.x, 0.035, d.z))) * 0.6, 1.0 - exp(-pow(far * 0.125, 1.8)));
}
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y + 0.02, 0.0) * 9.0);
  float drift = 0.5 + noise3(p * vec3(2.4, 5.0, 2.4) + vec3(uTime * 0.04, 0.0, uTime * 0.02));
  return low * drift * 0.22 + 0.022;
}
`;

export const SURFACE = `
const int BRICK = 1; const int GLASS = 2; const int GRASS = 3; const int ROOF = 4; const int METAL = 5;
void surface(int kind, vec3 p, inout vec3 n, inout vec3 c, inout vec3 glow, inout float gloss) {
  if (kind == BRICK) {
    // Courses of brick, laid around whichever way the wall faces
    vec2 q = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y) * vec2(74.0, 190.0);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 cell = floor(q), f = fract(q);
    float fade = smoothstep(2.6, 0.7, distance(p, cameraPosition));
    float mortar = smoothstep(0.0, 0.14, f.x) * smoothstep(0.0, 0.2, f.y);
    c *= mix(1.0, (0.72 + 0.5 * hash(cell)) * mix(0.62, 1.0, mortar), fade);
    c *= 0.8 + 0.4 * fbm(p.xy * 9.0 + p.z * 7.0);
    c *= mix(0.62, 1.0, smoothstep(-0.01, 0.05, p.y));
  } else if (kind == GLASS) {
    gloss = 1.0;
    // A look into the room: follow the ray to the back wall, where shelves and
    // pictures stand against the lamplight. They shift as you move past.
    vec3 ray = normalize(p - cameraPosition);
    vec3 q = p + ray * (0.05 / max(abs(dot(ray, n)), 0.2));
    vec2 shelf = vec2(q.x + q.z, q.y) * vec2(64.0, 46.0);
    float thing = smoothstep(0.52, 0.60, noise(vec2(floor(shelf.x) * 1.7, floor(shelf.y * 0.5) * 2.3 + 5.0))) * smoothstep(0.0, 0.12, fract(shelf.x)) * smoothstep(1.0, 0.88, fract(shelf.x));
    glow *= (0.50 + 0.85 * noise(vec2(q.x + q.z, q.y) * 21.0 + 3.0)) * mix(1.0, 0.42, thing);
  } else if (kind == GRASS) {
    float near = smoothstep(2.4, 0.6, distance(p, cameraPosition));
    float g = mix(0.5, fbm(p.xz * 26.0) * 0.6 + noise(p.xz * 210.0) * 0.4, 0.25 + 0.75 * near);
    c *= 0.5 + g;
    c = mix(c, c * vec3(1.35, 1.15, 0.7), smoothstep(0.45, 0.7, fbm(p.xz * 3.0 + 4.0)) * 0.5);
    n = normalize(n + vec3(noise(p.xz * 160.0) - 0.5, 0.0, noise(p.xz * 160.0 + 40.0) - 0.5) * 0.7 * near);
  } else if (kind == ROOF) {
    c *= 0.8 + 0.4 * noise(p.xz * 60.0);
  } else if (kind == METAL) gloss = 0.35;
}
`;
