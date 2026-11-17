import * as THREE from 'three';
import { INSPECT } from './data.js';
import { Keybinds } from './keybinds.js';
import { GameState } from './gameState.js';
import { disposeTree } from './levelLoader.js';
export class InspectManager {
  constructor(camera, player, inventory, matches, interaction) {
    Object.assign(this, { camera, player, inventory, matches, interaction });
    this.active = false;
    this.el = document.getElementById('inspect');
    this.nameEl = document.getElementById('inspect-name');
    this.descEl = document.getElementById('inspect-desc');
    document.addEventListener('mousemove', (e) => {
      if (this.active) {
        this.pivot.rotation.y += e.movementX * 0.007;
        this.pivot.rotation.x += e.movementY * 0.007;
      }
    });
    document.addEventListener('keydown', (e) => {
      if (!this.active || e.repeat || performance.now() < this.acceptAt) return;
      if (e.code === Keybinds.get('interact')) {
        e.preventDefault();
        this.collect();
      }
    });
    document.getElementById('inspect-accept').addEventListener('click', () => this.collect());
    document.getElementById('inspect-back').addEventListener('click', () => this.close());
  }
  start(obj) {
    if (this.active || this.player.frozen || !obj?.userData.inspectable) return;
    this.active = true;
    this.obj = obj;
    this.origin = {
      parent: obj.parent,
      pos: obj.position.clone(),
      rot: obj.rotation.clone(),
      scale: obj.scale.clone(),
    };
    this.player.freeze();
    this.player.onPipeUp?.();
    obj.removeFromParent();
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    obj.scale.setScalar(1);
    const bounds = new THREE.Box3().setFromObject(obj),
      size = bounds.getSize(new THREE.Vector3()),
      center = bounds.getCenter(new THREE.Vector3());
    const scale = 0.35 / Math.max(size.x, size.y, size.z, 0.01);
    obj.scale.setScalar(scale);
    obj.position.copy(center.multiplyScalar(-scale));
    this.pivot = new THREE.Group();
    this.pivot.position.set(0, 0.015, -0.65);
    this.pivot.add(obj);
    this.camera.add(this.pivot);
    this.acceptAt = performance.now() + INSPECT.ACCEPT_DELAY;
    this.nameEl.textContent = obj.userData.itemName || obj.userData.label;
    this.descEl.textContent = obj.userData.itemDesc || '';
    document.getElementById('inspect-hint').textContent =
      Keybinds.codeToLabel(Keybinds.get('interact')) + ' — взять · мышь — вращать · Esc — вернуть';
    this.el.classList.add('visible');
    document.body.classList.add('overlay-open', 'inspecting');
  }
  collect() {
    if (!this.active || !this.obj || performance.now() < this.acceptAt) return;
    const obj = this.obj,
      ud = obj.userData,
      id = ud.itemId;
    if (!ud.pickable) {
      this.close();
      return;
    }
    let partial = false;
    if (ud.consumeOnly) {
      const effects = ud.onCollect || {};
      if (effects.alcohol) {
        const left = GameState.data.resourceLeft[id] ?? effects.alcohol;
        const taken = this.matches.addAlcohol(left);
        if (!taken) {
          this.interaction.ui.showSubtitle('Фляга полна. Оставлю бутылку здесь.', 3);
          return;
        }
        GameState.data.resourceLeft[id] = left - taken;
        partial = left > taken;
        this.interaction.ui.showSubtitle(
          'Во фляге ' +
            this.matches.flaskGlotki +
            ' из 3 глотков.' +
            (partial ? ' В бутылке ещё осталось.' : ''),
          3,
        );
      } else if (effects.tobacco) this.matches.addTobacco(effects.tobacco);
      else if (effects.matches) this.matches.addMatch(effects.matches);
      else if (effects.fuel) this.matches.addFuel(effects.fuel);
    } else {
      this.inventory.add({
        id,
        name: ud.itemName || ud.label,
        desc: ud.itemDesc || '',
        icon: ud.icon || 'generic',
        readable: !!ud.readable,
        readText: ud.readText || '',
        noteIndex: ud.noteIndex,
      });
      if (id === 'lighter') {
        this.matches.hasLighter = true;
        this.matches.updateHud();
      }
    }
    if (!partial) GameState.markItemPicked(id);
    if (partial) {
      this.restore();
    } else {
      obj.removeFromParent();
      disposeTree(obj);
    }
    this.obj = null;
    this.endActive();
    this.interaction.markDirty();
    this.player.refreshColliders();
    this.onCollected?.(id, !partial);
  }
  restore() {
    if (!this.obj) return;
    const o = this.obj;
    o.removeFromParent();
    this.origin.parent?.add(o);
    o.position.copy(this.origin.pos);
    o.rotation.copy(this.origin.rot);
    o.scale.copy(this.origin.scale);
  }
  close() {
    if (!this.active) return;
    this.restore();
    this.obj = null;
    this.endActive();
  }
  endActive() {
    this.pivot?.removeFromParent();
    this.active = false;
    this.el.classList.remove('visible');
    document.body.classList.remove('overlay-open', 'inspecting');
    this.player.resume();
  }
  update() {}
}
