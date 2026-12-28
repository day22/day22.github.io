import { createFlock } from './flock';
import { paintRocks, ROCKS } from './rocks';
import { birdFragment, birdVertex, HORIZON, sceneFragment, sceneVertex } from './shaders';

const MAX_PIXELS = 3.7e6;
const SWELL = 10.5; // seconds between waves reaching the sand

// How far the current wave has run up the beach: quick up, slow back. The
// sound uses the same curve, so you hear the wave you see.
export const swashAt = (time) => {
  const k = (time / SWELL) % 1;
  const big = 0.72 + 0.28 * Math.sin(Math.floor(time / SWELL) * 2.4);
  const run = k < 0.34 ? Math.sin((k / 0.34) * Math.PI * 0.5) : Math.cos(((k - 0.34) / 0.66) * Math.PI) * 0.5 + 0.5;
  return run * big;
};

const compile = (gl, vertex, fragment) => {
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const reason = gl.getProgramInfoLog(program) ||
      gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join('\n');
    throw new Error(`Haystack scene: ${reason}`);
  }
  const names = {};
  const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < total; i += 1) {
    const { name } = gl.getActiveUniform(program, i);
    names[name] = gl.getUniformLocation(program, name);
  }
  return { program, at: names };
};

// Draws into the canvas until dispose(). Throws if WebGL 2 is missing, and the
// page then shows a still picture instead.
export function createScene(canvas, { onLost } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL 2 is not available');

  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const count = small ? 11000 : 30000;
  const view = { scale: 1, half: 0.9, width: 1, height: 1 };
  const measure = () => {
    const box = canvas.getBoundingClientRect();
    view.width = Math.max(1, box.width);
    view.height = Math.max(1, box.height);
    const aspect = view.width / view.height;
    // On tall screens the scene shrinks to fit the rock across, which leaves
    // the flock a much taller sky.
    view.scale = Math.min(1, aspect / 1.56);
    view.half = aspect / 2 / view.scale;
  };
  measure();
  const room = () => ({ halfWidth: view.half, top: (1 - HORIZON) / view.scale });
  const flock = createFlock(count, room());
  // Start mid-flight, not as three round blobs.
  for (let i = 0; i < 150; i += 1) flock.step(1 / 30);

  const backdrop = compile(gl, sceneVertex, sceneFragment);
  const birds = compile(gl, birdVertex, birdFragment);

  const rockMap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, rockMap);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintRocks(small ? 1024 : 2400));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const empty = gl.createVertexArray();
  const wings = gl.createVertexArray();
  gl.bindVertexArray(wings);
  const buffers = [];
  const attribute = (slot, size, data, usage, divisor) => {
    const buffer = gl.createBuffer();
    buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(slot, divisor);
    return buffer;
  };
  const corners = new Float32Array([0, 0.62, -1, -0.28, 0, -0.12, 0, 0.62, 0, -0.12, 1, -0.28, -0.16, 0, 0.16, 0, 0, -0.75]);
  attribute(0, 2, corners, gl.STATIC_DRAW, 0);
  const posBuffer = attribute(1, 3, flock.pos, gl.DYNAMIC_DRAW, 1);
  const velBuffer = attribute(2, 3, flock.vel, gl.DYNAMIC_DRAW, 1);
  attribute(3, 1, flock.trait, gl.STATIC_DRAW, 1);
  gl.bindVertexArray(null);

  let quality = 1;
  const resize = () => {
    measure();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const wanted = view.width * view.height * dpr * dpr;
    const ratio = dpr * Math.sqrt(Math.min(1, MAX_PIXELS / wanted)) * quality;
    canvas.width = Math.round(view.width * ratio);
    canvas.height = Math.round(view.height * ratio);
    flock.resize(room());
  };
  resize();

  let time = 0;
  const pan = { x: 0, y: 0, toX: 0, toY: 0 };
  const falcon = { x: 0, y: 0, live: false, moved: 0 };

  const shared = ({ at }) => {
    gl.uniform2f(at.uRes, canvas.width, canvas.height);
    gl.uniform1f(at.uScale, view.scale);
    gl.uniform1f(at.uHalf, view.half);
    gl.uniform1f(at.uTime, time);
    gl.uniform2f(at.uPan, pan.x, pan.y);
    gl.uniform4f(at.uRocks, ROCKS.left, ROCKS.bottom, 1 / (ROCKS.right - ROCKS.left), 1 / ROCKS.height);
    gl.uniform1i(at.uRockMap, 0);
  };

  let ahead = 0; // seconds since the flock last moved
  const upload = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flock.pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, velBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flock.vel);
  };

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, rockMap);
    gl.disable(gl.BLEND);
    gl.useProgram(backdrop.program);
    shared(backdrop);
    gl.uniform1f(backdrop.at.uSwash, swashAt(time));
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(birds.program);
    shared(birds);
    // Never let a bird shrink below about two pixels across.
    const unit = canvas.height * view.scale;
    const fuller = Math.sqrt(count / flock.active); // fewer birds, drawn bigger
    gl.uniform1f(birds.at.uSize, Math.max(0.0034, 1.3 / unit) * Math.min(1.5, fuller));
    gl.uniform1f(birds.at.uAhead, ahead);
    gl.bindVertexArray(wings);
    gl.uniform1f(birds.at.uMirror, 1);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 9, flock.active);
    gl.uniform1f(birds.at.uMirror, 0);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 9, flock.active);
  };

  let frame = 0;
  let last = 0;
  let slow = 0;
  let effort = 4; // milliseconds a flock step takes, smoothed
  let onFrame = null;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const gap = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(gap, 0.1);
    time += dt;
    const pull = 1 - Math.exp(-3.5 * dt);
    pan.x += (pan.toX - pan.x) * pull;
    pan.y += (pan.toY - pan.y) * pull;
    flock.falcon.x = falcon.x;
    flock.falcon.y = falcon.y;
    // A cursor left lying still stops being scary.
    const scary = falcon.live && time - falcon.moved < 1.5 ? 1 : 0;
    flock.falcon.force += (scary - flock.falcon.force) * pull;
    // The flock thinks at most 60 times a second. On faster screens the
    // shader carries each bird along its heading in between.
    ahead += dt;
    if (ahead > 1 / 62) {
      const before = performance.now();
      flock.step(ahead);
      upload();
      ahead = 0;
      effort += (performance.now() - before - effort) * 0.04;
      // Send a few birds home at a time until the rest fit in the frame.
      if (effort > 7 && flock.active > count * 0.25) flock.setActive(flock.active * 0.995);
    }
    draw();
    if (onFrame) onFrame({ time, swash: swashAt(time), mood: flock.mood, half: view.half });

    // If frames still run long, the drawing is the slow part: draw softer.
    slow = Math.max(0, slow + (gap > 1 / 38 && gap < 0.25 ? 1 : -0.6));
    if (slow > 45) {
      slow = 0;
      if (quality > 0.5) {
        quality *= 0.8;
        resize();
      }
    }
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };
  const start = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const lost = (e) => {
    e.preventDefault();
    stop();
    if (onLost) onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  return {
    start,
    stop,
    resize,
    onFrame(fn) {
      onFrame = fn;
    },
    // Pointer position as fractions of the picture, or null when it leaves.
    point(x, y) {
      if (x === null) {
        falcon.live = false;
        return;
      }
      pan.toX = -(x * 2 - 1);
      pan.toY = y * 2 - 1;
      falcon.x = (x * 2 - 1) * view.half;
      falcon.y = (1 - y - HORIZON) / view.scale;
      falcon.live = true;
      falcon.moved = time;
    },
    dispose() {
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(wings);
      gl.deleteVertexArray(empty);
      gl.deleteTexture(rockMap);
      gl.deleteProgram(backdrop.program);
      gl.deleteProgram(birds.program);
    },
  };
}
