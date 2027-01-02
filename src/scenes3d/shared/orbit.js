// The camera: drag to spin, pinch or scroll to zoom. Left alone, it drifts.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// `climb` lifts the point you look at as you rise, for scenes with something up high.
// `above(x, z)` is the lowest the camera may go there, to keep it out of hills and houses.
export function createOrbit(canvas, { target: base, climb = 0, above, turn, rise, distance, limits, drift = 0.1, floor = 0.13, narrow = 0.62 }) {
  const target = base.clone();
  const goal = { turn, rise, zoom: 1 };
  const now = { ...goal };
  const pointers = new Map();
  let spin = 0; // carries on a little after a flick
  let idle = 10;
  let time = 0;
  let pinch = 0;
  const hover = { x: 0, y: 0, live: false, still: 0 };

  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const place = (e) => {
    const r = canvas.getBoundingClientRect();
    hover.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    hover.y = 1 - ((e.clientY - r.top) / r.height) * 2;
    hover.live = e.pointerType === 'mouse' && pointers.size === 0;
    hover.still = 0;
  };
  const down = (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) pinch = spread();
    spin = 0;
    hover.live = false;
    canvas.style.cursor = 'grabbing';
  };
  const move = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) {
      place(e);
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    idle = 0;
    if (pointers.size === 2) {
      const next = spread();
      goal.zoom = clamp((goal.zoom * pinch) / Math.max(1, next), limits.zoom[0], limits.zoom[1]);
      pinch = next;
      return;
    }
    const size = Math.min(900, canvas.clientWidth);
    goal.turn -= (dx / size) * 3.4;
    goal.rise = clamp(goal.rise + (dy / size) * 2, limits.rise[0], limits.rise[1]);
    spin = (-dx / size) * 3.4;
  };
  const up = (e) => {
    pointers.delete(e.pointerId);
    canvas.style.cursor = 'grab';
  };
  const wheel = (e) => {
    e.preventDefault();
    idle = 0;
    goal.zoom = clamp(goal.zoom * Math.exp(clamp(e.deltaY, -80, 80) * 0.0014), limits.zoom[0], limits.zoom[1]);
  };
  const leave = () => {
    hover.live = false;
  };
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave, wheel };
  Object.entries(listeners).forEach(([name, fn]) => canvas.addEventListener(name, fn, { passive: false }));
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'none';

  return {
    hover,
    extra: 0,
    update(camera, dt) {
      time += dt;
      idle += dt;
      hover.still += dt;
      if (!pointers.size) {
        goal.turn += spin * dt * 22;
        spin *= Math.exp(-3.2 * dt);
      }
      const ease = 1 - Math.exp(-7 * dt);
      now.turn += (goal.turn - now.turn) * ease;
      now.rise += (goal.rise - now.rise) * ease;
      now.zoom += (goal.zoom - now.zoom) * ease;
      // A slow sway, as if filmed from a boat, that rests while you steer.
      const calm = clamp((idle - 0.5) / 4, 0, 1);
      if (limits.turn) {
        goal.turn = clamp(goal.turn, turn - limits.turn, turn + limits.turn);
        now.turn = clamp(now.turn, turn - limits.turn - 0.05, turn + limits.turn + 0.05);
      }
      const a = now.turn + Math.sin(time * 0.09) * drift * calm;
      const e = now.rise + Math.sin(time * 0.13 + 1) * 0.014 * calm;
      target.y = base.y + Math.max(0, e - rise) * climb;
      // Narrow screens step back, so the whole scene still fits across.
      // They also stand a little higher, to see over the water.
      const low = Math.min(0.32, floor / Math.min(1, camera.aspect) ** 0.9);
      const back = distance * now.zoom * Math.max(1, (1.45 / camera.aspect) ** narrow);
      const x = target.x + Math.sin(a) * Math.cos(e) * back;
      const z = target.z + Math.cos(a) * Math.cos(e) * back;
      camera.position.set(x, Math.max(low, above ? above(x, z) : 0, target.y + Math.sin(e) * back), z);
      // How much further back than on a wide screen. Air that near is left clear.
      this.extra = Math.max(0, back - distance);
      camera.lookAt(target);
      camera.updateMatrixWorld();
    },
    dispose() {
      Object.entries(listeners).forEach(([name, fn]) => canvas.removeEventListener(name, fn));
    },
  };
}
