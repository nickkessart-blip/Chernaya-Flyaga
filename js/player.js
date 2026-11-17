import * as THREE from 'three';
import { CFG, tryLock } from './data.js';
import { Keybinds } from './keybinds.js';
import { collectColliders, resolveObstacles, clampToRoom } from './physics.js';
export class Player {
  constructor(camera, scene) {
    this.camera = camera;
    this.scene = scene;
    this.pos = new THREE.Vector3(0, CFG.EYE_HEIGHT, 5);
    this.vel = new THREE.Vector3();
    this.keys = {};
    this.yaw = 0;
    this.pitch = 0;
    this.locked = false;
    this.frozen = true;
    this.enabled = false;
    this.everLocked = false;
    this.speedMul = 1;
    this.bound = CFG.PLAYER_BOUND;
    this.onGround = true;
    this.mouseSensitivity = CFG.MOUSE_SENSITIVITY;
    this.invertY = false;
    this.stepTimer = 0;
    this.walkTime = 0;
    this.motion = true;
    this.camera.rotation.order = 'YXZ';
    const canvas = document.getElementById('game');
    const hint = document.getElementById('hint');
    const lock = () => {
      if (this.enabled && !this.frozen) {
        this.onUnlock?.();
        tryLock(canvas);
      }
    };
    canvas.addEventListener('click', lock);
    hint.addEventListener('click', lock);
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (this.locked && (this.frozen || !this.enabled)) {
        document.exitPointerLock();
        return;
      }
      this.keys = {};
      this.onPipeUp?.();
      if (this.locked) {
        this.everLocked = true;
        this.ignoreNextMouse = true;
        hint.style.display = 'none';
      } else if (was && this.enabled && !this.frozen) this.onAutoPause?.();
    });
    document.addEventListener('pointerlockerror', () => {
      if (this.enabled && !this.frozen) hint.style.display = 'flex';
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked || this.frozen) return;
      if (this.ignoreNextMouse) {
        this.ignoreNextMouse = false;
        return;
      }
      if (Math.abs(e.movementX) > innerWidth / 3 || Math.abs(e.movementY) > innerHeight / 3) return;
      this.yaw -= e.movementX * this.mouseSensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * this.mouseSensitivity * (this.invertY ? -1 : 1),
        -1.5,
        1.5,
      );
    });
    document.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.target.matches('input, textarea, select')) return;
      if (e.code === 'Escape' || e.code === Keybinds.get('pause')) {
        this.escapeHeld = true;
        if (!e.repeat) {
          e.preventDefault();
          this.onEscape?.();
        }
        return;
      }
      if (!this.enabled) return;
      if (Object.values(Keybinds.binds).includes(e.code) || e.code === 'Tab') e.preventDefault();
      if (e.repeat) return;
      if (e.code === Keybinds.get('inventory')) {
        this.onInventory?.();
        return;
      }
      if (e.code === Keybinds.get('settings')) {
        this.onSettings?.();
        return;
      }
      if (!this.locked || this.frozen) return;
      this.keys[e.code] = true;
      if (e.code === Keybinds.get('interact')) this.onInteract?.();
      if (e.code === Keybinds.get('flask')) this.onFlask?.();
      if (e.code === Keybinds.get('pipe')) this.onPipeDown?.();
    });
    document.addEventListener('keyup', (e) => {
      if (e.code === 'Escape' || e.code === Keybinds.get('pause')) this.escapeHeld = false;
      this.keys[e.code] = false;
      if (e.code === Keybinds.get('pipe')) this.onPipeUp?.();
    });
    window.addEventListener('blur', () => {
      this.keys = {};
      this.onPipeUp?.();
      if (this.enabled && this.locked && !this.frozen) this.onAutoPause?.();
    });
    this.updateCamera();
  }
  freeze() {
    this.frozen = true;
    this.keys = {};
    this.onPipeUp?.();
    if (document.pointerLockElement) document.exitPointerLock();
  }
  resume() {
    this.frozen = false;
    this.keys = {};
    if (!this.enabled) return;
    const canvas = document.getElementById('game');
    document.getElementById('hint').style.display =
      document.pointerLockElement === canvas ? 'none' : 'flex';
    if (!this.escapeHeld) tryLock(canvas);
  }
  setBound(b) {
    this.bound = b ?? CFG.PLAYER_BOUND;
  }
  setPosition(x, y, z, yaw = 0, pitch = 0) {
    this.pos.set(x, CFG.EYE_HEIGHT, z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = pitch;
    this.stepTimer = 0;
    this.updateCamera();
  }
  refreshColliders() {
    this.collidersCache = collectColliders(this.scene);
  }
  update(dt) {
    if (!this.locked || this.frozen || !this.enabled) {
      this.updateCamera();
      return;
    }
    const mx =
      (this.keys[Keybinds.get('right')] ? 1 : 0) - (this.keys[Keybinds.get('left')] ? 1 : 0);
    const mz =
      (this.keys[Keybinds.get('forward')] ? 1 : 0) - (this.keys[Keybinds.get('back')] ? 1 : 0);
    const len = Math.hypot(mx, mz);
    const running = !!(
      this.keys[Keybinds.get('run')] ||
      (Keybinds.get('run') === 'ShiftLeft' && this.keys.ShiftRight)
    );
    const speed = (running ? CFG.RUN_SPEED : CFG.MOVE_SPEED) * this.speedMul;
    const vx = len ? ((-Math.sin(this.yaw) * mz + Math.cos(this.yaw) * mx) / len) * speed * dt : 0;
    const vz = len ? ((-Math.cos(this.yaw) * mz - Math.sin(this.yaw) * mx) / len) * speed * dt : 0;
    const count = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vz)) / 0.12));
    const boxes = this.collidersCache || [];
    for (let i = 0; i < count; i++) {
      this.pos.x += vx / count;
      resolveObstacles(this.pos, CFG.PLAYER_RADIUS, 0.12, CFG.EYE_HEIGHT, boxes);
      this.pos.z += vz / count;
      resolveObstacles(this.pos, CFG.PLAYER_RADIUS, 0.12, CFG.EYE_HEIGHT, boxes);
      clampToRoom(this.pos, this.bound);
    }
    this.pos.y = CFG.EYE_HEIGHT;
    if (len) {
      this.walkTime += dt * (running ? 11 : 7);
      this.stepTimer += dt;
    } else this.stepTimer = 0;
    if (this.stepTimer > (running ? 0.31 : 0.49)) {
      this.stepTimer = 0;
      this.onStep?.(running);
    }
    this.updateCamera();
  }
  updateCamera() {
    this.camera.position.copy(this.pos);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    if (this.isMoving() && this.motion) this.camera.position.y += Math.sin(this.walkTime) * 0.014;
  }
  isMoving() {
    return (
      !this.frozen &&
      this.locked &&
      ['forward', 'back', 'left', 'right'].some((x) => this.keys[Keybinds.get(x)])
    );
  }
  forwardVector() {
    return this.camera.getWorldDirection(new THREE.Vector3());
  }
}
