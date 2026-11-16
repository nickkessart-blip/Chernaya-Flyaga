import * as THREE from 'three';
import { TEX } from './textures.js';
const mat = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
function mesh(g, geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}
function box(g, s, m, p = [0, 0, 0]) {
  return mesh(g, new THREE.BoxGeometry(...s), m, ...p);
}
function tube(g, a, b, radius, m, r2 = radius) {
  const va = new THREE.Vector3(...a),
    vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const o = mesh(g, new THREE.CylinderGeometry(r2, radius, d.length(), 7), m);
  o.position.copy(va.add(vb).multiplyScalar(0.5));
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
export function bottle() {
  const g = new THREE.Group();
  const glass = mat(0x3a5544, {
    roughness: 0.24,
    metalness: 0.25,
    emissive: 0x291c0b,
    emissiveIntensity: 0.28,
  });
  const points = [
    [0, 0],
    [0.105, 0],
    [0.12, 0.04],
    [0.12, 0.29],
    [0.09, 0.34],
    [0.038, 0.39],
    [0.038, 0.5],
    [0.048, 0.5],
    [0.048, 0.53],
    [0, 0.53],
  ].map((p) => new THREE.Vector2(...p));
  mesh(g, new THREE.LatheGeometry(points, 20), glass);
  mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.045, 10), mat(0x96805c), 0, 0.54, 0);
  const label = mesh(
    g,
    new THREE.CylinderGeometry(0.122, 0.122, 0.16, 20, 1, true),
    mat(0xb5ac82, { map: TEX.paper }),
    0,
    0.2,
    0,
  );
  const seal = mesh(g, new THREE.CircleGeometry(0.036, 16), mat(0x6e342b), 0, 0.21, 0.124);
  seal.rotation.x = 0;
  return g;
}
export function pouch() {
  const g = new THREE.Group(),
    leather = mat(0x80674a, { map: TEX.wood });
  const body = mesh(g, new THREE.SphereGeometry(0.17, 16, 12), leather, 0, 0.15, 0);
  body.scale.set(1, 0.8, 0.85);
  const top = mesh(g, new THREE.CylinderGeometry(0.08, 0.12, 0.13, 10), leather, 0, 0.29, 0);
  const tie = mesh(g, new THREE.TorusGeometry(0.086, 0.014, 6, 18), mat(0xb9aa80), 0, 0.29, 0);
  tie.rotation.x = Math.PI / 2;
  tube(g, [0.07, 0.29, 0], [0.17, 0.17, 0.07], 0.008, mat(0xb9aa80));
  return g;
}
export function ornateKey() {
  const g = new THREE.Group(),
    m = mat(0xbaa277, {
      metalness: 0.8,
      roughness: 0.38,
      emissive: 0x3d3014,
      emissiveIntensity: 0.15,
    });
  mesh(g, new THREE.TorusGeometry(0.065, 0.012, 8, 20), m, 0, 0.028, 0).rotation.x = -Math.PI / 2;
  tube(g, [0, 0.028, 0.045], [0, 0.028, 0.24], 0.012, m);
  box(g, [0.07, 0.022, 0.026], m, [0.022, 0.028, 0.21]);
  box(g, [0.04, 0.025, 0.022], m, [0.015, 0.028, 0.16]);
  return g;
}
export function chest() {
  const g = new THREE.Group(),
    w = mat(0x453b30, { map: TEX.wood }),
    iron = mat(0x504e43, { metalness: 0.7, roughness: 0.5 });
  box(g, [0.78, 0.42, 0.5], w, [0, 0.25, 0]);
  const lid = mesh(
    g,
    new THREE.CylinderGeometry(0.25, 0.25, 0.8, 12, 1, false, 0, Math.PI),
    w,
    0,
    0.46,
    0,
  );
  lid.rotation.z = Math.PI / 2;
  lid.rotation.y = Math.PI / 2;
  for (const x of [-0.28, 0.28]) {
    box(g, [0.04, 0.47, 0.53], iron, [x, 0.28, 0]);
  }
  box(g, [0.08, 0.14, 0.025], iron, [0, 0.36, 0.27]);
  mesh(g, new THREE.TorusGeometry(0.035, 0.009, 6, 12), iron, 0, 0.35, 0.29);
  return g;
}
export function lighter() {
  const g = new THREE.Group(),
    m = mat(0xa59673, { metalness: 0.85, roughness: 0.32 });
  box(g, [0.12, 0.17, 0.055], m, [0, 0.09, 0]);
  box(g, [0.12, 0.065, 0.055], m, [0, 0.21, 0]);
  box(g, [0.065, 0.09, 0.056], mat(0x493d2c), [0, 0.09, 0.002]);
  for (let i = 0; i < 3; i++)
    mesh(g, new THREE.TorusGeometry(0.019 + i * 0.007, 0.002, 4, 20), m, 0, 0.09, 0.033);
  return g;
}
export function fuel() {
  const g = new THREE.Group(),
    m = mat(0x50645a, { metalness: 0.4 });
  box(g, [0.18, 0.28, 0.1], m, [0, 0.14, 0]);
  box(g, [0.045, 0.035, 0.05], mat(0x383c32), [0.045, 0.3, 0]);
  return g;
}
export function table() {
  const g = new THREE.Group(),
    w = mat(0x6c5740, { map: TEX.wood });
  box(g, [1.8, 0.12, 0.95], w, [0, 0.82, 0]);
  for (const x of [-0.7, 0.7])
    for (const z of [-0.32, 0.32]) box(g, [0.12, 0.8, 0.12], w, [x, 0.4, z]);
  box(g, [1.6, 0.08, 0.08], w, [0, 0.25, 0]);
  g.userData.collidable = true;
  return g;
}
export function stool() {
  const g = new THREE.Group(),
    w = mat(0x4d4233, { map: TEX.wood });
  mesh(g, new THREE.CylinderGeometry(0.23, 0.22, 0.09, 12), w, 0, 0.48, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    tube(
      g,
      [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19],
      [Math.cos(a) * 0.12, 0.47, Math.sin(a) * 0.12],
      0.03,
      w,
    );
  }
  g.userData.collidable = true;
  return g;
}
export function house() {
  const g = new THREE.Group(),
    pl = mat(0x8a8b78, { map: TEX.plaster }),
    w = mat(0x3c342b, { map: TEX.wood }),
    roof = mat(0x55615e, { map: TEX.roof });
  box(g, [4.4, 3.6, 4], pl, [0, 1.8, 0]);
  box(g, [4.5, 0.55, 4.1], mat(0x6a7067, { map: TEX.wall_stone }), [0, 0.275, 0]);
  for (const xx of [-2.16, 0, 2.16]) box(g, [0.17, 3.6, 4.04], w, [xx, 1.8, 0]);
  for (const yy of [0.6, 2.6, 3.55]) box(g, [4.5, 0.16, 4.07], w, [0, yy, 0]);
  for (const x of [-1.25, 1.25]) {
    box(g, [0.7, 0.95, 0.04], mat(0x9a743f, { emissive: 0xffb865, emissiveIntensity: 0.45 }), [
      x,
      1.85,
      2.03,
    ]);
    for (const k of [-0.38, 0.38]) box(g, [0.1, 1.12, 0.13], w, [x + k, 1.85, 2.05]);
    box(g, [0.06, 1, 0.12], w, [x, 1.85, 2.07]);
    box(g, [0.8, 0.08, 0.14], w, [x, 1.85, 2.08]);
  }
  for (const side of [-1, 1]) {
    const p = box(g, [2.95, 0.15, 4.8], roof, [side * 1.18, 4.35, 0]);
    p.rotation.z = -side * 0.6;
    const b = tube(g, [side * 2.4, 3.55, 2.4], [0, 5.15, 2.4], 0.07, w);
  }
  box(g, [0.5, 1.6, 0.6], mat(0x5d655c, { map: TEX.wall_stone }), [1, 4.8, -0.8]);
  const shape = new THREE.Shape();
  shape.moveTo(-2.2, 3.6);
  shape.lineTo(2.2, 3.6);
  shape.lineTo(0, 5.12);
  shape.closePath();
  mesh(g, new THREE.ShapeGeometry(shape), pl, 0, 0, 2.01);
  mesh(g, new THREE.ShapeGeometry(shape), pl, 0, 0, -2.01).rotation.y = Math.PI;
  const proxy = mesh(
    g,
    new THREE.BoxGeometry(4.4, 3.6, 4),
    new THREE.MeshBasicMaterial({ visible: false }),
    0,
    1.8,
    0,
  );
  proxy.userData.collidable = true;
  return g;
}
export function deadTree() {
  const g = new THREE.Group(),
    m = mat(0x404941, { map: TEX.wood });
  tube(g, [0, 0, 0], [0.25, 4.8, 0], 0.28, m, 0.07);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      y = 1.3 + i * 0.44,
      b = [Math.cos(a) * 1.5, y + 1.1, Math.sin(a) * 1.5];
    tube(g, [0.12, y, 0], b, 0.08, m, 0.025);
    tube(g, b, [b[0] * 1.45, b[1] + 0.3, b[2] * 1.4], 0.026, m, 0.004);
  }
  const proxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 4, 0.45),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  proxy.position.y = 2;
  proxy.userData.collidable = true;
  g.add(proxy);
  return g;
}
export function heart() {
  const g = new THREE.Group(),
    m = mat(0x273a32, { emissive: 0x72b999, emissiveIntensity: 0.5, roughness: 0.4 });
  const core = mesh(g, new THREE.IcosahedronGeometry(0.65, 2), m, 0, 1.55, 0);
  core.scale.set(0.85, 1.35, 0.8);
  g.userData.core = core;
  const rootmat = mat(0x293830, { map: TEX.wood });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.6, 0),
      new THREE.Vector3(Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1),
      new THREE.Vector3(Math.cos(a) * 2.2, 0.03, Math.sin(a) * 2.2),
    ]);
    mesh(g, new THREE.TubeGeometry(curve, 12, 0.045, 6, false), rootmat);
  }
  const light = new THREE.PointLight(0x9ddab4, 18, 10, 2);
  light.position.y = 1.6;
  g.add(light);
  return g;
}
export function rat() {
  const g = new THREE.Group(),
    m = mat(0x343831);
  const b = mesh(g, new THREE.SphereGeometry(0.13, 10, 7), m, 0, 0.1, 0);
  b.scale.set(0.7, 0.6, 1.6);
  mesh(g, new THREE.ConeGeometry(0.08, 0.18, 8), m, 0, 0.1, -0.21).rotation.x = -Math.PI / 2;
  for (const x of [-0.055, 0.055])
    mesh(g, new THREE.SphereGeometry(0.035, 8, 6), m, x, 0.17, -0.14);
  tube(g, [0, 0.06, 0.15], [0.05, 0.03, 0.43], 0.008, mat(0x7e6554));
  return g;
}
export const ART_BUILDERS = {
  bottle_alcohol: bottle,
  tobacco_pouch: pouch,
  key: ornateKey,
  chest,
  lighter,
  fuel,
  table,
  stool,
  house,
  dead_tree: deadTree,
  heart,
  rat,
};
