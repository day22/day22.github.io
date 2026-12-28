import { seeded } from '../../scenes/shared/random';
import { createGame, TALL } from './game';

test.each([false, true])('everyone gets the frisbee, and is there to catch it', (close) => {
  const game = createGame(seeded(8), close);
  const holders = new Set();
  const misses = [];
  let caught = 0;
  for (let i = 0; i < 60 * 120; i += 1) {
    const p = game.players[game.holder];
    game.step(1 / 60, () => 0.08, [p.x, 0.13, p.z]);
    if (game.catches > caught) {
      caught = game.catches;
      holders.add(game.holder);
      const q = game.players[game.holder];
      misses.push(Math.hypot(q.x - game.end[0], q.z - game.end[2]));
    }
    // Clear of the concrete piers, which end at x = 0
    game.players.forEach(({ x }) => expect(x).toBeGreaterThan(0.04));
  }
  expect(Math.max(...misses)).toBeLessThan(TALL * 0.45);
  expect(caught).toBeGreaterThan(20);
  expect(holders.size).toBe(3);
});
