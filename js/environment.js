import * as THREE from 'three';
import { TEX, seeded } from './textures.js';
import { createModel } from './models.js';
import { GameState } from './gameState.js';
const Y = new THREE.Vector3(0, 1, 0);
export function buildEnvironment(root, data) {
  const r = seeded([...data.id].reduce((a, c) => a + c.charCodeAt(0) * 971, 0));
  const mats = {
    wood: new THREE.MeshStandardMaterial({ color: 0x62513d, map: TEX.wood, roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x302d25, map: TEX.wood, roughness: 0.9 }),
    stone: new THREE.MeshStandardMaterial({
      color: 0x888d7b,
      map: TEX.wall_stone,
      roughness: 0.93,
    }),
    roof: new THREE.MeshStandardMaterial({ color: 0x5c6761, map: TEX.roof, roughness: 0.82 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x504f43, metalness: 0.7, roughness: 0.5 }),
    window: new THREE.MeshBasicMaterial({ color: 0xd6a462 }),
    water: new THREE.MeshStandardMaterial({
      color: 0x132f2a,
      roughness: 0.17,
      metalness: 0.55,
      transparent: true,
      opacity: 0.87,
    }),
    grass: new THREE.MeshStandardMaterial({
      color: 0x414e3c,
      side: THREE.DoubleSide,
      roughness: 1,
    }),
  };
  function mesh(geo, m, p = [0, 0, 0]) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p);
    o.castShadow = o.receiveShadow = true;
    root.add(o);
    return o;
  }
  function box(s, p, m = mats.wood, collision = false) {
    const o = mesh(new THREE.BoxGeometry(...s), m, p);
    if (collision) o.userData.collidable = true;
    return o;
  }
  function beam(a, b, radius = 0.06, m = mats.dark) {
    const av = new THREE.Vector3(...a),
      bv = new THREE.Vector3(...b),
      v = bv.clone().sub(av);
    const o = mesh(new THREE.CylinderGeometry(radius, radius, v.length(), 6), m);
    o.position.copy(av.add(bv).multiplyScalar(0.5));
    o.quaternion.setFromUnitVectors(Y, v.normalize());
    return o;
  }
  function prop(id, x, y, z, rot = 0, scale = 1) {
    const o = createModel(id);
    o.position.set(x, y, z);
    o.rotation.y = rot;
    o.scale.setScalar(scale);
    root.add(o);
    return o;
  }
  function sign(text, p, rot = 0, w = 1.7, h = 0.55) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const cx = c.getContext('2d');
    cx.fillStyle = '#292b25';
    cx.fillRect(0, 0, 512, 160);
    cx.strokeStyle = '#b5a274';
    cx.lineWidth = 3;
    cx.strokeRect(8, 8, 496, 144);
    cx.font = '36px Georgia';
    cx.textAlign = 'center';
    cx.fillStyle = '#d3c6a5';
    cx.fillText(text, 256, 92);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const o = mesh(
      new THREE.BoxGeometry(w, h, 0.07),
      new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.88 }),
      p,
    );
    o.rotation.y = rot;
    return o;
  }
  function windowAt(x, y, z, w = 1, h = 1.3, rot = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rot;
    root.add(g);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.window);
    g.add(panel);
    for (const xx of [-w / 2, 0, w / 2]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.065, h + 0.1, 0.08), mats.dark);
      b.position.set(xx, 0, 0.02);
      g.add(b);
    }
    for (const yy of [-h / 2, 0, h / 2]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.065, 0.09), mats.dark);
      b.position.set(0, yy, 0.025);
      g.add(b);
    }
  }
  function cobbles(w, d, z = 0) {
    const geo = new THREE.BoxGeometry(0.43, 0.065, 0.31);
    const n = Math.floor(w / 0.47) * Math.floor(d / 0.35);
    const inst = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x6d7870, roughness: 0.47, metalness: 0.12 }),
      n,
    );
    const obj = new THREE.Object3D();
    let i = 0;
    for (let zz = -d / 2; zz < d / 2 - 0.35; zz += 0.35)
      for (let xx = -w / 2; xx < w / 2 - 0.47; xx += 0.47) {
        if (i >= n) continue;
        obj.position.set(xx + (Math.round(zz / 0.35) % 2) * 0.23, 0.01 + r() * 0.018, zz + z);
        obj.rotation.set(0, (r() - 0.5) * 0.055, 0);
        obj.scale.set(0.96 + r() * 0.07, 1, 0.9 + r() * 0.12);
        obj.updateMatrix();
        inst.setMatrixAt(i, obj.matrix);
        inst.setColorAt(i, new THREE.Color().setHSL(0.13 + r() * 0.05, 0.06, 0.22 + r() * 0.13));
        i++;
      }
    inst.count = i;
    inst.receiveShadow = true;
    root.add(inst);
  }
  function puddle(x, z, sx, sz) {
    const p = mesh(new THREE.CircleGeometry(1, 32), mats.water, [x, 0.059, z]);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(sx, sz, 1);
    p.castShadow = false;
  }
  function fence(x, z, w, rot = 0) {
    const g = new THREE.Group();
    root.add(g);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    for (let i = 0; i <= w; i += 0.55) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1 + r() * 0.2, 0.1), mats.dark);
      m.position.set(i - w / 2, 0.5, 0);
      g.add(m);
    }
    for (const y of [0.32, 0.8]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.1), mats.wood);
      m.position.y = y;
      g.add(m);
    }
  }
  function arch(z, x = 0, height = 4, width = 3.2) {
    for (const side of [-1, 1])
      box([0.52, height, 0.65], [x + (side * width) / 2, height / 2, z], mats.stone, true);
    for (let j = 0; j < 11; j++) {
      const a = (j / 10) * Math.PI;
      const b = box(
        [0.5, 0.55, 0.7],
        [x + (Math.cos(a) * width) / 2, height + Math.sin(a) * 1.15, z],
        mats.stone,
      );
      b.rotation.z = a - Math.PI / 2;
    }
  }
  const animated = [];
  if (['alley', 'village', 'swamp'].includes(data.id)) {
    const moon = mesh(
      new THREE.SphereGeometry(1.2, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xb5c9b2 }),
      [-14, 20, -38],
    );
    moon.castShadow = false;
    const starPos = new Float32Array(160 * 3);
    for (let i = 0; i < 160; i++) {
      starPos.set([(r() - 0.5) * 140, 18 + r() * 35, -45 - r() * 30], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    root.add(
      new THREE.Points(
        sg,
        new THREE.PointsMaterial({
          color: 0xc8d0ba,
          size: 0.065,
          fog: false,
          transparent: true,
          opacity: 0.6,
        }),
      ),
    );
  }
  if (data.id === 'alley') {
    cobbles(7.5, 19);
    puddle(1.4, 1.2, 1.3, 0.6);
    puddle(-0.5, -4, 1.6, 0.6);
    prop('house', -6.8, 0, -3, 0.12, 1.25);
    prop('house', 6.8, 0, -3, -0.12, 1.25);
    for (const x of [-7.8, 7.8]) prop('house', x, 0, 7, Math.PI, 1.25);
    for (const x of [-9, -6, -3, 0, 3, 6, 9]) box([0.17, 4.8, 0.18], [x, 2.4, -9.45], mats.dark);
    for (const y of [0.55, 3.7, 4.8]) box([20, 0.16, 0.2], [0, y, -9.42], mats.dark);
    windowAt(-3.2, 2, -9.35);
    windowAt(3.2, 2, -9.35);
    for (const side of [-1, 1]) box([0.3, 2.5, 0.24], [side * 0.82, 1.25, -9.28], mats.dark);
    box([1.95, 0.25, 0.28], [0, 2.55, -9.28], mats.dark);
    sign('ПЬЯНЫЙ ГУСЬ', [0, 3.3, -9.15], 0, 3, 0.65);
    for (const x of [-2, 2]) beam([x, 4.6, -9.4], [0, 6.5, -9.4], 0.09);
    box([5, 0.18, 2], [0, 3.8, -9.2], mats.roof).rotation.x = 0.13;
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) fence(side * 4.7, j * 5, 3, Math.PI / 2);
  }
  if (data.id === 'tavern' || data.id === 'house' || data.id === 'mill') {
    const size = data.id === 'tavern' ? 14 : 12;
    for (let z = -size / 2; z < size / 2; z += 1.8)
      box([size, 0.18, 0.18], [0, 3.65, z], mats.dark);
    for (const x of [-size / 2 + 0.35, size / 2 - 0.35])
      for (const z of [-size / 2 + 0.3, 0, size / 2 - 0.3])
        box([0.2, 3.8, 0.22], [x, 1.9, z], mats.dark);
    box([size, 0.16, size], [0, 3.9, 0], mats.wood);
    if (data.id === 'tavern') {
      windowAt(-6.72, 2, -1, 1.5, 1.6, Math.PI / 2);
      windowAt(2.8, 2, -6.72, 1.3, 1.3);
      sign('ДОЛГИ ПОМНИМ', [0, 2.6, -6.68]);
      for (const x of [-3, 0, 3]) {
        box([2.5, 0.12, 0.4], [x, 2, -6.65]);
        for (let j = 0; j < 5; j++) {
          const o = prop('bottle_alcohol', x - 1 + j * 0.4, 2.07, -6.6, 0, 0.63);
          o.userData = {};
        }
      }
      const mantle = box([1.9, 0.2, 0.9], [-5.6, 1.6, -5.8], mats.stone);
      box([1.8, 0.5, 0.8], [-5.6, 3.45, -5.8], mats.stone);
      box([1.2, 1.7, 0.3], [-5.6, 2.5, -6.5], mats.stone);
      sign('ПЬЯНЫЙ ГУСЬ', [0, 3.1, -6.67], 0, 2.8, 0.5);
    }
    if (data.id === 'mill') {
      const wheel = new THREE.Group();
      wheel.position.set(-4, 1.7, -1);
      root.add(wheel);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.14, 8, 32), mats.wood);
      wheel.add(rim);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.12), mats.dark);
        sp.rotation.z = a;
        wheel.add(sp);
      }
      animated.push({ type: 'wheel', obj: wheel });
      box([1.9, 0.18, 1.9], [2.2, 0.65, -2.5], mats.stone, true);
      mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.25, 24), mats.stone, [2.2, 0.89, -2.5]);
      for (let i = 0; i < 8; i++) {
        const b = mesh(
          new THREE.SphereGeometry(0.38, 12, 8),
          new THREE.MeshStandardMaterial({ color: 0x887e60, roughness: 1 }),
          [4.6 + (i % 2) * 0.5, 0.35 + Math.floor(i / 4) * 0.45, -4.8 + (i % 4) * 0.5],
        );
        b.scale.set(0.8, 1, 0.75);
      }
      windowAt(0, 2.5, -5.72, 1, 1.4);
    }
    if (data.id === 'house') {
      windowAt(0, 2, -5.72, 1.3, 1.6);
      sign('НЕ ВЕРЬ ГОЛОСУ', [-2.7, 2.3, -5.7], 0, 2, 0.5);
    }
  }
  if (data.id === 'village') {
    cobbles(4, 29);
    for (const side of [-1, 1])
      for (const z of [-7, 7]) prop('house', side * 7, 0, z, side === 1 ? -0.1 : 0.1, 1.1);
    const ring = mesh(
      new THREE.CylinderGeometry(1.05, 1.18, 1.05, 20, 1, true),
      mats.stone,
      [0, 0.525, 0],
    );
    ring.userData.collidable = true;
    const dark = mesh(
      new THREE.CircleGeometry(0.96, 24),
      new THREE.MeshBasicMaterial({ color: 0x070e0b }),
      [0, 0.12, 0],
    );
    dark.rotation.x = -Math.PI / 2;
    for (const x of [-1.2, 1.2]) box([0.17, 2.7, 0.17], [x, 1.35, 0], mats.wood, true);
    beam([-1.25, 2.3, 0], [1.25, 2.3, 0], 0.12);
    box([3, 0.12, 2.1], [0, 2.9, 0], mats.roof).rotation.z = 0.1;
    sign('МЕЛЬНИЦА →', [10.7, 1.7, -1.6], -0.2);
    sign('← ПЬЯНЫЙ ГУСЬ', [-10.8, 1.7, -1.5], 0.15);
    sign('БОЛОТО', [0, 2, -13.7], 0, 1.8, 0.6);
    for (const z of [-12, 12]) {
      fence(-8, z, 10);
      fence(8, z, 10);
    }
    puddle(4, -1, 1.4, 0.7);
    puddle(-3, 3, 1, 0.5);
  }
  if (data.id === 'swamp') {
    const water = mesh(new THREE.PlaneGeometry(55, 55, 1, 1), mats.water, [0, -0.015, 0]);
    water.rotation.x = -Math.PI / 2;
    water.castShadow = false;
    for (let z = -17; z < 18; z += 0.48) {
      const x = Math.sin(z * 0.18) * 0.6;
      box([2.8, 0.08, 0.42], [x, 0.012, z], mats.wood).rotation.y = (r() - 0.5) * 0.03;
    }
    for (const x of [-1.5, 1.5])
      for (let z = -16; z < 18; z += 4.5) box([0.12, 1.1, 0.12], [x, 0.4, z], mats.dark);
    for (let i = 0; i < 35; i++) {
      const x = (r() > 0.5 ? 1 : -1) * (4 + r() * 20),
        z = (r() - 0.5) * 48;
      prop('dead_tree', x, 0, z, r() * 6, 0.8 + r() * 0.6);
    }
    for (const x of [-3.5, 3.5]) {
      box([1.2, 4, 1.2], [x, 2, -19], mats.stone);
      box([0.9, 1.5, 0.9], [x, 4.6, -19], mats.stone);
      mesh(new THREE.ConeGeometry(0.9, 1.8, 4), mats.roof, [x, 6.2, -19]);
    }
    arch(-17.5, 0, 3, 3.4);
  }
  if (data.id === 'monastery') {
    for (const z of [-7, 0, 7]) arch(z, 0, 4.5, 7.5);
    box([17, 0.3, 23], [0, 6, 0], mats.dark);
    for (const x of [-6, 6])
      for (const z of [-6, 0, 6]) {
        box([0.45, 5.4, 0.5], [x, 2.7, z], mats.stone, true);
      }
    for (const x of [-2, 2]) {
      box([0.6, 3, 0.1], [x, 2.8, -10.6], mats.window);
      box([1.5, 0.2, 0.12], [x, 3.4, -10.5], mats.dark);
    }
    sign('ПАМЯТЬ — ПОСЛЕДНИЙ СВЕТ', [0, 3, -10.6], 0, 4, 0.5);
    for (const z of [-5, -2, 1, 4])
      for (const x of [-3.4, 3.4]) {
        box([2.3, 0.12, 0.65], [x, 0.5, z], mats.wood, true);
        box([2.3, 0.65, 0.08], [x, 0.78, z + 0.28], mats.dark);
      }
  }
  if (data.id === 'catacombs') {
    for (const z of [-12, -6, 0, 6, 12]) arch(z, 0, 2.4, 5);
    box([12, 0.3, 30], [0, 4.1, 0], mats.stone);
    cobbles(4, 29);
  }
  if (data.id === 'heart') {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 10;
      const x = Math.sin(a) * 7,
        z = Math.cos(a) * 7;
      box([0.7, 5.5, 0.7], [x, 2.75, z], mats.stone, true);
    }
    const dais = mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.18, 32), mats.stone, [0, 0, -2]);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 3.5;
      beam(
        [Math.sin(a) * 5, 0, Math.cos(a) * 5 - 2],
        [Math.sin(a) * 1.2, 4.7, Math.cos(a) * 1.2 - 2],
        0.08,
        mats.dark,
      );
    }
  }
  const outdoor = ['alley', 'village', 'swamp'].includes(data.id);
  const count = outdoor ? 160 : 75,
    points = new Float32Array(count * 3),
    base = [];
  for (let i = 0; i < count; i++) {
    const p = [
      (r() - 0.5) * data.playerBound * 2,
      0.2 + r() * 3.5,
      (r() - 0.5) * data.playerBound * 2,
    ];
    points.set(p, i * 3);
    base.push(p);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const particles = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: outdoor ? 0xaec4a3 : 0xd2b784,
      size: outdoor ? 0.035 : 0.017,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  root.add(particles);
  if (outdoor) {
    const grassGeo = new THREE.PlaneGeometry(0.17, 0.65),
      grass = new THREE.InstancedMesh(grassGeo, mats.grass, 650),
      d = new THREE.Object3D();
    for (let i = 0; i < 650; i++) {
      let x = (r() - 0.5) * data.playerBound * 2,
        z = (r() - 0.5) * data.playerBound * 2;
      if (Math.abs(x) < 3.8) x += x < 0 ? -4 : 4;
      d.position.set(x, 0.25, z);
      d.rotation.set(0, r() * Math.PI, 0);
      d.scale.setScalar(0.55 + r() * 0.7);
      d.updateMatrix();
      grass.setMatrixAt(i, d.matrix);
    }
    grass.receiveShadow = true;
    root.add(grass);
  }
  const npcs = [];
  root.traverse((o) => {
    if (o.userData.interactType === 'npc') npcs.push({ o, y: o.position.y, rot: o.rotation.y });
  });
  const rats = [];
  if (data.id === 'mill')
    for (let i = 0; i < 9; i++) {
      const o = prop('rat', -4 + i * 0.16, 0, -4, r() * 6);
      rats.push(o);
    }
  return {
    update(dt, time, player) {
      for (const a of animated) if (a.type === 'wheel') a.obj.rotation.z += dt * 0.08;
      for (let i = 0; i < count; i++) {
        points[i * 3 + 1] = base[i][1] + Math.sin(time * 0.25 + i) * 0.13;
        points[i * 3] = base[i][0] + Math.sin(time * 0.12 + i) * 0.14;
      }
      geo.attributes.position.needsUpdate = true;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        n.o.position.y = n.y + Math.sin(time * 1.5 + i) * 0.005;
        if (player && player.pos.distanceTo(n.o.position) < 4.5)
          n.o.rotation.y = Math.atan2(player.pos.x - n.o.position.x, player.pos.z - n.o.position.z);
      }
      if (GameState.flag('box_opened') && !GameState.flag('mill_escaped'))
        for (let i = 0; i < rats.length; i++) {
          const o = rats[i];
          if (player) {
            const dx = player.pos.x - o.position.x,
              dz = player.pos.z - o.position.z;
            const l = Math.hypot(dx, dz);
            if (l > 0.6) {
              o.position.x += (dx / l) * dt * 1.6;
              o.position.z += (dz / l) * dt * 1.6;
              o.rotation.y = Math.atan2(-dx, -dz);
            }
          }
        }
      root.traverse((o) => {
        if (o.userData.core) {
          const k = 1 + Math.sin(time * 2.6) * 0.055;
          o.userData.core.scale.set(0.85 * k, 1.35 * k, 0.8 * k);
          o.userData.core.rotation.y = time * 0.1;
        }
      });
    },
  };
}
