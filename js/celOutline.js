import * as THREE from 'three';
import { PIPE } from './data.js';

const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: PIPE.OUTLINE_COLOR,
  side: THREE.BackSide,
});

export function attachOutline(root) {
  if (root.userData._outlines) return;
  const added = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (o.userData._isOutline) return;
    const outline = new THREE.Mesh(o.geometry, OUTLINE_MAT);
    outline.scale.setScalar(PIPE.OUTLINE_SCALE);
    outline.userData._isOutline = true;
    outline.castShadow = false;
    outline.receiveShadow = false;
    o.add(outline);
    added.push(outline);
  });
  root.userData._outlines = added;
}

export function detachOutline(root) {
  if (!root.userData._outlines) return;
  const list = root.userData._outlines;
  for (let i = 0; i < list.length; i++) {
    const outline = list[i];
    if (outline.parent) outline.parent.remove(outline);
  }
  root.userData._outlines = null;
}
