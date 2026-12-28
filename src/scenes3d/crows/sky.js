// Winter dusk downtown: a last band of rose behind the West Hills, deep blue
// above, and the city's own lights doing most of the work.

export const SUN = [0.25, 0.06, -0.96];

export const LAMPS = [
  [-0.62, 0.62], [-0.2, 0.66], [0.22, 0.66], [0.66, 0.62],
];
export const BANK = 0.045; // the near bank stands this far above the river

export const SKY = `
const vec3 SUNLIGHT = vec3(0.85, 0.26, 0.30);

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.050, 0.046, 0.100), vec3(0.50, 0.118, 0.145), pow(side, 4.0));
  vec3 mid = mix(vec3(0.011, 0.015, 0.056), vec3(0.075, 0.032, 0.130), pow(side, 2.5));
  vec3 high = vec3(0.0035, 0.0065, 0.030);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.16, h));
  c = mix(c, high, smoothstep(0.08, 0.46, h));
  c += vec3(0.55, 0.15, 0.10) * pow(max(dot(d, SUN), 0.0), 12.0) * 0.55;
  return c;
}

vec3 sky(vec3 d) {
  vec3 c = air(d);
  float h = max(d.y, 0.0);
  vec2 cell = d.xz / (0.35 + h) * 85.0;
  float own = hash(floor(cell));
  float star = step(0.992, own) * smoothstep(0.3, 0.0, length(fract(cell) - 0.5));
  c += star * smoothstep(0.16, 0.55, h) * (0.35 + 0.3 * sin(uTime * 1.5 + own * 900.0));
  vec2 p = d.xz / (h + 0.12);
  vec2 q = p * vec2(0.45, 1.5) + uTime * vec2(0.004, 0.0);
  float n = fbm(q + fbm(q * 0.8 + 3.0) * 1.3);
  float near = pow(max(dot(d, SUN) * 0.5 + 0.5, 0.0), 9.0);
  c = mix(c, mix(vec3(0.016, 0.016, 0.050), vec3(0.30, 0.066, 0.110), near), smoothstep(0.47, 0.8, n) * smoothstep(0.02, 0.14, h) * 0.6);
  // The West Hills, with a scatter of house lights
  float around = atan(d.x, -d.z);
  float ridge = 0.020 + 0.090 * fbm(vec2(around * 2.0 + 6.0, 2.0)) * smoothstep(2.4, 0.8, abs(around)) + 0.004 * noise(vec2(around * 80.0, 1.0));
  float hills = smoothstep(0.002, -0.002, d.y - ridge);
  vec3 dark = mix(air(vec3(d.x, 0.03, d.z)) * 0.30, vec3(0.012, 0.011, 0.034), 0.5);
  vec2 lot = vec2(around, d.y) * vec2(240.0, 260.0);
  float home = step(0.972, hash(floor(lot))) * smoothstep(0.35, 0.05, length(fract(lot) - 0.5));
  c = mix(c, dark + vec3(1.0, 0.55, 0.22) * home * 0.42, hills);
  return c;
}

vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.034, 0.036, 0.098);
  vec3 rose = vec3(0.200, 0.055, 0.085) * pow(max(dot(n, normalize(vec3(SUN.x, 0.15, SUN.z))) * 0.5 + 0.5, 0.0), 2.0);
  vec3 streets = vec3(0.075, 0.040, 0.020) * max(0.5 - n.y * 0.5, 0.0);
  return up * (n.y * 0.45 + 0.6) + rose + streets;
}

// Street lamps along the near path
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  ${LAMPS.map(
    ([x, z]) => `{ vec3 l = vec3(${x.toFixed(3)}, 0.178, ${z.toFixed(3)}) - p; float d = dot(l, l);
    sum += vec3(1.0, 0.52, 0.17) * 0.0125 / (d + 0.0012) * max(dot(n, normalize(l)) * 0.6 + 0.4, 0.0) * smoothstep(0.5, 0.0, d); }`
  ).join('\n  ')}
  return sum;
}

vec3 haze(vec3 c, vec3 p) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  return mix(c, air(normalize(vec3(d.x, 0.05, d.z))) * 0.4, 1.0 - exp(-pow(far * 0.10, 2.0)));
}
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y, 0.0) * 8.0);
  return low * (0.4 + noise3(p * vec3(2.0, 5.0, 2.0) + vec3(uTime * 0.05, 0.0, 0.0))) * 0.16 + 0.012;
}
`;

export const SURFACE = `
const int TOWER = 1; const int GLASS = 2; const int GRASS = 3; const int STONE = 4; const int METAL = 5;
void surface(int kind, vec3 p, inout vec3 n, inout vec3 c, inout vec3 glow, inout float gloss) {
  if (kind == TOWER) {
    // Windows, floor by floor. Each building's glow holds its own numbers:
    // how many rooms are lit, how cool the light is, and a seed.
    vec3 own = glow;
    glow = vec3(0.0);
    if (n.y > 0.5) { c *= 0.5; return; }
    vec2 q = vec2(abs(n.x) > abs(n.z) ? p.z + 3.0 : p.x, p.y);
    vec2 size = vec2(0.0088, 0.0118);
    vec2 g = q / size, cell = floor(g), f = fract(g);
    float blur = clamp(length(fwidth(g)) * 0.9, 0.04, 1.0);
    float pane = smoothstep(0.16 - blur * 0.5, 0.16 + blur * 0.5, f.x) * smoothstep(0.16 - blur * 0.5, 0.16 + blur * 0.5, 1.0 - f.x)
               * smoothstep(0.20 - blur * 0.5, 0.20 + blur * 0.5, f.y) * smoothstep(0.16 - blur * 0.5, 0.16 + blur * 0.5, 1.0 - f.y);
    vec2 id = cell + own.z * 91.0;
    float awake = hash(id);
    // Someone switches a light on or off now and then.
    float change = floor(uTime * 0.05 + awake * 7.0);
    float on = step(1.0 - own.x, hash(id + change * 13.0) * 0.72 + 0.28 * hash(vec2(cell.y, own.z * 37.0)));
    vec3 warm = mix(vec3(1.0, 0.50, 0.17), vec3(0.72, 0.80, 1.0), step(1.0 - own.y, hash(id + 5.0)));
    glow = warm * on * pane * (0.35 + 1.15 * hash(id + 9.0));
    c = mix(c, c * 0.22, pane);
    gloss = pane * 0.5 * (1.0 - on);
  } else if (kind == GLASS) gloss = 0.6;
  else if (kind == GRASS) {
    float g = fbm(p.xz * 30.0) * 0.6 + noise(p.xz * 190.0) * 0.4;
    c *= 0.5 + g;
  } else if (kind == STONE) {
    c *= 0.72 + 0.5 * fbm(p.xz * 40.0 + p.y * 60.0);
  } else if (kind == METAL) gloss = 0.12;
}
`;

// The Willamette: slow, dark and full of reflections.
export const RIVER = {
  vertex: `in vec3 position; out vec3 vPos;
    void main() { vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragment: (mirror) => `in vec3 vPos;
    ${mirror}
    float chop(vec2 p) {
      float t = uTime;
      return noise(p * vec2(7.0, 26.0) + vec2(t * 0.25, -t * 0.5)) * 0.5 + noise(p * vec2(19.0, 58.0) + vec2(-t * 0.4, t * 0.6)) * 0.3
           + noise(p * vec2(52.0, 120.0) + vec2(t * 0.6, -t * 1.1)) * 0.2;
    }
    void main() {
      vec2 p = vPos.xz;
      vec3 ray = vPos - cameraPosition;
      float far = length(ray);
      vec3 view = -ray / far;
      float e = 0.004 + far * 0.0012;
      float tall = 0.0042;
      float k = chop(p);
      vec3 n = normalize(vec3((k - chop(p + vec2(e, 0.0))) * tall / e, 1.0, (k - chop(p + vec2(0.0, e))) * tall / e));
      // Patches of smooth water between the ripples
      float slick = smoothstep(0.38, 0.62, fbm(p * vec2(1.6, 4.0) + uTime * 0.02));
      n = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.45 + 0.55 * slick));
      float face = clamp(dot(n, view), 0.02, 1.0);
      float fresnel = 0.05 + 0.95 * pow(1.0 - face, 3.6);
      vec3 seen = smear(vPos, n.xz * vec2(0.09, 0.22) / (0.7 + far * 0.25), 0.014 + 0.012 * slick);
      vec3 c = mix(vec3(0.006, 0.010, 0.024) + lamps(vPos, n) * 0.02, seen, fresnel);
      outColor = vec4(haze(c, vPos), 1.0);
    }`,
};
