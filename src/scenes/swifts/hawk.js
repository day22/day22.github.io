// The Cooper's hawk that hunts the swifts at Chapman. It slides in from one
// side, cuts through the birds above the chimney, and leaves with nothing.

const PASS = 8; // seconds from edge to edge

export function createHawk(random) {
  const hawk = { x: 9, y: 9, vx: 0, vy: 0, force: 0, cheer: 0, flying: false };
  let begin = 17;
  let side = 1;

  hawk.step = (time, dt, bounds, mouth) => {
    hawk.cheer *= Math.exp(-0.45 * dt);
    const u = (time - begin) / PASS;
    hawk.flying = u >= 0 && u < 1;
    if (u >= 1) {
      begin = time + 22 + random() * 16;
      side = random() < 0.5 ? -1 : 1;
      hawk.force = 0;
      hawk.x = 9;
    }
    if (!hawk.flying) return;
    // Quickest as it goes through the flock.
    const ease = u < 0.5 ? 4 * u ** 3 : 1 - 4 * (1 - u) ** 3;
    const s = (0.6 * u + 0.4 * ease) * 2 - 1;
    const reach = bounds.halfWidth + 0.12;
    const x = mouth.x * (1 - s * s) + side * reach * s;
    const y = mouth.y + 0.17 + Math.min(0.24, (bounds.top - mouth.y) * 0.5) * s * s;
    if (dt > 0 && hawk.x < 9) {
      hawk.vx = (x - hawk.x) / dt;
      hawk.vy = (y - hawk.y) / dt;
    }
    hawk.x = x;
    hawk.y = y;
    hawk.force = 0.9;
    // The crowd is on the swifts' side.
    if (u > 0.56 && u < 0.62) hawk.cheer = 1;
  };
  return hawk;
}

export const HAWK_SIZE = 0.115;

export function paintHawk(g, hawk, time) {
  const { width } = g.canvas;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, width);
  if (!hawk.flying) return;
  const s = width / 2;
  g.setTransform(s, 0, 0, -s, s, s);
  g.rotate(Math.atan2(hawk.vy, hawk.vx));
  // A few quick beats, then a glide.
  const beat = Math.max(0, Math.sin(time * 1.9)) ** 0.5;
  const open = 0.86 + Math.sin(time * 21) * 0.14 * beat;
  const shape = (points, color) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.fill();
  };
  // Long banded tail
  shape([[-0.2, 0.07], [-0.8, 0.14], [-0.85, 0], [-0.8, -0.14], [-0.2, -0.07]], '#463540');
  [-0.42, -0.58, -0.74].forEach((x) => shape([[x, 0.12], [x - 0.06, 0.13], [x - 0.06, -0.13], [x, -0.12]], '#282030'));
  [1, -1].forEach((k) => {
    const wing = [[0.26, 0.05], [0.36, 0.38], [0.2, 0.72], [0.02, 0.9], [-0.03, 0.78], [-0.1, 0.8], [-0.13, 0.64], [-0.2, 0.42], [-0.2, 0.05]];
    shape(wing.map(([x, y]) => [x, y * k * open]), k > 0 ? '#2f2532' : '#3b2c36');
    shape([[0.2, 0.08], [0.27, 0.38], [0.12, 0.62], [-0.06, 0.42], [-0.1, 0.08]].map(([x, y]) => [x, y * k * open]), '#5c4347');
  });
  g.fillStyle = '#8a675c';
  g.beginPath();
  g.ellipse(0.04, 0, 0.36, 0.1, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#3c2830';
  g.beginPath();
  g.ellipse(0.4, 0, 0.12, 0.085, 0, 0, Math.PI * 2);
  g.fill();
}
