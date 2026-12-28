import * as THREE from 'three';

// Stretches a one-unit rod between two joints.
export const createSpan = () => {
  const up = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  return (mesh, a, b) => {
    way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = way.length() || 1e-4;
    mesh.position.set(...a);
    mesh.quaternion.setFromUnitVectors(up, way.divideScalar(long));
    mesh.scale.set(1, long, 1);
  };
};

// Bends a two-part limb so its end reaches as near the target as it can. The
// joint is pushed out toward `pole`. Returns [joint, end].
export const reach = (from, to, piece, pole) => {
  const d = to.map((v, i) => v - from[i]);
  const long = Math.hypot(...d) || 1e-4;
  const dir = d.map((v) => v / long);
  const far = Math.min(long, piece * 1.985);
  const along = pole[0] * dir[0] + pole[1] * dir[1] + pole[2] * dir[2];
  const side = pole.map((v, i) => v - dir[i] * along);
  const wide = Math.hypot(...side) || 1;
  const out = Math.sqrt(Math.max(0, piece * piece - (far * far) / 4)) / wide;
  return [from.map((v, i) => v + (dir[i] * far) / 2 + side[i] * out), from.map((v, i) => v + dir[i] * far)];
};
