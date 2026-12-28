import { canvasFor } from '../shared/paint';
import { seeded } from '../shared/random';

// Bare winter trees. Growing one also collects its perches: spots along the
// upper branches where a crow can settle.

// Draws a tree from (x, y) and returns its perches as [x, y] in scene units.
export function growTree({ g, scale, X, Y }, { x, y, tall, lean = 0, seed, color, spread = 1, levels = 8 }) {
  const random = seeded(seed);
  const perches = [];
  g.strokeStyle = color;
  g.lineCap = 'round';

  const branch = (bx, by, angle, length, thick, level) => {
    // Each limb bends a little on its way.
    const bend = (random() - 0.5) * 0.5;
    const mx = bx + Math.cos(angle) * length * 0.5;
    const my = by + Math.sin(angle) * length * 0.5;
    const ex = mx + Math.cos(angle + bend) * length * 0.5;
    const ey = my + Math.sin(angle + bend) * length * 0.5;
    g.lineWidth = Math.max(0.7, thick * scale);
    g.beginPath();
    g.moveTo(X(bx), Y(by));
    g.quadraticCurveTo(X(mx), Y(my), X(ex), Y(ey));
    g.stroke();
    if (level >= 3) {
      perches.push([ex, ey]);
      if (level < 7) perches.push([(mx + ex) / 2, (my + ey) / 2]);
    }
    if (level >= levels) return;
    const forks = level < 2 ? 3 : 2 + (random() < 0.32 ? 1 : 0);
    for (let i = 0; i < forks; i += 1) {
      const side = forks === 1 ? 0 : (i / (forks - 1)) * 2 - 1;
      const open = (0.3 + random() * 0.34) * spread;
      // Twigs turn back up toward the light.
      const next = angle + bend * 0.5 + side * open + (Math.PI / 2 - angle) * 0.07;
      branch(ex, ey, next, length * (0.7 + random() * 0.16), thick * (0.6 + random() * 0.1), level + 1);
    }
  };
  branch(x, y, Math.PI / 2 + lean, tall * 0.24, tall * 0.03, 0);
  return perches;
}

// The two big trees on the near bank that frame the view.
const NEAR = { left: 0, bottom: 0, width: 0.8, height: 0.96 };
export const nearTreeBox = (side, half) => {
  // On narrow screens they stand further out, so the city still shows.
  const out = Math.max(0, 0.75 - half) * 0.6;
  return [side < 0 ? -half - 0.34 - out : half - 0.45 + out, -0.27, NEAR.width, NEAR.height];
};

export function paintNearTree(side, width) {
  const board = canvasFor(NEAR, width);
  const options =
    side < 0
      ? { x: 0.37, y: -0.01, tall: 0.8, lean: 0.02, seed: 411, spread: 0.84 }
      : { x: 0.43, y: -0.01, tall: 0.68, lean: -0.03, seed: 92, spread: 0.86 };
  const perches = growTree(board, { ...options, color: '#0a0d1f', levels: 7 });
  return {
    canvas: board.canvas,
    perches: perches
      .filter(([x, y]) => x > 0.01 && x < NEAR.width - 0.01 && y > 0.28 && y < NEAR.height - 0.01)
      .filter((_, i) => i % 3 !== 0),
  };
}
