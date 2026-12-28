import { canvasFor } from '../shared/paint';
import { seeded } from '../shared/random';
import { growTree } from './trees';

// Paints downtown Portland from the east bank of the Willamette: the West
// Hills, the towers with their windows lit, the Hawthorne Bridge, and the row
// of bare trees along the seawall. y is 0 at the waterline.

export const CITY = { left: -1.3, bottom: 0, width: 2.6, height: 0.62 };

export function paintCity(width) {
  const board = canvasFor(CITY, width);
  const { canvas, g, scale, X, Y } = board;
  const random = seeded(77);
  const rect = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(X(x), Y(y + h), w * scale, h * scale);
  };
  const shape = (points, color) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
    g.closePath();
    g.fill();
  };

  // West Hills, two folds deep, with house lights among the trees.
  const ridge = (base, swell, seed, color, lights) => {
    const at = (x) =>
      base + swell * Math.sin(x * 2.1 + seed) + swell * 0.5 * Math.sin(x * 4.7 + seed * 2) + 0.004 * Math.sin(x * 31 + seed);
    const points = [[-1.3, 0]];
    for (let x = -1.3; x <= 1.305; x += 0.006) points.push([x, at(x) + random() * 0.009]);
    points.push([1.3, 0]);
    shape(points, color);
    for (let i = 0; i < lights; i += 1) {
      const x = -1.3 + random() * 2.6;
      rect(x, at(x) * (0.55 + random() * 0.4), 0.0016, 0.0016, random() < 0.7 ? 'rgba(255, 208, 140, 0.75)' : 'rgba(200, 220, 255, 0.6)');
    }
  };
  ridge(0.205, 0.034, 1.2, '#51507f', 60);
  ridge(0.15, 0.024, 3.9, '#3b3d6b', 110);

  const WARM = ['#ffd58c', '#ffc56e', '#ffe2ac', '#f8b566'];
  const COOL = ['#cfe2ff', '#e6efff'];

  // Windows left in plain view, for the lights that change as you watch.
  let windows = [];

  // A tower: a face shaded top to bottom, a darker side, and a window grid.
  const tower = ({ x, w, h, top, foot, side = 0.16, glow = 0.42, cell = [0.0068, 0.0094], ribs, bands, cool = 0.12 }) => {
    const face = g.createLinearGradient(0, Y(h), 0, Y(0));
    face.addColorStop(0, top);
    face.addColorStop(1, foot);
    g.fillStyle = face;
    g.fillRect(X(x), Y(h), w * scale, h * scale);
    windows = windows.filter((n) => n.x + n.w < x || n.x > x + w || n.y > h);
    const [cw, ch] = cell;
    const cols = Math.floor((w - 0.004) / cw);
    const rows = Math.floor((h - 0.02) / ch);
    const x0 = x + (w - cols * cw) / 2;
    for (let r = 0; r < rows; r += 1) {
      // Some whole floors are bright and some are empty.
      const floor = random();
      const chance = floor < 0.12 ? 0.93 : floor < 0.32 ? glow * 0.3 : glow;
      const y = h - 0.011 - (r + 1) * ch;
      for (let c = 0; c < cols; c += 1) {
        const on = random() < chance;
        const colors = random() < cool ? COOL : WARM;
        g.globalAlpha = on ? 0.5 + random() * 0.5 : 0.5;
        const pane = { x: x0 + c * cw + cw * 0.17, y: y + ch * 0.24, w: cw * 0.66, h: ch * 0.5, on };
        if (pane.y > 0.165 && pane.x + pane.w < x + w * (1 - side)) windows.push(pane);
        rect(pane.x, pane.y, pane.w, pane.h, on ? colors[Math.floor(random() * colors.length)] : '#1d2550');
      }
      g.globalAlpha = 1;
      if (bands) rect(x, y - ch * 0.04, w, ch * 0.2, bands);
    }
    if (ribs) for (let c = 0; c <= cols; c += 1) rect(x0 + c * cw - cw * 0.12, 0, cw * 0.24, h - 0.006, ribs);
    if (side) {
      const shade = g.createLinearGradient(X(x + w * (1 - side)), 0, X(x + w), 0);
      shade.addColorStop(0, 'rgba(12, 15, 44, 0)');
      shade.addColorStop(0.06, 'rgba(12, 15, 44, 0.42)');
      shade.addColorStop(1, 'rgba(12, 15, 44, 0.5)');
      g.fillStyle = shade;
      g.fillRect(X(x + w * (1 - side)), Y(h), w * side * scale, h * scale);
    }
  };

  // Blocks filling in behind the landmarks.
  const BACK = [['#474a7d', '#2c2f5c'], ['#4f4b78', '#302e59'], ['#3f4776', '#282d58'], ['#58507a', '#35315a']];
  for (let x = -1.28; x < 1.28; ) {
    const w = 0.045 + random() * 0.05;
    const middle = Math.exp(-((x * 1.35) ** 2));
    const [top, foot] = BACK[Math.floor(random() * BACK.length)];
    tower({ x, w, h: 0.075 + middle * 0.12 + random() * 0.07, top, foot, glow: 0.3, cell: [0.006, 0.0085] });
    x += w + random() * 0.012;
  }

  // Wells Fargo Center: the tallest, white with fine upright ribs.
  tower({ x: -0.235, w: 0.083, h: 0.455, top: '#8d8db8', foot: '#4d4f86', ribs: 'rgba(196, 196, 226, 0.55)', cell: [0.0062, 0.0088], glow: 0.4 });
  rect(-0.235, 0.425, 0.083, 0.024, '#5c5e92');
  // PacWest Center: silver bands with rounded shoulders.
  tower({ x: -0.105, w: 0.082, h: 0.315, top: '#7479a8', foot: '#40457c', bands: 'rgba(170, 180, 216, 0.6)', cell: [0.008, 0.0092], cool: 0.4 });
  tower({ x: -0.088, w: 0.05, h: 0.338, top: '#7479a8', foot: '#40457c', bands: 'rgba(170, 180, 216, 0.6)', glow: 0.5, cool: 0.4 });
  // Fox Tower, with its curved top.
  tower({ x: 0.03, w: 0.074, h: 0.285, top: '#6d6a95', foot: '#3c3d70', glow: 0.5 });
  g.fillStyle = '#6d6a95';
  g.beginPath();
  g.ellipse(X(0.067), Y(0.285), 0.037 * scale, 0.02 * scale, 0, Math.PI, 0);
  g.fill();
  tower({ x: 0.13, w: 0.07, h: 0.245, top: '#565a8d', foot: '#33376a', bands: 'rgba(130, 136, 184, 0.5)', glow: 0.55, cool: 0.35 });
  tower({ x: 0.222, w: 0.06, h: 0.205, top: '#7b6684', foot: '#443a62' });
  // U.S. Bancorp Tower, "Big Pink": copper glass that holds the last light.
  tower({ x: 0.345, w: 0.108, h: 0.43, top: '#d78f98', foot: '#6f4a72', glow: 0.34, cell: [0.0064, 0.009], side: 0.3 });
  rect(0.345, 0.424, 0.108, 0.006, '#eaa9a4');
  tower({ x: 0.49, w: 0.07, h: 0.17, top: '#5d567f', foot: '#38345f' });

  // KOIN Tower: brick, stepping in to a steep blue crown.
  tower({ x: -0.405, w: 0.104, h: 0.265, top: '#a8706f', foot: '#573c62', ribs: 'rgba(214, 160, 140, 0.4)' });
  tower({ x: -0.392, w: 0.078, h: 0.33, top: '#b27a74', foot: '#875a6a', ribs: 'rgba(222, 170, 146, 0.4)', glow: 0.5 });
  tower({ x: -0.38, w: 0.054, h: 0.362, top: '#ba8278', foot: '#a06f72', glow: 0.55, side: 0.2 });
  shape([[-0.38, 0.362], [-0.364, 0.405], [-0.353, 0.44], [-0.342, 0.405], [-0.326, 0.362]], '#6b86bd');
  shape([[-0.353, 0.362], [-0.353, 0.44], [-0.342, 0.405], [-0.326, 0.362]], '#4a609a');
  rect(-0.3537, 0.436, 0.0014, 0.032, '#7f97c8');

  // Lower blocks along the waterfront.
  const FRONT = [['#4a3e63', '#2d284e'], ['#3a4070', '#252a52'], ['#5b4660', '#352c50'], ['#424473', '#2a2c56']];
  for (let x = -1.3; x < 1.28; ) {
    const w = 0.05 + random() * 0.075;
    const [top, foot] = FRONT[Math.floor(random() * FRONT.length)];
    tower({ x, w, h: 0.055 + random() * 0.062, top, foot, glow: 0.5, cell: [0.0085, 0.0105], side: 0.1 });
    x += w + 0.003 + random() * 0.012;
  }

  // The park: a dark strip, lamps with halos, and the trees.
  rect(-1.3, 0, 2.6, 0.03, '#1b1f43');
  const perches = [];
  for (let i = 0; i < 27; i += 1) {
    const x = -1.27 + i * 0.097 + (random() - 0.5) * 0.03;
    const found = growTree(board, {
      x, y: 0.024, tall: 0.115 + random() * 0.035, lean: (random() - 0.5) * 0.12, seed: 500 + i * 7, color: '#11142f', levels: 6,
    });
    found.forEach((perch, k) => k % 3 === 0 && perches.push(perch));
  }
  for (let i = 0; i < 40; i += 1) {
    const x = -1.28 + i * 0.066;
    const glow = g.createRadialGradient(X(x), Y(0.046), 0, X(x), Y(0.046), 0.021 * scale);
    glow.addColorStop(0, 'rgba(255, 214, 140, 0.85)');
    glow.addColorStop(0.16, 'rgba(255, 190, 110, 0.36)');
    glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
    g.fillStyle = glow;
    g.fillRect(X(x - 0.022), Y(0.068), 0.044 * scale, 0.044 * scale);
    rect(x - 0.0006, 0.026, 0.0012, 0.018, '#12152f');
  }
  // The seawall.
  rect(-1.3, 0, 2.6, 0.021, '#353761');
  rect(-1.3, 0.019, 2.6, 0.0035, '#6b6890');
  for (let x = -1.3; x < 1.3; x += 0.022) rect(x, 0, 0.0008, 0.019, 'rgba(18, 20, 50, 0.5)');

  // Hawthorne Bridge, coming in from the left: steel trusses, and the two
  // towers that lift the middle span.
  const steel = '#0f1230';
  const line = (x0, y0, x1, y1, thick, color = steel) => {
    g.strokeStyle = color;
    g.lineWidth = Math.max(1, thick * scale);
    g.beginPath();
    g.moveTo(X(x0), Y(y0));
    g.lineTo(X(x1), Y(y1));
    g.stroke();
  };
  const deck = 0.052;
  rect(-1.3, deck - 0.006, 0.845, 0.009, steel);
  const truss = (x0, x1, high) => {
    const n = 6;
    const step = (x1 - x0) / n;
    for (let i = 0; i < n; i += 1) {
      const a = x0 + i * step;
      const top = (k) => deck + high * (k === 0 || k === n ? 0 : 1);
      line(a, top(i), a + step, top(i + 1), 0.0034);
      line(a, deck, a, top(i), 0.002);
      line(a, i % 2 ? deck : top(i), a + step, i % 2 ? top(i + 1) : deck, 0.0018);
    }
  };
  truss(-1.29, -1.06, 0.042);
  truss(-1.05, -0.83, 0.042);
  truss(-0.8, -0.65, 0.042);
  truss(-0.62, -0.46, 0.036);
  [-0.815, -0.635].forEach((x) => {
    [-0.011, 0.011].forEach((d) => line(x + d, 0, x + d * 0.8, 0.205, 0.0036));
    for (let y = 0.06; y < 0.19; y += 0.026) {
      line(x - 0.011, y, x + 0.01, y + 0.026, 0.0016);
      line(x + 0.011, y, x - 0.01, y + 0.026, 0.0016);
    }
    rect(x - 0.015, 0.2, 0.03, 0.011, steel);
    rect(x - 0.0015, 0.211, 0.003, 0.004, '#ff6a5a');
  });
  line(-0.815, 0.203, -0.635, 0.203, 0.0016);
  [-1.055, -0.815, -0.635, -0.46].forEach((x) => rect(x - 0.016, 0, 0.032, deck - 0.004, '#262a52'));
  for (let x = -1.28; x < -0.46; x += 0.038) rect(x, deck + 0.004, 0.0024, 0.0024, '#ffd9a0');

  // Every so often someone turns a light on, or goes home. Returns the changed
  // bit of the picture, to paste over the old one.
  const bit = document.createElement('canvas');
  let next = 0;
  const patch = (time) => {
    if (time < next) return null;
    next = time + 0.15 + Math.random() * 0.5;
    const pane = windows[Math.floor(Math.random() * windows.length)];
    if (!pane) return null;
    pane.on = !pane.on;
    g.globalAlpha = 0.86;
    rect(pane.x, pane.y, pane.w, pane.h, pane.on ? WARM[Math.floor(Math.random() * WARM.length)] : '#2a2f5e');
    g.globalAlpha = 1;
    const x = Math.floor(X(pane.x)) - 1;
    const y = Math.floor(Y(pane.y + pane.h)) - 1;
    bit.width = Math.ceil(pane.w * scale) + 3;
    bit.height = Math.ceil(pane.h * scale) + 3;
    bit.getContext('2d').drawImage(canvas, -x, -y);
    return { x, y, canvas: bit };
  };

  return { canvas, perches, patch };
}

// Spots along the railing where a few crows like to sit.
export const RAIL_Y = -0.199;
export const railSpots = () => {
  const random = seeded(314);
  const spots = [];
  for (let x = -1.2; x < 1.2; x += 0.02 + random() ** 3 * 0.26) spots.push(x);
  return spots;
};

// The near bank: a railing and a strip of path at our feet.
export const BANK = { left: -1.3, bottom: -0.3, width: 2.6, height: 0.16 };
export function paintBank(width) {
  const { canvas, g, scale, X, Y } = canvasFor(BANK, width);
  const top = -0.205;
  const earth = g.createLinearGradient(0, Y(top - 0.03), 0, Y(BANK.bottom));
  earth.addColorStop(0, '#0d1027');
  earth.addColorStop(1, '#090b1c');
  g.fillStyle = earth;
  g.fillRect(0, Y(top - 0.034), canvas.width, canvas.height);
  g.fillStyle = '#0d1027';
  for (let x = -1.3; x < 1.3; x += 0.0125) g.fillRect(X(x), Y(top), 0.0014 * scale, 0.04 * scale);
  for (let x = -1.3; x < 1.3; x += 0.15) g.fillRect(X(x), Y(top + 0.006), 0.005 * scale, 0.045 * scale);
  g.fillRect(0, Y(top + 0.002), canvas.width, 0.0042 * scale);
  g.fillRect(0, Y(top - 0.028), canvas.width, 0.003 * scale);
  g.fillStyle = 'rgba(150, 150, 205, 0.4)';
  g.fillRect(0, Y(top + 0.002), canvas.width, 0.0009 * scale);
  return canvas;
}
