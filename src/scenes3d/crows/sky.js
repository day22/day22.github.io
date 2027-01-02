import { groundAt } from './land';

// Winter dusk, looking south up the river. The sun has gone down behind the
// West Hills on the right, and Mount Hood catches the last of it on the left.

export const SUN = [0.76, 0.075, -0.645];

export const LAMPS = [
  [0.62, 0.34], [0.78, 0.02],
].map(([x, z]) => [x, groundAt(x, z), z]);

// On a phone the mountains move in, so they still fit.
export const sky = (small) => `
const vec3 SUNLIGHT = vec3(0.95, 0.30, 0.30);

vec3 air(vec3 d) {
  float h = max(d.y, 0.0);
  float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(SUN.xz));
  vec3 low = mix(vec3(0.105, 0.070, 0.165), vec3(0.78, 0.225, 0.150), pow(side, 3.2));
  vec3 mid = mix(vec3(0.030, 0.030, 0.105), vec3(0.150, 0.056, 0.170), pow(side, 2.2));
  vec3 high = vec3(0.0045, 0.0085, 0.038);
  vec3 c = mix(low, mid, smoothstep(0.0, 0.15, h));
  c = mix(c, high, smoothstep(0.08, 0.44, h));
  c += vec3(0.70, 0.21, 0.09) * pow(max(dot(d, SUN), 0.0), 9.0) * 0.5;
  return c;
}

// Mount Hood: x is across, y is up, both in the picture's own angles.
vec3 hood(vec3 c, float around, float up) {
  float x = around - ${small ? '(-0.095)' : '(-0.33)'};
  float wide = x < 0.0 ? ${small ? '0.17' : '0.25'} : ${small ? '0.19' : '0.28'};
  float k = clamp(1.0 - abs(x) / wide, 0.0, 1.0);
  float crag = (noise(vec2(x * 75.0, 3.0)) - 0.5) * 0.011 + (noise(vec2(x * 210.0, 8.0)) - 0.5) * 0.004;
  float top = 0.142 * (0.42 * k + 0.58 * pow(k, 2.4)) + crag * smoothstep(0.0, 0.5, k);
  float body = smoothstep(0.0012, -0.0012, up - top);
  // Ridges run down from the summit, bright on the side facing the sunset
  float down = max(0.142 - up, 0.002);
  float fan = x / (down + 0.022);
  fan += (fbm(vec2(x * 26.0, up * 30.0)) - 0.5) * 1.1;
  float fold = fbm(vec2(fan * 1.5 + 7.0, down * 11.0)) + 0.22 * noise(vec2(x * 150.0 + fan * 2.0, up * 60.0));
  float next = fbm(vec2(fan * 1.5 + 7.22, down * 11.0)) + 0.22 * noise(vec2(x * 150.0 + fan * 2.0 + 0.45, up * 60.0));
  float lit = clamp(0.46 + x * 3.4 + (fold - next) * 2.6, 0.0, 1.0);
  vec3 snow = mix(vec3(0.115, 0.095, 0.245), vec3(1.10, 0.36, 0.30), lit * 0.85);
  float rock = smoothstep(0.62, 0.78, fold) * 0.6 + smoothstep(0.080, 0.030, up + (fold - 0.65) * 0.09) * 0.9;
  vec3 m = mix(snow, vec3(0.070, 0.050, 0.130), clamp(rock, 0.0, 1.0));
  m = mix(m, air(vec3(sin(around), 0.01, -cos(around))) * 0.8, smoothstep(0.075, 0.0, up) * 0.75);
  return mix(c, m, body);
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
  float near = pow(max(dot(d, SUN) * 0.5 + 0.5, 0.0), 5.0);
  c = mix(c, mix(vec3(0.030, 0.022, 0.075), vec3(0.62, 0.150, 0.150), near), smoothstep(0.47, 0.8, n) * smoothstep(0.03, 0.16, h) * 0.6);
  float around = atan(d.x, -d.z);
  float up = d.y / max(length(d.xz), 1e-4);
  c = hood(c, around, up);
  // The foothills of the Cascades
  float ridge = 0.012 + 0.024 * fbm(vec2(around * 4.0 + 6.0, 2.0)) + 0.002 * noise(vec2(around * 90.0, 1.0));
  c = mix(c, mix(air(vec3(d.x, 0.02, d.z)) * 0.50, vec3(0.030, 0.024, 0.075), 0.5), smoothstep(0.0012, -0.0012, up - ridge));
  // Mount Tabor: a dark wooded hump among the lights of the east side
  float t = (around - ${small ? '0.075' : '(-0.085)'}) / ${small ? '0.080' : '0.125'};
  float hump = 0.049 * exp(-t * t * 1.5) + 0.018 * exp(-(t - 1.2) * (t - 1.2) * 3.0) + 0.0035 * noise(vec2(around * 170.0, 4.0)) * exp(-t * t);
  vec2 lot = vec2(around, up) * vec2(260.0, 280.0);
  float home = step(0.955, hash(floor(lot))) * smoothstep(0.35, 0.05, length(fract(lot) - 0.5)) * smoothstep(0.030, 0.008, up);
  vec3 wood = mix(vec3(0.016, 0.015, 0.038), air(vec3(d.x, 0.02, d.z)) * 0.42, 0.30 + 0.5 * smoothstep(0.020, -0.004, up));
  c = mix(c, wood + vec3(1.0, 0.55, 0.22) * home * 0.5, smoothstep(0.001, -0.001, up - hump) * smoothstep(0.002, 0.014, hump));
  return c;
}

vec3 skyLight(vec3 n) {
  vec3 up = vec3(0.034, 0.036, 0.098);
  vec3 rose = vec3(0.200, 0.055, 0.085) * pow(max(dot(n, normalize(vec3(SUN.x, 0.15, SUN.z))) * 0.5 + 0.5, 0.0), 2.0);
  vec3 streets = vec3(0.075, 0.040, 0.020) * max(0.5 - n.y * 0.5, 0.0);
  return up * (n.y * 0.45 + 0.6) + rose + streets;
}

// Two street lamps on the near hillside
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  ${LAMPS.map(
    ([x, y, z]) => `{ vec3 l = vec3(${x.toFixed(3)}, ${(y + 0.1).toFixed(3)}, ${z.toFixed(3)}) - p; float d = dot(l, l);
    sum += vec3(1.0, 0.52, 0.17) * 0.016 / (d + 0.0016) * max(dot(n, normalize(l)) * 0.6 + 0.4, 0.0) * smoothstep(0.5, 0.0, d); }`
  ).join('\n  ')}
  return sum;
}

vec3 veil(vec3 c, vec3 p, float mist) {
  vec3 ray = p - cameraPosition;
  float far = length(ray);
  vec3 d = ray / far;
  far = max(far - uExtra, 0.0);
  // Evening mist lying in the streets downtown, lit from below. It thickens
  // with depth, so whatever flies between the buildings stands out against it.
  float into = clamp((-1.0 - p.z) / max(cameraPosition.z - p.z, 0.01), 0.0, 1.0) * length(ray);
  float low = exp(-max(p.y - 0.05, 0.0) * 4.2);
  float town = smoothstep(0.34, 0.62, p.x - max(-p.z - 3.4, 0.0) * 0.2) * smoothstep(-6.5, -4.0, p.z);
  float thick = (1.0 - exp(-into * 1.5 * low)) * town;
  c = mix(c, vec3(0.50, 0.165, 0.145), thick * mist);
  return mix(c, air(normalize(vec3(d.x, 0.05, d.z))) * 0.55, 1.0 - exp(-pow(far * 0.115, 2.0)));
}
vec3 haze(vec3 c, vec3 p) { return veil(c, p, 0.82); }
// The crows keep their edge in it.
vec3 crowHaze(vec3 c, vec3 p) { return veil(c, p, 0.22); }
`;

export const MIST = `
float mist(vec3 p) {
  float low = exp(-max(p.y, 0.0) * 8.0);
  return low * (0.4 + noise3(p * vec3(2.0, 5.0, 2.0) + vec3(uTime * 0.05, 0.0, 0.0))) * 0.16 + 0.012;
}
`;

export const SURFACE = `
const int TOWER = 1; const int GLASS = 2; const int GRASS = 3; const int STONE = 4; const int METAL = 5; const int STREETS = 6; const int LANTERN = 7;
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
    // Street light climbs the walls downtown.
    glow += vec3(1.0, 0.42, 0.15) * 0.085 * exp(-max(p.y - 0.03, 0.0) * 9.0) * smoothstep(0.3, 0.5, p.x) * smoothstep(-4.4, -3.0, p.z) * (1.0 - 0.6 * pane);
    gloss = pane * 0.5 * (1.0 - on);
  } else if (kind == LANTERN) {
    // A glass spire lit from inside: steel ribs over a glow that fades upward
    vec2 g = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y) * vec2(165.0, 110.0), w = fwidth(g) * 0.8 + 0.1;
    vec2 rib = smoothstep(w, vec2(0.0), abs(fract(g) - 0.5) - 0.38 + w * 0.5);
    float glass = mix(0.72, rib.x * rib.y, smoothstep(0.9, 0.3, max(w.x, w.y)));
    glow *= (0.18 + 0.82 * glass) * mix(1.25, 0.22, smoothstep(0.02, 0.22, p.y));
    c *= 0.5;
    gloss = 0.5;
  } else if (kind == GLASS) gloss = 0.6;
  else if (kind == GRASS) {
    float g = fbm(p.xz * 30.0) * 0.6 + noise(p.xz * 190.0) * 0.4;
    c *= 0.5 + g;
  } else if (kind == STREETS) {
    // City blocks from above: dark roofs and yards between lit streets
    vec2 g = p.xz / vec2(0.105, 0.135), f = abs(fract(g) - 0.5);
    vec2 wide = fwidth(g) * 0.8 + 0.035;
    vec2 road = smoothstep(0.5 - wide, vec2(0.5), f);
    float street = max(road.x, road.y) * 0.07 / max(wide.x, wide.y);
    float flatness = smoothstep(0.075, 0.035, p.y);
    c *= 0.6 + 0.6 * fbm(p.xz * 26.0);
    // Lamps, not lines: beads of light, brighter on some streets than others.
    float busy = mix(hash(vec2(floor(g.x + 0.5), 3.0)), hash(vec2(floor(g.y + 0.5), 9.0)), step(road.x, road.y));
    float along = road.x > road.y ? p.z : p.x;
    float bead = mix(pow(0.5 + 0.5 * cos(along * 330.0), 5.0) * 3.0, 0.75, smoothstep(0.006, 0.02, max(fwidth(p.x), fwidth(p.z))));
    float park = smoothstep(-0.30, -0.45, p.z) + step(p.x, 0.0);
    glow += vec3(1.0, 0.48, 0.16) * street * bead * (0.02 + 0.13 * busy * busy) * flatness * min(park, 1.0);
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
