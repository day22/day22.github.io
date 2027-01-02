// Three friends throwing a frisbee: who has it, who it is going to, and where
// everyone runs. No drawing here. Distances are in scene units.

export const FOOT = 1 / 134; // the whole scene is built to this scale
export const TALL = 5.7 * FOOT; // how tall a person is
const RUN = 0.14;
const GLIDE = 0.25; // how fast the disc flies
const READY = 1.9; // seconds from a catch to the next throw
const WIDE = [[0.2, -0.95], [0.56, -1.2], [0.22, -1.45]];
const CLOSE = [[0.14, -0.85], [0.34, -1.05], [0.14, -1.3]]; // to fit a phone held upright

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const smooth = (a, b, v) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createGame(random = Math.random, close = false) {
  const players = (close ? CLOSE : WIDE).map(([x, z], i) => ({ x, z, home: [x, z], goal: [x, z], face: 0, speed: 0, phase: i * 2, throwing: 0, reach: 0, jump: 0, cheer: 0 }));
  const game = { players, holder: 0, to: 1, flying: false, clock: 0, catches: 0, high: 0.75, long: 1, from: [0, 0, 0], end: [0, 0, 0], curve: 0, disc: [0, 0, 0] };

  const plan = () => {
    game.to = (game.holder + (random() < 0.5 ? 1 : 2)) % 3;
    const { home } = players[game.to];
    const a = random() * Math.PI * 2;
    const r = close ? 0.02 + random() * 0.04 : 0.03 + random() * 0.08;
    game.spot = [Math.max(0.06, home[0] + Math.cos(a) * r), home[1] + Math.sin(a) * r];
    const kind = random();
    game.high = kind < 0.25 ? 1.32 : kind < 0.45 ? 0.42 : 0.72; // over the head, by the knees, or at the chest
    game.curve = (random() - 0.5) * 0.24;
  };
  plan();

  // hand: where the thrower's hand is, for the moment the disc leaves it.
  game.step = (dt, ground, hand) => {
    game.clock += dt;
    const thrower = players[game.holder];
    const catcher = players[game.to];
    if (!game.flying && game.clock >= READY) {
      game.flying = true;
      game.clock = 0;
      game.from = [...hand];
      const [x, z] = game.spot;
      const d = Math.hypot(hand[0] - x, hand[2] - z);
      // Caught a little in front of the body
      const k = (TALL * 0.3) / d;
      game.end = [x + (hand[0] - x) * k, ground(x, z) + game.high * TALL, z + (hand[2] - z) * k];
      game.long = Math.max(1.1, d / GLIDE);
    }
    if (game.flying) {
      const t = Math.min(1, game.clock / game.long);
      const arc = Math.sin(t * Math.PI);
      const [a, b] = [game.from, game.end];
      const bend = game.curve * arc;
      game.disc = [a[0] + (b[0] - a[0]) * t - (b[2] - a[2]) * bend, a[1] + (b[1] - a[1]) * t + arc * 0.04, a[2] + (b[2] - a[2]) * t + (b[0] - a[0]) * bend];
      if (t >= 1) {
        game.flying = false;
        game.clock = 0;
        game.holder = game.to;
        game.catches += 1;
        catcher.goal = [catcher.x, catcher.z];
        plan();
      }
    } else game.disc = [...hand];

    const left = game.flying ? game.long - game.clock : 9;
    players.forEach((p, i) => {
      const has = i === game.holder && !game.flying;
      const chasing = i === game.to && (game.flying || game.clock > READY - 0.35);
      if (chasing) p.goal = game.spot;
      else if (!has && !(i === game.holder && game.clock < 0.5)) p.goal = p.home;
      const dx = p.goal[0] - p.x;
      const dz = p.goal[1] - p.z;
      const far = Math.hypot(dx, dz);
      const pace = Math.min(chasing ? RUN : RUN * 0.45, far * 5);
      p.speed += (pace - p.speed) * (1 - Math.exp(-9 * dt));
      const go = Math.min(far, p.speed * dt);
      if (far > 1e-4) {
        p.x += (dx / far) * go;
        p.z += (dz / far) * go;
      }
      p.phase += (p.speed / TALL) * 5.2 * dt;
      // Look where you run, and turn to the disc when you get there.
      const look = has ? [catcher.x, catcher.z] : [game.disc[0], game.disc[2]];
      const want = far > 0.015 ? Math.atan2(-dz, dx) : Math.atan2(-(look[1] - p.z), look[0] - p.x);
      p.face += turnTo(p.face, want) * (1 - Math.exp(-8 * dt));
      // Throwing: 0 at rest, 1 wound up, 2 let go, 3 followed through
      if (has) p.throwing = smooth(READY - 0.95, READY - 0.35, game.clock) + smooth(READY - 0.2, READY, game.clock);
      else if (p === thrower && game.flying) p.throwing = 2 + smooth(0, 0.18, game.clock);
      if (!has && (p !== thrower || game.clock > 0.5)) p.throwing = 0;
      const catching = i === game.to && game.flying;
      p.reach = catching ? smooth(0.6, 0.12, left) : p.reach * Math.exp(-6 * dt);
      p.jump = catching && game.high > 1 ? smooth(0.3, 0, left) : p.jump * Math.exp(-7 * dt);
      if (has && game.high > 1 && game.clock < dt) p.cheer = 1;
    });
  };
  return game;
}
