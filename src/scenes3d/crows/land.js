// The lie of the land, looking south up the Willamette from about the Steel
// Bridge: the east side to the left, downtown and the West Hills to the right.

const smooth = (a, b, v) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const HALF_RIVER = 0.42;
export const FLAT = 0.03; // the city stands this far above the water

export const midRiver = (z) => 0.09 * Math.sin(z * 0.8 + 0.3) + (z < -4.2 ? Math.min(6, 0.045 * (z + 4.2) ** 2) : 0);

// How high the ground is, `out` from the river's edge. The West Hills run along
// behind downtown, and one spur comes down close to us.
export const westHeight = (out, z) => {
  const spur = Math.exp(-(((z - 0.02) / 0.5) ** 2));
  const foot = 1.35 - 1.2 * spur;
  const lumps = 0.1 * Math.sin(z * 2.3 + out * 1.4) + 0.05 * Math.sin(z * 5.1 - out * 3);
  return FLAT + smooth(foot, foot + 1.25, out) * (0.62 - 0.1 * spur + lumps);
};
export const eastHeight = () => FLAT;

// The same, for a place on the map.
export const groundAt = (x, z) => {
  const off = x - midRiver(z);
  return off > 0 ? westHeight(off - HALF_RIVER, z) : eastHeight();
};
