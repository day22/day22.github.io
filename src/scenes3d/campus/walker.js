import * as THREE from 'three';
import { TALL, TRAIL_Y } from '../../scenes/arboretum/walker';
import { createModel, rgb } from '../shared/model';

// The walker as a small jointed puppet in a rain jacket and a rubber Dick Cheney
// mask. The illustrated scene's walker still decides what they do; this gives
// each of those poses a body. One unit is their height, and they face +x.

const [RUBBER, CLOTH, GLASS] = [4, 5, 6];
const mix = (a, b, k) => a + (b - a) * k;

function maskModel() {
  const m = createModel();
  const skin = { color: rgb('#eeb497'), kind: RUBBER };
  const blush = { color: rgb('#e39c80'), kind: RUBBER };
  const white = { color: rgb('#f4f2ec'), kind: CLOTH };
  // One big egg of a head, with a broad jaw and a bald dome
  const egg = new THREE.SphereGeometry(1, 40, 30);
  m.add(egg, new THREE.Matrix4(), {
    ...skin,
    shape: (v) => {
      const jaw = Math.max(0, -v.y);
      const front = Math.max(0, v.x);
      v.x = v.x * (0.142 + jaw * 0.012) + front * jaw * 0.022;
      v.z *= 0.124 + jaw * 0.026 - Math.max(0, v.y) * 0.012;
      v.y = v.y * 0.186 + 0.028;
    },
  });
  // Jowls, chin, brow and nose
  [-1, 1].forEach((k) => {
    m.ball(0.066, -0.088, 0.071 * k, 0.062, 0.058, 0.05, skin);
    m.ball(0.112, 0.082, 0.044 * k, 0.03, 0.012, 0.038, { ...blush, turn: 0.12 });
    m.ball(0.104, -0.016, 0.066 * k, 0.034, 0.032, 0.032, blush);
    // Ears
    m.ball(-0.012, 0.01, 0.128 * k, 0.027, 0.043, 0.014, blush);
    m.ball(-0.008, 0.01, 0.139 * k, 0.014, 0.026, 0.006, { color: rgb('#c07f66'), kind: RUBBER });
    // White hair around the back and sides
    m.ball(-0.05, 0.075, 0.092 * k, 0.066, 0.062, 0.044, white);
    m.ball(-0.058, 0.0, 0.098 * k, 0.045, 0.062, 0.034, white);
    m.ball(-0.016, 0.066, 0.115 * k, 0.034, 0.03, 0.017, white);
    m.ball(-0.028, 0.115, 0.082 * k, 0.05, 0.024, 0.03, white);
    // Eyes, wide behind rimless glasses
    m.ball(0.12, 0.049, 0.043 * k, 0.021, 0.022, 0.027, { color: rgb('#fffdf6'), kind: RUBBER });
    m.ball(0.1385, 0.048, 0.04 * k, 0.0055, 0.0115, 0.0115, { color: rgb('#23405f'), kind: GLASS });
    const ring = new THREE.TorusGeometry(0.037, 0.0028, 6, 30);
    m.add(ring, new THREE.Matrix4().makeRotationY(Math.PI / 2 - k * 0.14).setPosition(0.151, 0.046, 0.045 * k), { color: rgb('#8b919c'), kind: GLASS });
    m.tube([0.148, 0.054, 0.081 * k], [-0.005, 0.045, 0.133 * k], 0.0024, 0.0024, { color: rgb('#8b919c'), kind: GLASS }, 5);
    // Eyebrows, drawn down
    m.tube([0.139, 0.093, 0.018 * k], [0.122, 0.104, 0.076 * k], 0.0072, 0.005, white, 7);
  });
  m.ball(-0.1, 0.03, 0, 0.055, 0.1, 0.098, white);
  m.ball(-0.098, -0.05, 0, 0.042, 0.05, 0.085, white);
  m.tube([0.158, 0.05, -0.01], [0.158, 0.05, 0.01], 0.0026, 0.0026, { color: rgb('#8b919c'), kind: GLASS }, 5);
  m.tube([0.128, 0.05, 0], [0.163, -0.008, 0], 0.013, 0.02, skin, 10);
  m.ball(0.161, -0.01, 0, 0.022, 0.018, 0.026, blush);
  m.ball(0.11, -0.128, 0, 0.044, 0.03, 0.054, skin);
  // The famous mouth, up at one corner only
  const lip = { color: rgb('#8d3f38'), kind: RUBBER };
  const curve = [[-0.05, -0.083], [-0.028, -0.082], [-0.004, -0.079], [0.022, -0.071], [0.043, -0.056]];
  const mouth = ([z, y]) => [0.1535 - z * z * 7.5, y, z];
  for (let i = 0; i < curve.length - 1; i += 1) m.tube(mouth(curve[i]), mouth(curve[i + 1]), 0.0062, 0.0062, lip, 6);
  // The cut edge of the rubber, at the neck
  m.add(new THREE.TorusGeometry(0.088, 0.009, 6, 28), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-0.006, -0.139, 0), blush);
  return m;
}

export function buildWalker(material, keep) {
  const actor = new THREE.Group();
  const body = new THREE.Group();
  actor.add(body);
  actor.scale.setScalar(TALL);

  const part = (parent, make) => {
    const m = createModel();
    make(m);
    const mesh = new THREE.Mesh(keep(m.build()), material);
    parent.add(mesh);
    return mesh;
  };
  // Limb pieces are one unit long, and stretched to fit between two joints.
  const rod = (hex, a, b) => {
    const mesh = part(body, (m) => {
      const look = { color: rgb(hex), kind: CLOTH };
      m.tube([0, 0, 0], [0, 1, 0], a, b, look, 12);
      m.ball(0, 0, 0, a, a * 0.24, a, look, 12);
      m.ball(0, 1, 0, b, b * 0.24, b, look, 12);
    });
    return mesh;
  };
  const UP = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  const span = (mesh, a, b) => {
    way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = way.length() || 1e-4;
    mesh.position.set(...a);
    mesh.quaternion.setFromUnitVectors(UP, way.divideScalar(long));
    mesh.scale.set(1, long, 1);
  };
  // Bends a two-part limb so its end reaches as near the target as it can.
  const bend = (upper, lower, from, to, piece, knee) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const d = Math.min(Math.hypot(dx, dy) || 1e-3, piece * 1.98);
    const a = Math.atan2(dy, dx);
    const k = Math.acos(d / 2 / piece) * knee;
    const joint = [from[0] + Math.cos(a + k) * piece, from[1] + Math.sin(a + k) * piece, from[2] + dz * 0.6];
    const end = [from[0] + Math.cos(a) * d, from[1] + Math.sin(a) * d, from[2] + dz];
    span(upper, from, joint);
    span(lower, joint, end);
    return end;
  };

  const legs = [1, -1].map((side) => ({
    side,
    turn: side > 0 ? 0 : Math.PI,
    upper: rod('#3d4f80', 0.054, 0.045),
    lower: rod('#3d4f80', 0.045, 0.036),
    boot: part(body, (m) => {
      const leather = { color: rgb('#6a3f2c'), kind: CLOTH };
      m.ball(0.03, 0.0, 0, 0.078, 0.036, 0.038, leather, 14);
      m.ball(-0.01, 0.03, 0, 0.042, 0.045, 0.036, leather, 12);
      m.box(0.028, -0.036, 0, 0.13, 0.014, 0.062, { color: rgb('#2c201b') });
    }),
  }));
  const arms = [1, -1].map((side) => ({
    side,
    turn: side > 0 ? Math.PI : 0,
    upper: rod('#f0ab2c', 0.045, 0.038),
    lower: rod('#f0ab2c', 0.038, 0.034),
    hand: part(body, (m) => {
      const skin = { color: rgb('#dfa37c'), kind: CLOTH };
      m.ball(0, 0, 0, 0.034, 0.036, 0.028, skin, 12);
      m.ball(0.022, 0.018, 0.012 * side, 0.012, 0.022, 0.011, skin, 8);
    }),
  }));
  const board = part(body, (m) => {
    m.box(0, -0.12, 0, 0.115, 0.16, 0.009, { color: rgb('#7d5434') });
    m.box(0, -0.112, 0, 0.095, 0.135, 0.015, { color: rgb('#fbf6e6') });
    m.box(0, 0.024, 0, 0.04, 0.018, 0.02, { color: rgb('#9aa0a8'), kind: GLASS });
  });
  const coat = part(body, (m) => {
    const yellow = { color: rgb('#f2b134'), kind: CLOTH };
    m.add(new THREE.SphereGeometry(1, 28, 22), new THREE.Matrix4(), {
      ...yellow,
      shape: (v) => {
        const low = Math.max(0, -v.y);
        const flare = 1 + low * 0.34;
        v.x *= 0.112 * flare;
        v.z *= 0.128 * flare;
        // Cut the hem flat
        v.y = Math.max(-0.62, v.y) * 0.235;
      },
    });
    m.ball(-0.045, 0.19, 0, 0.075, 0.05, 0.085, { color: rgb('#d99722'), kind: CLOTH }, 14);
    m.tube([0.115, -0.13, 0], [0.095, 0.13, 0], 0.005, 0.005, { color: rgb('#b97c17') }, 6);
    m.box(-0.02, -0.15, 0.145, 0.13, 0.1, 0.045, { color: rgb('#80503a'), kind: CLOTH });
    m.tube([-0.01, -0.06, 0.146], [0.03, 0.17, -0.07], 0.0085, 0.0085, { color: rgb('#6b4330') }, 6);
  });
  const neck = rod('#dfa37c', 0.042, 0.04);
  const head = new THREE.Group();
  body.add(head);
  // Their own hair shows below the mask.
  part(head, (m) => {
    const hair = { color: rgb('#8a4a22'), kind: CLOTH };
    [-0.05, 0, 0.05].forEach((z, i) => m.ball(-0.085 - (i % 2) * 0.015, -0.13, z, 0.036, 0.055, 0.034, { ...hair, turn: -0.4 }, 10));
  });
  const mask = new THREE.Mesh(keep(maskModel().build()), material);
  head.add(mask);

  // Comic touches: a red "!", stars when they fall, and feathers on impact.
  const marks = new THREE.Group();
  actor.add(marks);
  const bang = part(marks, (m) => {
    const red = { color: rgb('#d6392c'), glow: rgb('#d6392c', 0.5) };
    m.tube([0, 0.04, 0], [0, 0.15, 0], 0.013, 0.03, red, 10);
    m.ball(0, 0.15, 0, 0.03, 0.02, 0.03, red, 10);
    m.ball(0, 0.0, 0, 0.02, 0.02, 0.02, red, 10);
  });
  const stars = Array.from({ length: 5 }, (_, i) =>
    part(marks, (m) => m.add(new THREE.OctahedronGeometry(0.024), new THREE.Matrix4(), { color: rgb('#f7c948'), glow: rgb(i % 2 ? '#fff0b8' : '#f7b928', 1.6) }))
  );
  const feathers = Array.from({ length: 7 }, () => part(marks, (m) => m.ball(0, 0, 0, 0.05, 0.004, 0.015, { color: rgb('#15151d') }, 8)));

  let facing = 0;
  return {
    actor,
    move(time, dt, w) {
      const t = w.time;
      const run = w.flail;
      const lying = w.fall;
      facing += ((w.dir > 0 ? 0 : Math.PI) - facing) * (1 - Math.exp(-11 * dt));
      actor.position.set(w.x, TRAIL_Y, 0);
      actor.rotation.y = facing;
      body.position.y = lying * 0.1;
      body.rotation.z = -lying * 1.42;

      const going = Math.min(1, w.speed / 0.05) * (1 - lying);
      const bounce = Math.abs(Math.sin(w.phase)) * mix(0.012, 0.05, run) * going;
      const hop = w.shock * 0.09;
      const lean = run * 0.09 + w.crouch * 0.1 + w.pant * 0.15 + going * 0.01;
      const hipX = -w.crouch * 0.05 - w.pant * 0.05;
      const hipY = 0.385 - w.crouch * 0.15 - w.pant * 0.03 + bounce + hop;
      const breath = Math.sin(t * mix(2.2, 11, w.pant)) * mix(0.004, 0.014, w.pant);
      const chestX = hipX + lean;
      const chestY = hipY + 0.255 - w.crouch * 0.05 - w.pant * 0.07 + breath;
      const headX = chestX + 0.025 + lean * 0.55;
      const headY = chestY + 0.185 - w.crouch * 0.03 - w.pant * 0.05;

      legs.forEach(({ side, turn, upper, lower, boot }) => {
        const stride = mix(0.105, 0.21, run) * going;
        const lift = mix(0.045, 0.17, run) * going;
        const kick = lying * Math.sin(t * 16 + turn) * 0.07;
        const foot = [
          hipX * 0.4 + Math.sin(w.phase + turn) * stride + w.shock * Math.cos(turn) * 0.09,
          0.055 + Math.max(0, Math.cos(w.phase + turn)) * lift + hop + kick,
          side * 0.064,
        ];
        const end = bend(upper, lower, [hipX, hipY, side * 0.058], foot, 0.197, 1);
        boot.position.set(end[0], end[1] - 0.012, end[2]);
        boot.rotation.z = Math.cos(w.phase + turn) > 0 ? -0.4 * run * going : 0;
      });

      const twist = Math.sin(w.phase) * mix(0.06, 0.2, run) * going;
      coat.position.set((hipX + chestX) / 2, (hipY + chestY) / 2 + 0.012, 0);
      coat.rotation.set(0, twist, -Math.atan2(chestX - hipX, chestY - hipY));

      arms.forEach(({ side, turn, upper, lower, hand }) => {
        const front = side > 0;
        let x = chestX + Math.sin(w.phase + turn + Math.PI) * mix(0.1, 0.05, run) * going + 0.03;
        let y = chestY - 0.235 + Math.abs(Math.sin(w.phase + turn)) * 0.03;
        let z = side * 0.175;
        const to = (px, py, pz, k) => {
          x = mix(x, px, k);
          y = mix(y, py, k);
          z = mix(z, pz * side, k);
        };
        to(chestX + Math.cos(t * 19 + turn) * 0.09, headY + 0.1 + Math.sin(t * 23 + turn * 1.3) * 0.09, 0.27, run);
        to(headX + (front ? 0.05 : -0.04), headY + 0.19, 0.07, w.cover);
        to(chestX + 0.16, headY + 0.06, 0.25, w.shock);
        to(hipX + 0.1, hipY - 0.12, 0.07, w.pant);
        to(headX + 0.03, headY + Math.sin(t * 14) * 0.012, 0.165, w.fix);
        if (front) to(chestX + 0.24 + Math.sin(t * 17) * 0.04, headY + 0.07, 0.15, w.fist);
        to(chestX + 0.1, headY + 0.15, 0.2, lying);
        const end = bend(upper, lower, [chestX + 0.005, chestY - 0.02, side * 0.125], [x, y, z], 0.172, -1);
        hand.position.set(...end);
        if (!front) {
          board.position.set(end[0], end[1] - 0.01, end[2] - 0.02);
          board.rotation.set(0, 0.3, mix(0.1, Math.sin(t * 19) * 0.7, run));
        }
      });

      span(neck, [chestX, chestY + 0.02, 0], [headX - 0.012, headY - 0.1, 0]);
      const wobble = Math.sin(w.phase * 2) * 0.04 * going;
      head.position.set(headX, headY + 0.005, 0);
      head.rotation.set(Math.sin(w.phase) * 0.06 * going, 0, -w.crouch * 0.25 + wobble + w.fist * 0.12 - w.pant * 0.3);
      // The mask swings round when it is hit, and stays crooked a while.
      mask.rotation.set(w.mask * 0.35, w.mask * 1.15, -w.mask * 0.35);
      mask.position.y = Math.abs(w.mask) * 0.035;
      mask.scale.setScalar(1.12);

      marks.rotation.y = -facing;
      bang.visible = w.shock > 0.15;
      bang.position.set(0, headY + 0.27 + w.shock * 0.05, 0);
      bang.scale.setScalar(Math.min(1.25, w.shock * 1.6));
      stars.forEach((star, i) => {
        star.visible = lying > 0.6;
        const a = t * 4.6 + (i / stars.length) * Math.PI * 2;
        star.position.set(w.dir * 0.82 + Math.cos(a) * 0.17, 0.33 + Math.sin(a * 2) * 0.02, Math.sin(a) * 0.17);
        star.rotation.set(t * 5, t * 7 + i, 0);
      });
      const age = 1 - w.impact;
      feathers.forEach((feather, i) => {
        const own = Math.sin((i + 1) * 12.9 + w.bonks * 4.1);
        const other = Math.cos((i + 1) * 7.7 + w.bonks * 2.3);
        const out = 1 - Math.exp(-age * 7);
        const rock = Math.sin(age * 13 + i * 2);
        const y = headY + 0.13 + (0.1 + (i % 3) * 0.08) * out - age * age * 0.75;
        feather.visible = w.impact > 0 && y > 0;
        feather.position.set(own * 0.42 * out + rock * 0.05 * age, y, other * 0.36 * out);
        feather.rotation.set(rock * 0.7, own * 3, rock * 0.8 + own);
      });
    },
  };
}
