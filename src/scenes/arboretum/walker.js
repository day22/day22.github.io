// The researcher on the trail: a modern rain jacket under a rubber caveman
// mask, the one the University of Washington's crows learned to hate.
// createWalker() decides what they do; paintWalker() draws it.

export const TALL = 0.21; // height in scene units
export const TRAIL_Y = -0.135;

const STROLL = 'stroll';
const SHOCK = 'shock';
const RUN = 'run';
const DUCK = 'duck';
const FALL = 'fall';
const PANT = 'pant';
const FIX = 'fix';
const FIST = 'fist';

export function createWalker(random = Math.random) {
  const w = {
    x: 0,
    y: TRAIL_Y,
    dir: 1,
    speed: 0,
    phase: 0,
    steps: 0,
    bonks: 0,
    mode: STROLL,
    until: 0,
    time: 0,
    dared: false, // shook a fist, and the crows saw
    // How far into each pose, 0 to 1. They ease, so poses blend.
    crouch: 0,
    cover: 0,
    flail: 0,
    fist: 0,
    fix: 0,
    fall: 0,
    shock: 0,
    pant: 0,
    mask: 0, // how far the mask is twisted
    twist: 0,
  };
  const go = (mode, seconds) => {
    w.mode = mode;
    w.until = w.time + seconds;
  };

  w.headY = () => w.y + TALL * (0.86 - w.crouch * 0.24 - w.fall * 0.7);

  // A crow is coming from fromX.
  w.warn = (fromX) => {
    if (w.mode === FALL || w.mode === SHOCK || w.mode === DUCK) return;
    if (w.mode === RUN) {
      if (random() < 0.25) go(DUCK, 0.55);
      return;
    }
    if (random() < 0.28) {
      go(DUCK, 0.9);
      return;
    }
    go(SHOCK, 0.42);
    w.away = fromX > w.x ? -1 : 1;
  };
  // It got there.
  w.bonk = (vx) => {
    w.bonks += 1;
    w.twist += Math.sign(vx) * w.dir * (6 + random() * 5);
    if (w.mode === FALL) return;
    if (w.mode === RUN && random() < 0.4) go(FALL, 1.7);
    else {
      w.dir = vx > 0 ? 1 : -1;
      go(RUN, 1.6 + random() * 1.4);
    }
  };

  w.step = (dt, edge) => {
    w.time += dt;
    if (w.time > w.until) {
      if (w.mode === SHOCK) {
        w.dir = w.away;
        go(RUN, 1.8 + random() * 1.5);
      } else if (w.mode === DUCK) go(RUN, 1 + random());
      else if (w.mode === FALL) go(RUN, 1.2 + random() * 0.8);
      else if (w.mode === RUN) go(PANT, 1.6);
      else if (w.mode === PANT) go(FIX, 1.1);
      else if (w.mode === FIX) {
        if (random() < 0.45) go(FIST, 1.5);
        else go(STROLL, 1e9);
      } else if (w.mode === FIST) {
        w.dared = true;
        go(STROLL, 1e9);
      }
    }
    const pace = { [STROLL]: 0.052, [RUN]: 0.23, [DUCK]: 0.02 }[w.mode] || 0;
    w.speed += (pace - w.speed) * (1 - Math.exp(-(w.mode === FALL ? 5 : 8) * dt));
    if (w.x * w.dir > edge) w.dir = -w.dir;
    w.x += w.speed * w.dir * dt;
    // One full stride covers more ground at a run.
    const before = Math.floor(w.phase / Math.PI);
    w.phase += (w.speed / (TALL * (0.5 + w.speed * 3.4))) * Math.PI * 2 * dt;
    if (Math.floor(w.phase / Math.PI) > before && w.mode !== FALL) w.steps += 1;

    const ease = (key, mode, rate) => {
      w[key] += ((w.mode === mode ? 1 : 0) - w[key]) * (1 - Math.exp(-rate * dt));
    };
    ease('crouch', DUCK, 16);
    ease('cover', DUCK, 14);
    ease('flail', RUN, 10);
    ease('fist', FIST, 9);
    ease('fix', FIX, 9);
    ease('fall', FALL, w.mode === FALL ? 11 : 6);
    ease('shock', SHOCK, 22);
    ease('pant', PANT, 7);
    // The mask springs about, and stays crooked until they fix it.
    const rest = w.mode === FIX || w.mode === STROLL ? 0 : Math.sign(w.mask) * Math.min(0.32, Math.abs(w.mask));
    w.twist += ((rest - w.mask) * 90 - w.twist * 9) * dt;
    w.mask = Math.max(-0.75, Math.min(0.75, w.mask + w.twist * dt));
  };
  return w;
}

// The picture that follows the walker around, in scene units from their feet.
export const WALKER_BOX = { left: -0.26, bottom: -0.03, width: 0.52, height: 0.34 };

const mix = (a, b, k) => a + (b - a) * k;

export function paintWalker(g, w) {
  const { width, height } = g.canvas;
  const s = (width / WALKER_BOX.width) * TALL;
  const t = w.time;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, height);
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // From here one unit is the walker's height, y is up, and x is forward.
  const footX = (-WALKER_BOX.left / WALKER_BOX.width) * width;
  const footY = height + (WALKER_BOX.bottom / WALKER_BOX.height) * height;
  g.setTransform(s * w.dir, 0, 0, -s, footX, footY);

  const line = (points, thick, color) => {
    g.strokeStyle = color;
    g.lineWidth = thick;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const oval = (x, y, rx, ry, color, turn = 0) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    g.fill();
  };
  const blob = (points, color) => {
    // A closed curve through the midpoints: soft corners everywhere.
    g.fillStyle = color;
    g.beginPath();
    const n = points.length;
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % n];
      const mx = (x + nx) / 2;
      const my = (y + ny) / 2;
      if (i === 0) {
        const [lx, ly] = points[n - 1];
        g.moveTo((lx + x) / 2, (ly + y) / 2);
      }
      g.quadraticCurveTo(x, y, mx, my);
    });
    g.fill();
  };
  // Bends a two-part limb so its end reaches the target.
  const limb = (x0, y0, x1, y1, part, bend, thick, color) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const d = Math.min(Math.hypot(dx, dy) || 1e-3, part * 1.98);
    const a = Math.atan2(dy, dx);
    const k = Math.acos(d / 2 / part) * bend;
    const jx = x0 + Math.cos(a + k) * part;
    const jy = y0 + Math.sin(a + k) * part;
    const ex = x0 + Math.cos(a) * d;
    const ey = y0 + Math.sin(a) * d;
    line([[x0, y0], [jx, jy], [ex, ey]], thick, color);
    return [ex, ey];
  };

  const run = w.flail;
  const lying = w.fall;
  oval(lying * 0.35, -0.012, 0.2 + lying * 0.32, 0.026, 'rgba(52, 38, 30, 0.34)');

  g.save();
  g.translate(0, lying * 0.09);
  g.rotate(-lying * 1.42);

  const going = Math.min(1, w.speed / 0.05) * (1 - lying);
  const bounce = Math.abs(Math.sin(w.phase)) * mix(0.012, 0.05, run) * going;
  const hop = w.shock * 0.09;
  const lean = run * 0.09 + w.crouch * 0.1 + w.pant * 0.15 + going * 0.01;
  const hipY = 0.385 - w.crouch * 0.15 - w.pant * 0.03 + bounce + hop;
  const hipX = -w.crouch * 0.05 - w.pant * 0.05;
  const breath = Math.sin(t * mix(2.2, 11, w.pant)) * mix(0.004, 0.014, w.pant);
  const chestX = hipX + lean;
  const chestY = hipY + 0.255 - w.crouch * 0.05 - w.pant * 0.07 + breath;
  const headX = chestX + 0.025 + lean * 0.55;
  const headY = chestY + 0.17 - w.crouch * 0.03 - w.pant * 0.05;

  // Legs
  const foot = (turn) => {
    const stride = mix(0.105, 0.21, run) * going;
    const lift = mix(0.045, 0.17, run) * going;
    const kick = lying * Math.sin(t * 16 + turn) * 0.06;
    return [
      hipX * 0.4 + Math.sin(w.phase + turn) * stride + Math.cos(turn) * 0.028 * (1 - going) + w.shock * Math.cos(turn) * 0.09,
      0.035 + Math.max(0, Math.cos(w.phase + turn)) * lift + hop + kick,
    ];
  };
  const leg = (turn, color, boot) => {
    const [fx, fy] = foot(turn);
    const [ex, ey] = limb(hipX, hipY, fx, fy + 0.02, 0.197, 1, 0.088, color);
    const toe = Math.cos(w.phase + turn) > 0 ? -0.3 * run * going : 0;
    g.save();
    g.translate(ex, ey);
    g.rotate(toe);
    blob([[-0.055, 0.03], [0.04, 0.04], [0.105, 0.0], [0.105, -0.04], [-0.055, -0.04]], boot);
    g.restore();
  };

  // Hands: each pose has a place for them, and they blend.
  const hand = (turn, front) => {
    let x = chestX + Math.sin(w.phase + turn + Math.PI) * mix(0.1, 0.05, run) * going + 0.03;
    let y = chestY - 0.235 + Math.abs(Math.sin(w.phase + turn)) * 0.03;
    const to = (px, py, k) => {
      x = mix(x, px, k);
      y = mix(y, py, k);
    };
    to(chestX + (front ? 0.31 : -0.22) + Math.cos(t * 19 + turn) * 0.04, headY + (front ? 0.0 : 0.1) + Math.sin(t * 23 + turn * 1.3) * 0.09, run);
    to(headX + (front ? 0.07 : -0.09), headY + 0.17, w.cover);
    to(chestX + (front ? 0.33 : -0.19), headY - 0.03, w.shock);
    to(hipX + 0.09 + (front ? 0.03 : 0), hipY - 0.12, w.pant);
    if (front) to(headX + 0.13, headY + Math.sin(t * 14) * 0.012, w.fix);
    if (front) to(chestX + 0.31 + Math.sin(t * 17) * 0.035, headY + 0.03, w.fist);
    else to(headX - 0.11, headY - 0.02, w.fix);
    to(chestX + (front ? 0.12 : 0.06), headY + 0.17, lying);
    return [x, y];
  };
  const arm = (turn, front, color) => {
    const [hx, hy] = hand(turn, front);
    const [ex, ey] = limb(chestX + (front ? 0.005 : 0.02), chestY - 0.015, hx, hy, 0.168, front ? -1 : 1, 0.072, color);
    oval(ex, ey, 0.036, 0.036, front ? '#e9b48c' : '#cf9670');
    return [ex, ey];
  };

  leg(Math.PI, '#2f3d63', '#4a2c22');
  const [bx, by] = arm(0, false, '#d18d1d');
  // The clipboard they came with.
  g.save();
  g.translate(bx, by);
  g.rotate(mix(0.15, Math.sin(t * 19) * 0.7, run));
  g.fillStyle = '#7d5434';
  g.fillRect(-0.06, -0.12, 0.12, 0.15);
  g.fillStyle = '#fbf6e6';
  g.fillRect(-0.048, -0.112, 0.096, 0.125);
  g.restore();
  leg(0, '#3d4f80', '#5d382a');

  // Rain jacket and satchel strap
  blob(
    [
      [hipX - 0.115, hipY - 0.055], [hipX + 0.105, hipY - 0.055], [hipX + 0.12, hipY + 0.07],
      [chestX + 0.105, chestY + 0.01], [chestX + 0.05, chestY + 0.075], [chestX - 0.075, chestY + 0.075],
      [chestX - 0.125, chestY - 0.01], [hipX - 0.13, hipY + 0.06],
    ],
    '#f2b134'
  );
  blob([[hipX - 0.12, hipY - 0.05], [hipX - 0.03, hipY - 0.055], [chestX - 0.05, chestY + 0.03], [chestX - 0.12, chestY]], '#d99722');
  line([[chestX + 0.045, chestY + 0.04], [hipX - 0.09, hipY + 0.03]], 0.018, '#6b4330');
  blob([[hipX - 0.16, hipY + 0.05], [hipX - 0.06, hipY + 0.055], [hipX - 0.05, hipY - 0.055], [hipX - 0.17, hipY - 0.05]], '#80503a');

  // Raised arms go up behind the big rubber head; the rest cross in front.
  const behind = Math.max(run, w.shock, w.fist) > 0.4 && w.fix < 0.4 && w.cover < 0.4 && lying < 0.4;
  if (behind) arm(Math.PI, true, '#f6bd48');

  // Head: a real neck and ear show when the mask slips.
  const wobble = Math.sin(w.phase * 2) * 0.03 * going;
  line([[chestX + 0.005, chestY + 0.05], [headX - 0.01, headY - 0.04]], 0.075, '#cf9670');
  oval(headX - 0.005, headY + 0.01, 0.105, 0.125, '#e9b48c');
  oval(headX - 0.035, headY + 0.07, 0.095, 0.08, '#d9a441');
  g.save();
  g.translate(headX, headY - 0.02);
  g.rotate(-w.mask - w.crouch * 0.25 + wobble + w.fist * 0.12 - w.pant * 0.3);
  g.translate(w.mask * 0.06, Math.abs(w.mask) * 0.05);
  g.scale(1.14, 1.14);
  paintMask({ g, blob, oval, line, shout: Math.max(run, w.shock, w.fist), t });
  g.restore();

  if (!behind) arm(Math.PI, true, '#f6bd48');
  g.restore();

  // Comic marks
  const above = headY + 0.33;
  if (w.shock > 0.15) {
    g.globalAlpha = Math.min(1, w.shock * 1.6);
    blob([[headX - 0.028, above + 0.14], [headX + 0.035, above + 0.14], [headX + 0.012, above + 0.02], [headX - 0.01, above + 0.02]], '#d6392c');
    oval(headX, above - 0.018, 0.02, 0.02, '#d6392c');
    g.globalAlpha = 1;
  }
  if (run > 0.3) {
    for (let i = 0; i < 3; i += 1) {
      const k = (t * 1.9 + i / 3) % 1;
      g.globalAlpha = (1 - k) * run * 0.9;
      oval(headX - 0.17 - k * 0.2, headY + 0.1 + k * 0.16 - k * k * 0.2 - i * 0.03, 0.014, 0.022, '#e4f4f7', 0.8);
    }
    g.globalAlpha = 1;
    // Dust at the heels
    for (let i = 0; i < 4; i += 1) {
      const k = (t * 2.3 + i / 4) % 1;
      g.globalAlpha = (1 - k) * 0.5 * run;
      oval(-0.18 - k * 0.3, 0.015 + k * 0.05 + (i % 2) * 0.02, 0.025 + k * 0.04, 0.018 + k * 0.028, '#ead2a6');
    }
    g.globalAlpha = 1;
  }
  if (lying > 0.6) {
    for (let i = 0; i < 4; i += 1) {
      const a = t * 5 + (i * Math.PI) / 2;
      oval(0.86 + Math.cos(a) * 0.15, 0.32 + Math.sin(a) * 0.04, 0.017, 0.017, i % 2 ? '#fff3c4' : '#f2b134');
    }
  }
}

// Rubber caveman, facing right: shaggy hair and beard, one great eyebrow, a
// potato of a nose, and an underbite.
function paintMask({ g, blob, oval, line, shout, t }) {
  const flop = Math.sin(t * 9) * 0.008 * (0.3 + shout);
  blob(
    [
      [-0.15, -0.09], [-0.2, 0.0], [-0.175, 0.03], [-0.205, 0.1], [-0.155, 0.12], [-0.15, 0.2], [-0.08, 0.185 + flop],
      [-0.03, 0.245], [0.03, 0.2], [0.09, 0.225 + flop], [0.115, 0.165], [0.165, 0.14], [0.12, 0.05], [0.0, -0.08],
    ],
    '#4a2a1c'
  );
  // A bone in the hair, so nobody takes it for a real beard.
  line([[-0.12, 0.13], [0.03, 0.225]], 0.026, '#f7ecd0');
  [[-0.132, 0.137], [-0.118, 0.115], [0.026, 0.24], [0.044, 0.216]].forEach(([x, y]) => oval(x, y, 0.02, 0.02, '#f7ecd0'));
  blob([[-0.075, -0.09], [-0.09, 0.05], [-0.03, 0.14], [0.08, 0.145], [0.145, 0.09], [0.14, -0.03], [0.09, -0.12]], '#c98c62');
  oval(-0.085, 0.005, 0.03, 0.042, '#b87950');
  // Beard and mouth
  blob(
    [[-0.095, -0.0], [-0.06, -0.055], [0.03, -0.045], [0.12, -0.05], [0.15, -0.09], [0.12, -0.15], [0.07, -0.145], [0.035, -0.19 + flop], [-0.02, -0.16], [-0.07, -0.165 - flop], [-0.1, -0.09]],
    '#5b3423'
  );
  const open = 0.018 + shout * 0.03;
  oval(0.075, -0.083, 0.052, open, '#3a1512');
  g.fillStyle = '#fdf3d6';
  g.fillRect(0.04, -0.083 - open * 0.8, 0.022, open * 0.9);
  g.fillRect(0.085, -0.083 - open * 0.8, 0.02, open * 0.75);
  // Eyes, wide open
  const wide = 1 + shout * 0.35;
  [[0.035, 0.05], [0.112, 0.05]].forEach(([x, y]) => {
    oval(x, y, 0.027 * wide, 0.027 * wide, '#fffaf0');
    oval(x + 0.008, y + shout * 0.007, 0.0115, 0.0115, '#1d1414');
  });
  line([[-0.012, 0.088 + shout * 0.02], [0.065, 0.082 + shout * 0.012], [0.15, 0.092 + shout * 0.02]], 0.044, '#3d2116');
  oval(0.098, -0.004, 0.045, 0.036, '#dca077');
  oval(0.11, -0.016, 0.01, 0.008, '#7c472f');
}
