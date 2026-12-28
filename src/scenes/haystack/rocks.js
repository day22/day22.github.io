import { seeded } from '../shared/random';

// Paints Haystack Rock and the Needles once, to a canvas the scene uses as a
// texture. The outline follows photos taken from the beach, looking west.

// The painted strip, in scene units (see flock.js).
export const ROCKS = { left: -0.36, right: 0.84, bottom: -0.045, height: 0.5 };

// Outlines in scene units: x across, y up from the waterline.
const HAYSTACK = [
  [0.115, 0], [0.118, 0.04], [0.128, 0.052], [0.131, 0.085], [0.143, 0.09], [0.149, 0.07],
  [0.157, 0.12], [0.166, 0.19], [0.175, 0.232], [0.182, 0.272], [0.199, 0.292], [0.214, 0.326],
  [0.243, 0.352], [0.262, 0.382], [0.292, 0.402], [0.318, 0.43], [0.346, 0.438], [0.368, 0.452],
  [0.392, 0.444], [0.412, 0.447], [0.441, 0.424], [0.478, 0.411], [0.507, 0.386], [0.548, 0.366],
  [0.583, 0.337], [0.622, 0.318], [0.641, 0.289], [0.652, 0.242], [0.671, 0.206], [0.682, 0.156],
  [0.702, 0.112], [0.711, 0.066], [0.731, 0.041], [0.752, 0.03], [0.772, 0],
];
const NEEDLE_A = [
  [-0.095, 0], [-0.088, 0.034], [-0.073, 0.05], [-0.068, 0.096], [-0.058, 0.142], [-0.043, 0.166],
  [-0.03, 0.17], [-0.018, 0.152], [-0.011, 0.108], [0, 0.06], [0.014, 0.034], [0.026, 0.012], [0.032, 0],
];
const NEEDLE_B = [
  [-0.232, 0], [-0.226, 0.03], [-0.217, 0.07], [-0.207, 0.093], [-0.196, 0.098], [-0.187, 0.078],
  [-0.181, 0.038], [-0.17, 0.014], [-0.162, 0],
];
const LOW = [
  [[-0.13, 0], [-0.123, 0.013], [-0.112, 0.017], [-0.103, 0.008], [-0.098, 0]],
  [[0.042, 0], [0.052, 0.018], [0.063, 0.014], [0.072, 0.027], [0.084, 0.017], [0.098, 0.022], [0.11, 0]],
  [[0.768, 0], [0.782, 0.018], [0.8, 0.012], [0.82, 0]],
];

export function paintRocks(width) {
  const scale = width / (ROCKS.right - ROCKS.left);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(ROCKS.height * scale);
  const g = canvas.getContext('2d');
  const X = (x) => (x - ROCKS.left) * scale;
  const Y = (y) => canvas.height - y * scale;

  const trace = (points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.closePath();
  };

  const rock = (points, seed, size) => {
    const random = seeded(seed);
    const xs = points.map((p) => p[0]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const h = Math.max(...points.map((p) => p[1]));
    g.save();
    trace(points);
    g.clip();

    const body = g.createLinearGradient(0, Y(h), 0, Y(0));
    body.addColorStop(0, '#4a3558');
    body.addColorStop(0.55, '#36284c');
    body.addColorStop(1, '#241d3b');
    g.fillStyle = body;
    g.fillRect(X(x0), Y(h), (x1 - x0) * scale, h * scale);

    // Flat facets over a domed shape, lit from the low sun on the left.
    const cols = Math.ceil((x1 - x0) / size) + 1;
    const rows = Math.ceil(h / (size * 1.25)) + 1;
    const mid = (x0 + x1) / 2;
    const mesh = [];
    for (let j = 0; j <= rows; j += 1) {
      for (let i = 0; i <= cols; i += 1) {
        const x = x0 + (i - 0.5 + (j % 2) * 0.5 + (random() - 0.5) * 0.75) * size;
        const y = (j + (random() - 0.5) * 0.7) * size * 1.25;
        const u = (x - mid) / ((x1 - x0) / 2);
        const v = y / h;
        const dome = Math.sqrt(Math.max(0, 1.15 - u * u - v * v * 0.55)) * (x1 - x0) * 0.42;
        mesh.push([x, y, dome + (random() - 0.5) * size * 0.8]);
      }
    }
    const facet = (a, b, c) => {
      const ux = b[0] - a[0];
      const uy = b[1] - a[1];
      const uz = b[2] - a[2];
      const wx = c[0] - a[0];
      const wy = c[1] - a[1];
      const wz = c[2] - a[2];
      let n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      const length = Math.hypot(...n) * (n[2] < 0 ? -1 : 1) || 1;
      n = n.map((k) => k / length);
      const warm = Math.max(0, -n[0] * 0.92 + n[1] * 0.1 + n[2] * 0.12 - 0.1);
      const cool = Math.max(0, n[1] * 0.8 + n[2] * 0.3 - 0.2);
      const shade = Math.max(0, n[0] * 0.8 - n[1] * 0.3);
      g.beginPath();
      [a, b, c].forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
      g.closePath();
      [
        [`rgba(240, 124, 104, ${Math.min(0.62, warm * 0.72)})`, warm],
        [`rgba(122, 96, 150, ${cool * 0.3})`, cool],
        [`rgba(18, 13, 40, ${shade * 0.5})`, shade],
      ].forEach(([color, amount]) => {
        if (amount <= 0) return;
        g.fillStyle = color;
        g.fill();
      });
    };
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        const k = j * (cols + 1) + i;
        const [a, b, c, d] = [mesh[k], mesh[k + 1], mesh[k + cols + 1], mesh[k + cols + 2]];
        if (j % 2) {
          facet(a, b, d);
          facet(a, d, c);
        } else {
          facet(a, b, c);
          facet(b, d, c);
        }
      }
    }

    // Grass on the shoulders.
    if (h > 0.3) {
      const grass = (deep, color) => {
        const top = points.slice(12, 26);
        g.fillStyle = color;
        g.beginPath();
        top.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y + 0.01)) : g.moveTo(X(x), Y(y + 0.01))));
        [...top].reverse().forEach(([x, y], i) => {
          const ends = Math.sin(((i + 0.4) / top.length) * Math.PI);
          g.lineTo(X(x + 0.008), Y(y - deep * ends * (0.7 + random() * 0.6)));
          g.lineTo(X(x - 0.008), Y(y - deep * ends * (0.2 + random() * 0.5)));
        });
        g.fill();
      };
      grass(0.034, 'rgba(84, 92, 84, 0.3)');
      grass(0.017, 'rgba(122, 122, 92, 0.32)');
    }

    // Sunlight catching the edge that faces the sun, fading over the top.
    g.lineJoin = 'round';
    [[0.016, 0.16], [0.008, 0.3], [0.0032, 0.9]].forEach(([thick, alpha]) => {
      const light = g.createLinearGradient(X(x0), 0, X(x0 + (x1 - x0) * 0.62), 0);
      light.addColorStop(0, `rgba(255, 176, 120, ${alpha})`);
      light.addColorStop(0.45, `rgba(250, 140, 110, ${alpha * 0.55})`);
      light.addColorStop(1, 'rgba(230, 110, 120, 0)');
      g.strokeStyle = light;
      g.lineWidth = thick * scale * (h > 0.3 ? 1 : 0.6);
      g.beginPath();
      points.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
      g.stroke();
    });

    // Sea mist gathers at the foot.
    const mist = g.createLinearGradient(0, Y(0.11), 0, Y(0));
    mist.addColorStop(0, 'rgba(226, 128, 130, 0)');
    mist.addColorStop(1, 'rgba(226, 128, 130, 0.34)');
    g.fillStyle = mist;
    g.fillRect(X(x0), Y(0.11), (x1 - x0) * scale, 0.11 * scale);
    g.restore();
  };

  rock(NEEDLE_B, 71, 0.022);
  LOW.forEach((points, i) => rock(points, 31 + i, 0.015));
  rock(NEEDLE_A, 47, 0.03);
  rock(HAYSTACK, 12, 0.052);
  return canvas;
}
