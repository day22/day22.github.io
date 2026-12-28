// The researcher on the trail, in a rain jacket and a rubber Dick Cheney mask.
// The University of Washington's crow study used one too, as the harmless face:
// its crows held their grudge against a caveman. These crows are less fair.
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
    impact: 0, // 1 at the moment a crow connects, then fading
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
    w.impact = 1;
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
    w.impact = Math.max(0, w.impact - dt * 0.75);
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
  oval(headX - 0.035, headY + 0.07, 0.095, 0.08, '#8a4a22');
  // Their own hair, sticking out below the mask
  blob([[headX - 0.05, headY - 0.02], [headX - 0.17, headY - 0.05], [headX - 0.2, headY - 0.13], [headX - 0.15, headY - 0.115], [headX - 0.13, headY - 0.165], [headX - 0.085, headY - 0.125], [headX - 0.03, headY - 0.14]], '#8a4a22');
  g.save();
  g.translate(headX, headY - 0.02);
  g.rotate(-w.mask - w.crouch * 0.25 + wobble + w.fist * 0.12 - w.pant * 0.3);
  g.translate(w.mask * 0.06, Math.abs(w.mask) * 0.05);
  g.scale(1.14, 1.14);
  paintMask({ g, blob, oval, line, shout: Math.max(run, w.shock, w.fist) });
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
  if (w.impact > 0) {
    // A cartoon burst, then feathers rocking down.
    const age = 1 - w.impact;
    const hx = headX;
    const hy = headY + 0.13;
    if (age < 0.2) {
      const k = age / 0.2;
      g.globalAlpha = 1 - k * k;
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2 + w.bonks;
        const near = 0.17 + k * 0.1;
        const far = near + (i % 2 ? 0.07 : 0.12) * (1 - k * 0.4);
        line([[hx + Math.cos(a) * near, hy + Math.sin(a) * near], [hx + Math.cos(a) * far, hy + Math.sin(a) * far]], 0.024, i % 2 ? '#fff6d8' : '#f7c948');
      }
    }
    g.globalAlpha = Math.min(1, w.impact * 3);
    for (let i = 0; i < 6; i += 1) {
      const own = Math.sin((i + 1) * 12.9 + w.bonks * 4.1);
      const out = 1 - Math.exp(-age * 7);
      const rock = Math.sin(age * 13 + i * 2);
      const fx = hx + own * 0.42 * out + rock * 0.05 * age;
      const fy = hy + (0.1 + (i % 3) * 0.07) * out - age * age * 0.75;
      if (fy > 0) {
        oval(fx, fy, 0.042, 0.013, '#1b1b27', rock * 0.8 + own);
      }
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

// A rubber Dick Cheney, facing right: bald on top, white hair at the sides,
// rimless glasses, and a smile that only goes up at one corner.
function paintMask({ g, blob, oval, line, shout }) {
  // The head, with a heavy jaw
  blob(
    [
      [-0.13, -0.08], [-0.155, 0.05], [-0.13, 0.17], [-0.03, 0.235], [0.075, 0.215], [0.135, 0.13], [0.145, 0.03],
      [0.155, -0.07], [0.12, -0.155], [0.03, -0.175], [-0.07, -0.145],
    ],
    '#f0bd9f'
  );
  // Jowl and the shade under it
  blob([[-0.08, -0.06], [-0.01, -0.1], [0.05, -0.15], [0.11, -0.155], [0.03, -0.18], [-0.07, -0.15], [-0.12, -0.08]], '#dc9f82');
  // The cut edge of the rubber
  line([[-0.13, -0.085], [-0.07, -0.148], [0.03, -0.178], [0.105, -0.162]], 0.014, '#b5735a');
  // Shine on the crown
  oval(0.035, 0.18, 0.045, 0.017, '#fbdcc8', -0.25);
  // White hair around the back and sides
  blob(
    [
      [-0.055, 0.06], [-0.06, 0.12], [-0.095, 0.165], [-0.15, 0.17], [-0.19, 0.1], [-0.19, 0.0], [-0.16, -0.075],
      [-0.115, -0.07], [-0.1, 0.0],
    ],
    '#f3f1ea'
  );
  line([[-0.15, 0.125], [-0.165, 0.05], [-0.145, -0.03]], 0.01, '#cfcfcb');
  line([[-0.105, 0.125], [-0.12, 0.065]], 0.01, '#cfcfcb');
  // Ear
  oval(-0.075, 0.0, 0.029, 0.044, '#e3a688');
  oval(-0.072, 0.0, 0.014, 0.026, '#c98a6d');

  // Eyes behind rimless glasses
  const wide = 1 + shout * 0.45;
  [[0.028, 0.05], [0.115, 0.05]].forEach(([x, y]) => {
    oval(x, y, 0.024, 0.017 * wide, '#fffdf6');
    oval(x + 0.007, y + shout * 0.004, 0.0105, 0.0105, '#2b3b52');
    g.fillStyle = 'rgba(214, 236, 246, 0.34)';
    g.strokeStyle = '#6d7480';
    g.lineWidth = 0.0075;
    g.beginPath();
    g.ellipse(x, y - 0.004, 0.039, 0.033, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  });
  line([[-0.011, 0.05], [-0.075, 0.035]], 0.0085, '#6d7480');
  // Pale brows, one lower than the other
  line([[-0.005, 0.099 + shout * 0.018], [0.055, 0.1 + shout * 0.012]], 0.017, '#d9d5ca');
  line([[0.092, 0.092 + shout * 0.012], [0.142, 0.1 + shout * 0.018]], 0.017, '#d9d5ca');
  // Nose, and the crease beside it
  oval(0.088, -0.012, 0.031, 0.027, '#e5a386');
  line([[0.05, -0.02], [0.028, -0.06]], 0.008, '#cc8d70');

  // The half smile, which opens into a yell
  if (shout > 0.3) {
    oval(0.075, -0.088, 0.045, 0.014 + shout * 0.024, '#5a1f1f', 0.12);
    g.fillStyle = '#fffaf0';
    g.fillRect(0.045, -0.08 + shout * 0.008, 0.06, 0.012);
  } else {
    g.strokeStyle = '#8f4a3c';
    g.lineWidth = 0.013;
    g.beginPath();
    g.moveTo(0.022, -0.068);
    g.quadraticCurveTo(0.055, -0.1, 0.13, -0.09);
    g.stroke();
  }
}
