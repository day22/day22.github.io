import { canvasFor } from '../shared/paint';
import { seeded } from '../shared/random';

// Paints Chapman Elementary: the tan brick school, its tall chimney with the
// metal sleeve and guy wires, the trees around it, and the people who come to
// sit on the hill and watch. Scene units; y is 0 at the foot of the school.

export const SCHOOL = { left: -1.3, bottom: -0.02, width: 2.6, height: 0.56 };
export const HILL = { left: -1.3, bottom: -0.3, width: 2.6, height: 0.34 };
export const MOUTH = { x: -0.06, y: 0.336, radius: 0.028 };

export function paintSchool(width) {
  const { canvas, g, scale, X, Y } = canvasFor(SCHOOL, width);
  const random = seeded(33);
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

  // Leafy trees: a few overlapping faceted blobs.
  const leafy = (x, y, r, color, light) => {
    rect(x - r * 0.05, -0.02, r * 0.1, y + 0.02, color);
    for (let i = 0; i < 7; i += 1) {
      const a = random() * Math.PI * 2;
      const cx = x + Math.cos(a) * r * 0.5;
      const cy = y + Math.sin(a) * r * 0.38;
      const rr = r * (0.5 + random() * 0.25);
      const points = Array.from({ length: 9 }, (_, k) => {
        const b = (k / 9) * Math.PI * 2;
        const q = rr * (0.86 + random() * 0.2);
        return [cx + Math.cos(b) * q, cy + Math.sin(b) * q * 0.9];
      });
      shape(points, i > 4 ? light : color);
    }
  };
  const conifer = (x, h, w, color, light) => {
    const tiers = 11;
    rect(x - w * 0.035, -0.02, w * 0.07, h * 0.3, color);
    for (let i = 0; i < tiers; i += 1) {
      const k = i / tiers;
      const y = h * (0.07 + k * 0.85);
      const half = (w / 2) * (1 - k) ** 0.8 * (0.86 + random() * 0.22) + 0.004;
      const tall = (h / tiers) * 2;
      shape([[x - half, y], [x - half * 0.35, y + tall * 0.45], [x, y + tall], [x + half * 0.4, y + tall * 0.42], [x + half, y - 0.004], [x, y + 0.006]], color);
      shape([[x - half, y], [x - half * 0.35, y + tall * 0.45], [x - half * 0.1, y + tall * 0.7], [x - half * 0.3, y + 0.008]], light);
    }
  };

  // Behind the school: neighbourhood trees and the old water tower.
  for (let i = 0; i < 46; i += 1) {
    const x = -1.3 + (i / 45) * 2.6;
    leafy(x, 0.055 + random() * 0.05, 0.05 + random() * 0.035, '#2c4a5c', '#37586a');
  }
  [-1.12, -0.98, -0.72, 0.98, 1.12, 1.24].forEach((x) =>
    conifer(x, 0.2 + random() * 0.09, 0.09 + random() * 0.03, '#29455a', '#33536a')
  );
  g.strokeStyle = '#2f4c60';
  g.lineWidth = 0.0035 * scale;
  [-0.012, 0.012].forEach((d) => {
    g.beginPath();
    g.moveTo(X(-0.84 + d * 1.6), Y(0));
    g.lineTo(X(-0.84 + d), Y(0.2));
    g.stroke();
  });
  shape([[-0.862, 0.2], [-0.862, 0.232], [-0.84, 0.25], [-0.818, 0.232], [-0.818, 0.2]], '#35556a');

  // Brick with a dusk gradient: warm where it faces the sunset, cool below.
  const wall = (x, y, w, h, warm, cool) => {
    const face = g.createLinearGradient(X(x), Y(y + h), X(x + w * 0.4), Y(y));
    face.addColorStop(0, warm);
    face.addColorStop(1, cool);
    g.fillStyle = face;
    g.fillRect(X(x), Y(y + h), w * scale, h * scale);
    g.fillStyle = 'rgba(30, 28, 52, 0.09)';
    for (let k = 0; k < h; k += 0.0052) g.fillRect(X(x), Y(y + k), w * scale, 0.0012 * scale);
  };
  const windows = (x, y, w, h, lit) => {
    rect(x - 0.003, y - 0.004, w + 0.006, h + 0.007, '#8c7a80');
    const panes = 3;
    for (let i = 0; i < panes; i += 1) {
      const pw = w / panes;
      const glass = g.createLinearGradient(0, Y(y + h), 0, Y(y));
      glass.addColorStop(0, lit ? '#ffd890' : '#6d8b9c');
      glass.addColorStop(1, lit ? '#f7a75c' : '#33506a');
      g.fillStyle = glass;
      g.fillRect(X(x + i * pw + 0.0012), Y(y + h), (pw - 0.0024) * scale, h * scale);
      rect(x + i * pw, y + h * 0.56, pw, 0.0016, '#8c7a80');
    }
  };

  // Low wing on the left, then the main block.
  wall(-0.62, -0.02, 0.4, 0.125, '#b98d7c', '#695b74');
  rect(-0.63, 0.105, 0.42, 0.009, '#cbaa9a');
  [-0.585, -0.495, -0.405, -0.315].forEach((x, i) => windows(x, 0.026, 0.056, 0.052, i === 2));
  wall(-0.24, -0.02, 1.13, 0.19, '#c79a82', '#6e5e78');
  rect(-0.25, 0.156, 1.15, 0.007, '#a88b88');
  rect(-0.25, 0.17, 1.15, 0.012, '#d9b8a4');
  rect(-0.24, 0.0, 1.13, 0.005, '#8f7d86');
  const lit = [1, 4, 5, 9];
  [-0.2, 0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74].forEach((x, i) => {
    windows(x, 0.096, 0.066, 0.046, lit.includes(i));
    windows(x, 0.026, 0.066, 0.046, lit.includes(i + 8));
  });
  // The entrance below the chimney.
  rect(-0.095, -0.02, 0.2, 0.196, '#bb9284');
  rect(-0.1, 0.17, 0.21, 0.02, '#e0c0ab');
  windows(-0.045, 0.098, 0.1, 0.05, true);
  rect(-0.035, -0.02, 0.08, 0.086, '#8c7a80');
  rect(-0.028, -0.02, 0.031, 0.077, '#ffcf86');
  rect(0.007, -0.02, 0.031, 0.077, '#f9b86c');

  // The chimney: eight-sided, so we see a lit face, a middle and a dark one.
  const cx = MOUTH.x;
  const foot = 0.186;
  const lip = 0.312;
  const w0 = 0.043;
  const w1 = 0.035;
  const at = (y) => w0 + ((w1 - w0) * (y - foot)) / (lip - foot);
  const face = (from, to, y0, y1, color) =>
    shape([[cx + from * at(y0), y0], [cx + from * at(y1), y1], [cx + to * at(y1), y1], [cx + to * at(y0), y0]], color);
  const faces = (y0, y1, colors) => {
    face(-1, -0.42, y0, y1, colors[0]);
    face(-0.42, 0.42, y0, y1, colors[1]);
    face(0.42, 1, y0, y1, colors[2]);
  };
  g.strokeStyle = 'rgba(34, 40, 66, 0.75)';
  g.lineWidth = Math.max(1, 0.0013 * scale);
  [[-0.42, 0.114], [-0.23, 0.182], [0.24, 0.182], [0.52, 0.182]].forEach(([x, y]) => {
    g.beginPath();
    g.moveTo(X(cx), Y(0.262));
    g.quadraticCurveTo(X((cx + x) / 2), Y((0.262 + y) / 2 - 0.008), X(x), Y(y));
    g.stroke();
  });
  faces(foot, lip, ['#d08f6a', '#96604f', '#59405a']);
  for (let y = foot; y < lip; y += 0.0048) {
    face(-1, 1, y, y + 0.001, 'rgba(38, 24, 44, 0.24)');
    for (let i = 0; i < 4; i += 1) {
      const u = random() * 1.7 - 0.9;
      face(u, u + 0.13, y + 0.001, y + 0.0048, random() > 0.5 ? 'rgba(250, 190, 140, 0.13)' : 'rgba(40, 22, 46, 0.16)');
    }
  }
  faces(0.238, 0.272, ['#d8c3b4', '#94939f', '#585d78']); // metal sleeve
  [0.239, 0.255, 0.27].forEach((y) => face(-1.03, 1.03, y, y + 0.0022, '#4b4f6a'));
  const cap = (y0, y1, grow, colors) => {
    const w = w1 * grow;
    shape([[cx - w, y0], [cx - w, y1], [cx - w * 0.42, y1], [cx - w * 0.42, y0]], colors[0]);
    shape([[cx - w * 0.42, y0], [cx - w * 0.42, y1], [cx + w * 0.42, y1], [cx + w * 0.42, y0]], colors[1]);
    shape([[cx + w * 0.42, y0], [cx + w * 0.42, y1], [cx + w, y1], [cx + w, y0]], colors[2]);
  };
  cap(lip, lip + 0.006, 1.08, ['#b77c62', '#7d5149', '#4a3752']);
  cap(lip + 0.006, MOUTH.y, 1.17, ['#8e6a66', '#574456', '#362c48']);

  // In front: the big fir on the right and shrubs along the wall.
  conifer(0.86, 0.5, 0.27, '#1c3247', '#2a4860');
  conifer(1.06, 0.4, 0.22, '#1f374d', '#2d4c64');
  // A hedge closes the gap beside the low wing.
  for (let x = -1.31; x < -0.62; x += 0.03) leafy(x, 0.006, 0.03 + random() * 0.012, '#26425a', '#2f5063');
  leafy(-0.645, 0.022, 0.045, '#243f50', '#315366');
  leafy(-0.76, 0.115, 0.1, '#223c50', '#305064');
  leafy(-0.94, 0.1, 0.085, '#1f384c', '#2c4a5e');
  for (let i = 0; i < 24; i += 1) {
    const x = -0.6 + random() * 1.4;
    if (Math.abs(x) > 0.13) leafy(x, 0.004, 0.017 + random() * 0.012, '#243f50', '#315366');
  }
  return canvas;
}

export const crest = (x) => -0.072 + 0.034 * Math.cos(x * 1.9 + 0.5) + 0.006 * Math.sin(x * 7);

export function paintHill(width) {
  const { canvas, g, scale, X, Y } = canvasFor(HILL, width);
  const random = seeded(8);

  const lawn = (drop, colors) => {
    const shade = g.createLinearGradient(0, Y(0), 0, Y(HILL.bottom));
    colors.forEach((c, i) => shade.addColorStop(i / (colors.length - 1), c));
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(0, canvas.height);
    for (let x = HILL.left; x <= HILL.left + HILL.width + 0.01; x += 0.02) g.lineTo(X(x), Y(crest(x) - drop(x)));
    g.lineTo(canvas.width, canvas.height);
    g.fill();
  };
  // Field between the school and the hill.
  g.fillStyle = '#2f5257';
  g.fillRect(0, Y(0.001), canvas.width, canvas.height);
  lawn(() => 0, ['#355a55', '#1d3a45', '#10202f']);

  // The crowd, sitting and standing, larger toward us.
  const person = (x, y, h, tone) => {
    const s = h * scale;
    const px = X(x);
    const py = Y(y);
    const sitting = random() < 0.72;
    const lean = (random() - 0.5) * 0.2;
    g.fillStyle = tone;
    g.beginPath();
    if (sitting) {
      g.ellipse(px, py - s * 0.05, s * 0.36, s * 0.13, 0, 0, Math.PI * 2);
      g.moveTo(px - s * 0.17, py);
      g.quadraticCurveTo(px - s * 0.2 + lean * s, py - s * 0.5, px + lean * s, py - s * 0.52);
      g.quadraticCurveTo(px + s * 0.2 + lean * s, py - s * 0.5, px + s * 0.17, py);
      g.fill();
      g.beginPath();
      g.arc(px + lean * s * 1.2, py - s * 0.64, s * 0.125, 0, Math.PI * 2);
      g.fill();
    } else {
      g.moveTo(px - s * 0.13, py);
      g.lineTo(px - s * 0.17, py - s * 0.74);
      g.quadraticCurveTo(px, py - s * 0.88, px + s * 0.17, py - s * 0.74);
      g.lineTo(px + s * 0.13, py);
      g.fill();
      if (random() < 0.28) {
        // Pointing at the birds.
        g.strokeStyle = tone;
        g.lineWidth = s * 0.075;
        g.beginPath();
        g.moveTo(px + s * 0.1, py - s * 0.72);
        g.lineTo(px + s * 0.36 * (random() < 0.5 ? -1 : 1), py - s * 1.12);
        g.stroke();
      }
      g.beginPath();
      g.arc(px, py - s * 0.97, s * 0.115, 0, Math.PI * 2);
      g.fill();
    }
    // Last light on their shoulders.
    g.fillStyle = 'rgba(255, 186, 130, 0.22)';
    g.beginPath();
    g.arc(px + lean * s - s * 0.05, py - s * (sitting ? 0.68 : 1.01), s * 0.075, 0, Math.PI * 2);
    g.fill();
  };
  const tones = ['#1c3040', '#23303f', '#2b3447', '#1a2a3a', '#33384c'];
  // Families and friends in loose groups, with gaps between them.
  const groups = [];
  for (let i = 0; i < 96; i += 1) groups.push([HILL.left + random() * HILL.width, random() ** 0.8]);
  groups.sort((a, b) => a[1] - b[1]);
  groups.forEach(([gx, k]) => {
    const h = 0.018 + k * 0.03;
    const gy = crest(gx) - 0.005 - k * 0.155;
    const size = 1 + Math.floor(random() * 4.4);
    if (size > 1 && random() < 0.6) {
      g.fillStyle = ['#4a3f54', '#34506a', '#564c4e'][Math.floor(random() * 3)];
      const half = h * (0.55 + size * 0.24);
      g.beginPath();
      [[-half, 0], [-half * 0.72, h * 0.3], [half * 1.08, h * 0.3], [half, 0]].forEach(([x, y], i) =>
        i ? g.lineTo(X(gx + x), Y(gy + y - h * 0.12)) : g.moveTo(X(gx + x), Y(gy + y - h * 0.12))
      );
      g.fill();
    }
    for (let i = 0; i < size; i += 1) {
      const x = gx + (i - (size - 1) / 2) * h * 0.52 + (random() - 0.5) * h * 0.12;
      person(x, gy + random() * h * 0.14, h * (0.72 + random() * 0.42), tones[Math.floor(random() * tones.length)]);
    }
  });
  return canvas;
}
