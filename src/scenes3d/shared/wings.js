// Bird models, as triangles. Each corner is [across, along, up] with the way
// it faces, and how far along the wing it is (0 on the body, 1 at the tip).

const flat = (points) =>
  points.map(([x, y, z = 0]) => ({ at: [x, y, z], out: [0, 0, 1], wing: Math.abs(x) > 0.14 ? Math.abs(x) : 0 }));

const BODY = [[0, 0.8], [-0.13, 0.1], [0.13, 0.1], [-0.13, 0.1], [0, -0.75], [0.13, 0.1], [0, 0.8], [0, 0.05, 0.13], [0, -0.75]];
export const STARLING = flat([[0, 0.34], [1, -0.3], [0, -0.16], [0, 0.34], [0, -0.16], [-1, -0.3], ...BODY]);

// Swifts are all wing: a thin sickle on a stub of a body.
export const SWIFT = flat(
  [1, -1].flatMap((k) => [
    [0, 0.34], [0.42 * k, 0.26], [0, -0.04],
    [0.42 * k, 0.26], [0.36 * k, 0.03], [0, -0.04],
    [0.42 * k, 0.26], [k, -0.46], [0.36 * k, 0.03],
  ]).concat([[0, 0.55], [-0.11, 0.12], [0.11, 0.12], [-0.11, 0.12], [0, -0.55], [0.11, 0.12], [0, 0.5], [0, 0.1, 0.1], [0, -0.5]])
);

// A crow: rounded body, heavy beak, broad wings with spread fingers, a fan tail.
// For shadows, reflections and crows too far off to show a beak.
export const PLAIN_CROW = flat(
  [1, -1].flatMap((k) => [
    [0.05 * k, 0.3], [0.45 * k, 0.4], [0.05 * k, -0.16],
    [0.45 * k, 0.4], [0.44 * k, -0.18], [0.05 * k, -0.16],
    [0.45 * k, 0.4], [1.0 * k, 0.1], [0.44 * k, -0.18],
    [1.0 * k, 0.1], [0.84 * k, -0.24], [0.44 * k, -0.18],
  ]).concat([
    [0, 0.8], [-0.12, 0.2], [0.12, 0.2], [-0.12, 0.2], [0, -0.45], [0.12, 0.2], [0, 0.8], [0, 0.2, 0.12], [0, -0.45],
    [0, 0.8], [0, -0.45], [0, 0.2, -0.12], [0, -0.3], [-0.14, -0.84], [0.14, -0.84],
  ])
);

export function crowModel(detail = 7, far = false) {
  const out = [];
  const rings = far ? [[-0.42, 0.03, -0.01], [0.02, 0.125, 0], [0.42, 0.085, 0.035], [0.6, 0.06, 0.04], [0.82, 0.004, 0.01]] : [
    [-0.42, 0.035, -0.01], [-0.22, 0.09, -0.005], [0.02, 0.125, 0], [0.24, 0.115, 0.01], [0.38, 0.085, 0.03],
    [0.5, 0.092, 0.045], [0.6, 0.06, 0.04], [0.64, 0.034, 0.03], [0.82, 0.004, 0.01],
  ];
  const at = ([y, r, z], i) => {
    const a = (i / detail) * Math.PI * 2;
    return { at: [Math.cos(a) * r, y, z + Math.sin(a) * r * 0.95], out: [Math.cos(a), 0, Math.sin(a)], wing: 0 };
  };
  for (let j = 0; j < rings.length - 1; j += 1) {
    for (let i = 0; i < detail; i += 1) {
      const [a, b, c, d] = [at(rings[j], i), at(rings[j], i + 1), at(rings[j + 1], i), at(rings[j + 1], i + 1)];
      out.push(a, b, c, b, d, c);
    }
  }
  const sheet = (points, lift = 0) =>
    points.forEach(([x, y, w = Math.abs(x)]) => out.push({ at: [x, y, lift], out: [0, 0, 1], wing: w }));
  [1, -1].forEach((k) => {
    // Shoulder, elbow, then five fingers
    sheet([
      [0.06 * k, 0.28, 0.02], [0.4 * k, 0.4], [0.06 * k, -0.14, 0.02],
      [0.4 * k, 0.4], [0.42 * k, -0.18], [0.06 * k, -0.14, 0.02],
      [0.4 * k, 0.4], [0.7 * k, 0.3], [0.42 * k, -0.18],
      [0.7 * k, 0.3], [0.68 * k, -0.14], [0.42 * k, -0.18],
    ], 0.05);
    [[1.0, 0.16], [1.03, 0.04], [0.98, -0.09], [0.9, -0.2], [0.79, -0.27]].forEach(([x, y], i) => {
      const y0 = 0.3 - i * 0.088;
      sheet([[0.69 * k, y0], [x * k, y], [0.685 * k, y0 - 0.088]], 0.05);
    });
  });
  // The tail fan
  sheet([[-0.04, -0.34, 0], [-0.15, -0.82, 0], [0.0, -0.88, 0], [-0.04, -0.34, 0], [0, -0.88, 0], [0.04, -0.34, 0], [0.04, -0.34, 0], [0, -0.88, 0], [0.15, -0.82, 0]]);
  return out;
}
