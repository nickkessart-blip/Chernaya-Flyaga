import * as THREE from 'three';
import { CFG, QUALITY } from './data.js';
import { ART_BUILDERS } from './artModels.js';
import { TEX } from './textures.js';

export const PREFAB_META = {
  barrel: { label: 'бочка', collidable: true },
  crate: { label: 'ящик', collidable: true },
  candle: { label: 'свеча', collidable: false, interactType: 'light', lightSource: true },
  door: { label: 'дверь', collidable: true, interactType: 'door' },
  rock: { label: 'камень', collidable: true },
  tree: { label: 'дерево', collidable: false },
  torch: { label: 'факел', collidable: false, interactType: 'light', lightSource: true },
  lantern: { label: 'фонарь', collidable: false, interactType: 'light', lightSource: true },
  lamp: { label: 'лампа', collidable: true, interactType: 'light', lightSource: true },
  brazier: { label: 'жаровня', collidable: true, interactType: 'light', lightSource: true },
  npc_keeper: { label: 'хозяин', collidable: true, interactType: 'npc' },
  npc_maid: { label: 'служанка', collidable: true, interactType: 'npc' },
  npc_stranger: { label: 'странник', collidable: true, interactType: 'npc' },
  npc_healer: { label: 'старуха', collidable: true, interactType: 'npc' },
  npc_villager: { label: 'мужик', collidable: true, interactType: 'npc' },
  note: {
    label: 'записка',
    collidable: false,
    inspectable: true,
    pickable: true,
    icon: 'note',
    inspectRot: [Math.PI / 2, 0, 0],
    itemId: 'note_01',
    itemName: 'Записка',
    itemDesc: 'Клочок бумаги. Кто-то писал второпях — чернила расплылись.',
    readable: true,
    readText:
      'Вырванный из дневника лист.\n\n«...фляга не пустеет. Что бы я в неё ни наливал — не пустеет. Дед говорил, у неё есть цена. Какую цену я уже заплатил — не помню. Следующая ночь — и я иду к мельнику. Он знает больше, чем говорит.»\n\nНа этом записи обрываются.',
  },
  matchbox: {
    label: 'спички',
    collidable: false,
    inspectable: true,
    pickable: true,
    icon: 'matchbox',
    inspectRot: [Math.PI / 2.5, 0, 0],
    itemId: 'matchbox',
    itemName: 'Коробок спичек',
    itemDesc: 'Почти полный. Пахнет серой и старым деревом.',
    onCollect: { matches: 3 },
  },
  key: {
    label: 'ключ',
    collidable: false,
    inspectable: true,
    pickable: true,
    icon: 'key',
    inspectRot: [Math.PI / 2, 0, 0],
    itemName: 'Ключ',
    itemDesc: 'Небольшой железный ключ. Тёплый на ощупь, будто только что из рук.',
  },
  artifact: {
    label: 'артефакт',
    collidable: false,
    inspectable: true,
    pickable: true,
    artifact: true,
    icon: 'generic',
    inspectRot: [Math.PI / 2, 0, 0],
    itemName: 'Странная вещь',
    itemDesc: 'Бесполезная. Но тяжёлая — и тёплая, будто живая.',
  },
  bottle_alcohol: {
    label: 'бутылка',
    collidable: false,
    inspectable: true,
    pickable: true,
    consumeOnly: true,
    icon: 'bottle',
    inspectRot: [Math.PI / 2, 0, 0],
    itemName: 'Бутылка',
    itemDesc: 'На дне плещется мутная жидкость. Пахнет сивухой.',
    onCollect: { alcohol: 2 },
  },
  tobacco_pouch: {
    label: 'табак',
    collidable: false,
    inspectable: true,
    pickable: true,
    consumeOnly: true,
    icon: 'tobacco',
    inspectRot: [Math.PI / 2, 0, 0],
    itemName: 'Мешочек табака',
    itemDesc: 'Пахнет дымом и чем-то горьким. Хватит на пару трубок.',
    onCollect: { tobacco: 3 },
  },
};

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function bigMesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = mesh(geo, mat, x, y, z);
  m.castShadow = QUALITY.SHADOWS_ENABLED;
  m.receiveShadow = QUALITY.SHADOWS_ENABLED;
  return m;
}

function offsetGeometry(geo, seed) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const n = 1 + (Math.random() - 0.5) * 0.3;
    pos.setXYZ(i, pos.getX(i) * n, pos.getY(i) * n, pos.getZ(i) * n);
  }
  geo.computeVertexNormals();
  return geo;
}

const woodMat = new THREE.MeshLambertMaterial({ color: 0x4a2f1a });
const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x2a1a0a });
const lightWoodMat = new THREE.MeshLambertMaterial({ color: 0x6a4a2a });
const metalMat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
const brightMetalMat = new THREE.MeshLambertMaterial({ color: 0x4a4a52 });
const coalMat = new THREE.MeshBasicMaterial({ color: 0x312114 });
const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8833, transparent: true, opacity: 0.95 });
const glowMat = new THREE.MeshBasicMaterial({ color: 0xffaa55, transparent: true, opacity: 0.45 });

function makeBarrel() {
  const g = new THREE.Group();
  const body = bigMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 14), woodMat, 0, 0.45, 0);
  g.add(body);
  const lid = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), darkWoodMat, 0, 0.92, 0);
  g.add(lid);
  const bottom = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), darkWoodMat, 0, -0.02, 0);
  g.add(bottom);
  const ringGeo = new THREE.TorusGeometry(0.365, 0.03, 6, 18);
  for (const y of [0.15, 0.45, 0.75]) {
    const r = mesh(ringGeo, metalMat, 0, y, 0);
    r.rotation.x = Math.PI / 2;
    g.add(r);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const strip = mesh(
      new THREE.BoxGeometry(0.02, 0.88, 0.02),
      darkWoodMat,
      Math.cos(a) * 0.345,
      0.45,
      Math.sin(a) * 0.345,
    );
    g.add(strip);
  }
  return g;
}

function makeCrate() {
  const g = new THREE.Group();
  const body = bigMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), woodMat, 0, 0.4, 0);
  g.add(body);
  const t = 0.04;
  const e = 0.41;
  for (const y of [0.04, 0.76]) {
    g.add(mesh(new THREE.BoxGeometry(0.82, t, t), metalMat, 0, y, e));
    g.add(mesh(new THREE.BoxGeometry(0.82, t, t), metalMat, 0, y, -e));
    g.add(mesh(new THREE.BoxGeometry(t, t, 0.82), metalMat, e, y, 0));
    g.add(mesh(new THREE.BoxGeometry(t, t, 0.82), metalMat, -e, y, 0));
  }
  for (const y of [0.4]) {
    g.add(mesh(new THREE.BoxGeometry(t, 0.82, t), metalMat, e, y, e));
    g.add(mesh(new THREE.BoxGeometry(t, 0.82, t), metalMat, -e, y, e));
    g.add(mesh(new THREE.BoxGeometry(t, 0.82, t), metalMat, e, y, -e));
    g.add(mesh(new THREE.BoxGeometry(t, 0.82, t), metalMat, -e, y, -e));
  }
  g.add(mesh(new THREE.BoxGeometry(0.6, 0.02, 0.6), darkWoodMat, 0, 0.81, 0));
  g.add(mesh(new THREE.BoxGeometry(0.6, 0.02, 0.6), darkWoodMat, 0, -0.01, 0));
  return g;
}

function makeCandle() {
  const g = new THREE.Group();
  const wax = new THREE.MeshLambertMaterial({ color: 0xd8c8a0 });
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.28, 12), wax, 0, 0.14, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 12), wax, 0, 0.015, 0));
  const wick = mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6),
    new THREE.MeshLambertMaterial({ color: 0x1a1a1a }),
    0,
    0.29,
    0,
  );
  g.add(wick);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 8), flameMat);
  flame.position.y = 0.34;
  flame.visible = false;
  g.add(flame);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), glowMat);
  glow.position.y = 0.34;
  glow.visible = false;
  g.add(glow);
  const light = new THREE.PointLight(CFG.CANDLE_COLOR, 0, CFG.CANDLE_DISTANCE, 1.8);
  light.position.set(0, 0.36, 0);
  light.castShadow = false;
  g.add(light);
  g.userData.light = light;
  g.userData.flame = flame;
  g.userData.glow = glow;
  g.userData.lightIntensity = CFG.CANDLE_INTENSITY;
  return g;
}

function makeDoor() {
  const g = new THREE.Group();
  const slab = bigMesh(new THREE.BoxGeometry(1.0, 2.0, 0.08), woodMat, 0.5, 1.0, 0);
  g.add(slab);
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.02), darkWoodMat, 0.5, 0.5, 0.05));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.02), darkWoodMat, 0.5, 1.5, 0.05));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.02), darkWoodMat, 0.5, 0.5, -0.05));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.02), darkWoodMat, 0.5, 1.5, -0.05));
  g.add(mesh(new THREE.BoxGeometry(1.02, 0.06, 0.02), metalMat, 0.5, 0.06, 0.05));
  g.add(mesh(new THREE.BoxGeometry(1.02, 0.06, 0.02), metalMat, 0.5, 1.94, 0.05));
  g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), brightMetalMat, 0.86, 1.0, 0.08));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8), brightMetalMat, 0.86, 0.95, 0.08));
  g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), brightMetalMat, 0.14, 1.0, 0.08));
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8), brightMetalMat, 0.14, 0.95, 0.08));
  for (const y of [0.15, 0.85, 1.15, 1.85]) {
    g.add(mesh(new THREE.BoxGeometry(0.02, 0.08, 0.06), brightMetalMat, 0.02, y, 0.05));
  }
  g.userData.doorOpen = false;
  return g;
}

function makeRock() {
  const geo = new THREE.DodecahedronGeometry(0.45, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const n = 1 + (Math.random() - 0.5) * 0.35;
    pos.setXYZ(i, pos.getX(i) * n, pos.getY(i) * n * 0.75, pos.getZ(i) * n);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color: 0x4a4a4a, flatShading: true });
  const m = bigMesh(geo, mat, 0, 0.32, 0);
  const g = new THREE.Group();
  g.add(m);
  const sub1 = new THREE.DodecahedronGeometry(0.2, 0);
  const subM = mesh(sub1, mat, 0.4, 0.15, 0.3);
  subM.rotation.set(Math.random(), Math.random(), Math.random());
  g.add(subM);
  const subM2 = mesh(sub1.clone(), mat, -0.35, 0.12, 0.25);
  subM2.rotation.set(Math.random(), Math.random(), Math.random());
  subM2.scale.setScalar(0.7);
  g.add(subM2);
  return g;
}

function makeTree() {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3a2415, flatShading: true });
  const trunk = bigMesh(new THREE.CylinderGeometry(0.16, 0.32, 2.4, 12), trunkMat, 0, 1.2, 0);
  trunk.userData.collidable = true;
  g.add(trunk);

  const rootMat = new THREE.MeshLambertMaterial({ color: 0x2a1810, flatShading: true });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const root = mesh(
      new THREE.CylinderGeometry(0.05, 0.12, 0.55, 6),
      rootMat,
      Math.cos(a) * 0.22,
      0.15,
      Math.sin(a) * 0.22,
    );
    root.rotation.z = -Math.cos(a) * 0.5;
    root.rotation.x = Math.sin(a) * 0.5;
    g.add(root);
  }

  const branchMat = new THREE.MeshLambertMaterial({ color: 0x2a1810, flatShading: true });
  const branches = [
    [0.3, 1.9, 0.2, -0.5, 0.3, 0.9],
    [-0.25, 2.0, -0.15, 0.6, -0.4, 0.7],
    [0.35, 2.2, -0.3, -0.7, -0.5, 0.85],
    [-0.15, 2.3, 0.25, 0.45, 0.6, 0.75],
    [0.15, 2.5, 0.15, -0.2, 0.2, 0.6],
    [-0.3, 2.4, -0.1, 0.55, -0.3, 0.55],
  ];
  for (let i = 0; i < branches.length; i++) {
    const b = branches[i];
    const br = mesh(new THREE.CylinderGeometry(0.04, 0.09, b[5], 6), branchMat, b[0], b[1], b[2]);
    br.rotation.z = b[3];
    br.rotation.y = b[4];
    g.add(br);
  }

  const crownMat = new THREE.MeshLambertMaterial({ color: 0x1e2e18, flatShading: true });
  const crownParts = [
    [0, 3.2, 0, 1.15],
    [0.75, 2.9, 0.4, 0.85],
    [-0.55, 2.95, 0.55, 0.8],
    [0.45, 3.4, -0.6, 0.75],
    [-0.65, 3.35, -0.5, 0.7],
    [0.2, 3.75, 0.15, 0.65],
  ];
  for (let i = 0; i < crownParts.length; i++) {
    const cp = crownParts[i];
    const geo = new THREE.DodecahedronGeometry(cp[3], 1);
    offsetGeometry(geo);
    g.add(bigMesh(geo, crownMat, cp[0], cp[1], cp[2]));
  }
  return g;
}

function makeTorch() {
  const g = new THREE.Group();
  const bracket = mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), metalMat);
  bracket.rotation.x = Math.PI / 2;
  bracket.position.y = 0.05;
  g.add(bracket);
  g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 6), metalMat, 0, -0.1, 0));
  const handle = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.7, 8), darkWoodMat);
  handle.position.y = 0.4;
  g.add(handle);
  const wrap = mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.14, 8), coalMat);
  wrap.position.y = 0.78;
  g.add(wrap);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 8), flameMat);
  flame.position.y = 0.95;
  flame.visible = false;
  g.add(flame);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), glowMat);
  glow.position.y = 0.92;
  glow.visible = false;
  g.add(glow);
  const light = new THREE.PointLight(0xff9944, 0, 13, 1.8);
  light.position.y = 0.95;
  light.castShadow = false;
  g.add(light);
  g.userData.light = light;
  g.userData.flame = flame;
  g.userData.glow = glow;
  g.userData.lightIntensity = 14;
  return g;
}

function makeLantern() {
  const g = new THREE.Group();
  const frame = mesh(new THREE.BoxGeometry(0.18, 0.26, 0.18), metalMat);
  frame.position.y = 0.2;
  g.add(frame);
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0xddc890,
    transparent: true,
    opacity: 0.35,
  });
  const glass = mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), glassMat);
  glass.position.y = 0.2;
  g.add(glass);
  const ring = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 12), metalMat);
  ring.position.y = 0.37;
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    g.add(
      mesh(
        new THREE.BoxGeometry(0.012, 0.26, 0.012),
        metalMat,
        Math.cos(a) * 0.09,
        0.2,
        Math.sin(a) * 0.09,
      ),
    );
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 8), flameMat);
  flame.position.y = 0.2;
  flame.visible = false;
  g.add(flame);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), glowMat);
  glow.position.y = 0.2;
  glow.visible = false;
  g.add(glow);
  const light = new THREE.PointLight(0xffaa55, 0, 11, 1.8);
  light.position.y = 0.22;
  light.castShadow = false;
  g.add(light);
  g.userData.light = light;
  g.userData.flame = flame;
  g.userData.glow = glow;
  g.userData.lightIntensity = 11;
  return g;
}

function makeLamp() {
  const g = new THREE.Group();
  const pole = mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.4, 8), metalMat);
  pole.position.y = 0.7;
  g.add(pole);
  const base = mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 12), metalMat);
  base.position.y = 0.03;
  g.add(base);
  const bowl = mesh(new THREE.CylinderGeometry(0.13, 0.08, 0.1, 12), metalMat);
  bowl.position.y = 1.42;
  g.add(bowl);
  const oilMat = new THREE.MeshBasicMaterial({ color: 0x352417 });
  const oil = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 12), oilMat);
  oil.position.y = 1.46;
  g.add(oil);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), flameMat);
  flame.position.y = 1.56;
  flame.visible = false;
  g.add(flame);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), glowMat);
  glow.position.y = 1.54;
  glow.visible = false;
  g.add(glow);
  const light = new THREE.PointLight(0xffbb66, 0, 12, 1.8);
  light.position.y = 1.56;
  light.castShadow = false;
  g.add(light);
  g.userData.light = light;
  g.userData.flame = flame;
  g.userData.glow = glow;
  g.userData.lightIntensity = 13;
  return g;
}

function makeBrazier() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), metalMat);
    leg.position.set(Math.cos(a) * 0.22, 0.25, Math.sin(a) * 0.22);
    leg.rotation.z = Math.cos(a) * 0.2;
    leg.rotation.x = Math.sin(a) * 0.2;
    g.add(leg);
  }
  const bowl = bigMesh(new THREE.CylinderGeometry(0.35, 0.18, 0.22, 14), metalMat, 0, 0.55, 0);
  g.add(bowl);
  const coals = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12), coalMat);
  coals.position.y = 0.65;
  g.add(coals);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 10), flameMat);
  flame.position.y = 0.85;
  flame.visible = false;
  g.add(flame);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), glowMat);
  glow.position.y = 0.75;
  glow.visible = false;
  g.add(glow);
  const light = new THREE.PointLight(0xff8833, 0, 16, 1.8);
  light.position.y = 0.85;
  light.castShadow = false;
  g.add(light);
  g.userData.light = light;
  g.userData.flame = flame;
  g.userData.glow = glow;
  g.userData.lightIntensity = 18;
  return g;
}

function makeFace(skinMat, hairMat, opts) {
  const g = new THREE.Group();
  const head = mesh(new THREE.SphereGeometry(0.13, 16, 12), skinMat, 0, 0, 0);
  g.add(head);
  const nose = mesh(new THREE.ConeGeometry(0.025, 0.06, 8), skinMat, 0, -0.02, 0.13);
  nose.rotation.x = Math.PI / 2;
  g.add(nose);
  g.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), skinMat, -0.13, 0, 0));
  g.add(mesh(new THREE.SphereGeometry(0.028, 8, 6), skinMat, 0.13, 0, 0));
  g.add(
    mesh(
      new THREE.SphereGeometry(0.016, 8, 6),
      new THREE.MeshLambertMaterial({ color: 0x1a1a1a }),
      -0.045,
      0.02,
      0.115,
    ),
  );
  g.add(
    mesh(
      new THREE.SphereGeometry(0.016, 8, 6),
      new THREE.MeshLambertMaterial({ color: 0x1a1a1a }),
      0.045,
      0.02,
      0.115,
    ),
  );
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), hairMat, -0.045, 0.06, 0.115));
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), hairMat, 0.045, 0.06, 0.115));
  if (opts && opts.hair) {
    const hair = mesh(new THREE.SphereGeometry(0.135, 12, 8), hairMat, 0, 0, -0.02);
    hair.scale.set(1, 0.9, 1);
    g.add(hair);
  }
  if (opts && opts.beard) {
    const beard = mesh(new THREE.SphereGeometry(0.1, 8, 6), hairMat, 0, -0.08, 0.05);
    beard.scale.set(0.95, 0.7, 0.9);
    g.add(beard);
  }
  return g;
}

function makeFeet(mat) {
  const g = new THREE.Group();
  const s1 = mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), mat, -0.13, 0.05, 0.05);
  g.add(s1);
  const s2 = mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), mat, 0.13, 0.05, 0.05);
  g.add(s2);
  return g;
}

function makeNpcKeeper() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xb08868 });
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0x5a4a3a });
  const apronMat = new THREE.MeshLambertMaterial({ color: 0x8a7a5a });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x3a2a1a });

  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.75, 12), shirtMat, -0.15, 0.375, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.75, 12), shirtMat, 0.15, 0.375, 0));
  g.add(makeFeet(darkWoodMat));

  const torso = mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), shirtMat, 0, 1.1, 0);
  g.add(torso);
  g.add(mesh(new THREE.BoxGeometry(0.44, 0.6, 0.02), apronMat, 0, 1.0, 0.15));
  g.add(mesh(new THREE.BoxGeometry(0.52, 0.08, 0.3), darkWoodMat, 0, 0.78, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 10), shirtMat, -0.31, 1.1, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 10), shirtMat, 0.31, 1.1, 0));
  g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat, -0.31, 0.76, 0));
  g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat, 0.31, 0.76, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), skinMat, -0.31, 0.7, 0.04));
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), skinMat, 0.31, 0.7, 0.04));

  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), skinMat, 0, 1.49, 0));

  const face = makeFace(skinMat, hairMat, { hair: true, beard: true });
  face.position.set(0, 1.63, 0);
  g.add(face);

  return g;
}

function makeNpcMaid() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xc8a488 });
  const dressMat = new THREE.MeshLambertMaterial({ color: 0x6a3a2a });
  const apronMat = new THREE.MeshLambertMaterial({ color: 0xd8c8a8 });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x8a5a2a });

  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 12), dressMat, -0.13, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 12), dressMat, 0.13, 0.35, 0));
  g.add(makeFeet(darkWoodMat));

  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.85, 14), dressMat, 0, 0.72, 0));
  g.add(mesh(new THREE.TorusGeometry(0.33, 0.02, 6, 16), apronMat, 0, 0.3, 0));
  g.add(mesh(new THREE.BoxGeometry(0.42, 0.55, 0.26), dressMat, 0, 1.15, 0));
  g.add(mesh(new THREE.BoxGeometry(0.36, 0.45, 0.02), apronMat, 0, 1.08, 0.14));
  g.add(mesh(new THREE.BoxGeometry(0.44, 0.06, 0.28), darkWoodMat, 0, 0.82, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 10), dressMat, -0.25, 1.15, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 10), dressMat, 0.25, 1.15, 0));
  g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), skinMat, -0.25, 0.86, 0));
  g.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), skinMat, 0.25, 0.86, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), skinMat, 0, 1.47, 0));

  const face = makeFace(skinMat, hairMat, { hair: true });
  face.position.set(0, 1.58, 0);
  g.add(face);

  const bun = mesh(new THREE.SphereGeometry(0.07, 10, 8), hairMat, 0, 1.53, -0.13);
  g.add(bun);

  return g;
}

function makeNpcStranger() {
  const g = new THREE.Group();
  const cloakMat = new THREE.MeshLambertMaterial({ color: 0x1a1a20 });
  const innerMat = new THREE.MeshLambertMaterial({ color: 0x0a0a10 });
  const skinMat = new THREE.MeshLambertMaterial({ color: 0x8a7058 });
  const beltMat = new THREE.MeshLambertMaterial({ color: 0x3a2a1a });

  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.42, 1.5, 14), cloakMat, 0, 0.75, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 14), cloakMat, 0, 0.03, 0));
  g.add(mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 16), beltMat, 0, 0.9, 0));

  g.add(mesh(new THREE.BoxGeometry(0.55, 0.6, 0.4), cloakMat, 0, 1.25, 0));

  const face = makeFace(skinMat, cloakMat, {});
  face.position.set(0, 1.68, 0);
  g.add(face);

  const hood = mesh(new THREE.SphereGeometry(0.22, 14, 10), cloakMat, 0, 1.7, -0.04);
  hood.scale.set(1, 0.95, 1);
  g.add(hood);
  const hoodBack = mesh(new THREE.SphereGeometry(0.19, 12, 10), innerMat, 0, 1.68, 0.02);
  hoodBack.scale.set(0.9, 0.9, 0.7);
  g.add(hoodBack);

  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), cloakMat, -0.22, 1.45, 0.15));
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), cloakMat, 0.22, 1.45, 0.15));

  return g;
}

function makeNpcHealer() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xa88868 });
  const dressMat = new THREE.MeshLambertMaterial({ color: 0x3a2a2a });
  const shawlMat = new THREE.MeshLambertMaterial({ color: 0x6a3a3a });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });

  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.55, 12), dressMat, -0.11, 0.28, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.55, 12), dressMat, 0.11, 0.28, 0));
  g.add(makeFeet(darkWoodMat));

  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.75, 14), dressMat, 0, 0.6, 0));
  g.add(mesh(new THREE.BoxGeometry(0.4, 0.5, 0.26), dressMat, 0, 1.05, 0));
  g.add(mesh(new THREE.BoxGeometry(0.45, 0.42, 0.3), shawlMat, 0, 1.1, -0.02));
  g.add(mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 16), shawlMat, 0, 1.32, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10), dressMat, -0.24, 1.05, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10), dressMat, 0.24, 1.05, 0));
  g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat, -0.24, 0.79, 0));
  g.add(mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat, 0.24, 0.79, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 10), skinMat, 0, 1.34, 0));

  const face = makeFace(skinMat, hairMat, { hair: true });
  face.position.set(0, 1.45, 0);
  g.add(face);

  const bun = mesh(new THREE.SphereGeometry(0.06, 10, 8), hairMat, 0, 1.4, -0.12);
  g.add(bun);

  return g;
}

function makeNpcVillager() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshLambertMaterial({ color: 0x9a8060 });
  const shirtMat = new THREE.MeshLambertMaterial({ color: 0x5a4a2a });
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x2a1a0a });

  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.75, 12), pantsMat, -0.13, 0.375, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.75, 12), pantsMat, 0.13, 0.375, 0));
  g.add(makeFeet(darkWoodMat));

  g.add(mesh(new THREE.BoxGeometry(0.5, 0.72, 0.28), shirtMat, 0, 1.1, 0));
  g.add(mesh(new THREE.BoxGeometry(0.52, 0.08, 0.3), darkWoodMat, 0, 0.78, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 10), shirtMat, -0.32, 1.1, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.65, 10), shirtMat, 0.32, 1.1, 0));
  g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat, -0.32, 0.76, 0));
  g.add(mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat, 0.32, 0.76, 0));

  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), skinMat, 0, 1.5, 0));

  const face = makeFace(skinMat, hairMat, { hair: true, beard: true });
  face.position.set(0, 1.64, 0);
  g.add(face);

  return g;
}

function makeNote() {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshLambertMaterial({
    color: 0xe8d8b0,
    side: THREE.DoubleSide,
    emissive: 0x3a2a10,
    emissiveIntensity: 0.35,
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), paperMat);
  paper.rotation.x = -Math.PI / 2;
  paper.position.y = 0.014;
  g.add(paper);
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x2a1a0a, side: THREE.DoubleSide });
  const positions = [
    [-0.12, 0.24],
    [-0.06, 0.2],
    [0, 0.22],
    [0.06, 0.18],
    [0.12, 0.16],
  ];
  for (let i = 0; i < positions.length; i++) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(positions[i][1], 0.012), inkMat);
    l.rotation.x = -Math.PI / 2;
    l.position.set(i % 2 === 0 ? 0 : 0.02, 0.016, positions[i][0]);
    g.add(l);
  }
  return g;
}

function makeMatchbox() {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshLambertMaterial({
    color: 0x7a4422,
    emissive: 0x2a1408,
    emissiveIntensity: 0.3,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.08), boxMat);
  box.position.y = 0.02;
  g.add(box);
  const labelMat = new THREE.MeshLambertMaterial({
    color: 0xe8c878,
    emissive: 0x3a2a08,
    emissiveIntensity: 0.3,
  });
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.004, 0.05), labelMat);
  label.position.set(0.005, 0.041, 0);
  g.add(label);
  const stripeMat = new THREE.MeshLambertMaterial({ color: 0x2a0a05 });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.042, 0.082), stripeMat);
  stripe.position.set(-0.06, 0.02, 0);
  g.add(stripe);
  return g;
}

function makeKey() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0xb88848,
    emissive: 0x2a1808,
    emissiveIntensity: 0.35,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), mat);
  stem.position.y = -0.03;
  g.add(stem);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.02), mat);
  tooth.position.set(0.03, -0.08, 0);
  g.add(tooth);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.02), mat);
  tooth2.position.set(0.02, -0.05, 0);
  g.add(tooth2);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffcc88, transparent: true, opacity: 0.12 }),
  );
  glow.position.y = 0.04;
  g.add(glow);
  return g;
}

function makeArtifact() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0x8a7a5a,
    emissive: 0x2a1a0a,
    emissiveIntensity: 0.4,
  });
  const geo = new THREE.IcosahedronGeometry(0.11, 1);
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.14;
  m.rotation.set(0.5, 0.8, 0.3);
  g.add(m);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffcc88, transparent: true, opacity: 0.15 }),
  );
  glow.position.y = 0.14;
  g.add(glow);
  return g;
}

function makeBottleAlcohol() {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0x6a3a1a,
    emissive: 0x3a1a08,
    emissiveIntensity: 0.6,
  });
  const body = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.36, 12), glassMat, 0, 0.18, 0);
  g.add(body);
  const neck = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.12, 10), glassMat, 0, 0.42, 0);
  g.add(neck);
  const cork = mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8),
    new THREE.MeshLambertMaterial({ color: 0xa88a4a, emissive: 0x3a2a08, emissiveIntensity: 0.4 }),
    0,
    0.5,
    0,
  );
  g.add(cork);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffaa44, transparent: true, opacity: 0.35 }),
  );
  glow.position.y = 0.2;
  g.add(glow);
  const light = new THREE.PointLight(0xffaa55, 0.5, 2.5, 2);
  light.position.y = 0.25;
  light.castShadow = false;
  g.add(light);
  return g;
}

function makeTobaccoPouch() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0x8a6a3a,
    emissive: 0x3a2a10,
    emissiveIntensity: 0.5,
  });
  const body = mesh(new THREE.SphereGeometry(0.14, 12, 10), mat, 0, 0.13, 0);
  body.scale.set(1, 0.9, 1);
  g.add(body);
  const tie = mesh(
    new THREE.TorusGeometry(0.08, 0.014, 6, 14),
    new THREE.MeshLambertMaterial({ color: 0x3a2a1a }),
    0,
    0.22,
    0,
  );
  tie.rotation.x = Math.PI / 2;
  g.add(tie);
  const top = mesh(new THREE.SphereGeometry(0.08, 10, 8), mat, 0, 0.26, 0);
  g.add(top);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.3 }),
  );
  glow.position.y = 0.14;
  g.add(glow);
  const light = new THREE.PointLight(0xffcc66, 0.5, 2.5, 2);
  light.position.y = 0.2;
  light.castShadow = false;
  g.add(light);
  return g;
}

const BUILDERS = {
  barrel: makeBarrel,
  crate: makeCrate,
  candle: makeCandle,
  door: makeDoor,
  rock: makeRock,
  tree: makeTree,
  torch: makeTorch,
  lantern: makeLantern,
  lamp: makeLamp,
  brazier: makeBrazier,
  npc_keeper: makeNpcKeeper,
  npc_maid: makeNpcMaid,
  npc_stranger: makeNpcStranger,
  npc_healer: makeNpcHealer,
  npc_villager: makeNpcVillager,
  note: makeNote,
  matchbox: makeMatchbox,
  key: makeKey,
  artifact: makeArtifact,
  bottle_alcohol: makeBottleAlcohol,
  tobacco_pouch: makeTobaccoPouch,
};

Object.assign(PREFAB_META, {
  lighter: {
    label: 'зажигалка',
    inspectable: true,
    pickable: true,
    icon: 'generic',
    itemId: 'lighter',
    itemName: 'Отцовская зажигалка',
    itemDesc: 'Инициалы на потёртой латуни. Заменяет спички, пока есть бензин.',
  },
  fuel: {
    label: 'бензин',
    inspectable: true,
    pickable: true,
    consumeOnly: true,
    icon: 'bottle',
    itemName: 'Бензин для зажигалки',
    itemDesc: 'Хватит на шесть прикуриваний.',
    onCollect: { fuel: 6 },
  },
  chest: { label: 'шкатулка мельника', interactType: 'story' },
  heart: { label: 'Сердце Тьмы', interactType: 'story' },
});
const sharedMaterials = new Set([
  woodMat,
  darkWoodMat,
  lightWoodMat,
  metalMat,
  brightMetalMat,
  coalMat,
  flameMat,
  glowMat,
]);
for (const m of sharedMaterials) m.userData.shared = true;
let haloTexture;
let flameTexture;
function makeFlameTexture() {
  if (flameTexture) return flameTexture;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 10, 0, 123);
  g.addColorStop(0, 'rgba(255,156,46,0)');
  g.addColorStop(0.25, 'rgba(255,170,56,0.6)');
  g.addColorStop(0.7, 'rgba(255,220,126,0.95)');
  g.addColorStop(1, 'rgba(255,192,100,0)');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(30, 6);
  x.bezierCurveTo(50, 47, 61, 83, 44, 110);
  x.bezierCurveTo(33, 132, 7, 114, 13, 91);
  x.bezierCurveTo(28, 61, 33, 45, 30, 6);
  x.fill();
  x.fillStyle = 'rgba(255,241,186,0.7)';
  x.beginPath();
  x.ellipse(31, 94, 9, 18, 0, 0, 7);
  x.fill();
  flameTexture = new THREE.CanvasTexture(c);
  flameTexture.colorSpace = THREE.SRGBColorSpace;
  flameTexture.userData.shared = true;
  return flameTexture;
}
function makeHalo() {
  if (haloTexture) return haloTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,224,151,0.7)');
  g.addColorStop(0.2, 'rgba(240,173,80,0.25)');
  g.addColorStop(1, 'rgba(240,143,50,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  haloTexture = new THREE.CanvasTexture(c);
  haloTexture.userData.shared = true;
  return haloTexture;
}
const upgraded = new WeakMap();
function upgradeMaterial(m) {
  if (!m || m.isMeshBasicMaterial || m.isMeshStandardMaterial) return m;
  if (upgraded.has(m)) return upgraded.get(m);
  const out = new THREE.MeshStandardMaterial({
    color: m.color,
    map: m.map,
    emissive: m.emissive,
    emissiveIntensity: m.emissiveIntensity,
    roughness: 0.86,
    transparent: m.transparent,
    opacity: m.opacity,
    side: m.side,
    flatShading: m.flatShading,
  });
  if ([woodMat, darkWoodMat, lightWoodMat].includes(m)) out.map = TEX.wood;
  if ([metalMat, brightMetalMat].includes(m)) {
    out.metalness = 0.75;
    out.roughness = 0.42;
  }
  out.userData.shared = sharedMaterials.has(m);
  upgraded.set(m, out);
  return out;
}
export function createModel(key) {
  const build = ART_BUILDERS[key] || BUILDERS[key];
  if (!build) return null;
  const g = build();
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (Array.isArray(o.material)) o.material = o.material.map(upgradeMaterial);
    else o.material = upgradeMaterial(o.material);
    o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial;
    o.receiveShadow = true;
  });
  if (g.userData.flame) {
    const old = g.userData.flame;
    const f = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeFlameTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    f.position.copy(old.position);
    f.scale.set(key === 'brazier' ? 0.32 : 0.13, key === 'brazier' ? 0.5 : 0.24, 1);
    f.userData.baseHeight = f.scale.y;
    f.visible = false;
    old.removeFromParent();
    old.geometry.dispose();
    g.add(f);
    g.userData.flame = f;
  }
  if (g.userData.glow) {
    const old = g.userData.glow;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeHalo(),
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.copy(old.position);
    halo.scale.setScalar(key === 'brazier' ? 1.5 : 0.65);
    halo.visible = false;
    old.removeFromParent();
    old.geometry.dispose();
    g.add(halo);
    g.userData.glow = halo;
  }
  const meta = PREFAB_META[key];
  if (meta) {
    if (meta.collidable) g.userData.collidable = true;
    if (meta.interactType) {
      g.userData.interactable = true;
      g.userData.interactType = meta.interactType;
    }
    if (meta.lightSource) g.userData.lightSource = true;
    if (meta.inspectable) {
      g.userData.inspectable = true;
      g.userData.interactable = true;
    }
    if (meta.pickable) g.userData.pickable = true;
    if (meta.artifact) g.userData.artifact = true;
    if (meta.label) g.userData.label = meta.label;
    if (meta.icon) g.userData.icon = meta.icon;
    if (meta.itemId) g.userData.itemId = meta.itemId;
    if (meta.itemName) g.userData.itemName = meta.itemName;
    if (meta.itemDesc) g.userData.itemDesc = meta.itemDesc;
    if (meta.onCollect) g.userData.onCollect = meta.onCollect;
    if (meta.inspectRot) g.userData.inspectRot = meta.inspectRot;
    if (meta.readable) g.userData.readable = true;
    if (meta.readText) g.userData.readText = meta.readText;
    if (meta.consumeOnly) g.userData.consumeOnly = true;
  }
  return g;
}
