// Runs any scene: a backdrop drawn by one shader over a few painted layers,
// with a flock on top. Handles sizing, the cursor, the frame loop, and easing
// off on slow machines. Each scene passes in a definition; see haystack/scene.js
// for the simplest one.

const MAX_PIXELS = 3.7e6;

// A triangle that covers the picture, with no vertex data.
const COVER = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const TINT = `#version 300 es
precision mediump float;
in vec4 vColor;
out vec4 outColor;
void main() { outColor = vColor; }`;

export const isSmall = () => Math.min(window.innerWidth, window.innerHeight) < 600;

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
    throw new Error(`Scene: ${reason}`);
  }
  const at = {};
  const total = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < total; i += 1) {
    const { name } = gl.getActiveUniform(program, i);
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
};

// Draws into the canvas until dispose(). Throws if WebGL 2 is missing, and the
// page then shows a still picture instead.
//
// The definition:
//   horizon    where height 0 sits, as a fraction of the picture's height
//   fit        narrower pictures than this shape shrink the scene to fit
//   fragment   the backdrop shader
//   layers     painted canvases: { name, canvas, box(view) }, where the box is
//              [left, bottom, width, height] in scene units. The shaders read
//              them as u<name>Map and u<name>Box. A layer with
//              repaint(flock, time) is drawn afresh whenever the flock moves,
//              unless it returns false. For small changes to a big layer,
//              patch(time) returns { x, y, canvas } to paste in, or null.
//   flock      (count, room) => the birds
//   birds      { count, vertex, corners, size, mirrored }
//   warmUp     seconds to fly before the first frame
//   uniforms   (time, flock) => extra numbers for both shaders
export function createStage(canvas, { onLost, onReady }, def) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL 2 is not available');

  const { count } = def.birds;
  const view = { scale: 1, half: 0.9, width: 1, height: 1 };
  const measure = () => {
    const box = canvas.getBoundingClientRect();
    view.width = Math.max(1, box.width);
    view.height = Math.max(1, box.height);
    const aspect = view.width / view.height;
    // On tall screens the scene shrinks to fit across, which leaves the flock
    // a much taller sky.
    view.scale = Math.min(1, aspect / def.fit);
    view.half = aspect / 2 / view.scale;
  };
  measure();
  const room = () => ({ halfWidth: view.half, top: (1 - def.horizon) / view.scale });
  const flock = def.flock(count, room());
  for (let i = 0; i < def.warmUp * 30; i += 1) flock.step(1 / 30);

  const backdrop = compile(gl, COVER, def.fragment);
  const birds = compile(gl, def.birds.vertex, TINT);

  const textures = def.layers.map((layer) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer.canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });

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
  attribute(0, 2, new Float32Array(def.birds.corners), gl.STATIC_DRAW, 0);
  const posBuffer = attribute(1, 3, flock.pos, gl.DYNAMIC_DRAW, 1);
  const velBuffer = attribute(2, 3, flock.vel, gl.DYNAMIC_DRAW, 1);
  attribute(3, 1, flock.trait, gl.STATIC_DRAW, 1);
  gl.bindVertexArray(null);
  const cornerCount = def.birds.corners.length / 2;

  let quality = 1;
  // Resizing wipes the canvas, so it waits until just before the next frame is
  // drawn. Done any later, the screen would flash black.
  let stale = false;
  const resize = () => {
    stale = false;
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
    def.layers.forEach((layer, i) => {
      const [left, bottom, width, height] = layer.box(view, flock);
      gl.uniform4f(at[`u${layer.name}Box`] || null, left, bottom, 1 / width, 1 / height);
      gl.uniform1i(at[`u${layer.name}Map`] || null, i);
    });
  };

  const extras = ({ at }) =>
    Object.entries(def.uniforms(time, flock)).forEach(([name, value]) => gl.uniform1f(at[name] || null, value));

  let ahead = 0; // seconds since the flock last moved
  const upload = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flock.pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, velBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, flock.vel);
  };

  const repaint = () => {
    def.layers.forEach((layer, i) => {
      const patch = layer.patch && layer.patch(time);
      if (patch) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        const up = layer.canvas.height - patch.y - patch.canvas.height;
        gl.texSubImage2D(gl.TEXTURE_2D, 0, patch.x, up, gl.RGBA, gl.UNSIGNED_BYTE, patch.canvas);
      }
      if (!layer.repaint || layer.repaint(flock, time) === false) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer.canvas);
    });
  };

  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    });
    gl.disable(gl.BLEND);
    gl.useProgram(backdrop.program);
    shared(backdrop);
    extras(backdrop);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(birds.program);
    shared(birds);
    extras(birds);
    // Never let a bird shrink below a couple of pixels across.
    const unit = canvas.height * view.scale;
    const fuller = Math.sqrt(count / flock.active); // fewer birds, drawn bigger
    gl.uniform1f(birds.at.uSize, Math.max(def.birds.size, 1.3 / unit) * Math.min(1.5, fuller));
    gl.uniform1f(birds.at.uAhead || null, ahead);
    gl.bindVertexArray(wings);
    if (def.birds.mirrored) {
      gl.uniform1f(birds.at.uMirror, 1);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, cornerCount, flock.active);
      gl.uniform1f(birds.at.uMirror, 0);
    }
    gl.drawArraysInstanced(gl.TRIANGLES, 0, cornerCount, flock.active);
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
    if (stale) resize();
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
      repaint();
      ahead = 0;
      effort += (performance.now() - before - effort) * 0.04;
      // Send a few birds home at a time until the rest fit in the frame.
      if (effort > 7 && flock.active > count * 0.25) flock.setActive(flock.active * 0.995);
    }
    draw();
    if (onFrame) onFrame({ time, mood: flock.mood, half: view.half });

    // If frames still run long, the drawing is the slow part: draw softer.
    slow = Math.max(0, slow + (gap > 1 / 38 && gap < 0.25 ? 1 : -0.6));
    if (slow > 45) {
      slow = 0;
      if (quality > 0.5) {
        quality *= 0.8;
        stale = true;
      }
    }
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };
  const start = () => {
    if (onReady) onReady();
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
    resize() {
      stale = true;
    },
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
      falcon.y = (1 - y - def.horizon) / view.scale;
      falcon.live = true;
      falcon.moved = time;
    },
    dispose() {
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      buffers.forEach((b) => gl.deleteBuffer(b));
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteVertexArray(wings);
      gl.deleteVertexArray(empty);
      gl.deleteProgram(backdrop.program);
      gl.deleteProgram(birds.program);
    },
  };
}
