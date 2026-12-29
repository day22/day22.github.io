// Lets a bird sense the crowd around it without comparing it to every other
// bird. Each step the whole flock is poured into a coarse 3D grid, then each
// bird reads the cells around it.

const CELL = 0.075;
const MARGIN = 0.5; // room past the edges of the picture
const BELOW = 0.2;

// A sine table: flocks ask for a quarter of a million sines a frame.
const WAVES = 4096;
const TABLE = Float32Array.from({ length: WAVES }, (_, i) => Math.sin((i / WAVES) * Math.PI * 2));
const TO_TABLE = WAVES / (Math.PI * 2);
export const sin = (a) => TABLE[(a * TO_TABLE) & (WAVES - 1)];

// How far a bird is from a threat. On a flat picture depth doesn't count. In a
// solid (3D) scene it does, and the cursor is a line into the scene.
const gap = [0, 0, 0];
export const apart = (threat, x, y, z, solid) => {
  gap[0] = x - threat.x;
  gap[1] = y - threat.y;
  gap[2] = solid ? z - (threat.z || 0) : 0;
  if (threat.ray) {
    const [ox, oy, oz, dx, dy, dz] = threat.ray;
    const s = (x - ox) * dx + (y - oy) * dy + (z - oz) * dz;
    gap[0] = x - ox - dx * s;
    gap[1] = y - oy - dy * s;
    gap[2] = z - oz - dz * s;
  }
  return gap;
};

// With `open`, birds beyond the grid's depth are left out rather than counted
// at its edge.
export function createCrowd({ halfWidth, top, depth, open }) {
  const ox = halfWidth + MARGIN;
  const oz = depth + 0.2;
  const nx = Math.ceil((ox * 2) / CELL) + 2;
  const ny = Math.ceil((top + 0.6) / CELL) + 2;
  const nz = Math.ceil((oz * 2) / CELL) + 2;
  const row = nx * 4;
  const slab = nx * ny * 4;
  const maxX = nx - 2.001;
  const maxY = ny - 2.001;
  const maxZ = nz - 2.001;
  // Four numbers a cell: how many birds, then their summed velocity.
  const g = new Float32Array(nx * ny * nz * 4);

  // What feel() found: crowding, summed velocity (x, y, z), and the direction
  // the crowd thickens in (x, y, z).
  const near = new Float64Array(7);

  return {
    near,
    gather(pos, vel, count) {
      g.fill(0);
      for (let i = 0, j = 0; i < count; i += 1, j += 3) {
        if (open && Math.abs(pos[j + 2]) > oz) continue;
        const gx = Math.min(maxX, Math.max(0, (pos[j] + ox) / CELL));
        const gy = Math.min(maxY, Math.max(0, (pos[j + 1] + BELOW) / CELL));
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
    },
    feel(x, y, z) {
      const gx = Math.min(maxX, Math.max(0, (x + ox) / CELL));
      const gy = Math.min(maxY, Math.max(0, (y + BELOW) / CELL));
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
      near[0] = m;
      near[1] = ux;
      near[2] = uy;
      near[3] = uz;
      near[4] = dx;
      near[5] = dy;
      near[6] = dz;
    },
  };
}
