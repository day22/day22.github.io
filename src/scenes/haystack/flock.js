// The flock as a liquid. Tens of thousands of birds are too many to compare
// with each other, so each frame they are poured into a coarse 3D grid, and
// every bird steers by the crowd in the cells around it: match its heading,
// close up where it is thin, spread where it is packed. That is what makes the
// flock fold, stretch and split the way a real murmuration does.
//
// Units: x is 0 at the middle of the picture, y is height above the horizon,
// z is depth (positive is further out to sea).

const CELL = 0.075;
const FLOOR = 0.1; // lowest height the birds are happy at
const CRUISE = 0.29; // units per second
const MAX_STEP = 1 / 30;
const DEPTH = 0.55;

// A sine table: the flock asks for a quarter of a million sines a frame.
const WAVES = 4096;
const TABLE = Float32Array.from({ length: WAVES }, (_, i) => Math.sin((i / WAVES) * Math.PI * 2));
const TO_TABLE = WAVES / (Math.PI * 2);
const sin = (a) => TABLE[(a * TO_TABLE) & (WAVES - 1)];

export function createFlock(count, { halfWidth, top }, random = Math.random) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  // Every bird is a little different, or the flock moves like one solid thing.
  const trait = new Float32Array(count);

  const bounds = { halfWidth, top };
  let nx = 0;
  let ny = 0;
  const nz = Math.ceil((DEPTH * 2 + 0.4) / CELL) + 2;
  let grid; // four numbers a cell: birds, then their summed velocity
  let active = count;
  let time = random() * 100;

  const allocate = () => {
    nx = Math.ceil((bounds.halfWidth * 2 + 1) / CELL) + 2;
    ny = Math.ceil((bounds.top + 0.6) / CELL) + 2;
    grid = new Float32Array(nx * ny * nz * 4);
  };
  allocate();

  // Three slow leaders. The flock is drawn to them, so it pulls apart when
  // they separate and pours back together when they meet.
  const lobes = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0 }));
  const moveLobes = () => {
    const w = Math.min(bounds.halfWidth * 0.62, 0.85);
    const mid = Math.min(bounds.top * 0.49, 0.62);
    const rise = Math.min(bounds.top * 0.24, 0.3);
    const t = time * 0.17;
    const cx = Math.sin(t * 0.83) * w * 0.7 - w * 0.12;
    const cy = mid + Math.sin(t * 1.31 + 1) * rise * 0.6;
    const cz = Math.sin(t * 0.61 + 2) * 0.22;
    const spread = 0.65 + 0.5 * Math.sin(t * 1.07);
    lobes.forEach((lobe, i) => {
      const a = t * 1.9 + (i * Math.PI * 2) / 3;
      lobe.x = cx + Math.cos(a) * w * 0.46 * spread;
      lobe.y = cy + Math.sin(a * 1.4) * rise * 0.75 * spread;
      lobe.z = cz + Math.sin(a) * 0.2;
    });
  };

  moveLobes();
  for (let i = 0; i < count; i += 1) {
    const lobe = lobes[i % 3];
    const a = random() * Math.PI * 2;
    const r = Math.sqrt(random()) * 0.24;
    pos[i * 3] = lobe.x + Math.cos(a) * r;
    pos[i * 3 + 1] = lobe.y + Math.sin(a) * r * 0.6;
    pos[i * 3 + 2] = lobe.z + (random() - 0.5) * 0.3;
    vel[i * 3] = CRUISE;
    vel[i * 3 + 1] = (random() - 0.5) * 0.1;
    vel[i * 3 + 2] = (random() - 0.5) * 0.1;
    trait[i] = random();
  }

  // What the sound listens to.
  const mood = { x: 0, y: 0, spread: 0, stir: 0, heading: 0 };
  // The visitor's cursor, flying through the flock like a falcon.
  const falcon = { x: 0, y: 0, force: 0 };

  const step = (elapsed) => {
    const dt = Math.min(elapsed, MAX_STEP);
    if (!(dt > 0)) return;
    time += dt;
    moveLobes();

    const ox = bounds.halfWidth + 0.5;
    const oy = 0.2;
    const oz = DEPTH + 0.2;
    const row = nx * 4;
    const slab = nx * ny * 4;
    const g = grid;
    const maxX = nx - 2.001;
    const maxY = ny - 2.001;
    const maxZ = nz - 2.001;
    g.fill(0);

    for (let i = 0, j = 0; i < active; i += 1, j += 3) {
      const gx = Math.min(maxX, Math.max(0, (pos[j] + ox) / CELL));
      const gy = Math.min(maxY, Math.max(0, (pos[j + 1] + oy) / CELL));
      const gz = Math.min(maxZ, Math.max(0, (pos[j + 2] + oz) / CELL));
      const ix = gx | 0;
      const iy = gy | 0;
      const iz = gz | 0;
      const fx = gx - ix;
      const fy = gy - iy;
      const fz = gz - iz;
      const base = ix * 4 + iy * row + iz * slab;
      const ux = vel[j];
      const uy = vel[j + 1];
      const uz = vel[j + 2];
      for (let c = 0; c < 4; c += 1) {
        const w = (c & 1 ? fy : 1 - fy) * (c & 2 ? fz : 1 - fz);
        const k = base + (c & 1 ? row : 0) + (c & 2 ? slab : 0);
        const w1 = w * fx;
        const w0 = w - w1;
        g[k] += w0;
        g[k + 1] += w0 * ux;
        g[k + 2] += w0 * uy;
        g[k + 3] += w0 * uz;
        g[k + 4] += w1;
        g[k + 5] += w1 * ux;
        g[k + 6] += w1 * uy;
        g[k + 7] += w1 * uz;
      }
    }

    // Comfortable crowding scales with the flock, so any count looks alike.
    const packed = active / 210;
    const t = time;
    const ease = 1 - Math.exp(-3.4 * dt);
    const falconR = 0.3;
    let sumX = 0;
    let sumY = 0;
    let sumXX = 0;
    let sumVX = 0;
    let sumVY = 0;
    let stir = 0;

    for (let i = 0, j = 0; i < active; i += 1, j += 3) {
      const x = pos[j];
      const y = pos[j + 1];
      const z = pos[j + 2];
      let vx = vel[j];
      let vy = vel[j + 1];
      let vz = vel[j + 2];
      const own = trait[i];

      const gx = Math.min(maxX, Math.max(0, (x + ox) / CELL));
      const gy = Math.min(maxY, Math.max(0, (y + oy) / CELL));
      const gz = Math.min(maxZ, Math.max(0, (z + oz) / CELL));
      const ix = gx | 0;
      const iy = gy | 0;
      const iz = gz | 0;
      const fx = gx - ix;
      const fy = gy - iy;
      const fz = gz - iz;
      const base = ix * 4 + iy * row + iz * slab;
      let m = 0;
      let ux = 0;
      let uy = 0;
      let uz = 0;
      let dx = 0;
      let dy = 0;
      let dz = 0;
      for (let c = 0; c < 4; c += 1) {
        const wy = c & 1 ? fy : 1 - fy;
        const wz = c & 2 ? fz : 1 - fz;
        const w = wy * wz;
        const k = base + (c & 1 ? row : 0) + (c & 2 ? slab : 0);
        const w1 = w * fx;
        const w0 = w - w1;
        const m0 = g[k];
        const m1 = g[k + 4];
        const both = m0 * (1 - fx) + m1 * fx;
        m += both * w;
        ux += w0 * g[k + 1] + w1 * g[k + 5];
        uy += w0 * g[k + 2] + w1 * g[k + 6];
        uz += w0 * g[k + 3] + w1 * g[k + 7];
        dx += (m1 - m0) * w;
        dy += c & 1 ? both * wz : -both * wz;
        dz += c & 2 ? both * wy : -both * wy;
      }

      // Match the neighbours.
      const inv = m > 1e-5 ? 1 / m : 0;
      vx += (ux * inv - vx) * ease;
      vy += (uy * inv - vy) * ease;
      vz += (uz * inv - vz) * ease;

      // Spread where packed, close up where thin.
      const crowd = m / packed;
      const push = (crowd > 1 ? -Math.min(crowd - 1, 3) * 0.7 : (1 - crowd) * 0.5) / (m + 1);
      let ax = dx * push;
      let ay = dy * push;
      let az = dz * push;

      // Follow the nearest leader, and circle it.
      let near = lobes[0];
      let best = 1e9;
      for (let l = 0; l < 3; l += 1) {
        const p = lobes[l];
        const d = (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2;
        if (d < best) {
          best = d;
          near = p;
        }
      }
      const lx = near.x - x;
      const ly = near.y - y;
      const lz = near.z - z;
      const far = Math.sqrt(best) + 1e-4;
      const pull = (0.35 + Math.min(far, 0.8) * 2.6) * (0.75 + own * 0.5);
      ax += (lx / far) * pull - (lz / far) * 0.32;
      ay += (ly / far) * pull * 1.15;
      az += (lz / far) * pull + (lx / far) * 0.32;

      // Rolling air: smooth swirls that fold sheets of birds over each other.
      ax += (sin(y * 5.1 + t * 0.7) + sin(z * 6.3 - t * 0.5)) * 0.27;
      ay += (sin(x * 4.3 - t * 0.8) + sin(z * 5.7 + t * 0.6)) * 0.25;
      az += (sin(x * 3.9 + t * 0.5) + sin(y * 6.1 - t * 0.7)) * 0.24;

      // Each bird also wanders a little, which keeps the edges feathery.
      const whim = sin(own * 6283 + t * 1.9);
      ax += whim * 0.34;
      ay += (own * 14 - Math.floor(own * 14) - 0.5) * whim * 0.7;
      az += (own * 37 - Math.floor(own * 37) - 0.5) * whim * 0.8;

      // Stay above the water and inside the picture.
      if (y < FLOOR) ay += (FLOOR - y) * 26;
      const ceiling = bounds.top * 0.8;
      if (y > ceiling) ay -= (y - ceiling) * 24;
      if (z > DEPTH) az -= (z - DEPTH) * 12;
      if (z < -DEPTH) az += (-DEPTH - z) * 12;
      const wall = bounds.halfWidth * 0.95;
      if (x > wall) ax -= (x - wall) * 9;
      if (x < -wall) ax += (-wall - x) * 9;

      if (falcon.force > 0.01) {
        const qx = x - falcon.x;
        const qy = y - falcon.y;
        const d = Math.sqrt(qx * qx + qy * qy) + 1e-4;
        if (d < falconR) {
          const scare = (1 - d / falconR) ** 2 * 9 * falcon.force;
          ax += (qx / d) * scare;
          ay += (qy / d) * scare;
          az += (z >= 0 ? 1 : -1) * scare * 0.3;
        }
      }

      vx += ax * dt;
      vy += ay * dt;
      vz += az * dt;

      // Birds can hurry but never hover.
      const speed = Math.sqrt(vx * vx + vy * vy + vz * vz) + 1e-5;
      const wanted = CRUISE * (0.88 + own * 0.24);
      const held = Math.min(speed + (wanted - speed) * Math.min(1, dt * 2.2), CRUISE * 2.2);
      const fix = held / speed;
      vx *= fix;
      vy *= fix;
      vz *= fix;

      vel[j] = vx;
      vel[j + 1] = vy;
      vel[j + 2] = vz;
      pos[j] = x + vx * dt;
      pos[j + 1] = y + vy * dt;
      pos[j + 2] = z + vz * dt;

      sumX += x;
      sumY += y;
      sumXX += x * x;
      sumVX += vx;
      sumVY += vy;
      stir += held;
    }

    mood.x = sumX / active;
    mood.y = sumY / active;
    mood.spread = Math.sqrt(Math.max(0, sumXX / active - mood.x * mood.x));
    mood.stir = stir / active / CRUISE - 1;
    mood.heading = Math.atan2(sumVY, sumVX);
  };

  return {
    pos,
    vel,
    trait,
    mood,
    falcon,
    step,
    get active() {
      return active;
    },
    // Fewer birds on slow machines.
    setActive(n) {
      active = Math.max(1, Math.min(count, Math.round(n)));
    },
    resize(next) {
      bounds.halfWidth = next.halfWidth;
      bounds.top = next.top;
      allocate();
    },
  };
}
