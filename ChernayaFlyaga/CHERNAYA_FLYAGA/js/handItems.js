import * as THREE from 'three';
import { TOSHNOTA, PIPE } from './data.js';

function makeFlaskModel() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x141414,
    roughness: 0.3,
    metalness: 0.6,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), bodyMat);
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.06, 12), bodyMat);
  neck.position.y = 0.07;
  g.add(neck);
  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.018, 12),
    new THREE.MeshStandardMaterial({ color: 0x9a7a48, roughness: 0.95 }),
  );
  cork.position.y = 0.108;
  g.add(cork);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.061, 0.005, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.8, roughness: 0.35 }),
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.005;
  g.add(band);
  return g;
}

function makePipeModel() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x2a1a0a, roughness: 0.7 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x0f0f0f, roughness: 0.45 });

  const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.038, 10), mouthMat);
  bit.rotation.z = Math.PI / 2;
  bit.position.x = -0.055;
  g.add(bit);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.09, 10), woodMat);
  stem.rotation.z = Math.PI / 2;
  stem.position.x = 0.015;
  g.add(stem);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.038, 12), woodMat);
  bowl.position.x = 0.082;
  bowl.rotation.z = Math.PI / 2;
  g.add(bowl);

  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff6622 }),
  );
  ember.position.set(0.082, 0.014, 0);
  ember.userData.isEmber = true;
  g.add(ember);
  return g;
}

export class HandItems {
  constructor(camera) {
    this.camera = camera;

    this.flask = makeFlaskModel();
    this.pipe = makePipeModel();

    this.flaskHidden = new THREE.Vector3(-0.32, -0.55, -0.42);
    this.flaskUse = new THREE.Vector3(-0.06, -0.1, -0.22);
    this.pipeHidden = new THREE.Vector3(0.32, -0.55, -0.42);
    this.pipeUse = new THREE.Vector3(0.14, -0.14, -0.26);

    this.flask.position.copy(this.flaskHidden);
    this.flask.rotation.set(0, 0.6, 0.2);
    this.flask.visible = false;

    this.pipe.position.copy(this.pipeHidden);
    this.pipe.rotation.set(0, Math.PI / 2, -0.25);
    this.pipe.visible = false;

    this.flaskT = 0;
    this.flaskPhase = 'idle';
    this.pipeT = 0;
    this.pipePhase = 'idle';
    this.time = 0;
    this.sway = 0;
    this.bob = 0;

    camera.add(this.flask);
    camera.add(this.pipe);
  }

  reset() {
    this.flaskPhase = this.pipePhase = 'idle';
    this.flaskT = this.pipeT = 0;
    this.flask.visible = this.pipe.visible = false;
  }

  playFlask() {
    if (this.flaskPhase !== 'idle') return;
    this.flaskPhase = 'rise';
    this.flaskT = 0;
    this.flask.visible = true;
  }

  playPipe() {
    if (this.pipePhase !== 'idle') return;
    this.pipePhase = 'rise';
    this.pipeT = 0;
    this.pipe.visible = true;
  }

  stopPipe() {
    if (this.pipePhase === 'idle' || this.pipePhase === 'fall') return;
    this.pipePhase = 'fall';
  }

  update(dt, moving) {
    this.time += dt;
    this.sway = moving ? Math.sin(this.time * 3.0) * 0.004 : 0;
    this.bob = moving ? Math.sin(this.time * 6.0) * 0.007 : 0;

    this.updateFlask(dt);
    this.updatePipe(dt);
  }

  updateFlask(dt) {
    const riseDur = 0.35;
    const holdDur = TOSHNOTA.ANIM_DURATION;
    const fallDur = 0.4;

    if (this.flaskPhase === 'rise') {
      this.flaskT += dt;
      let k = Math.min(1, this.flaskT / riseDur);
      k = k * k * (3 - 2 * k);
      this.flask.position.lerpVectors(this.flaskHidden, this.flaskUse, k);
      this.flask.rotation.set(
        THREE.MathUtils.lerp(0, 1.35, k),
        THREE.MathUtils.lerp(0.6, 0.15, k),
        THREE.MathUtils.lerp(0.2, 0.05, k),
      );
      if (this.flaskT >= riseDur) {
        this.flaskPhase = 'hold';
        this.flaskT = 0;
      }
    } else if (this.flaskPhase === 'hold') {
      this.flaskT += dt;
      const shake = Math.sin(this.time * 30) * 0.003;
      this.flask.position.copy(this.flaskUse);
      this.flask.position.x += shake;
      this.flask.rotation.set(1.35, 0.15, 0.05);
      if (this.flaskT >= holdDur) {
        this.flaskPhase = 'fall';
        this.flaskT = 0;
      }
    } else if (this.flaskPhase === 'fall') {
      this.flaskT += dt;
      let k = Math.min(1, this.flaskT / fallDur);
      k = k * k * (3 - 2 * k);
      this.flask.position.lerpVectors(this.flaskUse, this.flaskHidden, k);
      this.flask.rotation.set(
        THREE.MathUtils.lerp(1.35, 0, k),
        THREE.MathUtils.lerp(0.15, 0.6, k),
        THREE.MathUtils.lerp(0.05, 0.2, k),
      );
      if (this.flaskT >= fallDur) {
        this.flaskPhase = 'idle';
        this.flaskT = 0;
        this.flask.visible = false;
      }
    }

    if (this.flask.visible) {
      this.flask.position.x += this.sway;
      this.flask.position.y += this.bob;
    }
  }

  updatePipe(dt) {
    const riseDur = 0.3;
    const fallDur = 0.35;

    if (this.pipePhase === 'rise') {
      this.pipeT += dt;
      let k = Math.min(1, this.pipeT / riseDur);
      k = k * k * (3 - 2 * k);
      this.pipe.position.lerpVectors(this.pipeHidden, this.pipeUse, k);
      this.pipe.rotation.set(
        THREE.MathUtils.lerp(0, -0.15, k),
        THREE.MathUtils.lerp(Math.PI / 2, Math.PI / 2 + 0.15, k),
        THREE.MathUtils.lerp(-0.25, -0.2, k),
      );
      if (this.pipeT >= riseDur) {
        this.pipePhase = 'hold';
        this.pipeT = 0;
      }
    } else if (this.pipePhase === 'hold') {
      const breathe = Math.sin(this.time * 2.5) * 0.004;
      this.pipe.position.copy(this.pipeUse);
      this.pipe.position.y += breathe;
      this.pipe.rotation.set(-0.15, Math.PI / 2 + 0.15, -0.2);
    } else if (this.pipePhase === 'fall') {
      this.pipeT += dt;
      let k = Math.min(1, this.pipeT / fallDur);
      k = k * k * (3 - 2 * k);
      this.pipe.position.lerpVectors(this.pipeUse, this.pipeHidden, k);
      this.pipe.rotation.set(
        THREE.MathUtils.lerp(-0.15, 0, k),
        THREE.MathUtils.lerp(Math.PI / 2 + 0.15, Math.PI / 2, k),
        THREE.MathUtils.lerp(-0.2, -0.25, k),
      );
      if (this.pipeT >= fallDur) {
        this.pipePhase = 'idle';
        this.pipeT = 0;
        this.pipe.visible = false;
      }
    }

    if (this.pipe.visible) {
      this.pipe.position.x -= this.sway;
      this.pipe.position.y += this.bob;
    }
  }
}
