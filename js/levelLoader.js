import * as THREE from 'three';
import { createModel } from './models.js';
import { tiledTexture } from './textures.js';
import { GameState } from './gameState.js';
import { buildEnvironment } from './environment.js';
export function disposeTree(root) {
  if (!root) return;
  const geos = new Set(),
    mats = new Set(),
    textures = new Set();
  root.traverse((o) => {
    if (o.geometry) geos.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.shared) continue;
      mats.add(m);
      for (const t of [m.map, m.bumpMap, m.normalMap, m.roughnessMap, m.alphaMap])
        if (t && !t.userData.shared) textures.add(t);
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
  root.removeFromParent();
}
export class LevelLoader {
  constructor(scene) {
    this.scene = scene;
    this.root = null;
    this.current = null;
    this.triggers = [];
    this.lightSources = [];
  }
  async fetch(id) {
    if (!/^[a-z_]+$/.test(id)) throw new Error('Неверное имя локации');
    const res = await fetch('./assets/maps/levels/' + id + '.json');
    if (!res.ok) throw new Error('Не удалось открыть локацию «' + id + '»');
    const d = await res.json();
    if (!d.spawn || !Array.isArray(d.props) || !Array.isArray(d.geometry))
      throw new Error('Повреждён файл локации');
    return d;
  }
  build(data) {
    this.current = data;
    this.root = new THREE.Group();
    this.root.name = 'level_' + data.id;
    this.lightSources = [];
    for (const g of data.geometry) {
      const s = g.size;
      const t = g.tex
        ? tiledTexture(
            g.tex,
            Math.max(s[0], s[2]) / 2,
            s[1] < 0.3 ? Math.min(s[0], s[2]) / 2 : s[1] / 2,
          )
        : null;
      if (t) t.userData.shared = false;
      const mat = new THREE.MeshStandardMaterial({
        map: t,
        color: g.color || '#ffffff',
        roughness: g.roughness ?? 0.86,
        metalness: g.metalness ?? 0,
      });
      const m = new THREE.Mesh(new THREE.BoxGeometry(...s), mat);
      m.position.set(...g.pos);
      if (g.rotY) m.rotation.y = g.rotY;
      m.castShadow = s[1] > 0.3;
      m.receiveShadow = true;
      m.userData.collidable = g.collide !== false;
      this.root.add(m);
    }
    for (let i = 0; i < data.props.length; i++) {
      const p = data.props[i];
      const itemId =
        p.itemId ||
        (['bottle_alcohol', 'tobacco_pouch', 'matchbox', 'note', 'artifact', 'fuel'].includes(
          p.model,
        )
          ? data.id + '_' + p.model + '_' + i
          : null);
      if (itemId && GameState.hasItem(itemId)) continue;
      if (p.requiresFlag && !GameState.flag(p.requiresFlag)) continue;
      if (p.hideFlag && GameState.flag(p.hideFlag)) continue;
      const m = createModel(p.model);
      if (!m) throw new Error('Неизвестная модель: ' + p.model);
      Object.assign(m.userData, p);
      delete m.userData.pos;
      if (itemId) m.userData.itemId = itemId;
      m.userData.uid = data.id + ':' + (p.id || i);
      m.position.set(...p.pos);
      m.rotation.y = p.rotY || 0;
      if (p.scale) m.scale.setScalar(p.scale);
      this.root.add(m);
      if (m.userData.lightSource) this.lightSources.push(m);
    }
    this.environment = buildEnvironment(this.root, data);
    this.triggers = (data.triggers || []).map((t) => ({
      ...t,
      fired: !!GameState.data.triggers[data.id + ':' + t.id],
    }));
    this.scene.add(this.root);
    this.root.updateMatrixWorld(true);
    return data;
  }
  async load(id) {
    return this.build(await this.fetch(id));
  }
  unload() {
    disposeTree(this.root);
    this.root = null;
    this.current = null;
    this.triggers = [];
    this.lightSources = [];
    this.environment = null;
  }
  update(dt, time, player) {
    this.environment?.update(dt, time, player);
  }
}
