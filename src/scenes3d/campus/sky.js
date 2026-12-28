// A spring afternoon on campus: soft blue sky, and sun raking in over the roofs.

export const SUN = [0.66, 0.46, -0.6];

export const SKY = `
const vec3 SUNLIGHT = vec3(5.4, 4.2, 2.7);

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float mu = max(dot(d, SUN), 0.0);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.42, 0.56, 0.68), vec3(0.98, 0.80, 0.60), pow(side, 2.4));
  vec3 high = mix(vec3(0.055, 0.200, 0.480), vec3(0.095, 0.270, 0.520), side);
  vec3 c = mix(low, high, smoothstep(0.02, 0.42, h));
  c += vec3(1.1, 0.80, 0.45) * (pow(mu, 12.0) * 0.30 + pow(mu, 200.0) * 1.1);
  return c;
}

vec3 sky(vec3 d) {
  vec3 c = air(d);
  float h = max(d.y, 0.0);
  c += vec3(26.0, 20.0, 11.0) * smoothstep(0.99945, 0.9997, dot(d, SUN));
  vec2 p = d.xz / (h + 0.2) * vec2(0.8, 1.2) + uTime * vec2(0.005, 0.001);
  float n = fbm(p + fbm(p * 0.9 + 2.0) * 1.1);
  float lit = fbm(p + fbm(p * 0.9 + 2.0) * 1.1 + SUN.xz * 0.16);
  vec3 cloud = mix(vec3(0.62, 0.62, 0.72), vec3(1.35, 1.12, 0.92), clamp(0.5 + (n - lit) * 3.0, 0.0, 1.0));
  c = mix(c, cloud, smoothstep(0.50, 0.78, n) * smoothstep(0.04, 0.2, h) * 0.8);
  // Treetops beyond the buildings
  float around = atan(d.x, -d.z);
  float ridge = 0.030 + 0.045 * fbm(vec2(around * 7.0, 1.0)) + 0.008 * noise(vec2(around * 60.0, 2.0));
  c = mix(c, mix(air(vec3(d.x, 0.04, d.z)) * 0.75, vec3(0.12, 0.20, 0.13), 0.55), smoothstep(0.003, -0.003, d.y - ridge));
  return c;
}

vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.34, 0.42, 0.55);
  vec3 warm = vec3(0.52, 0.40, 0.25) * pow(max(dot(n, normalize(vec3(SUN.x, 0.2, SUN.z))) * 0.5 + 0.5, 0.0), 2.0);
  vec3 ground = vec3(0.26, 0.23, 0.13) * max(0.5 - n.y * 0.5, 0.0);
  return up * (n.y * 0.38 + 0.66) + warm * 0.7 + ground;
}

vec3 lamps(vec3 p, vec3 n) { return vec3(0.0); }

vec3 haze(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  return mix(c, air(normalize(vec3(d.x, 0.07, d.z))) * 0.85, 1.0 - exp(-pow(far * 0.108, 2.2)));
}
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y + 0.14, 0.0) * 1.6);
  float drift = 0.5 + 1.0 * noise3(p * vec3(2.6, 3.5, 2.6) + vec3(uTime * 0.06, 0.0, uTime * 0.03));
  return low * drift * 0.11;
}
`;

export const SURFACE = `
const int BARK = 1; const int LAWN = 2; const int HALL = 3; const int RUBBER = 4; const int CLOTH = 5; const int GLASS = 6;
const int SLATE = 7; const int STONE = 8; const int IRON = 9; const int LEADED = 10;

// Brick laid in rows, with pale joints that fade out with distance
vec3 bricks(vec2 q, vec3 tone) {
  vec2 e = fwidth(q);
  q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 f = fract(q);
  float clear = 1.0 - smoothstep(0.25, 0.7, max(e.x, e.y));
  float joint = smoothstep(0.0, 0.08, f.x) * smoothstep(0.0, 0.16, f.y);
  vec3 c = tone * (1.0 + (hash(floor(q)) - 0.5) * 0.55 * clear);
  return mix(c, mix(vec3(0.52, 0.44, 0.36), c, joint), 0.55 * clear);
}

void surface(int kind, vec3 p, inout vec3 n, inout vec3 c, inout vec3 glow, inout float gloss) {
  if (kind == BARK) {
    float g = fbm(vec2(atan(n.x, n.z) * 2.0, p.y * 60.0)) * 0.6 + fbm(p.xy * 90.0) * 0.4;
    c *= 0.55 + g * 0.95;
  } else if (kind == LAWN) {
    // The walks are part of the ground: worn red brick with a pale edge.
    float back = step(p.z, 0.0);
    float away = min(abs(p.z) - 0.085, min(abs(p.x) - 0.075, abs(abs(p.x) + p.z * 0.75 - 0.05) - 0.045) * back + (1.0 - back) * 9.0);
    float soft = max(fwidth(away), 0.0015);
    float path = smoothstep(soft, -soft, away);
    float edge = path * smoothstep(-0.011 - soft, -0.011 + soft, away);
    float near = smoothstep(3.2, 0.8, distance(p, cameraPosition) - uExtra);
    float g = mix(0.5, fbm(p.xz * 28.0) * 0.6 + noise(p.xz * 230.0) * 0.4, 0.3 + 0.7 * near);
    vec3 turf = c * (0.45 + 1.05 * g);
    // Bricks set corner to corner
    vec2 q = vec2(p.x + p.z, p.x - p.z) * vec2(34.0, 68.0);
    vec3 paved = bricks(q, vec3(0.40, 0.175, 0.120)) * (0.8 + 0.4 * fbm(p.xz * 9.0));
    paved = mix(paved, vec3(0.55, 0.47, 0.37), edge);
    c = mix(turf, paved, path);
    n = normalize(n + vec3(noise(p.xz * 180.0) - 0.5, 0.0, noise(p.xz * 180.0 + 40.0) - 0.5) * 0.8 * (1.0 - path) * near);
  } else if (kind == HALL) {
    if (abs(n.y) > 0.5) return;
    float u = abs(n.x) > abs(n.z) ? p.z : p.x;
    float y = p.y + 0.145;
    vec3 wall = bricks(vec2(u * 62.0, y * 150.0), c);
    vec3 trim = vec3(0.74, 0.62, 0.44);
    // Tall windows in pairs, framed in pale terra cotta
    vec2 room = vec2(0.092, 0.122);
    vec2 g = vec2(u, y - 0.012) / room;
    vec2 f = fract(g) - 0.5;
    vec2 e = fwidth(g) + 0.008;
    vec2 box = smoothstep(vec2(0.31, 0.36) + e, vec2(0.31, 0.36) - e, abs(f));
    vec2 pane = smoothstep(vec2(0.25, 0.31) + e, vec2(0.25, 0.31) - e, abs(f));
    float storey = step(y, 0.375);
    float frame = box.x * box.y * storey;
    float glassy = pane.x * pane.y * storey;
    float bars = max(smoothstep(0.022 + e.x, 0.022 - e.x, abs(f.x)), smoothstep(0.018 + e.y, 0.018 - e.y, abs(f.y - 0.08)));
    glassy *= 1.0 - bars;
    // Stone courses between floors
    float course = smoothstep(0.44 - e.y, 0.44 + e.y, abs(f.y)) * step(y, 0.40);
    c = mix(wall, trim, max(frame, course * 0.85));
    float someone = step(0.72, hash(floor(g) + 3.0));
    c = mix(c, vec3(0.045, 0.062, 0.080), glassy);
    glow += vec3(1.0, 0.62, 0.28) * glassy * someone * 0.45;
    gloss = glassy * 0.55;
  } else if (kind == SLATE) {
    vec2 q = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y) * vec2(60.0, 85.0);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    float clear = 1.0 - smoothstep(0.3, 0.8, max(fwidth(q.x), fwidth(q.y)));
    c *= 1.0 + (hash(floor(q)) - 0.5) * 0.5 * clear - 0.25 * smoothstep(0.8, 1.0, fract(q.y)) * clear;
    gloss = 0.08;
  } else if (kind == STONE) {
    c *= 0.82 + 0.34 * fbm(p.xy * 26.0 + p.z * 17.0);
  } else if (kind == IRON) gloss = 0.2;
  else if (kind == LEADED) gloss = 0.5;
  else if (kind == RUBBER) {
    gloss = 0.14;
    glow = c * SUNLIGHT * 0.018; // light bleeding through the rubber
  } else if (kind == CLOTH) gloss = 0.05;
  else if (kind == GLASS) gloss = 1.0;
}
`;
