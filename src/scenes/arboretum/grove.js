import { growTree } from '../crows/trees';
import { canvasFor } from '../shared/paint';
import { seeded } from '../shared/random';

// Paints the Washington Park Arboretum in October: the Wilcox footbridge in the
// mist, maples turning, and the trail. y is 0 at the far edge of the meadow.

const pick = (random, list) => list[Math.floor(random() * list.length)];

// Short bare branches poking out of the leaves, for crows to sit on.
const twigs = ({ g, scale, X, Y }, spots, reach, color) => {
  g.strokeStyle = color;
  g.lineCap = 'round';
  spots.forEach(([x, y], i) => {
    const way = i % 2 ? 1 : -1;
    const foot = y - 0.0028;
    const tilt = 1 + Math.sin(i * 2.7) * 1.1; // no two at quite the same angle
    const stroke = (thick, points) => {
      g.lineWidth = thick * scale;
      g.beginPath();
      g.moveTo(X(x + points[0][0] * reach * way), Y(foot + points[0][1] * tilt * reach));
      g.quadraticCurveTo(X(x), Y(foot), X(x + points[1][0] * reach * way), Y(foot + points[1][1] * reach));
      g.stroke();
    };
    stroke(reach * 0.11, [[-1.2, -0.42], [0.55, 0.03]]);
    stroke(reach * 0.075, [[-0.5, -0.1], [1.05, 0.12]]);
    stroke(reach * 0.05, [[0.4, 0.0], [0.85, 0.42]]);
  });
};

// A clump of foliage: small leaves, dark underneath and bright on top.
const clump = ({ g, scale, X, Y }, random, x, y, r, [dark, mid, light], leaf = 0.007, fill = 1) => {
  const pass = (color, n, up, reach) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const d = Math.sqrt(random()) * r * reach;
      g.beginPath();
      g.ellipse(
        X(x + Math.cos(a) * d + up * r * 0.3), Y(y + Math.sin(a) * d * 0.78 + up * r),
        leaf * scale * (0.7 + random() * 0.7), leaf * scale * (0.45 + random() * 0.4), random() * 3, 0, Math.PI * 2
      );
      g.fill();
    }
  };
  const n = Math.min(900, (r / leaf) ** 2 * 2.4 * fill);
  pass(dark, n, -0.1, 1);
  pass(mid, n * 0.8, 0.08, 0.88);
  pass(light, n * 0.4, 0.26, 0.68);
};

const conifer = ({ g, X, Y }, random, x, y, tall, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(X(x), Y(y + tall));
  const rows = 13;
  const wide = tall * 0.19;
  const side = (dir, i) => {
    const k = i / rows;
    g.lineTo(X(x + dir * wide * k * (0.85 + random() * 0.3)), Y(y + tall * (1 - k * 0.94) - tall * 0.02));
    g.lineTo(X(x + dir * wide * k * 0.55), Y(y + tall * (1 - k * 0.94) + tall * 0.012));
  };
  for (let i = 1; i <= rows; i += 1) side(1, i);
  for (let i = rows; i >= 1; i -= 1) side(-1, i);
  g.closePath();
  g.fill();
};

const GOLD = ['#b97a25', '#dda03a', '#f6cd68'];
const FLAME = ['#a8431f', '#d96a2b', '#f59a4a'];
const RED = ['#8c2430', '#bf3b37', '#e5664b'];
const GREEN = ['#55703f', '#7b9450', '#a9ba69'];

export const BACK = { left: -1.3, bottom: -0.02, width: 2.6, height: 0.72 };

export function paintBack(width) {
  const board = canvasFor(BACK, width);
  const { canvas, g, scale, X, Y } = board;
  const random = seeded(1934);

  // Rows of trees fading into the mist
  const row = (base, swell, color, tall) => {
    for (let x = -1.32; x < 1.32; x += 0.028 + random() * 0.03) {
      const h = base + Math.sin(x * 3 + base * 40) * swell;
      if (random() < 0.45) conifer(board, random, x, 0, h * (1.1 + random() * tall), color);
      else {
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(X(x), Y(h * 0.55), 0.045 * scale, h * 0.5 * scale, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  };
  row(0.27, 0.03, '#c9d0b2', 0.5);
  row(0.2, 0.025, '#a9ba9d', 0.45);

  // Wilcox footbridge: brick bands over a row of arches.
  const deck = 0.158;
  const wall = g.createLinearGradient(0, Y(deck), 0, Y(0));
  wall.addColorStop(0, '#c79a80');
  wall.addColorStop(1, '#cbb091');
  g.fillStyle = wall;
  g.beginPath();
  g.rect(X(-0.62), Y(deck), 1.2 * scale, (deck + 0.02) * scale);
  for (let i = 0; i < 8; i += 1) {
    const x = -0.53 + i * 0.146;
    const r = 0.052;
    const top = 0.075;
    g.moveTo(X(x - r), Y(-0.02));
    g.lineTo(X(x - r), Y(top));
    g.arc(X(x), Y(top), r * scale, Math.PI, 0);
    g.lineTo(X(x + r), Y(-0.02));
    g.closePath();
  }
  g.fill('evenodd');
  g.fillStyle = '#e3cfae';
  g.fillRect(X(-0.63), Y(deck + 0.008), 1.22 * scale, 0.009 * scale);
  g.fillRect(X(-0.63), Y(deck + 0.037), 1.22 * scale, 0.005 * scale);
  for (let x = -0.62; x < 0.585; x += 0.0122) g.fillRect(X(x), Y(deck + 0.035), 0.004 * scale, 0.03 * scale);
  g.strokeStyle = '#a97762';
  g.lineWidth = 0.006 * scale;
  for (let i = 0; i < 8; i += 1) {
    g.beginPath();
    g.arc(X(-0.53 + i * 0.146), Y(0.075), 0.055 * scale, Math.PI, 0);
    g.stroke();
  }

  // Nearer conifers either side
  [[-1.2, 0.5], [-1.03, 0.6], [-0.86, 0.45], [0.8, 0.5], [0.97, 0.62], [1.14, 0.48]].forEach(([x, h]) =>
    conifer(board, random, x, -0.01, h, pick(random, ['#6f8f7e', '#7d9a84', '#64867a']))
  );

  // Maples along the meadow, each with a few crows' perches.
  const perches = [];
  const maple = (x, tall, colors, seed) => {
    const found = growTree(board, { x, y: -0.015, tall, seed, color: '#5b4038', levels: 6, spread: 1 });
    const tips = found.filter((_, i) => i % 5 === 0);
    tips.forEach(([px, py]) => clump(board, random, px, py, tall * 0.12, colors, 0.0058, 0.5));
    found.forEach(([px, py], i) => i % 23 === 0 && py > tall * 0.5 && perches.push([px, py]));
  };
  maple(-0.74, 0.33, FLAME, 21);
  maple(0.7, 0.36, GOLD, 8);
  maple(-0.4, 0.23, RED, 33);
  maple(0.36, 0.25, FLAME, 54);
  maple(1.1, 0.32, RED, 13);
  maple(-1.12, 0.34, GOLD, 71);

  twigs(board, perches, 0.014, '#5b4038');

  // Azaleas at the meadow's edge
  for (let x = -1.3; x < 1.3; x += 0.05 + random() * 0.05) {
    clump(board, random, x, 0.0, 0.026 + random() * 0.02, random() < 0.6 ? GREEN : pick(random, [RED, FLAME, GOLD]), 0.0052);
  }
  return { canvas, perches };
}

// Deep enough for tall screens, which show much more of the grass.
export const GROUND = { left: -1.3, bottom: -0.98, width: 2.6, height: 1 };
const trailTop = (x) => -0.108 + Math.sin(x * 2.4 + 0.6) * 0.009;
const trailFoot = (x) => -0.168 + Math.sin(x * 1.9 + 0.2) * 0.012;

export function paintGround(width) {
  const board = canvasFor(GROUND, width);
  const { canvas, g, scale, X, Y } = board;
  const random = seeded(62);
  const strip = (top, foot, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    for (let x = -1.31; x <= 1.31; x += 0.02) g.lineTo(X(x), Y(top(x)));
    for (let x = 1.31; x >= -1.31; x -= 0.02) g.lineTo(X(x), Y(foot(x)));
    g.fill();
  };
  const meadow = g.createLinearGradient(0, Y(0.01), 0, Y(-0.36));
  meadow.addColorStop(0, '#c3c477');
  meadow.addColorStop(0.3, '#93a553');
  meadow.addColorStop(0.62, '#5f7a43');
  meadow.addColorStop(1, '#2f4a35');
  strip((x) => 0.004 + Math.sin(x * 5) * 0.004, () => -0.99, meadow);

  // Long tree shadows across the grass
  const shade = g.createLinearGradient(0, Y(0), 0, Y(-0.104));
  shade.addColorStop(0, 'rgba(62, 88, 56, 0.4)');
  shade.addColorStop(1, 'rgba(62, 88, 56, 0.02)');
  g.fillStyle = shade;
  for (let i = 0; i < 9; i += 1) {
    const x = -1.35 + i * 0.32 + random() * 0.1;
    g.beginPath();
    g.moveTo(X(x), Y(0));
    g.lineTo(X(x + 0.03), Y(0));
    g.lineTo(X(x - 0.12), Y(-0.105));
    g.lineTo(X(x - 0.24), Y(-0.105));
    g.fill();
  }
  // Grass
  g.lineWidth = Math.max(1, 0.0014 * scale);
  for (let i = 0; i < 7000; i += 1) {
    const x = -1.3 + random() * 2.6;
    const y = -0.01 - random() ** 1.5 * 0.96;
    const h = 0.004 + Math.min(0.02, -y * 0.05);
    g.strokeStyle = pick(random, ['rgba(205, 208, 118, 0.35)', 'rgba(60, 88, 50, 0.35)', 'rgba(150, 168, 82, 0.4)']);
    g.beginPath();
    g.moveTo(X(x), Y(y));
    g.lineTo(X(x + (random() - 0.4) * h * 0.6), Y(y + h));
    g.stroke();
  }

  // The trail
  strip((x) => trailTop(x) + 0.006, (x) => trailFoot(x) - 0.007, '#7f7a44');
  const dirt = g.createLinearGradient(0, Y(-0.1), 0, Y(-0.18));
  dirt.addColorStop(0, '#ecd2a0');
  dirt.addColorStop(1, '#cda673');
  strip(trailTop, trailFoot, dirt);
  for (let i = 0; i < 700; i += 1) {
    const x = -1.3 + random() * 2.6;
    const y = trailFoot(x) + random() * (trailTop(x) - trailFoot(x));
    g.fillStyle = random() < 0.5 ? 'rgba(150, 110, 72, 0.4)' : 'rgba(255, 238, 200, 0.45)';
    g.beginPath();
    g.ellipse(X(x), Y(y), (0.001 + random() * 0.003) * scale, 0.0011 * scale, 0, 0, Math.PI * 2);
    g.fill();
  }
  // Fallen leaves, bigger up close
  for (let i = 0; i < 3000; i += 1) {
    const x = -1.3 + random() * 2.6;
    const y = -0.012 - random() ** 1.4 * 0.95;
    const onTrail = y < trailTop(x) && y > trailFoot(x);
    if (onTrail && random() < 0.75) continue;
    const r = 0.0016 + Math.min(0.0072, -y * 0.016);
    g.fillStyle = pick(random, ['#e08a34', '#c94f34', '#efc05a', '#a93a35', '#d9a03c']);
    g.beginPath();
    g.ellipse(X(x), Y(y), r * scale, r * 0.45 * scale, random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  return canvas;
}

// The two big trees beside the trail, where the crows wait.
const NEAR = { left: 0, bottom: 0, width: 0.84, height: 0.84 };
export const nearTreeBox = (side, half) => {
  // On narrow screens they stand further out, so the trail has room.
  const out = Math.max(0, 0.75 - half) * 0.4;
  return [side < 0 ? -half - 0.24 - out : half - 0.6 + out, -0.1, NEAR.width, NEAR.height];
};

export function paintNearTree(side, width) {
  const board = canvasFor(NEAR, width);
  const { g, scale, X, Y } = board;
  const random = seeded(side < 0 ? 5 : 17);
  const options =
    side < 0
      ? { x: 0.36, tall: 0.72, lean: 0.04, seed: 411, spread: 0.92 }
      : { x: 0.46, tall: 0.72, lean: -0.04, seed: 92, spread: 0.94 };
  const colors = side < 0 ? FLAME : GOLD;
  // Leaves behind, then the tree, then a thinner layer of leaves in front.
  const shadow = canvasFor(NEAR, 8);
  const tips = growTree(shadow, { ...options, y: 0.012, color: '#000', levels: 7 });
  const inside = ([x, y]) => x > 0.05 && x < NEAR.width - 0.05 && y < NEAR.height - 0.05;
  tips.filter((p, i) => i % 9 === 0 && inside(p)).forEach(([x, y]) => clump(board, random, x, y, 0.062, [colors[0], colors[0], colors[1]], 0.0085, 0.5));
  // Roots, and the shade they stand in
  g.fillStyle = 'rgba(50, 62, 40, 0.4)';
  g.beginPath();
  g.ellipse(X(options.x), Y(0.014), 0.13 * scale, 0.012 * scale, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#46302d';
  g.beginPath();
  // The trunk leans, so its roots meet it where it stands at that height.
  const half = options.tall * 0.0146;
  const up = options.x - Math.sin(options.lean) * 0.1;
  g.moveTo(X(options.x - 0.062), Y(0.006));
  g.quadraticCurveTo(X(options.x - half - 0.004), Y(0.02), X(up - half * 0.4), Y(0.115));
  g.lineTo(X(up + half * 0.4), Y(0.115));
  g.quadraticCurveTo(X(options.x + half + 0.004), Y(0.02), X(options.x + 0.066), Y(0.006));
  g.quadraticCurveTo(X(options.x + 0.03), Y(0.012), X(options.x + 0.014), Y(0.004));
  g.quadraticCurveTo(X(options.x), Y(0.013), X(options.x - 0.022), Y(0.004));
  g.quadraticCurveTo(X(options.x - 0.034), Y(0.012), X(options.x - 0.062), Y(0.006));
  g.fill();
  g.save();
  g.beginPath();
  g.rect(0, 0, board.canvas.width, Y(0.03));
  g.clip();
  growTree(board, { ...options, y: 0.012, color: '#46302d', levels: 7 });
  g.restore();
  tips.filter((p, i) => i % 13 === 4 && inside(p)).forEach(([x, y]) => clump(board, random, x, y, 0.045, colors, 0.0085, 0.42));

  // Perches with some space between them
  const perches = [];
  tips.forEach((p) => {
    if (p[1] > 0.3 && p[1] < NEAR.height - 0.08 && perches.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.078)) perches.push(p);
  });
  twigs(board, perches, 0.03, '#46302d');
  return { canvas: board.canvas, perches };
}

// Ferns along the bottom of the picture.
export const FERNS = { left: -1.3, bottom: 0, width: 2.6, height: 0.16 };
export function paintFerns(width) {
  const { canvas, g, scale, X, Y } = canvasFor(FERNS, width);
  const random = seeded(88);
  const frond = (x, y, angle, length, color) => {
    g.strokeStyle = color;
    g.fillStyle = color;
    let px = x;
    let py = y;
    let a = angle;
    const n = 15;
    for (let i = 0; i < n; i += 1) {
      const nx = px + (Math.cos(a) * length) / n;
      const ny = py + (Math.sin(a) * length) / n;
      g.lineWidth = 0.0022 * scale;
      g.beginPath();
      g.moveTo(X(px), Y(py));
      g.lineTo(X(nx), Y(ny));
      g.stroke();
      const tip = [X(nx), Y(ny)];
      const leaf = length * 0.2 * Math.sin(((i + 1.5) / (n + 1.5)) * Math.PI) ** 0.7;
      const along = a;
      [1, -1].forEach((s) => {
        g.save();
        g.translate(...tip);
        g.rotate(-(along + s * 1.15));
        g.beginPath();
        g.ellipse(leaf * 0.5 * scale, 0, leaf * 0.5 * scale, 0.0032 * scale, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      });
      px = nx;
      py = ny;
      a += (angle > Math.PI / 2 ? 1 : -1) * 0.075;
    }
  };
  ['#3c5c3c', '#29452f', '#1b3325'].forEach((color, depth) => {
    for (let x = -1.32; x < 1.32; x += 0.15 + random() * 0.09) {
      for (let k = 0; k < 7; k += 1) {
        frond(x, -0.01, 0.5 + (k / 6) * 2.14 + (random() - 0.5) * 0.15, 0.13 - depth * 0.025 + random() * 0.03, color);
      }
    }
  });
  return canvas;
}
