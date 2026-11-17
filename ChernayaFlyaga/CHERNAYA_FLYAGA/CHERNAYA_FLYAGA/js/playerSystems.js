import * as THREE from 'three';
import { TOSHNOTA, PIPE, INFECTION } from './data.js';
import { attachOutline, detachOutline } from './celOutline.js';
import { GameState } from './gameState.js';

export class PlayerSystems {
  constructor(scene, renderer, handItems, player, ui, matches, audio, camera) {
    this.scene = scene;
    this.renderer = renderer;
    this.hands = handItems;
    this.player = player;
    this.ui = ui;
    this.matches = matches;
    this.audio = audio;
    this.camera = camera;

    this.toshnota = 0;
    this.infection = GameState.getInfection();

    this.flaskCooldown = 0;
    this.flaskAnimating = false;
    this.flaskReduceAmount = 0;
    this.flaskSlowRemaining = 0;

    this.calmRemaining = 0;
    this.pipeCooldown = 0;
    this.pipeHoldTimer = 0;
    this.pipeHolding = false;
    this.coughRemaining = 0;

    this.inCrisis = false;
    this.crisisPhase = 'idle';
    this.crisisTimer = 0;
    this.hangover = false;

    this.hudFlask = document.getElementById('hud-flask');
    this.hudPipe = document.getElementById('hud-pipe');
    this.flaskOverlay = document.getElementById('flask-overlay');
    this.toshnotaVignette = document.getElementById('toshnota-vignette');
    this.coughVignette = document.getElementById('cough-vignette');
    this.infectionEdge = document.getElementById('infection-edge');
    this.hangoverOverlay = document.getElementById('hangover-overlay');
    this.fadeEl = document.getElementById('fade');

    this.smoke = this.makeSmoke();
    this.scene.add(this.smoke);
    this.smokeActive = false;
    this.smokeSpawnTimer = 0;
    this.smokeSpawnIndex = 0;

    this.pipeLight = new THREE.PointLight(0xffaa55, 0, PIPE.SMOKE_RADIUS, 2);

    this._lastFlaskText = '';
    this._lastPipeText = '';
    this._lastVignetteOp = -1;
    this._lastInfectionEdgeOp = -1;
    this._flaskReady = false;

    player.onFlask = () => this.useFlask();
    player.onPipeDown = () => this.pipeDown();
    player.onPipeUp = () => this.pipeUp();

    if (this.ui) {
      this.ui.setToshnota(this.toshnota);
      this.ui.setInfection(this.infection);
    }
    this.applyInfectionOverlay();
  }

  makeSmoke() {
    const count = PIPE.SMOKE_COUNT;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const life = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] = -999;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8c8a8,
      size: 0.14,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.userData.vel = vel;
    points.userData.life = life;
    points.visible = false;
    points.frustumCulled = false;
    return points;
  }

  spawnSmokeBatch() {
    const geo = this.smoke.geometry;
    const pos = geo.attributes.position.array;
    const vel = this.smoke.userData.vel;
    const life = this.smoke.userData.life;
    const batch = PIPE.SMOKE_SPAWN_BATCH;
    const px = this.player.pos.x;
    const py = this.player.pos.y - 0.25;
    const pz = this.player.pos.z;
    for (let n = 0; n < batch; n++) {
      const i = this.smokeSpawnIndex;
      this.smokeSpawnIndex = (this.smokeSpawnIndex + 1) % PIPE.SMOKE_COUNT;
      pos[i * 3] = px + (Math.random() - 0.5) * 0.25;
      pos[i * 3 + 1] = py + Math.random() * 0.1;
      pos[i * 3 + 2] = pz + (Math.random() - 0.5) * 0.25;
      const a = Math.random() * Math.PI * 2;
      const s = 0.4 + Math.random() * 0.6;
      vel[i * 3] = Math.cos(a) * s;
      vel[i * 3 + 1] = 0.1 + Math.random() * 0.2;
      vel[i * 3 + 2] = Math.sin(a) * s;
      life[i] = PIPE.SMOKE_LIFETIME * (0.7 + Math.random() * 0.5);
    }
    geo.attributes.position.needsUpdate = true;
    this.smoke.visible = true;
    this.smokeActive = true;
  }

  updateSmoke(dt) {
    if (!this.smokeActive) return;
    const geo = this.smoke.geometry;
    const pos = geo.attributes.position.array;
    const vel = this.smoke.userData.vel;
    const life = this.smoke.userData.life;
    let anyAlive = false;
    for (let i = 0; i < PIPE.SMOKE_COUNT; i++) {
      if (life[i] <= 0) {
        pos[i * 3 + 1] = -999;
        continue;
      }
      anyAlive = true;
      life[i] -= dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      vel[i * 3] *= 1 - dt * 1.5;
      vel[i * 3 + 2] *= 1 - dt * 1.5;
    }
    geo.attributes.position.needsUpdate = true;
    if (!anyAlive && !this.pipeHolding) {
      this.smokeActive = false;
      this.smoke.visible = false;
    }
  }

  useFlask() {
    if (this.flaskCooldown > 0) return;
    if (this.flaskAnimating) return;
    if (this.inCrisis) return;

    if (this.matches.flaskGlotki <= 0) {
      if (this.ui) this.ui.showSubtitle('Пусто. Надо найти.', 2.5);
      return;
    }
    if (this.toshnota < TOSHNOTA.FLASK_THRESHOLD) {
      if (this.ui) this.ui.showSubtitle('Пока не тянет. Желудок и так справляется.', 2.5);
      return;
    }

    if (!this.matches.drinkGlotok()) return;

    this.flaskAnimating = true;
    this.flaskReduceAmount = TOSHNOTA.GLOTOK_REDUCE;
    this.flaskSlowRemaining = TOSHNOTA.SLOW_DURATION;
    this.flaskCooldown = TOSHNOTA.COOLDOWN;

    if (this.hangover) {
      this.hangover = false;
      this.player.speedMul = 1.0;
      if (this.hangoverOverlay) this.hangoverOverlay.classList.remove('visible');
    }

    this.hands.playFlask();
    if (this.flaskOverlay) this.flaskOverlay.classList.add('visible');
    if (this.audio) this.audio.playSFX('flask_drink');
    this.onDrink?.();
    this.onChanged?.();
  }

  pipeDown() {
    if (this.pipeCooldown > 0) return;
    if (this.pipeHolding) return;
    if (this.inCrisis) return;

    if (this.matches.tobaccoCount <= 0) {
      if (this.ui) this.ui.showSubtitle('Табак кончился. Трубка молчит.', 2.5);
      return;
    }
    if (!this.matches.canUsePipe()) {
      if (this.ui) this.ui.showSubtitle('Спичек нет. Нечем прикурить.', 2.5);
      return;
    }

    if (!this.matches.trySpendForPipe() || !this.matches.consumeTobacco()) return;
    this.pipeHolding = true;
    this.calmRemaining = 30;
    this.applyInfectionOverlay();
    this.onChanged?.();
    this.pipeHoldTimer = 0;
    this.smokeSpawnTimer = 0;
    this.hands.playPipe();
    this.attachArtifactOutlines();
    this.spawnSmokeBatch();

    if (!this.pipeLight.parent) this.scene.add(this.pipeLight);
    this.pipeLight.position.copy(this.player.pos);
    this.pipeLight.intensity = 3;
  }

  pipeUp() {
    if (!this.pipeHolding) return;
    const held = this.pipeHoldTimer;
    this.pipeHolding = false;
    this.hands.stopPipe();
    this.detachArtifactOutlines();

    if (this.pipeLight.parent) this.pipeLight.parent.remove(this.pipeLight);
    this.pipeLight.intensity = 0;

    this.calmRemaining = 30;
    this.applyInfectionOverlay();

    if (held >= PIPE.HOLD_MAX) {
      this.coughRemaining = PIPE.COUGH_DURATION;
      this.pipeCooldown = PIPE.COOLDOWN_LONG;
      this.addToshnota(20);
      if (this.coughVignette) this.coughVignette.classList.add('visible');
      if (this.ui) this.ui.showSubtitle('Кашель рвёт горло. В груди что-то шевелится.', 3.0);
      if (this.audio) this.audio.playSFX('pipe_cough');
    } else {
      this.pipeCooldown = PIPE.COOLDOWN_SHORT;
      if (this.audio) this.audio.playSFX('pipe_puff');
    }
    this.onChanged?.();
  }

  attachArtifactOutlines() {
    const targets = [];
    this.scene.traverse((o) => {
      if (!o.userData) return;
      if (
        (o.userData.artifact || o.userData.pickable) &&
        o.getWorldPosition(new THREE.Vector3()).distanceTo(this.player.pos) <= PIPE.SMOKE_RADIUS
      )
        targets.push(o);
    });
    for (let i = 0; i < targets.length; i++) attachOutline(targets[i]);
  }

  detachArtifactOutlines() {
    const targets = [];
    this.scene.traverse((o) => {
      if (o.userData && o.userData._outlines) targets.push(o);
    });
    for (let i = 0; i < targets.length; i++) detachOutline(targets[i]);
  }

  addToshnota(amount) {
    this.toshnota = Math.min(100, this.toshnota + amount);
    if (this.ui) this.ui.setToshnota(this.toshnota);
  }

  setInfection(v) {
    this.infection = Math.max(0, Math.min(100, v));
    GameState.setInfection(this.infection);
    if (this.ui) this.ui.setInfection(this.infection);
    this.applyInfectionOverlay();
  }

  applyInfectionOverlay() {
    if (!this.infectionEdge) return;
    let opacity = 0;
    if (this.calmRemaining > 0 || this.pipeHolding) {
      this.infectionEdge.style.opacity = '0';
      return;
    }
    if (this.infection >= INFECTION.HEAVY_START) {
      const k = (this.infection - INFECTION.HEAVY_START) / (100 - INFECTION.HEAVY_START);
      opacity = k * INFECTION.HEAVY_OPACITY_MAX;
    } else if (this.infection >= INFECTION.EDGE_START) {
      const k =
        (this.infection - INFECTION.EDGE_START) / (INFECTION.HEAVY_START - INFECTION.EDGE_START);
      opacity = k * 0.15;
    }
    this._lastInfectionEdgeOp = opacity;
    this.infectionEdge.style.opacity = String(opacity);
  }

  resetForLevel() {
    if (this.pipeHolding) this.pipeUp();
    this.detachArtifactOutlines();
    this.hands.reset?.();
    this.pipeHolding = false;
    this.pipeHoldTimer = 0;
    this.smokeSpawnTimer = 0;
    this.hands.stopPipe();
    if (this.pipeLight.parent) this.pipeLight.parent.remove(this.pipeLight);
    this.pipeLight.intensity = 0;
    this.smoke.visible = false;
    this.smokeActive = false;
  }

  resetAll(opts) {
    const o = opts || {};
    this.resetForLevel();
    this.calmRemaining = 0;
    this.toshnota = o.toshnota !== undefined ? o.toshnota : 0;
    this.flaskCooldown = 0;
    this.flaskAnimating = false;
    this.flaskReduceAmount = 0;
    this.flaskSlowRemaining = 0;
    this.pipeCooldown = 0;
    this.pipeHoldTimer = 0;
    this.pipeHolding = false;
    this.coughRemaining = 0;
    this.inCrisis = false;
    this.crisisPhase = 'idle';
    this.crisisTimer = 0;
    this.hangover = false;
    this.player.speedMul = 1.0;

    if (this.flaskOverlay) this.flaskOverlay.classList.remove('visible');
    if (this.coughVignette) this.coughVignette.classList.remove('visible');
    if (this.hangoverOverlay) this.hangoverOverlay.classList.remove('visible');
    if (this.fadeEl) this.fadeEl.classList.remove('visible');

    if (this.pipeLight.parent) this.pipeLight.parent.remove(this.pipeLight);
    this.pipeLight.intensity = 0;
    this.smoke.visible = false;
    this.smokeActive = false;
    this.hands.stopPipe();

    this._lastFlaskText = '';
    this._lastPipeText = '';
    this._lastVignetteOp = -1;
    this._lastInfectionEdgeOp = -1;
    this._flaskReady = false;
    if (this.hudFlask) this.hudFlask.classList.remove('ready');

    this.setInfection(o.infection !== undefined ? o.infection : 0);
    if (this.ui) this.ui.setToshnota(this.toshnota);
  }

  startCrisis() {
    this.inCrisis = true;
    this.crisisPhase = 'drink';
    this.crisisTimer = 0;
    this.player.freeze();

    if (this.matches.flaskGlotki > 0) {
      this.matches.flaskGlotki = 0;
      this.matches.updateHud();
      if (this.audio) this.audio.playSFX('flask_drink');
    }

    if (this.ui) this.ui.showSubtitle('Нет. Нет. Не сейчас. Не...', 3.0);
  }

  updateCrisis(dt) {
    this.crisisTimer += dt;

    if (this.crisisPhase === 'drink') {
      if (this.crisisTimer >= TOSHNOTA.CRISIS_DRINK_TIME) {
        this.crisisPhase = 'sleep';
        this.crisisTimer = 0;
        if (this.fadeEl) this.fadeEl.classList.add('visible');
      }
    } else if (this.crisisPhase === 'sleep') {
      if (this.crisisTimer >= TOSHNOTA.CRISIS_SLEEP_TIME) {
        this.crisisPhase = 'wake';
        this.crisisTimer = 0;
        this.toshnota = TOSHNOTA.CRISIS_RESULT;
        if (this.ui) this.ui.setToshnota(this.toshnota);
        this.hangover = true;
        this.player.speedMul = TOSHNOTA.CRISIS_HANGOVER_SPEED;
        if (this.fadeEl) this.fadeEl.classList.remove('visible');
      }
    } else if (this.crisisPhase === 'wake') {
      if (this.crisisTimer >= 0.8) {
        this.inCrisis = false;
        this.crisisPhase = 'idle';
        this.crisisTimer = 0;
        this.player.resume();
        this.onChanged?.();
        if (this.ui) this.ui.showSubtitle('...голова раскалывается. Что это было?', 4.0);
      }
    }
  }

  exportState() {
    const out = {};
    for (const key of [
      'flaskCooldown',
      'flaskReduceAmount',
      'flaskSlowRemaining',
      'pipeCooldown',
      'calmRemaining',
    ])
      out[key] = this[key];
    out.hangover = this.hangover;
    return out;
  }
  restoreState(d = {}) {
    for (const key of [
      'flaskCooldown',
      'flaskReduceAmount',
      'flaskSlowRemaining',
      'pipeCooldown',
      'calmRemaining',
    ])
      this[key] = Number.isFinite(d[key]) ? Math.max(0, Math.min(60, d[key])) : 0;
    this.hangover = !!d.hangover;
    this.applyInfectionOverlay();
  }
  update(dt) {
    if (this.calmRemaining > 0) {
      this.calmRemaining = Math.max(0, this.calmRemaining - dt);
      if (this.calmRemaining === 0) this.applyInfectionOverlay();
    }
    if (this.flaskCooldown > 0) this.flaskCooldown = Math.max(0, this.flaskCooldown - dt);
    if (this.pipeCooldown > 0) this.pipeCooldown = Math.max(0, this.pipeCooldown - dt);

    if (this.inCrisis) {
      this.updateCrisis(dt);
      this.applyCameraShake();
      this.updateHud();
      this.updateToshnotaVignette();
      return;
    }

    if (this.player.frozen && this.pipeHolding) this.pipeUp();

    if (this.toshnota < 100) {
      this.toshnota = Math.min(100, this.toshnota + TOSHNOTA.RISE_RATE * dt);
      if (this.ui) this.ui.setToshnota(this.toshnota);
    }

    if (this.flaskReduceAmount > 0) {
      const rate = TOSHNOTA.GLOTOK_REDUCE / TOSHNOTA.FLASK_RESET_DURATION;
      const delta = Math.min(rate * dt, this.flaskReduceAmount);
      this.toshnota = Math.max(0, this.toshnota - delta);
      this.flaskReduceAmount -= delta;
      if (this.ui) this.ui.setToshnota(this.toshnota);
    }

    if (this.toshnota >= TOSHNOTA.CRISIS_AT) {
      this.startCrisis();
      return;
    }

    if (this.flaskSlowRemaining > 0) {
      this.player.speedMul = TOSHNOTA.SLOW_FACTOR;
      this.flaskSlowRemaining = Math.max(0, this.flaskSlowRemaining - dt);
      if (this.flaskSlowRemaining === 0 && !this.hangover) this.player.speedMul = 1.0;
    }

    if (this.hangover) {
      this.player.speedMul = TOSHNOTA.CRISIS_HANGOVER_SPEED;
      if (this.hangoverOverlay) this.hangoverOverlay.classList.add('visible');
    }

    if (this.flaskCooldown <= TOSHNOTA.COOLDOWN - TOSHNOTA.ANIM_DURATION - 0.5) {
      if (this.flaskAnimating) {
        this.flaskAnimating = false;
        if (this.flaskOverlay) this.flaskOverlay.classList.remove('visible');
      }
    }

    if (this.pipeHolding) {
      this.pipeHoldTimer += dt;
      this.pipeLight.position.copy(this.player.pos);
      const flicker = 1 + Math.sin(this.pipeHoldTimer * 25) * 0.15;
      this.pipeLight.intensity = 3 * flicker;

      this.smokeSpawnTimer += dt;
      if (this.smokeSpawnTimer >= PIPE.SMOKE_SPAWN_INTERVAL) {
        this.smokeSpawnTimer = 0;
        this.spawnSmokeBatch();
      }

      if (this.pipeHoldTimer >= PIPE.HOLD_MAX) this.pipeUp();
    }

    this.updateSmoke(dt);

    if (this.coughRemaining > 0) {
      this.coughRemaining = Math.max(0, this.coughRemaining - dt);
      if (this.coughRemaining === 0 && this.coughVignette) {
        this.coughVignette.classList.remove('visible');
      }
    }

    if (!this.hangover && this.flaskSlowRemaining <= 0)
      this.player.speedMul = this.toshnota >= 85 ? 0.8 : this.toshnota >= 60 ? 0.9 : 1;
    this.applyCameraShake();
    this.updateHud();
    this.updateToshnotaVignette();
  }

  applyCameraShake() {
    if (!this.player.motion || this.calmRemaining > 0 || this.infection < INFECTION.HEAVY_START) {
      if (this.camera.rotation.z !== 0) this.camera.rotation.z = 0;
      return;
    }
    const k = (this.infection - INFECTION.HEAVY_START) / (100 - INFECTION.HEAVY_START);
    const intensity = k * INFECTION.HEAVY_SHAKE;
    this.camera.position.x += (Math.random() - 0.5) * intensity;
    this.camera.position.y += (Math.random() - 0.5) * intensity;
    this.camera.rotation.z = (Math.random() - 0.5) * intensity * 4;
  }

  updateHud() {
    if (this.hudFlask) {
      const ready =
        this.toshnota >= TOSHNOTA.FLASK_THRESHOLD &&
        this.flaskCooldown <= 0 &&
        this.matches.flaskGlotki > 0;
      if (ready !== this._flaskReady) {
        this._flaskReady = ready;
        if (ready) this.hudFlask.classList.add('ready');
        else this.hudFlask.classList.remove('ready');
      }

      let txt;
      if (this.matches.flaskGlotki <= 0) {
        this.hudFlask.classList.add('cooldown');
        this.hudFlask.classList.remove('active');
        txt = 'ПУСТО';
      } else if (this.flaskCooldown > 0) {
        this.hudFlask.classList.add('cooldown');
        this.hudFlask.classList.remove('active');
        txt = 'ФЛЯГА ' + Math.ceil(this.flaskCooldown);
      } else if (this.flaskReduceAmount > 0) {
        this.hudFlask.classList.remove('cooldown');
        this.hudFlask.classList.add('active');
        txt = 'ПЬЁТ';
      } else {
        this.hudFlask.classList.remove('cooldown', 'active');
        txt = 'ФЛЯГА';
      }
      if (txt !== this._lastFlaskText) {
        this.hudFlask.textContent = txt;
        this._lastFlaskText = txt;
      }
    }
    if (this.hudPipe) {
      let txt;
      if (this.matches.tobaccoCount <= 0) {
        this.hudPipe.classList.add('cooldown');
        this.hudPipe.classList.remove('active');
        txt = 'НЕТ ТАБАКА';
      } else if (this.pipeCooldown > 0) {
        this.hudPipe.classList.add('cooldown');
        this.hudPipe.classList.remove('active');
        txt = 'ТРУБКА ' + Math.ceil(this.pipeCooldown);
      } else if (this.pipeHolding) {
        this.hudPipe.classList.remove('cooldown');
        this.hudPipe.classList.add('active');
        const left = Math.max(0, PIPE.HOLD_MAX - this.pipeHoldTimer);
        txt = 'ДЫМ ' + left.toFixed(1);
      } else {
        this.hudPipe.classList.remove('cooldown', 'active');
        txt = 'ТРУБКА';
      }
      if (txt !== this._lastPipeText) {
        this.hudPipe.textContent = txt;
        this._lastPipeText = txt;
      }
    }
  }

  updateToshnotaVignette() {
    if (!this.toshnotaVignette) return;
    const k = this.toshnota / 100;
    const opacity = k * TOSHNOTA.EFFECT_SCALE;
    if (Math.abs(opacity - this._lastVignetteOp) < 0.005) return;
    this._lastVignetteOp = opacity;
    this.toshnotaVignette.style.opacity = String(opacity);
  }
}
