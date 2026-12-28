const SWELL = 10.5; // seconds between waves reaching the sand

// How far the current wave has run up the beach: quick up, slow back. The
// sound uses the same curve, so you hear the wave you see.
export const swashAt = (time) => {
  const k = (time / SWELL) % 1;
  const big = 0.72 + 0.28 * Math.sin(Math.floor(time / SWELL) * 2.4);
  const run = k < 0.34 ? Math.sin((k / 0.34) * Math.PI * 0.5) : Math.cos(((k - 0.34) / 0.66) * Math.PI) * 0.5 + 0.5;
  return run * big;
};
