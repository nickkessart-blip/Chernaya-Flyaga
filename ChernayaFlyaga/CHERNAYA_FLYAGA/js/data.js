export const CFG = {
  GRAVITY: -25,
  MOVE_SPEED: 4.0,
  RUN_SPEED: 6.5,
  EYE_HEIGHT: 1.7,
  PLAYER_RADIUS: 0.35,
  PLAYER_FEET_PADDING: 0.12,
  MOUSE_SENSITIVITY: 0.0022,
  FOG_COLOR: 0x1a1820,
  FOG_NEAR: 8,
  FOG_FAR: 55,
  AMBIENT_COLOR: 0x605880,
  AMBIENT_INTENSITY: 1.85,
  HEMI_SKY: 0x90aaff,
  HEMI_GROUND: 0x604838,
  HEMI_INTENSITY: 1.55,
  MOON_COLOR: 0xc8d8ff,
  MOON_INTENSITY: 2.8,
  CANDLE_COLOR: 0xffcc88,
  CANDLE_INTENSITY: 14,
  CANDLE_DISTANCE: 16,
  ROOM_SIZE: 20,
  ROOM_HEIGHT: 4,
  WALL_THICKNESS: 0.5,
  PLAYER_BOUND: 9.4,
  COLLIDER_CACHE_INTERVAL: 1.0,
  EXTINGUISHABLE: false,
};

export const QUALITY = {
  PIXEL_RATIO_MAX: 1.5,
  SHADOW_MAP_SIZE: 1024,
  SHADOWS_ENABLED: true,
  ANTIALIAS: true,
};

export const INTERACT = {
  RAY_LENGTH: 2.8,
  DOOR_OPEN_ANGLE: -Math.PI / 2,
  DOOR_SPEED: 4.0,
  TRIGGER_CHECK_INTERVAL: 0.15,
};

export const TOSHNOTA = {
  RISE_RATE: 0.2,
  FLASK_THRESHOLD: 30,
  GLOTOK_REDUCE: 40,
  FLASK_RESET_DURATION: 6.0,
  SLOW_FACTOR: 0.8,
  SLOW_DURATION: 6.0,
  ANIM_DURATION: 1.4,
  COOLDOWN: 25,
  EFFECT_SCALE: 0.7,
  CRISIS_AT: 100,
  CRISIS_RESULT: 70,
  CRISIS_HANGOVER_SPEED: 0.6,
  CRISIS_DRINK_TIME: 2.0,
  CRISIS_SLEEP_TIME: 3.0,
};

export const FLASK = {
  MAX_GLOTOK: 3,
  START_GLOTOK: 0,
};

export const TOBACCO = {
  START: 0,
};

export const INFECTION = {
  EDGE_START: 15,
  HEAVY_START: 60,
  CRITICAL_START: 90,
  HEAVY_SHAKE: 0.008,
  EDGE_OPACITY_MAX: 0.55,
  HEAVY_OPACITY_MAX: 0.45,
};

export const PIPE = {
  HOLD_MAX: 2.5,
  COOLDOWN_SHORT: 8,
  COOLDOWN_LONG: 20,
  COUGH_DURATION: 1.8,
  OUTLINE_COLOR: 0xffaa22,
  OUTLINE_SCALE: 1.055,
  SMOKE_RADIUS: 8,
  SMOKE_LIFETIME: 1.2,
  SMOKE_COUNT: 60,
  SMOKE_SPAWN_BATCH: 20,
  SMOKE_SPAWN_INTERVAL: 0.25,
};

export const MATCHES = {
  START_COUNT: 8,
  PIPE_USES_PER_MATCH: 3,
};

export const DIALOGUE = {
  FADE_DURATION: 0.25,
  MAX_OPTIONS: 5,
};

export const INSPECT = {
  DISTANCE: 0.55,
  ROTATE_SPEED: 0.006,
  LERP_SPEED: 8,
  ACCEPT_DELAY: 220,
};

export const KEYS = {
  W: 'KeyW',
  A: 'KeyA',
  S: 'KeyS',
  D: 'KeyD',
  SHIFT: 'ShiftLeft',
  SHIFT_R: 'ShiftRight',
  E: 'KeyE',
  F: 'KeyF',
  G: 'KeyG',
  DIGIT1: 'Digit1',
  DIGIT2: 'Digit2',
  DIGIT3: 'Digit3',
  DIGIT4: 'Digit4',
  DIGIT5: 'Digit5',
  TAB: 'Tab',
  J: 'KeyJ',
  O: 'KeyO',
  ESC: 'Escape',
};

export function tryLock(canvas) {
  if (!canvas || document.pointerLockElement === canvas) return;
  try {
    const result = canvas.requestPointerLock();
    if (result?.catch) result.catch(() => {});
  } catch {}
}
