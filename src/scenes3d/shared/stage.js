import * as THREE from 'three';
import { createBirds } from './birds';
import { SHADOW, NOISE, noiseTable } from './glsl';
import { createOrbit } from './orbit';

// Runs a 3D scene. Every frame:
//   1. the scene from the sun's side, for shadows
//   2. the scene from below the water, for reflections
//   3. the scene itself, in HDR
//   4. light shafts: a walk through the mist, asking what the sun can reach
//   5. bloom, color and grain
//
// Before the first frame it gets ready in the background: the graphics card
// builds its programs while the flock flies itself into shape, a slice at a
// time, so the page never freezes. Then it calls onReady.
//
// The definition:
//   sun        direction to the sun
//   sky        GLSL with SUN, SUNLIGHT, sky(), skyLight(), haze()
//   orbit      where the camera starts and how far it may go
//   build      (tools) => { solids, still }: meshes that cast shadows, and
//              meshes that only show. Solids carry userData.caster.
//   build may also return leaves (from leaves.js) and actors: groups that move.
//              frame(time, dt, flock) moves them.
//   flock      () => the birds; birds: { count, size, color, glow }
//   mist       GLSL float mist(vec3 p)
//   uniforms   (time, flock) => extra numbers for the shaders

// How sharp this device can draw and still move smoothly. Kept between scenes,
// so the next one doesn't have to stumble its way down again.
let quality = 1;
let settled = false;

export const isSmall = () => Math.min(window.innerWidth, window.innerHeight) < 600;

const COVER = `precision highp float;
out vec2 vUv;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

export function createStage(canvas, { onLost, onReady }, def) {
  const small = isSmall();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the last pass does this itself
  renderer.autoClear = false;
  const trash = [];
  const keep = (thing) => {
    trash.push(thing);
    return thing;
  };

  const sun = new THREE.Vector3(...def.sun).normalize();
  const camera = new THREE.PerspectiveCamera(def.orbit.fov || 34, 1, 0.02, 80);
  const orbit = createOrbit(canvas, def.orbit);
  const below = new THREE.PerspectiveCamera();
  const reach = def.shade || 1.5;
  const sunCamera = new THREE.OrthographicCamera(-reach, reach, reach, -reach, 0.1, 9);
  sunCamera.position.copy(sun).multiplyScalar(4.5).add(def.orbit.target);
  sunCamera.lookAt(def.orbit.target);
  sunCamera.updateMatrixWorld();

  const target = (options) => {
    const t = keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...options }));
    t.texture.generateMipmaps = false;
    return t;
  };
  const shade = target({ depthBuffer: true, type: THREE.UnsignedByteType });
  const shadeSize = small ? 1024 : 2048;
  shade.setSize(shadeSize, shadeSize);
  shade.depthTexture = new THREE.DepthTexture(shadeSize, shadeSize, THREE.UnsignedIntType);
  const mirror = target({ depthBuffer: true });
  const main = target({ depthBuffer: true, samples: 4 });
  main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const shafts = [target(), target()];
  const blooms = Array.from({ length: small ? 5 : 6 }, () => target());

  const noise = keep(new THREE.DataTexture(noiseTable(THREE.DataUtils.toHalfFloat), 256, 256, THREE.RGFormat, THREE.HalfFloatType));
  noise.wrapS = THREE.RepeatWrapping;
  noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = THREE.LinearFilter;
  noise.magFilter = THREE.LinearFilter;
  noise.needsUpdate = true;

  const shared = {
    uNoise: { value: noise },
    uTime: { value: 0 },
    uSunMatrix: { value: new THREE.Matrix4().multiplyMatrices(sunCamera.projectionMatrix, sunCamera.matrixWorldInverse) },
    uSunMap: { value: shade.depthTexture },
    uMirror: { value: mirror.texture },
    uMirrorMatrix: { value: new THREE.Matrix4() },
    uClip: { value: 0 },
    uPixel: { value: 0.001 },
    uExtra: { value: 0 },
  };
  Object.keys(def.uniforms(0)).forEach((name) => {
    shared[name] = { value: 0 };
  });

  const glsl = `
    ${NOISE}
    ${SHADOW}
    uniform float uTime;
    uniform float uExtra;
    const vec3 SUN = vec3(${sun.toArray().map((n) => n.toFixed(6)).join(', ')});
    ${def.sky}
  `;
  // A material whose shaders already know the sky, the sun and its shadows.
  const paint = ({ vertex, fragment, uniforms = {}, ...rest }) =>
    keep(
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: { ...shared, ...uniforms },
        vertexShader: `precision highp float; precision highp sampler2D;
          uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 cameraPosition; ${glsl} ${vertex}`,
        fragmentShader: `precision highp float; precision highp sampler2D;
          uniform vec3 cameraPosition; uniform float uClip; out vec4 outColor; ${glsl} ${fragment}`,
        ...rest,
      })
    );

  const world = new THREE.Scene();
  const casters = new THREE.Scene();
  const dome = new THREE.Mesh(
    keep(new THREE.SphereGeometry(60, 32, 16)),
    paint({
      side: THREE.BackSide,
      depthWrite: false,
      vertex: `in vec3 position; out vec3 vDir;
        void main() { vDir = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`,
      fragment: 'in vec3 vDir; void main() { outColor = vec4(sky(normalize(vDir)), 1.0); }',
    })
  );
  dome.frustumCulled = false;
  dome.renderOrder = 10; // last, so it fills only what is left
  dome.material.depthFunc = THREE.LessEqualDepth;
  world.add(dome);

  const plain = keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const { solids, leaves = [], actors = [], frame: act, water } = def.build({ paint, keep, small });
  solids.forEach((mesh) => {
    world.add(mesh);
    const double = new THREE.Mesh(mesh.geometry, plain);
    double.position.copy(mesh.position);
    double.rotation.copy(mesh.rotation);
    double.scale.copy(mesh.scale);
    casters.add(double);
  });
  leaves.forEach(({ mesh, caster }) => {
    world.add(mesh);
    casters.add(caster);
  });
  // Moving things cast shadows through a double that copies them every frame.
  const doubles = [];
  actors.forEach((actor) => {
    world.add(actor);
    actor.traverse((part) => {
      if (!part.isMesh) return;
      part.frustumCulled = false;
      const double = new THREE.Mesh(part.geometry, plain);
      double.matrixAutoUpdate = false;
      double.frustumCulled = false;
      casters.add(double);
      doubles.push([double, part, actor]);
    });
  });
  if (water) world.add(water);

  const flock = def.flock(small);
  const birds = keep(createBirds({ flock, shared, sky: `${glsl.replace('uniform float uTime;', '')}`, count: flock.active, ...def.birds }));
  world.add(birds.mesh);
  casters.add(birds.caster);

  // Full-screen passes
  const screen = new THREE.Scene();
  const flat = new THREE.Camera();
  const sheet = new THREE.Mesh(keep(new THREE.BufferGeometry()), null);
  sheet.geometry.setDrawRange(0, 3);
  sheet.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  sheet.frustumCulled = false;
  screen.add(sheet);
  const passes = new THREE.Scene(); // only so they can be built ahead
  const pass = (fragment, uniforms) => {
    const material = keep(
      new THREE.RawShaderMaterial({
        glslVersion: THREE.GLSL3,
        depthTest: false,
        depthWrite: false,
        uniforms,
        vertexShader: COVER,
        fragmentShader: `precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 outColor; ${fragment}`,
      })
    );
    passes.add(new THREE.Mesh(sheet.geometry, material));
    return material;
  };
  const run = (material, to) => {
    sheet.material = material;
    renderer.setRenderTarget(to);
    renderer.render(screen, flat);
  };

  const shaftPass = pass(
    `uniform vec3 uEye;
    #define cameraPosition uEye
    ${glsl}
    uniform sampler2D uDepth;
    uniform mat4 uBack;
    uniform vec2 uReach;
    ${def.mist}
    vec3 spot(vec2 uv) {
      vec4 p = uBack * vec4(uv * 2.0 - 1.0, texture(uDepth, uv).r * 2.0 - 1.0, 1.0);
      return p.xyz / p.w;
    }
    // Corners and crevices, where less of the sky gets in: look around each
    // spot for anything nearby that stands in front of its surface.
    float tucked(vec3 p, float turn) {
      vec2 texel = 1.0 / vec2(textureSize(uDepth, 0));
      vec3 r = spot(vUv + vec2(texel.x, 0.0)) - p, l = p - spot(vUv - vec2(texel.x, 0.0));
      vec3 t = spot(vUv + vec2(0.0, texel.y)) - p, b = p - spot(vUv - vec2(0.0, texel.y));
      vec3 n = normalize(cross(dot(r, r) < dot(l, l) ? r : l, dot(t, t) < dot(b, b) ? t : b));
      float away = distance(p, uEye);
      const int LOOKS = ${small ? 7 : 11};
      float sum = 0.0;
      for (int i = 0; i < LOOKS; i++) {
        float k = (float(i) + 0.5) / float(LOOKS);
        float a = float(i) * 2.39996 + turn * 6.2832;
        vec3 v = spot(vUv + vec2(cos(a), sin(a)) * uReach * (0.15 + 0.85 * k) / away) - p;
        float d = dot(v, v);
        sum += max(dot(v, n) - 0.0015 * away, 0.0) / (d + 0.00012) * smoothstep(0.0049, 0.0016, d);
      }
      return mix(max(0.25, 1.0 - sum / float(LOOKS) * 0.055), 1.0, smoothstep(2.5, 6.0, away));
    }
    void main() {
      vec3 end = spot(vUv);
      vec3 ray = end - uEye;
      float start = min(uExtra, length(ray));
      float far = min(length(ray) - start, 5.5);
      vec3 dir = normalize(ray);
      const int STEPS = ${small ? 20 : 34};
      float slice = far / float(STEPS);
      float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      float mu = dot(dir, SUN);
      // Mist throws light forward, so it glows most toward the sun.
      float phase = 0.022 + 0.085 * pow(max(mu, 0.0), 3.0) + 0.26 * pow(max(mu, 0.0), 24.0);
      float sum = 0.0, thick = 0.0;
      for (int i = 0; i < STEPS; i++) {
        vec3 p = uEye + dir * (start + slice * (float(i) + jitter));
        float d = mist(p) * slice;
        thick += d;
        sum += d * sunAt(p, 0.003) * exp(-thick * 0.8);
      }
      if (!(sum >= 0.0 && sum < 1e4)) sum = 0.0;
      outColor = vec4(SUNLIGHT * sum * phase, tucked(end, jitter));
    }`,
    { ...shared, uDepth: { value: main.depthTexture }, uBack: { value: new THREE.Matrix4() }, uEye: { value: camera.position }, uReach: { value: new THREE.Vector2() } }
  );
  const blurPass = pass(
    `uniform sampler2D uFrom; uniform vec2 uStep;
    void main() {
      vec4 c = vec4(0.0); float w = 0.0;
      for (int i = -4; i <= 4; i++) {
        vec4 s = texture(uFrom, vUv + uStep * float(i));
        vec2 k = exp(-float(i * i) * vec2(0.13, 0.3)); // the crevices stay crisper than the light
        c += s * k.xxxy; w += k.x;
      }
      outColor = vec4(c.rgb / w, c.a / 3.2346);
    }`,
    { uFrom: { value: null }, uStep: { value: new THREE.Vector2() } }
  );
  const downPass = pass(
    `uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uFirst;
    vec3 tap(vec2 o) {
      vec3 c = texture(uFrom, vUv + o * uTexel).rgb;
      // One bad pixel let in here would spread until the whole picture went black.
      if (!(c.r + c.g + c.b >= 0.0 && c.r + c.g + c.b < 1e5)) return vec3(0.0);
      c = min(c, vec3(24.0));
      return uFirst > 0.5 ? c / (1.0 + max(c.r, max(c.g, c.b)) * 0.25) : c;
    }
    void main() {
      vec3 c = tap(vec2(0.0)) * 4.0 + tap(vec2(-1.0)) + tap(vec2(1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0));
      outColor = vec4(c / 8.0, 1.0);
    }`,
    { uFrom: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } }
  );
  const upPass = pass(
    `uniform sampler2D uFrom; uniform vec2 uTexel;
    void main() {
      vec3 c = vec3(0.0);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
        c += texture(uFrom, vUv + vec2(x, y) * uTexel).rgb * float((2 - abs(x)) * (2 - abs(y)));
      outColor = vec4(c / 16.0 * 0.82, 1.0);
    }`,
    { uFrom: { value: null }, uTexel: { value: new THREE.Vector2() } }
  );
  upPass.blending = THREE.AdditiveBlending;
  upPass.transparent = true;
  const lastPass = pass(
    `uniform sampler2D uMain, uShafts, uBloom, uDepth; uniform float uTime, uAspect;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    // The filmic curve, with shadows leaning violet and lights leaning gold
    vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec3 c = texture(uMain, vUv).rgb;
      // A stray bad pixel borrows its neighbor's color.
      if (!(c.r + c.g + c.b >= 0.0 && c.r + c.g + c.b < 1e4)) c = texelFetch(uMain, ivec2(gl_FragCoord.xy) + ivec2(2, 0), 0).rgb;
      vec4 air = texture(uShafts, vUv);
      // Crevices dim what the sky lights, not what glows or sits in the sun.
      float dim = texture(uDepth, vUv).r > 0.999995 ? 1.0 : air.a;
      c *= mix(dim, 1.0, smoothstep(${((def.exposure ? 0.5 / def.exposure : 0.6)).toFixed(3)}, ${((def.exposure ? 2 / def.exposure : 2.4)).toFixed(3)}, max(c.r, max(c.g, c.b))));
      c += air.rgb;
      c += max(texture(uBloom, vUv).rgb * 0.045 - 0.012, 0.0);
      vec2 off = (vUv - 0.5) * vec2(min(uAspect, 1.4), 1.0);
      c *= 1.0 - dot(off, off) * 0.62;
      ${def.grade || ''}
      c = film(c * ${(def.exposure || 0.8).toFixed(3)});
      c = pow(c, vec3(1.0 / 2.2));
      c += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) / 90.0;
      outColor = vec4(c, 1.0);
    }`,
    { uMain: { value: main.texture }, uShafts: { value: shafts[0].texture }, uBloom: { value: blooms[0].texture }, uDepth: { value: main.depthTexture }, uTime: shared.uTime, uAspect: { value: 1 } }
  );

  // Resizing wipes the canvas, so it waits until just before the next frame is
  // drawn. Done any later, the screen would flash black.
  let stale = false;
  const resize = () => {
    stale = false;
    const box = canvas.getBoundingClientRect();
    const wide = Math.max(2, box.width);
    const tall = Math.max(2, box.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ratio = dpr * Math.sqrt(Math.min(1, (small ? 1.5e6 : 3.2e6) / (wide * tall * dpr * dpr))) * quality;
    const w = Math.round(wide * ratio);
    const h = Math.round(tall * ratio);
    renderer.setSize(w, h, false);
    main.setSize(w, h);
    mirror.setSize(w >> 1, h >> 1);
    shafts.forEach((t) => t.setSize(w >> 1, h >> 1));
    blooms.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    camera.aspect = wide / tall;
    camera.updateProjectionMatrix();
    lastPass.uniforms.uAspect.value = camera.aspect;
    // How much of the picture a small step spans, at a distance of one
    shaftPass.uniforms.uReach.value.set(1 / camera.aspect, 1).multiplyScalar(0.055 / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    shared.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / h;
  };
  resize();

  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const look = new THREE.Vector3();
  const draw = () => {
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(casters, sunCamera);

    if (water) {
      // The same view from under the surface. Each point of water then looks
      // up what that camera saw through it.
      below.projectionMatrix.copy(camera.projectionMatrix);
      below.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      below.position.copy(camera.position);
      below.position.y *= -1;
      camera.getWorldDirection(look);
      look.y *= -1;
      below.lookAt(look.add(below.position));
      below.updateMatrixWorld();
      shared.uMirrorMatrix.value.copy(bias).multiply(below.projectionMatrix).multiply(below.matrixWorldInverse);
      water.visible = false;
      shared.uClip.value = 1;
      renderer.setRenderTarget(mirror);
      renderer.clear();
      birds.simple(true);
      renderer.render(world, below);
      birds.simple(false);
      water.visible = true;
      shared.uClip.value = 0;
    }

    renderer.setRenderTarget(main);
    renderer.clear();
    renderer.render(world, camera);

    shaftPass.uniforms.uBack.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    run(shaftPass, shafts[0]);
    [[1, 0], [0, 1]].forEach(([x, y], i) => {
      blurPass.uniforms.uFrom.value = shafts[i].texture;
      blurPass.uniforms.uStep.value.set(x / shafts[0].width, y / shafts[0].height);
      run(blurPass, shafts[1 - i]);
    });

    blooms.forEach((to, i) => {
      const from = i ? blooms[i - 1] : main;
      downPass.uniforms.uFrom.value = from.texture;
      downPass.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
      downPass.uniforms.uFirst.value = i ? 0 : 1;
      run(downPass, to);
    });
    for (let i = blooms.length - 1; i > 0; i -= 1) {
      upPass.uniforms.uFrom.value = blooms[i].texture;
      upPass.uniforms.uTexel.value.set(1 / blooms[i].width, 1 / blooms[i].height);
      run(upPass, blooms[i - 1]);
    }
    run(lastPass, null);
  };

  let time = 0;
  let ahead = 0;
  let frame = 0;
  let last = 0;
  let effort = 4;
  let onFrame = null;
  const caster = new THREE.Raycaster();
  const point = new THREE.Vector2();
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const gap = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    if (stale) resize();
    const dt = Math.min(gap, 0.1);
    time += dt;
    shared.uTime.value = time;
    orbit.update(camera, dt);
    shared.uExtra.value = orbit.extra * 0.85;

    // The cursor is a falcon: a line through the scene the birds avoid.
    const { hover } = orbit;
    const { falcon } = flock;
    const scary = hover.live && hover.still < 1.5 ? 1 : 0;
    if (scary) {
      caster.setFromCamera(point.set(hover.x, hover.y), camera);
      const { origin, direction } = caster.ray;
      falcon.ray = [origin.x, origin.y, -origin.z, direction.x, direction.y, -direction.z];
    }
    falcon.force += (scary - falcon.force) * (1 - Math.exp(-3.5 * dt));

    ahead += dt;
    if (ahead > 1 / 62) {
      const before = performance.now();
      flock.step(ahead);
      birds.moved();
      ahead = 0;
      effort += (performance.now() - before - effort) * 0.04;
      if (effort > 8 && flock.active > flock.trait.length * 0.35) flock.setActive(flock.active * 0.995);
    }
    birds.ahead(ahead);
    Object.entries(def.uniforms(time, flock)).forEach(([name, value]) => {
      shared[name].value = value;
    });
    if (act) {
      act(time, dt, flock);
      world.updateMatrixWorld();
      doubles.forEach(([double, part, actor]) => {
        double.visible = part.visible && actor.visible && part.parent.visible;
        double.matrix.copy(part.matrixWorld);
        double.matrixWorldNeedsUpdate = true;
      });
    }
    draw();
    if (onFrame) onFrame({ time, mood: flock.mood, half: 1 });

    pace(gap);
  };

  // Every so often, see whether the picture keeps up with the screen. If not,
  // draw it a little less sharp. If that didn't help, the drawing was not what
  // held things up (some phones cap the frame rate to save power), so go back.
  const watch = { rest: 1.5, gaps: [], before: 0, from: 1 };
  const pace = (gap) => {
    if (settled || gap > 0.25) return;
    // The first moments of a scene are always bumpy, and so is a new size.
    watch.rest -= gap;
    if (watch.rest > 0) return;
    watch.gaps.push(gap);
    if (watch.gaps.length < 40) return;
    const each = watch.gaps.sort((a, b) => a - b)[24];
    watch.gaps = [];
    watch.rest = 0.25;
    if (watch.before && each > watch.before * 0.94) {
      quality = watch.from;
      settled = true;
      stale = true;
    } else if (each > 1 / 50 && quality > 0.45) {
      watch.before = each;
      watch.from = quality;
      quality *= each > 1 / 32 ? 0.72 : 0.84;
      stale = true;
    } else watch.before = 0;
  };

  // Getting ready
  let ready = false;
  let alive = true;
  let built = false;
  let begun = 0;
  let steps = def.warmUp * 30;
  const building = Promise.all([renderer.compileAsync(world, camera), renderer.compileAsync(casters, sunCamera), renderer.compileAsync(passes, flat)])
    .catch(() => {})
    .then(() => {
      built = true;
    });
  const prepare = (now) => {
    frame = requestAnimationFrame(prepare);
    begun = begun || now;
    const until = performance.now() + 22;
    while (steps > 0 && performance.now() < until) {
      flock.step(1 / 30);
      steps -= 1;
    }
    // A slow device goes on with a flock that is still gathering.
    if (!built || (steps > 0 && now - begun < 3000)) return;
    cancelAnimationFrame(frame);
    ready = true;
    birds.moved();
    tick(now);
    if (alive && onReady) onReady();
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };
  const lost = (e) => {
    e.preventDefault();
    stop();
    if (onLost) onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  return {
    start() {
      if (!frame) frame = requestAnimationFrame(ready ? tick : prepare);
    },
    stop,
    resize() {
      stale = true;
    },
    onFrame(fn) {
      onFrame = fn;
    },
    point() {}, // the orbit listens for itself
    dispose() {
      alive = false;
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      orbit.dispose();
      // Programs still being built can't be thrown away yet.
      building.then(() => {
        shade.depthTexture.dispose();
        main.depthTexture.dispose();
        trash.forEach((thing) => thing.dispose());
        renderer.dispose();
      });
    },
  };
}
