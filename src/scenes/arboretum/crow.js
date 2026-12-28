// The crow's shape, facing right, as triangles for the bird shader. Each part
// is marked by adding ten times its number to x.
//   0 body in flight   1 near wing   2 far wing   3 perched body
//   4 perched eye      5 flying eye  6 falling leaf

const fan = (part, [cx, cy], outline) =>
  outline.flatMap(([x, y], i) => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    const shift = part * 10;
    return [cx + shift, cy, x + shift, y, nx + shift, ny];
  });

const body = fan(0, [0, 0], [
  [0.92, 0.0], [0.66, 0.1], [0.56, 0.17], [0.42, 0.18], [0.24, 0.13], [-0.1, 0.13], [-0.42, 0.07],
  [-0.9, 0.12], [-0.98, 0.0], [-0.9, -0.1], [-0.42, -0.07], [-0.05, -0.17], [0.25, -0.16], [0.46, -0.07], [0.64, -0.0],
]);
// Wings: x runs front to back, y from shoulder (0) to fingertips (1).
const wing = (part) =>
  fan(part, [0.05, 0.45], [
    [0.26, 0], [0.36, 0.3], [0.34, 0.55], [0.2, 0.98], [0.13, 0.86], [0.06, 1.0], [0.01, 0.84], [-0.07, 0.94],
    [-0.1, 0.74], [-0.2, 0.78], [-0.24, 0.45], [-0.26, 0],
  ]);
const perched = fan(3, [0.02, 0.42], [
  [0.62, 0.7], [0.4, 0.82], [0.28, 0.91], [0.14, 0.88], [0.04, 0.76], [-0.12, 0.56], [-0.26, 0.28], [-0.44, -0.02],
  [-0.66, -0.36], [-0.52, -0.42], [-0.24, -0.04], [-0.06, 0.06], [-0.07, -0.08], [-0.02, -0.08], [0.0, 0.06],
  [0.06, 0.07], [0.06, -0.08], [0.11, -0.08], [0.11, 0.1], [0.26, 0.28], [0.32, 0.5], [0.33, 0.66], [0.42, 0.7],
]);
const dot = (part, x, y, r) => fan(part, [x, y], [[x + r, y], [x, y + r], [x - r, y], [x, y - r]]);
const leaf = fan(6, [0, 0], [[0.6, 0], [0.15, 0.28], [-0.5, 0], [0.15, -0.28]]);

export const corners = [...wing(2), ...body, ...wing(1), ...dot(5, 0.55, 0.08, 0.035), ...perched, ...dot(4, 0.31, 0.79, 0.035), ...leaf];
