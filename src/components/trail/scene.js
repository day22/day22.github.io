import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry,
  DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Object3D, PCFShadowMap,
  PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer,
} from 'three';
import {
  BRIDGE, WORLD, creekPoint, ground, rideHeight, sampleAt, seeded, trailLength, trailRows,
} from './course';
import { WHEEL_RADIUS, makeBike } from './bike';

// The three.js scene for the Cranked card. TrailRide.js imports this file only
// once the card is close to the screen, so three.js stays out of the main bundle.

const SKY = '#dfeaec';
const BIKE_SCALE = 1.55;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- The hillside ---------- */
const buildHill = () => {
  const { width, length } = WORLD;
  const [nx, nz] = [92, 156];
  const at = (i, j) => {
    const x = (i / nx - 0.5) * width;
    const z = (j / nz) * length;
    return { x, z, ...ground(x, z) };
  };
  const grid = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) grid.push(at(i, j));
  const cell = (i, j) => grid[j * (nx + 1) + i];

  const positions = [];
  const colors = [];
  const random = seeded(7);
  const grass = ['#6f9a55', '#759f59', '#6a9553', '#7ba45e'].map((c) => new Color(c));
  const forest = new Color('#587b49');
  const dirt = new Color('#a98a63');
  const rock = new Color('#8b9190');
  const soil = new Color('#6d5540');
  const color = new Color();

  const triangle = (a, b, c, paint) => {
    [a, b, c].forEach((p) => {
      positions.push(p.x, p.y, p.z);
      colors.push(paint.r, paint.g, paint.b);
    });
  };
  const shade = (a, b, c) => {
    const distance = (a.distance + b.distance + c.distance) / 3;
    const creek = (a.creek + b.creek + c.creek) / 3;
    color.copy(grass[Math.floor(random() * grass.length)]);
    color.lerp(forest, ease(5, 11, distance) * 0.7);
    if (!a.onBridge) color.lerp(dirt, (1 - ease(1.3, 2.3, distance)) * 0.9);
    color.lerp(rock, ease(0.25, 0.75, creek) * 0.9);
    return color;
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [cell(i, j), cell(i + 1, j), cell(i, j + 1), cell(i + 1, j + 1)];
      triangle(a, c, b, shade(a, c, b));
      triangle(b, c, d, shade(b, c, d));
    }
  }
  // Cut sides, so the hill reads as a slice of a map.
  const base = -4;
  const wall = (p, q) => {
    const [pb, qb] = [{ ...p, y: base }, { ...q, y: base }];
    triangle(p, q, pb, soil);
    triangle(q, qb, pb, soil);
  };
  for (let i = 0; i < nx; i++) {
    wall(cell(i, 0), cell(i + 1, 0));
    wall(cell(i + 1, nz), cell(i, nz));
  }
  for (let j = 0; j < nz; j++) {
    wall(cell(0, j + 1), cell(0, j));
    wall(cell(nx, j), cell(nx, j + 1));
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
};

const ribbon = (rows, color) => {
  const positions = [];
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < rows[i].length - 1; k++) {
      const [a, b, c, d] = [rows[i][k], rows[i][k + 1], rows[i + 1][k], rows[i + 1][k + 1]];
      [a, b, c, b, d, c].forEach((p) => positions.push(p.x, p.y, p.z));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ color, side: DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
};

const buildTrail = () => {
  const trail = new Group();
  trail.add(ribbon(trailRows(0, BRIDGE.from, 260), '#c9a77a'));
  trail.add(ribbon(trailRows(BRIDGE.to, 1, 180), '#c9a77a'));

  // Ladder bridge: planks across two rails, on posts.
  const wood = new MeshLambertMaterial({ color: '#b98a55' });
  const darkWood = new MeshLambertMaterial({ color: '#7d5b3a' });
  const count = Math.round(((BRIDGE.to - BRIDGE.from) * trailLength) / 0.42);
  const planks = new InstancedMesh(new BoxGeometry(2.5, 0.1, 0.3), wood, count + 1);
  const dummy = new Object3D();
  for (let i = 0; i <= count; i++) {
    const t = BRIDGE.from + ((BRIDGE.to - BRIDGE.from) * i) / count;
    const s = sampleAt(t);
    dummy.position.set(s.x, s.y - 0.05, s.z);
    dummy.rotation.set(0, Math.atan2(s.dx, s.dz), 0);
    dummy.updateMatrix();
    planks.setMatrixAt(i, dummy.matrix);
    if (i % 5 === 2) {
      [-1, 1].forEach((side) => {
        const [x, z] = [s.x + s.sx * side, s.z + s.sz * side];
        const bottom = ground(x, z).y - 0.3;
        const height = s.y - 0.1 - bottom;
        if (height < 0.4) return;
        const post = new Mesh(new CylinderGeometry(0.1, 0.12, height, 6), darkWood);
        post.position.set(x, bottom + height / 2, z);
        post.castShadow = true;
        trail.add(post);
      });
    }
  }
  planks.castShadow = true;
  planks.receiveShadow = true;
  trail.add(planks);

  // Creek
  const rows = Array.from({ length: 47 }, (_, i) => {
    const p = creekPoint((i / 46 - 0.5) * WORLD.width);
    return [new Vector3(p.x, p.y, p.z + 1.7), new Vector3(p.x, p.y, p.z - 1.7)];
  });
  trail.add(ribbon(rows, '#7fb4c6'));

  // Start and finish gates
  [
    { t: 0.022, color: '#16191d' },
    { t: 0.985, color: '#3fb950' },
  ].forEach(({ t, color }) => {
    const s = sampleAt(t);
    const gate = new Group();
    const material = new MeshLambertMaterial({ color });
    [-1.7, 1.7].forEach((x) => {
      const post = new Mesh(new CylinderGeometry(0.1, 0.1, 4.4, 8), material);
      post.position.set(x, 1.8, 0);
      gate.add(post);
    });
    const banner = new Mesh(new BoxGeometry(3.6, 0.8, 0.12), material);
    banner.position.y = 3.7;
    gate.add(banner);
    gate.position.set(s.x, s.y, s.z);
    gate.rotation.y = Math.atan2(s.dx, s.dz);
    gate.traverse((o) => {
      o.castShadow = true;
    });
    trail.add(gate);
  });
  return trail;
};

/* ---------- The bike's and camera's path ---------- */
const bikePoint = (t, out = new Vector3()) => {
  const s = sampleAt(t);
  return out.set(s.x, rideHeight(t), s.z);
};

const OVERVIEW = { eye: new Vector3(40, 70, 122), look: new Vector3(1, 6.5, 40.5) };

// Chases the bike from behind and downhill, and pulls back to show the whole
// hill at the start and the finish.
const cameraAt = (t) => {
  const p = bikePoint(t);
  const [a, b] = [sampleAt(t - 0.05), sampleAt(t + 0.05)];
  const travel = new Vector3(a.dx + b.dx, 0, a.dz + b.dz).normalize();
  const eye = p.clone().add(new Vector3(-3.6 * travel.x, 5.8, 11.2));
  const look = p.clone().addScaledVector(travel, 1.8).add(new Vector3(0, 0.9, 0));
  const pull = 1 - ease(0, 0.09, t) + ease(0.965, 1, t) * 0.62;
  return { eye: eye.lerp(OVERVIEW.eye, pull), look: look.lerp(OVERVIEW.look, pull) };
};

/* ---------- Trees and rocks ---------- */
const buildForest = () => {
  // Points between the camera and the bike, which must stay clear of trees.
  const sightline = [];
  for (let i = 8; i <= 97; i++) {
    const t = i / 100;
    const { eye } = cameraAt(t);
    const p = bikePoint(t);
    for (let k = 1; k <= 8; k++) sightline.push(p.clone().lerp(eye, k / 8));
  }
  const blocksView = (x, z, top) =>
    sightline.some((p) => p.y < top + 0.6 && (p.x - x) ** 2 + (p.z - z) ** 2 < 3.2);

  const random = seeded(42);
  const trees = [];
  const rocks = [];
  for (let n = 0; n < 1500 && trees.length < 230; n++) {
    const x = (random() - 0.5) * (WORLD.width - 2);
    const z = 1 + random() * (WORLD.length - 2);
    const size = 0.75 + random() * 0.75;
    const g = ground(x, z);
    if (g.distance > 3 && g.creek < 0.15 && !blocksView(x, z, g.y + 4.6 * size)) {
      trees.push({ x, y: g.y, z, size, turn: random() * 6 });
    }
  }
  for (let n = 0; n < 400 && rocks.length < 46; n++) {
    const x = (random() - 0.5) * (WORLD.width - 2);
    const z = 1 + random() * (WORLD.length - 2);
    const g = ground(x, z);
    if (g.distance > 2.3 && (g.creek > 0.3 || random() < 0.15) && !g.onBridge) {
      rocks.push({ x, y: g.y, z, size: 0.3 + random() * 0.55, turn: random() * 6 });
    }
  }

  const forest = new Group();
  const place = (geometry, items, lift, colors) => {
    const mesh = new InstancedMesh(geometry, new MeshLambertMaterial({ flatShading: true }), items.length);
    const dummy = new Object3D();
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y + lift * item.size, item.z);
      dummy.rotation.y = item.turn;
      dummy.scale.setScalar(item.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new Color(colors[i % colors.length]));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    forest.add(mesh);
  };
  const greens = ['#3d6647', '#46724d', '#355a42', '#507c50'];
  place(new CylinderGeometry(0.13, 0.18, 1.2, 6), trees, 0.4, ['#6b4f38']);
  place(new ConeGeometry(1.25, 2, 7), trees, 1.75, greens);
  place(new ConeGeometry(0.98, 1.8, 7), trees, 2.75, greens);
  place(new ConeGeometry(0.66, 1.6, 7), trees, 3.75, greens);
  place(new IcosahedronGeometry(1, 0), rocks, 0.15, ['#9aa09f', '#868d8d']);
  return forest;
};

/* ---------- Putting it together ---------- */
export const createTrailScene = (canvas) => {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.background = new Color(SKY);
  scene.fog = new Fog(SKY, 60, 190);
  const camera = new PerspectiveCamera(38, 1, 0.5, 260);

  scene.add(new HemisphereLight('#eaf4f8', '#8a7f60', 2.1));
  const sun = new DirectionalLight('#fff0d6', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  scene.add(buildHill(), buildTrail(), buildForest());
  const { bike, rider, wheels } = makeBike();
  bike.scale.setScalar(BIKE_SCALE);
  scene.add(bike);

  const SUN_OFFSET = new Vector3(-26, 44, 22);
  const forward = new Vector3();
  const up = new Vector3();
  const side = new Vector3();
  const ahead = new Vector3();
  const behind = new Vector3();
  const basis = new Matrix4();
  const lean = new Quaternion();
  const X = new Vector3(1, 0, 0);
  const HALF_BASE = (0.64 * BIKE_SCALE) / trailLength;

  const render = (t) => {
    // Rest both wheels on the path, then lean into the turn.
    const c = Math.min(0.992, Math.max(0.008, t));
    bikePoint(c + HALF_BASE, ahead);
    bikePoint(c - HALF_BASE, behind);
    forward.subVectors(ahead, behind).normalize();
    side.set(-forward.z, 0, forward.x).normalize();
    up.crossVectors(side, forward).normalize();
    basis.makeBasis(forward, up, side);
    bike.quaternion.setFromRotationMatrix(basis);
    const { bank } = sampleAt(c);
    bike.quaternion.multiply(lean.setFromAxisAngle(X, -bank * 0.75));
    bike.position.addVectors(ahead, behind).multiplyScalar(0.5);

    const spin = (c * trailLength) / (WHEEL_RADIUS * BIKE_SCALE);
    wheels.forEach((wheel) => {
      wheel.rotation.z = -spin;
    });
    // Crouch when the ground pushes up, stretch out in the air.
    const step = 0.012;
    const bend = rideHeight(c + step) - 2 * rideHeight(c) + rideHeight(c - step);
    rider.position.y = Math.max(-0.12, Math.min(0.06, -bend * 0.35));

    const { eye, look } = cameraAt(t);
    // Narrow frames need more distance to fit the same view.
    const back = Math.max(1, 1.45 / camera.aspect);
    camera.position.copy(look).addScaledVector(eye.sub(look), back);
    camera.lookAt(look);

    // Tight shadows while riding, wide ones for the overview.
    const reach = 13 + 40 * (1 - ease(0, 0.09, t) + ease(0.965, 1, t));
    const box = sun.shadow.camera;
    box.left = box.bottom = -reach;
    box.right = box.top = reach;
    box.near = 1;
    box.far = 150;
    box.updateProjectionMatrix();
    sun.target.position.copy(look);
    sun.position.copy(look).add(SUN_OFFSET).addScaledVector(SUN_OFFSET, 0.4);

    renderer.render(scene, camera);
  };

  const resize = (width, height) => {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const dispose = () => {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    renderer.dispose();
  };

  // Compiles shaders off the main thread, so the page doesn't hitch.
  const prepare = () => renderer.compileAsync(scene, camera);

  return { prepare, render, resize, dispose };
};
