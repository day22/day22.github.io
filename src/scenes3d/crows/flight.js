import { LANES } from './streets';

// Where the crows go. The high rivers come in from the east side, over the
// water and downtown, to the trees on the near slope of the West Hills. The low
// ones come up from the southwest and down between the buildings, and some of
// those turn off to roost on the hillside. Depth here runs away from the viewer.

const lane = (name, share, rest) => ({ path: LANES[name].map(([x, y, z]) => [x, y, -z]), share, ...rest });

export const flight = (small) => ({
  halfWidth: small ? 0.8 : 1.15,
  top: 1.02,
  solid: true,
  roost: { x: small ? 0.68 : 0.86, y: 0.72, z: 0.05, reach: small ? 0.24 : 0.3 },
  rivers: [
    { from: [-1, 0.66, 1.0], bend: [-0.1, 0.92, 0.75], to: [0.72, 0.7, 0.2], share: 0.32 },
    { from: [-1, 0.5, 0.5], bend: [-0.1, 0.62, 0.5], to: [0.76, 0.66, 0.1], share: 0.17 },
    { from: [-1, 0.42, 1.1], bend: [0.25, 0.4, 0.95], to: [0.8, 0.62, 0.3], share: 0.09 },
    lane('slalom', 0.13),
    lane('front', 0.14),
    lane('back', 0.06),
    lane('hill', 0.09, { roost: { x: 2.08, y: 0.66, z: 2.35, reach: 0.34 } }),
  ],
});
