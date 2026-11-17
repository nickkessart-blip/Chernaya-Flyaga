import * as THREE from 'three';
import { CFG } from './data.js';

export function applyGravity(vel, dt) {
  vel.y += CFG.GRAVITY * dt;
}

export function resolveFloor(pos, vel, radius, colliders, prevEyeY) {
  let floorEyeY = CFG.EYE_HEIGHT;
  const eyeY = pos.y;
  const prev = prevEyeY !== undefined ? prevEyeY : eyeY;

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    if (pos.x + radius < box.min.x || pos.x - radius > box.max.x) continue;
    if (pos.z + radius < box.min.z || pos.z - radius > box.max.z) continue;
    const topEyeY = box.max.y + CFG.EYE_HEIGHT;
    if (topEyeY > prev + 0.05) continue;
    if (topEyeY > floorEyeY) floorEyeY = topEyeY;
  }

  if (eyeY <= floorEyeY) {
    pos.y = floorEyeY;
    if (vel.y < 0) vel.y = 0;
    return true;
  }
  return false;
}

export function clampToRoom(pos, bound) {
  if (pos.x < -bound) pos.x = -bound;
  if (pos.x > bound) pos.x = bound;
  if (pos.z < -bound) pos.z = -bound;
  if (pos.z > bound) pos.z = bound;
}

const _tmpBox = new THREE.Box3();

function collectRecursive(obj, list) {
  if (!obj) return;
  if (obj.userData && obj.userData.collidable) {
    _tmpBox.setFromObject(obj);
    if (!_tmpBox.isEmpty()) {
      list.push(_tmpBox.clone());
    }
  }
  const children = obj.children;
  for (let i = 0; i < children.length; i++) {
    collectRecursive(children[i], list);
  }
}

export function collectColliders(scene) {
  scene.updateMatrixWorld(false);
  const list = [];
  collectRecursive(scene, list);
  return list;
}

export function resolveObstacles(pos, radius, feetY, headY, colliders) {
  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    if (headY < box.min.y) continue;
    if (feetY >= box.max.y - 0.01) continue;

    const minX = box.min.x - radius;
    const maxX = box.max.x + radius;
    const minZ = box.min.z - radius;
    const maxZ = box.max.z + radius;

    if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
      const dl = pos.x - minX;
      const dr = maxX - pos.x;
      const db = pos.z - minZ;
      const dt = maxZ - pos.z;
      const m = Math.min(dl, dr, db, dt);
      if (m === dl) pos.x = minX;
      else if (m === dr) pos.x = maxX;
      else if (m === db) pos.z = minZ;
      else pos.z = maxZ;
    }
  }
}
