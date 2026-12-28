// Where the crows go: in from the east side, over the river and downtown, and
// up to the trees on the West Hills. Depth here runs away from the viewer.

export const flight = (small) => ({
  halfWidth: small ? 0.8 : 1.15,
  top: 1.02,
  solid: true,
  roost: { x: small ? 0.68 : 0.86, y: 0.72, z: 0.05, reach: small ? 0.24 : 0.3 },
  rivers: [
    { from: [-1, 0.66, 1.0], bend: [-0.1, 0.92, 0.75], to: [0.72, 0.7, 0.2] },
    { from: [-1, 0.5, 0.5], bend: [-0.1, 0.62, 0.5], to: [0.76, 0.66, 0.1] },
    { from: [-1, 0.42, 1.1], bend: [0.25, 0.4, 0.95], to: [0.8, 0.62, 0.3] },
  ],
});
