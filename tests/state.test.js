import assert from 'node:assert/strict';
const values = new Map();
globalThis.localStorage = {
  getItem: (k) => values.get(k) ?? null,
  setItem: (k, v) => values.set(k, String(v)),
  removeItem: (k) => values.delete(k),
};
globalThis.document = { getElementById: () => null };
const { GameState } = await import('../js/gameState.js');
const { SaveManager } = await import('../js/save.js');
const { Matches } = await import('../js/matches.js');
const { Keybinds } = await import('../js/keybinds.js');
const { LightManager } = await import('../js/lightManager.js');
let count = 0;
const check = (name, fn) => {
  fn();
  count++;
  console.log('PASS', name);
};
const payload = {
  levelId: 'alley',
  state: GameState.exportAll(),
  playerPos: { x: 0, y: 1.7, z: 0, yaw: 0 },
  toshnota: 85,
  infection: 0,
  matches: 8,
  pipeCounter: 0,
  tobacco: 3,
  flaskGlotki: 2,
  inventory: [],
};
check('State does not silently restore stale legacy storage', () => {
  values.set('black_flask_state_v1', '{"act":5}');
  GameState.reset();
  assert.equal(GameState.getAct(), 0);
});
check('Act never regresses when backtracking', () => {
  GameState.setAct(4);
  GameState.setAct(1);
  assert.equal(GameState.getAct(), 4);
});
check('Independent resources have independent identities', () => {
  GameState.markItemPicked('alley_bottle_1');
  assert.equal(GameState.hasItem('tavern_bottle_1'), false);
});
check('State export is a deep copy', () => {
  const d = GameState.exportAll();
  d.flags.x = true;
  assert.equal(GameState.flag('x'), false);
});
check('State import fills missing containers', () => {
  GameState.importAll({ act: 3 });
  assert.deepEqual(GameState.data.resourceLeft, {});
});
check('Save round trip preserves exact zero position', () => {
  assert.equal(SaveManager.write(payload), true);
  assert.equal(SaveManager.read().playerPos.z, 0);
});
check('State and resources are one coherent snapshot', () => {
  assert.equal(SaveManager.read().flaskGlotki, 2);
  assert.equal(SaveManager.read().toshnota, 85);
});
check('Previous good save survives malformed primary', () => {
  SaveManager.write({ ...payload, toshnota: 44 });
  values.set('black_flask_save_v1', '{');
  assert.equal(SaveManager.read().toshnota, 85);
});
check('A corrupt save cannot prevent writing a new valid one', () => {
  assert.equal(SaveManager.write(payload), true);
});
check('Invalid level is rejected', () => {
  assert.equal(SaveManager.validate({ ...payload, version: 2, levelId: 'missing' }), null);
});
check('Non-finite position is rejected', () => {
  assert.equal(
    SaveManager.validate({ ...payload, version: 2, playerPos: { ...payload.playerPos, x: NaN } }),
    null,
  );
});
check('Future save version is rejected', () => {
  assert.equal(SaveManager.validate({ ...payload, version: 99 }), null);
});
check('Resource values are clamped on import', () => {
  const s = SaveManager.validate({ ...payload, version: 1, flaskGlotki: 100, tobacco: -5 });
  assert.equal(s.flaskGlotki, 3);
  assert.equal(s.tobacco, 0);
});
check('Deleting a save removes both current and backup', () => {
  SaveManager.delete();
  assert.equal(SaveManager.has(), false);
});
const m = new Matches();
check('Full flask refuses to destroy bottle contents', () => {
  m.flaskGlotki = 3;
  assert.equal(m.addAlcohol(2), 0);
});
check('Partial refill reports exact consumed amount', () => {
  m.flaskGlotki = 2;
  assert.equal(m.addAlcohol(3), 1);
  assert.equal(m.flaskGlotki, 3);
});
check('One match provides exactly three pipe uses', () => {
  m.count = 1;
  m.pipeCounter = 0;
  assert.equal(m.trySpendForPipe(), true);
  assert.equal(m.trySpendForPipe(), true);
  assert.equal(m.trySpendForPipe(), true);
  assert.equal(m.trySpendForPipe(), false);
});
check('Lighter consumes fuel and then falls back to matches', () => {
  m.hasLighter = true;
  m.fuel = 1;
  m.count = 1;
  assert.equal(m.trySpendForPipe(), true);
  assert.equal(m.fuel, 0);
  assert.equal(m.count, 1);
  assert.equal(m.trySpendForPipe(), true);
  assert.equal(m.count, 0);
});
check('Key reassignment swaps conflicting bindings', () => {
  Keybinds.reset();
  Keybinds.set('forward', 'KeyS');
  assert.equal(Keybinds.get('forward'), 'KeyS');
  assert.equal(Keybinds.get('back'), 'KeyW');
  assert.equal(new Set(Object.values(Keybinds.binds)).size, 11);
});
check('Escape remains available as a universal exit', () => {
  Keybinds.set('interact', 'Escape');
  assert.equal(Keybinds.get('interact'), 'KeyE');
});
check('Rebinding pause cannot assign Escape to an interaction', () => {
  Keybinds.reset();
  assert.equal(Keybinds.set('pause', 'KeyE'), false);
  assert.equal(Keybinds.get('interact'), 'KeyE');
  assert.equal(Keybinds.get('pause'), 'Escape');
});
check('Light state restores instead of resetting to the map default', () => {
  GameState.reset();
  const lm = new LightManager(null, m);
  const obj = { userData: { uid: 'test:light', lit: true, light: { intensity: 0 } } };
  lm.register(obj);
  lm.toggle(obj);
  assert.equal(obj.userData.lit, false);
  const next = { userData: { uid: 'test:light', lit: true, light: { intensity: 5 } } };
  lm.register(next);
  assert.equal(next.userData.lit, false);
});
console.log(`${count} state and resource tests passed`);
