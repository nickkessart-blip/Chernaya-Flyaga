import * as THREE from 'three';
import { initTextures } from './textures.js';
import { Player } from './player.js';
import { InteractionManager } from './interaction.js';
import { PlayerSystems } from './playerSystems.js';
import { HandItems } from './handItems.js';
import { UI } from './ui.js';
import { Matches } from './matches.js';
import { LightManager } from './lightManager.js';
import { LevelLoader, disposeTree } from './levelLoader.js';
import { DialogueManager } from './dialogue.js';
import { Inventory } from './inventory.js';
import { InspectManager } from './inspect.js';
import { AudioManager } from './audio.js';
import { Settings } from './settings.js';
import { Pause } from './pause.js';
import { MainMenu } from './mainMenu.js';
import { Keybinds } from './keybinds.js';
import { SaveManager } from './save.js';
import { GameState } from './gameState.js';
import { Story } from './story.js';
import { createModel } from './models.js';
const $ = (id) => document.getElementById(id);
let scene,
  camera,
  renderer,
  player,
  interaction,
  systems,
  hands,
  ui,
  inspect,
  matches,
  lightManager,
  levelLoader,
  dialogue,
  inventory,
  audio,
  settings,
  pause,
  mainMenu,
  story;
let currentLevelId = null,
  loading = false,
  inGame = false,
  endingPhase = null,
  menuTime = 0,
  worldTime = 0,
  saveTimer = 0;
let ambient,
  hemi,
  moon,
  inspectLight,
  exposure = 1.15;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clock = new THREE.Clock();
function controls() {
  $('controls-hint').replaceChildren();
  for (const [a, t] of [
    ['forward', 'вперёд'],
    ['run', 'бег'],
    ['interact', 'взаимодействие'],
    ['flask', 'глоток'],
    ['pipe', 'трубка · держать'],
    ['inventory', 'вещи'],
    ['settings', 'настройки'],
  ]) {
    const s = document.createElement('span'),
      b = document.createElement('b');
    b.textContent = Keybinds.codeToLabel(Keybinds.get(a)) + ' ';
    s.append(b, document.createTextNode(t));
    $('controls-hint').append(s);
  }
}
function anyModal() {
  return (
    settings.open ||
    inventory.open ||
    dialogue.active ||
    inspect.active ||
    pause.open ||
    !!endingPhase
  );
}
function showError(e) {
  $('fatal').hidden = false;
  $('fatal-text').textContent = e instanceof Error ? e.message : String(e);
  $('loading').style.display = 'none';
  console.error(e);
}
async function init() {
  if (location.protocol === 'file:')
    throw new Error(
      'Откройте игру через start.bat или start.sh. Двойной клик по index.html не загружает модули и локации.',
    );
  renderer = new THREE.WebGLRenderer({
    canvas: $('game'),
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x152823);
  scene.fog = new THREE.Fog(0x152823, 8, 52);
  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.04, 110);
  scene.add(camera);
  ambient = new THREE.AmbientLight(0x9daea1, 0.6);
  hemi = new THREE.HemisphereLight(0xb5c9bd, 0x353b25, 0.85);
  moon = new THREE.DirectionalLight(0xc4d6cf, 1.5);
  moon.position.set(-8, 17, 7);
  moon.castShadow = true;
  Object.assign(moon.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
    near: 0.1,
    far: 65,
  });
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.04;
  scene.add(ambient, hemi, moon, moon.target);
  inspectLight = new THREE.PointLight(0xffe1b2, 0, 3, 2);
  camera.add(inspectLight);
  const fill = new THREE.PointLight(0xb8d3c6, 0.9, 4, 1.8);
  fill.position.set(0, 0.2, 0.3);
  camera.add(fill);
  initTextures();
  audio = new AudioManager(camera);
  await audio.loadAll([
    { key: 'tavern_music', category: 'music' },
    { key: 'dark_ambient', category: 'music' },
  ]);
  matches = new Matches();
  lightManager = new LightManager(scene, matches);
  levelLoader = new LevelLoader(scene);
  player = new Player(camera, scene);
  ui = new UI();
  dialogue = new DialogueManager(player, audio);
  inventory = new Inventory(player);
  settings = new Settings(player, audio);
  pause = new Pause(player, settings);
  mainMenu = new MainMenu();
  interaction = new InteractionManager(scene, camera, player, [], matches, lightManager, ui, audio);
  inspect = new InspectManager(camera, player, inventory, matches, interaction);
  hands = new HandItems(camera);
  systems = new PlayerSystems(scene, renderer, hands, player, ui, matches, audio, camera);
  story = new Story(ui, systems);
  player.onUnlock = () => audio.unlock();
  player.onStep = (run) => audio.playSFX(run ? 'step_run' : 'step');
  player.onEscape = handleEscape;
  player.onAutoPause = () => {
    if (inGame && !loading && !anyModal() && !systems.inCrisis) pause.openPanel();
  };
  player.onInventory = () => {
    if (inventory.open) {
      if (inventory.readerOpen) inventory.closeReader();
      else inventory.close();
    } else if (!loading && !anyModal() && !systems.inCrisis) inventory.openPanel();
  };
  player.onSettings = () => {
    if (settings.open) settings.close();
    else if (!loading && !anyModal() && !systems.inCrisis) settings.openPanel();
  };
  interaction.onGoto = (id, obj) => goto(id, obj);
  interaction.onNpc = (n) =>
    dialogue.start(n.userData.dialogueId, n, story.dialogueStart(n.userData.dialogueId));
  interaction.onInspect = (o) => inspect.start(o);
  interaction.onStory = (event, obj) => story.event(event, obj);
  inspect.onCollected = (id, complete) => story.collected(id, complete);
  inventory.onRead = (item) => story.read(item);
  dialogue.onNode = () => {
    story.refresh();
    autoSave();
  };
  dialogue.onEnd = () => {
    story.refresh();
    autoSave();
  };
  dialogue.onError = (text) => ui.showSubtitle(text, 4);
  lightManager.onChange = autoSave;
  systems.onChanged = autoSave;
  systems.onDrink = () => story.drink();
  story.onSave = autoSave;
  story.onHeart = showHeart;
  story.onBox = () => {
    const n = levelLoader.root?.children.find((o) => o.userData.dialogueId === 'mill_miller');
    if (n) {
      n.visible = false;
      n.userData.interactable = false;
      player.refreshColliders();
    }
    interaction.markDirty();
  };
  mainMenu.onNew = startNewGame;
  mainMenu.onContinue = continueGame;
  mainMenu.onSettings = () => {
    settings.openPanel();
    settings.onClose = () => {
      player.frozen = true;
    };
  };
  pause.onSave = () => pause.flashSave(autoSave() ? 'СОХРАНЕНО' : 'НЕ УДАЛОСЬ СОХРАНИТЬ');
  pause.onMenu = () => returnToMenu();
  settings.onQualityChange = applyQuality;
  setupPreferences();
  controls();
  applyQuality(settings.getQualityRatio());
  window.addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && inGame && !anyModal() && !loading) pause.openPanel(true);
  });
  window.addEventListener('pagehide', () => autoSave());
  $('game').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (inGame) autoSave();
    showError(
      new Error(
        'Графический контекст потерян. Сохранение записано, если браузер разрешил. Перезагрузите страницу.',
      ),
    );
  });
  await levelLoader.load('alley');
  levelLoader.lightSources.forEach((o) => lightManager.register(o));
  $('loading').style.display = 'none';
  mainMenu.refresh();
  window.__gameReady = true;
  if (new URLSearchParams(location.search).has('debug'))
    window.__game = {
      get player() {
        return player;
      },
      get systems() {
        return systems;
      },
      get resources() {
        return matches;
      },
      get loader() {
        return levelLoader;
      },
      get renderer() {
        return renderer;
      },
      get camera() {
        return camera;
      },
      get state() {
        return GameState;
      },
      get story() {
        return story;
      },
      get inventory() {
        return inventory;
      },
      get interaction() {
        return interaction;
      },
      get inspect() {
        return inspect;
      },
      get dialogue() {
        return dialogue;
      },
      get settings() {
        return settings;
      },
      get pause() {
        return pause;
      },
      get loading() {
        return loading;
      },
      startNewGame,
      continueGame,
      goto,
      loadLevel,
      autoSave,
      returnToMenu,
      showHeart,
      finishEnding,
    };
  animate();
}
function setupPreferences() {
  let p = {};
  try {
    p = JSON.parse(localStorage.getItem('black_flask_preferences')) || {};
  } catch {}
  player.mouseSensitivity = Number.isFinite(p.sensitivity)
    ? THREE.MathUtils.clamp(p.sensitivity, 0.00044, 0.0066)
    : 0.0022;
  player.invertY = !!p.invertY;
  player.motion = !(p.softCamera ?? matchMedia('(prefers-reduced-motion: reduce)').matches);
  exposure = Number.isFinite(p.brightness) ? THREE.MathUtils.clamp(p.brightness, 0.65, 1.8) : 1.15;
  $('set-motion').checked = !player.motion;
  $('set-brightness').value = exposure;
  $('set-brightness-val').textContent = exposure.toFixed(2);
  $('set-sens').value = player.mouseSensitivity / 0.0022;
  $('set-invert').checked = player.invertY;
  settings.refreshLabels();
  const save = () => {
    try {
      localStorage.setItem(
        'black_flask_preferences',
        JSON.stringify({
          sensitivity: player.mouseSensitivity,
          invertY: player.invertY,
          softCamera: !player.motion,
          brightness: exposure,
        }),
      );
    } catch {}
  };
  $('set-motion').addEventListener('change', () => {
    player.motion = !$('set-motion').checked;
    save();
  });
  $('set-brightness').addEventListener('input', () => {
    exposure = Number($('set-brightness').value);
    renderer.toneMappingExposure = exposure;
    $('set-brightness-val').textContent = exposure.toFixed(2);
    save();
  });
  $('set-sens').addEventListener('input', save);
  $('set-invert').addEventListener('change', save);
  renderer.toneMappingExposure = exposure;
}
function applyQuality(ratio) {
  if (!renderer) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, ratio));
  renderer.setSize(innerWidth, innerHeight);
  const shadows = ratio >= 1;
  renderer.shadowMap.enabled = shadows;
  moon.castShadow = shadows;
  renderer.shadowMap.needsUpdate = true;
}
function handleEscape() {
  if (settings.open) {
    settings.close();
    return;
  }
  if (inventory.readerOpen) {
    inventory.closeReader();
    return;
  }
  if (inventory.open) {
    inventory.close();
    return;
  }
  if (dialogue.active) {
    dialogue.end();
    return;
  }
  if (inspect.active) {
    inspect.close();
    return;
  }
  if (endingPhase === 'choose') {
    closeHeart();
    return;
  }
  if (endingPhase) return;
  if (pause.open) {
    pause.close();
    return;
  }
  if (inGame && !loading) pause.openPanel(true);
}
function applyAmbient(a) {
  scene.fog.color.set(a.fogColor);
  scene.background.set(a.fogColor);
  scene.fog.near = a.fogNear;
  scene.fog.far = a.fogFar;
  ambient.color.set(a.ambientColor);
  ambient.intensity = a.ambientIntensity;
  hemi.intensity = a.hemiIntensity ?? 0.7;
  moon.intensity = a.moonIntensity;
  renderer.shadowMap.needsUpdate = true;
}
function playLocation(data) {
  audio.stopAllAmbients();
  audio.stopMusic();
  if (data.audio?.ambient) audio.playAmbient(data.audio.ambient);
  if (data.audio?.music) audio.playMusic(data.audio.music);
}
function snapshot() {
  return {
    state: GameState.exportAll(),
    levelId: currentLevelId,
    playerPos: {
      x: player.pos.x,
      y: player.pos.y,
      z: player.pos.z,
      yaw: player.yaw,
      pitch: player.pitch,
    },
    toshnota: systems.toshnota,
    infection: systems.infection,
    matches: matches.count,
    pipeCounter: matches.pipeCounter,
    tobacco: matches.tobaccoCount,
    flaskGlotki: matches.flaskGlotki,
    fuel: matches.fuel,
    inventory: inventory.items.map((x) => ({ ...x })),
    systems: systems.exportState(),
  };
}
function autoSave() {
  if (!inGame || loading || !currentLevelId || systems.inCrisis || endingPhase === 'final')
    return false;
  return SaveManager.write(snapshot());
}
async function startNewGame() {
  if (loading) return;
  audio.unlock();
  GameState.reset();
  SaveManager.delete();
  matches.reset();
  inventory.items.length = 0;
  story.reset();
  systems.resetAll({ toshnota: 85, infection: 0 });
  endingPhase = null;
  mainMenu.hide();
  inGame = true;
  player.enabled = true;
  currentLevelId = null;
  await loadLevel('alley', null, null, true);
  autoSave();
}
async function continueGame() {
  if (loading) return;
  const save = SaveManager.read();
  if (!save) {
    await startNewGame();
    return;
  }
  audio.unlock();
  GameState.importAll(save.state);
  inventory.items = save.inventory.map((x) => ({ ...x }));
  matches.restore(save);
  systems.resetAll({ toshnota: save.toshnota, infection: save.infection });
  systems.restoreState(save.systems);
  story.reset();
  mainMenu.hide();
  inGame = true;
  player.enabled = true;
  currentLevelId = null;
  endingPhase = null;
  await loadLevel(save.levelId, save.playerPos, null, false);
  autoSave();
}
async function goto(id, obj) {
  if (loading || !inGame || !id) return;
  const state = GameState.exportAll(),
    oldTosh = systems.toshnota,
    oldInf = systems.infection;
  const destination = story.destination(id, currentLevelId);
  const ok = await loadLevel(destination, null, currentLevelId, true);
  if (!ok) {
    GameState.importAll(state);
    systems.toshnota = oldTosh;
    systems.setInfection(oldInf);
    story.refresh();
  }
}
async function loadLevel(
  id,
  overridePos = null,
  sourceId = null,
  saveAfter = true,
  resumeAfter = true,
) {
  if (loading) return false;
  loading = true;
  player.frozen = true;
  player.keys = {};
  systems.pipeUp();
  interaction.setHint(null);
  controls();
  $('loading-text').textContent = 'Ищем дорогу…';
  $('fade').classList.add('visible');
  const previous = levelLoader.current,
    oldPos = {
      x: player.pos.x,
      y: player.pos.y,
      z: player.pos.z,
      yaw: player.yaw,
      pitch: player.pitch,
    };
  try {
    const [data] = await Promise.all([levelLoader.fetch(id), sleep(320)]);
    interaction.reset();
    systems.resetForLevel();
    lightManager.clear();
    levelLoader.unload();
    levelLoader.build(data);
    levelLoader.lightSources.forEach((o) => lightManager.register(o));
    applyAmbient(data.ambient);
    playLocation(data);
    GameState.setAct(data.act);
    GameState.setLevel(id);
    currentLevelId = id;
    player.setBound(data.playerBound);
    const sp = overridePos || (sourceId && data.spawnFromDoor?.[sourceId]) || data.spawn;
    player.setPosition(sp.x, sp.y, sp.z, sp.yaw || 0, sp.pitch || 0);
    player.refreshColliders();
    interaction.setRoot(levelLoader.root);
    interaction.setTriggers(levelLoader.triggers);
    $('location-name').textContent = data.name;
    $('act-label').textContent =
      'АКТ ' +
      GameState.getAct() +
      ' · ' +
      (['ПРОЛОГ', 'РАБОТА', 'ЗАРАЖЕНИЕ', 'МЕТКА', 'СПУСК', 'СЕРДЦЕ'][GameState.getAct()] ||
        'ПАМЯТЬ');
    ui.subtitleTimer = 0;
    ui.subtitleEl.classList.remove('visible');
    story.entered(id);
    loading = false;
    $('fade').classList.remove('visible');
    $('loading').style.display = 'none';
    if (resumeAfter) player.resume();
    else player.freeze();
    if (saveAfter) autoSave();
    return true;
  } catch (e) {
    console.error(e);
    if (previous && levelLoader.current !== previous) {
      levelLoader.unload();
      lightManager.clear();
      levelLoader.build(previous);
      levelLoader.lightSources.forEach((o) => lightManager.register(o));
      interaction.setRoot(levelLoader.root);
      interaction.setTriggers(levelLoader.triggers);
      player.setBound(previous.playerBound);
      player.setPosition(oldPos.x, oldPos.y, oldPos.z, oldPos.yaw, oldPos.pitch);
      player.refreshColliders();
    }
    loading = false;
    $('fade').classList.remove('visible');
    $('loading').style.display = 'none';
    player.resume();
    ui.showSubtitle('Не удалось пройти дальше. ' + e.message, 7);
    return false;
  }
}
async function returnToMenu() {
  if (loading) return;
  autoSave();
  loading = true;
  inGame = false;
  endingPhase = null;
  $('ending').classList.remove('visible');
  pause.open = false;
  pause.el.classList.remove('visible');
  document.body.classList.remove('overlay-open');
  player.enabled = false;
  player.freeze();
  systems.resetAll({ toshnota: 0, infection: 0 });
  systems.updateToshnotaVignette();
  systems.updateHud();
  interaction.reset();
  audio.stopAllAmbients();
  audio.stopMusic();
  currentLevelId = null;
  $('fade').classList.add('visible');
  lightManager.clear();
  levelLoader.unload();
  try {
    await levelLoader.load('alley');
    levelLoader.lightSources.forEach((o) => lightManager.register(o));
    applyAmbient(levelLoader.current.ambient);
  } catch (e) {
    console.error(e);
  } finally {
    loading = false;
    mainMenu.show();
    $('fade').classList.remove('visible');
    $('hint').style.display = 'none';
  }
}
function addEndButton(text, fn, disabled = false) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = text;
  b.disabled = disabled;
  b.addEventListener('click', fn);
  $('ending-buttons').append(b);
}
function showHeart() {
  if (endingPhase) return;
  endingPhase = 'choose';
  player.freeze();
  $('ending').classList.add('visible');
  document.body.classList.add('overlay-open');
  $('ending-kicker').textContent = 'ПОСЛЕДНИЙ ВЫБОР';
  $('ending-title').textContent = 'Он никогда не был твоим дедом.';
  $('ending-text').textContent =
    '«Ты ведь помнишь меня», — говорит знакомый голос. Впервые ты понимаешь, откуда он взялся.';
  $('ending-buttons').replaceChildren();
  addEndButton('Уничтожить · вспомнить всё', () => finishEnding('destroy'), !story.canDestroy());
  addEndButton('Принять · больше не помнить', () => finishEnding('accept'));
  addEndButton('Отойти · я ещё не готов', closeHeart);
  const missing = [
    'job_accepted',
    'healer_truth',
    'father_truth',
    'stranger_truth',
    'monk_truth',
  ].filter((x) => !GameState.flag(x));
  const labels = {
    job_accepted: 'хозяин',
    healer_truth: 'знахарка',
    father_truth: 'письмо отца',
    stranger_truth: 'Странник',
    monk_truth: 'монах',
  };
  $('ending-hint').textContent = story.canDestroy()
    ? 'Все восемь свидетельств собраны. Ты услышал правду.'
    : 'Уничтожение требует 8 свидетельств (' +
      story.noteCount() +
      '/8) и ключевых разговоров.' +
      (missing.length
        ? ' Осталось: ' + missing.map((x) => labels[x]).join(', ') + '.'
        : ' Можно вернуться за записками.');
}
function closeHeart() {
  endingPhase = null;
  $('ending').classList.remove('visible');
  document.body.classList.remove('overlay-open');
  player.resume();
}
async function finishEnding(kind) {
  if (endingPhase !== 'choose' || (kind === 'destroy' && !story.canDestroy())) return;
  autoSave();
  endingPhase = 'transition';
  $('ending').classList.remove('visible');
  document.body.classList.remove('overlay-open');
  await loadLevel('tavern', { x: 0, y: 1.7, z: 3.5, yaw: 0 }, null, false, false);
  systems.resetAll({
    toshnota: kind === 'destroy' ? 0 : 70,
    infection: kind === 'destroy' ? 0 : 100,
  });
  if (kind === 'accept') {
    const remove = [];
    levelLoader.root.traverse((o) => {
      if (o.userData.interactType === 'npc') remove.push(o);
    });
    for (const o of remove) disposeTree(o);
    const shadow = createModel('npc_stranger');
    shadow.position.set(0, 0.5, -4);
    levelLoader.root.add(shadow);
    shadow.rotation.y = 0;
  }
  endingPhase = 'final';
  player.freeze();
  $('hint').style.display = 'none';
  $('ending').classList.add('visible');
  document.body.classList.add('overlay-open');
  $('ending-kicker').textContent = kind === 'destroy' ? 'КОНЕЦ · ПАМЯТЬ' : 'КОНЕЦ · СОГЛАСИЕ';
  $('ending-title').textContent =
    kind === 'destroy' ? 'Тишина принадлежит тебе.' : 'Теперь он говорит твоим голосом.';
  $('ending-text').textContent =
    kind === 'destroy'
      ? 'Белый свет. Таверна. Кто-то ставит перед тобой воду. Ты помнишь отца. Помнишь, что деда не было. В груди ничего не шевелится. Ни цикла. Ни чужого голоса. Просто утро.'
      : 'Фляга поднимается ко рту. Рука больше не слушается. В таверне пусто. На месте хозяина сидишь ты. Где-то в подворотне другой человек открывает глаза.';
  $('ending-buttons').replaceChildren();
  addEndButton('В главное меню', returnToMenu);
  $('ending-hint').textContent =
    'Сохранение перед выбором оставлено: можно вернуться и выбрать другой исход.';
}
let frames = 0,
  fpsTime = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  frames++;
  fpsTime += dt;
  if (fpsTime > 0.5) {
    settings.updateFps(frames / fpsTime);
    frames = 0;
    fpsTime = 0;
  }
  const active = inGame && !loading && !anyModal() && (player.locked || systems.inCrisis);
  if (active) {
    if (!systems.inCrisis) {
      player.update(dt);
      interaction.update(dt);
    } else player.updateCamera();
    systems.update(dt);
    story.update(dt);
    hands.update(dt, player.isMoving());
    ui.update(dt);
    worldTime += dt;
    saveTimer += dt;
    if (saveTimer > 30) {
      saveTimer = 0;
      autoSave();
    }
  }
  if (!inGame) {
    menuTime += dt;
    camera.position.set(-3.6 + Math.sin(menuTime * 0.08) * 0.18, 2.1, 6.3);
    camera.lookAt(0.9, 1.8, -6.5);
    worldTime += dt;
  }
  if (active || !inGame) {
    lightManager.update(dt);
    levelLoader.update(dt, worldTime, inGame ? player : null);
  }
  if (levelLoader.root) levelLoader.root.visible = !inspect.active;
  inspectLight.intensity = inspect.active ? 1.7 : 0;
  renderer.render(scene, camera);
}
init().catch(showError);
