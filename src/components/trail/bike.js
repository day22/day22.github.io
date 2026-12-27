import {
  CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshLambertMaterial,
  SphereGeometry, TorusGeometry, Vector3, BoxGeometry,
} from 'three';

// A full-suspension downhill bike and rider, built from simple shapes.
// It faces +x, its tires touch y = 0, and it is about 1.8 units long.

const UP = new Vector3(0, 1, 0);

const paint = (color) => new MeshLambertMaterial({ color });

export const WHEEL_RADIUS = 0.37;
const REAR = [-0.62, WHEEL_RADIUS, 0];
const FRONT = [0.66, WHEEL_RADIUS, 0];

const add = (parent, geometry, material, position) => {
  const mesh = new Mesh(geometry, material);
  if (position) mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
};

const limb = (parent, from, to, radius, material, round = false) => {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const length = a.distanceTo(b);
  const geometry = round
    ? new CapsuleGeometry(radius, length, 3, 8)
    : new CylinderGeometry(radius, radius, length, 7);
  const mesh = add(parent, geometry, material);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return mesh;
};

const makeWheel = (parent, position, materials) => {
  const wheel = new Group();
  wheel.position.set(...position);
  add(wheel, new TorusGeometry(WHEEL_RADIUS - 0.055, 0.055, 7, 22), materials.tire);
  add(wheel, new TorusGeometry(WHEEL_RADIUS - 0.115, 0.014, 5, 22), materials.metal);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI;
    const [x, y] = [Math.cos(angle) * 0.27, Math.sin(angle) * 0.27];
    limb(wheel, [-x, -y, 0], [x, y, 0], 0.007, materials.metal);
  }
  parent.add(wheel);
  return wheel;
};

export const makeBike = () => {
  const materials = {
    tire: paint('#16191d'),
    metal: paint('#b9c2ca'),
    frame: paint('#e5703a'),
    dark: paint('#2a3037'),
    jersey: paint('#3fb950'),
    pants: paint('#27405e'),
    skin: paint('#d9a07a'),
    helmet: paint('#f7f5ee'),
    lens: paint('#1d5fbf'),
  };

  const bike = new Group();
  const wheels = [makeWheel(bike, REAR, materials), makeWheel(bike, FRONT, materials)];

  // Frame, fork and bars
  const crank = [-0.08, 0.36, 0];
  const head = [0.4, 0.86, 0];
  const seat = [-0.24, 0.74, 0];
  limb(bike, crank, head, 0.045, materials.frame);
  limb(bike, seat, head, 0.034, materials.frame);
  limb(bike, crank, seat, 0.034, materials.frame);
  [-0.07, 0.07].forEach((z) => {
    limb(bike, [crank[0], crank[1], z * 0.6], [REAR[0], REAR[1], z], 0.022, materials.frame);
    limb(bike, [seat[0], seat[1] - 0.06, z * 0.5], [REAR[0], REAR[1], z], 0.018, materials.frame);
    limb(bike, [0.43, 0.8, z], [FRONT[0], FRONT[1], z], 0.026, materials.dark);
  });
  limb(bike, [0.36, 0.96, 0], [0.45, 0.76, 0], 0.036, materials.dark);
  limb(bike, [0.37, 1.02, -0.38], [0.37, 1.02, 0.38], 0.017, materials.dark);
  add(bike, new BoxGeometry(0.26, 0.04, 0.1), materials.dark, [-0.3, 0.82, 0]);
  limb(bike, [crank[0] - 0.17, crank[1], -0.13], [crank[0] + 0.17, crank[1], 0.13], 0.016, materials.metal);

  // Rider in the attack position. A separate group, so it can absorb landings.
  const rider = new Group();
  const hips = [-0.34, 1.12, 0];
  const chest = [0.1, 1.42, 0];
  limb(rider, hips, chest, 0.135, materials.jersey, true);
  [-1, 1].forEach((side) => {
    const foot = [crank[0] + side * 0.17, crank[1] + 0.05, side * 0.15];
    const knee = [0.08 + side * 0.06, 0.82, side * 0.2];
    limb(rider, [hips[0], hips[1], side * 0.09], knee, 0.077, materials.pants, true);
    limb(rider, knee, foot, 0.058, materials.pants, true);
    add(rider, new BoxGeometry(0.25, 0.07, 0.1), materials.dark, [foot[0] + 0.04, foot[1] - 0.02, foot[2]]);
    const elbow = [0.22, 1.24, side * 0.4];
    limb(rider, [chest[0], chest[1], side * 0.15], elbow, 0.052, materials.jersey, true);
    limb(rider, elbow, [0.37, 1.04, side * 0.32], 0.04, materials.skin, true);
  });
  // Full-face helmet
  const helmet = new Group();
  helmet.position.set(0.28, 1.62, 0);
  helmet.rotation.z = -0.12;
  add(helmet, new SphereGeometry(0.165, 14, 10), materials.helmet).scale.set(1.12, 1, 0.92);
  add(helmet, new BoxGeometry(0.13, 0.085, 0.17), materials.helmet, [0.16, -0.1, 0]);
  add(helmet, new BoxGeometry(0.06, 0.08, 0.25), materials.lens, [0.155, 0.01, 0]);
  add(helmet, new BoxGeometry(0.17, 0.02, 0.2), materials.jersey, [0.18, 0.11, 0]).rotation.z = 0.25;
  rider.add(helmet);
  bike.add(rider);

  return { bike, rider, wheels };
};
