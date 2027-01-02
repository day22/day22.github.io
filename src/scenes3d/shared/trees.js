// Grows trees into a model, and works out where leaves and crows go.

const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => {
  const d = Math.hypot(...a) || 1;
  return [a[0] / d, a[1] / d, a[2] / d];
};

// Limbs fork and fork again, each bending back toward the light. Returns the
// perches (spots along the upper limbs) and the tips.
export function growTree(model, { at, tall, thick = 0.028, levels = 6, spread = 0.62, lean = [0, 0, 0], look: bark, random, sides = 7 }) {
  const look = { ...bark, parts: true };
  const perches = [];
  const tips = [];
  const limb = (from, dir, long, r, level) => {
    const bend = [random() - 0.5, (random() - 0.35) * 0.5, random() - 0.5];
    const mid = add(from, dir, long * 0.5);
    const next = unit(add(dir, bend, 0.42));
    const end = add(mid, next, long * 0.5);
    const round = Math.max(3, sides - level);
    // Start each piece a little early, so no gap shows at the joints.
    model.tube(add(from, dir, -r * 0.5), mid, r, r * 0.84, look, round);
    model.tube(add(mid, next, -r * 0.4), end, r * 0.84, r * 0.66, look, round);
    if (level >= 2) perches.push({ at: add(end, [0, 1, 0], r * 0.6), level });
    if (level >= 3) perches.push({ at: add(mid, [0, 1, 0], r * 0.8), level });
    if (level >= levels) {
      tips.push(end);
      return;
    }
    const forks = level < 2 ? 3 : 2 + (random() < 0.35 ? 1 : 0);
    const spin = random() * 6.28;
    for (let i = 0; i < forks; i += 1) {
      const a = spin + (i / forks) * Math.PI * 2 + (random() - 0.5) * 0.7;
      const open = spread * (0.7 + random() * 0.6);
      // Any two directions square to the limb will do.
      const s = unit([next[1], -next[0], 0.001]);
      const u = [next[1] * s[2] - next[2] * s[1], next[2] * s[0] - next[0] * s[2], next[0] * s[1] - next[1] * s[0]];
      const away = add(add(next, s, Math.cos(a) * open), u, Math.sin(a) * open);
      limb(end, unit(add(away, [0, 1, 0], 0.13)), long * (0.68 + random() * 0.18), r * (0.56 + random() * 0.08), level + 1);
    }
  };
  // The trunk flares where it meets the ground.
  model.tube(add(at, [0, 1, 0], -tall * 0.04), add(at, [0, 1, 0], tall * 0.05), thick * tall * 1.9, thick * tall * 1.05, look, sides + 2);
  limb(at, unit(add([0, 1, 0], lean, 1)), tall * 0.3, thick * tall, 0);
  return { perches, tips };
}

// A round crown of leaves around each of a few middles.
export function leafCrown(list, { centres, reach, count, size, tints, random, flat = 0.8 }) {
  for (let i = 0; i < count; i += 1) {
    const c = centres[Math.floor(random() * centres.length)];
    const dir = unit([random() * 2 - 1, random() * 2 - 1, random() * 2 - 1]);
    const r = reach * (0.35 + 0.65 * Math.cbrt(random()));
    list.push({
      at: [c[0] + dir[0] * r, c[1] + dir[1] * r * flat, c[2] + dir[2] * r],
      out: dir,
      tint: tints[Math.floor(random() * tints.length)],
      size: size * (0.7 + random() * 0.6),
    });
  }
}

// A fir: tiers of drooping needle sprays, wide at the bottom.
export function growFir(model, list, { at, tall, wide = 0.2, count, look: bark, tints, random }) {
  const look = { ...bark, parts: true };
  model.tube(at, add(at, [0, 1, 0], tall * 0.95), tall * 0.016, tall * 0.002, look, 5);
  const tiers = 15;
  for (let i = 0; i < count; i += 1) {
    const k = 1 - Math.sqrt(random());
    const tier = (Math.floor(k * tiers) + random() * 0.35) / tiers;
    const a = random() * Math.PI * 2;
    const arm = 0.75 + 0.25 * Math.sin(a * 5 + Math.floor(k * tiers) * 2.4);
    const r = tall * wide * (1 - tier) * arm * Math.sqrt(0.08 + 0.92 * random());
    const out = [Math.cos(a), -0.32, Math.sin(a)];
    list.push({
      at: [at[0] + out[0] * r, at[1] + tall * (0.1 + tier * 0.9) - r * 0.38, at[2] + out[2] * r],
      out,
      tint: tints[Math.floor(random() * tints.length)],
      size: tall * 0.026,
      long: 3.4 - tier * 1.6,
    });
  }
}
