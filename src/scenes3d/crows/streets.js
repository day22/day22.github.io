// The tall buildings, and the lanes between them that the low crows fly down.
// Kept apart from the models so the two can be checked against each other.

// x, z, width, depth, height
export const TOWERS = {
  pink: [0.86, -1.12, 0.15, 0.115, 0.6],
  koin: [0.78, -2.28, 0.2, 0.2, 0.7],
  wells: [1.12, -2.1, 0.126, 0.18, 0.74],
  moda: [0.72, -1.62, 0.11, 0.12, 0.4],
  pacwest: [0.98, -1.55, 0.12, 0.11, 0.54],
  fox: [1.22, -1.68, 0.12, 0.11, 0.44],
  plaza: [0.92, -1.86, 0.1, 0.1, 0.36],
  old: [1.12, -1.3, 0.11, 0.1, 0.34],
};

// Each lane comes down off the hills in the southwest, [x, y, z] by [x, y, z].
export const LANES = {
  // Weaves between the towers in the middle of downtown
  slalom: [
    [1.75, 0.44, -4.5], [1.16, 0.27, -3.2], [0.97, 0.24, -2.55], [0.97, 0.24, -2.1], [1.03, 0.25, -1.86],
    [1.1, 0.25, -1.58], [1.01, 0.25, -1.32], [1.02, 0.25, -1.05], [1.02, 0.29, -0.75], [0.96, 0.42, -0.4], [0.84, 0.64, -0.08],
  ],
  // Out along the waterfront, in front of them
  front: [
    [1.55, 0.4, -4.5], [0.86, 0.22, -3.3], [0.61, 0.19, -2.7], [0.6, 0.19, -2.1], [0.6, 0.20, -1.6],
    [0.68, 0.21, -1.36], [0.7, 0.22, -1.1], [0.68, 0.23, -0.8], [0.72, 0.36, -0.42], [0.82, 0.62, -0.08],
  ],
  // Behind them, close under the hills
  back: [
    [1.85, 0.44, -4.4], [1.72, 0.34, -3.9], [1.48, 0.25, -3.0], [1.36, 0.22, -2.3], [1.36, 0.22, -1.68], [1.27, 0.23, -1.25],
    [1.2, 0.27, -0.9], [1.12, 0.42, -0.5], [0.94, 0.66, -0.08],
  ],
  // Turns up onto the hillside instead
  hill: [
    [1.4, 0.36, -4.8], [1.22, 0.26, -4.3], [1.2, 0.18, -3.4], [1.42, 0.2, -2.8], [1.7, 0.36, -2.5], [2.02, 0.6, -2.35],
  ],
};

// How far a spot is from the nearest lane, while the lane is still down low.
export const fromLane = (x, z, below = 0.4) => {
  let best = Infinity;
  Object.values(LANES).forEach((lane) => {
    for (let i = 0; i + 1 < lane.length; i += 1) {
      const [ax, ay, az] = lane[i];
      const [bx, by, bz] = lane[i + 1];
      if (Math.min(ay, by) > below) continue;
      const [dx, dz] = [bx - ax, bz - az];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
  });
  return best;
};
