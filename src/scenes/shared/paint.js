// A canvas for a box given in scene units, with helpers to place things in it.
export const canvasFor = (box, width) => {
  const canvas = document.createElement('canvas');
  const scale = width / box.width;
  canvas.width = width;
  canvas.height = Math.round(box.height * scale);
  const g = canvas.getContext('2d');
  return {
    canvas,
    g,
    scale,
    X: (x) => (x - box.left) * scale,
    Y: (y) => canvas.height - (y - box.bottom) * scale,
  };
};
