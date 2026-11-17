import * as THREE from 'three';
import { INTERACT } from './data.js';
import { Keybinds } from './keybinds.js';
import { GameState } from './gameState.js';
export class InteractionManager {
  constructor(scene, camera, player, triggers, matches, lightManager, ui, audio) {
    Object.assign(this, { scene, camera, player, matches, lightManager, ui, audio });
    this.triggers = triggers || [];
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = INTERACT.RAY_LENGTH;
    this.center = new THREE.Vector2();
    this.targetsDirty = true;
    this.targets = [];
    this.currentTarget = null;
    this.triggerTimer = 0;
    this.hintEl = document.getElementById('action-hint');
    this.crosshairEl = document.getElementById('crosshair');
    player.onInteract = () => this.onInteract();
  }
  setRoot(root) {
    this.root = root;
    this.markDirty();
  }
  setTriggers(t) {
    this.triggers = t || [];
    this.triggerTimer = 0;
  }
  reset() {
    this.currentTarget = null;
    this.targets = [];
    this.root = null;
    this.targetsDirty = true;
    this.setHint(null);
  }
  markDirty() {
    this.targetsDirty = true;
  }
  rebuildTargets() {
    this.targets = [];
    this.root?.traverse((o) => {
      if (
        o.isMesh &&
        !o.userData._isOutline &&
        (Array.isArray(o.material) || o.material?.visible !== false)
      )
        this.targets.push(o);
    });
    this.targetsDirty = false;
  }
  findInteractable(obj) {
    let o = obj;
    while (o && o !== this.root) {
      if (o.userData?.interactable || o.userData?.inspectable) return o;
      o = o.parent;
    }
    return null;
  }
  castRay() {
    if (this.targetsDirty) this.rebuildTargets();
    this.camera.updateMatrixWorld(true);
    this.raycaster.setFromCamera(this.center, this.camera);
    const hits = this.raycaster.intersectObjects(this.targets, false);
    for (const hit of hits) {
      if (!hit.object.visible || hit.object.userData._isOutline) continue;
      const obj = this.findInteractable(hit.object);
      if (obj) return obj;
      if (hit.object.material?.transparent && hit.object.material.opacity < 0.5) continue;
      return null;
    }
    return null;
  }
  setHint(text) {
    this.hintEl.textContent = text || '';
    this.hintEl.classList.toggle('visible', !!text);
    this.crosshairEl.classList.toggle('active', !!text);
  }
  onInteract() {
    if (this.player.frozen) return;
    const obj = this.castRay();
    if (!obj) return;
    this.currentTarget = obj;
    const u = obj.userData;
    if (u.inspectable) {
      this.onInspect?.(obj);
      return;
    }
    if (u.interactType === 'door') {
      if (u.requires && !GameState.flag(u.requires)) {
        this.ui.showSubtitle(u.lockedText || 'Заперто.', 4);
        return;
      }
      this.audio?.playSFX('door_open');
      this.onGoto?.(u.goto, obj);
      return;
    }
    if (u.interactType === 'npc') {
      this.onNpc?.(obj);
      return;
    }
    if (u.interactType === 'story') {
      this.onStory?.(u.event, obj);
      return;
    }
    if (u.interactType === 'light') {
      const result = this.lightManager.toggle(obj);
      this.ui.showSubtitle(
        result === 'no_matches'
          ? 'Нечем зажечь. Нужны спички или зажигалка с бензином.'
          : result === 'on'
            ? 'Огонь ещё держится.'
            : 'Свет гаснет.',
        3,
      );
      if (result === 'on') this.audio?.playSFX('match_light');
    }
  }
  update(dt) {
    this.currentTarget = this.castRay();
    const u = this.currentTarget?.userData;
    const key = Keybinds.codeToLabel(Keybinds.get('interact'));
    this.setHint(
      u
        ? key +
            ' · ' +
            (u.inspectable
              ? 'осмотреть ' + (u.label || 'предмет')
              : u.interactType === 'npc'
                ? 'говорить · ' + u.label
                : u.interactType === 'light'
                  ? (u.lit ? 'потушить ' : 'зажечь ') + u.label
                  : u.label || 'взаимодействовать')
        : null,
    );
    this.triggerTimer += dt;
    if (this.triggerTimer < INTERACT.TRIGGER_CHECK_INTERVAL) return;
    this.triggerTimer = 0;
    for (const t of this.triggers) {
      if (t.once && t.fired) continue;
      if (Math.hypot(this.player.pos.x - t.pos[0], this.player.pos.z - t.pos[2]) > t.radius)
        continue;
      t.fired = true;
      GameState.data.triggers[GameState.getLevel() + ':' + t.id] = true;
      if (t.action?.startsWith('showText:')) this.ui.showSubtitle(t.action.slice(9), 6);
    }
  }
}
