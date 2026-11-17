const STORAGE_KEY = 'black_flask_keys_v1';

export const DEFAULT_BINDS = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  run: 'ShiftLeft',
  interact: 'KeyE',
  flask: 'KeyF',
  pipe: 'KeyG',
  inventory: 'Tab',
  settings: 'KeyO',
  pause: 'Escape',
};

const LABELS = {
  forward: 'Вперёд',
  back: 'Назад',
  left: 'Влево',
  right: 'Вправо',
  run: 'Бег',
  interact: 'Взаимодействие',
  flask: 'Фляга',
  pipe: 'Трубка',
  inventory: 'Инвентарь',
  settings: 'Настройки',
  pause: 'Пауза',
};

class KeybindsClass {
  constructor() {
    this.binds = Object.assign({}, DEFAULT_BINDS);
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      for (const k in DEFAULT_BINDS) {
        if (data[k]) this.binds[k] = data[k];
      }
    } catch (e) {}
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.binds));
    } catch (e) {}
  }

  get(action) {
    return this.binds[action] || DEFAULT_BINDS[action];
  }

  set(action, code) {
    if (!(action in DEFAULT_BINDS)) return false;
    if (code === 'Escape' && action !== 'pause') return false;
    if (
      action === 'pause' &&
      this.binds.pause === 'Escape' &&
      Object.entries(this.binds).some(([k, v]) => k !== action && v === code)
    )
      return false;
    const old = this.binds[action];
    for (const k in this.binds) if (k !== action && this.binds[k] === code) this.binds[k] = old;
    this.binds[action] = code;
    this.save();
    return true;
  }

  reset() {
    this.binds = Object.assign({}, DEFAULT_BINDS);
    this.save();
  }

  label(action) {
    return LABELS[action] || action;
  }

  actions() {
    return Object.keys(DEFAULT_BINDS);
  }

  codeToLabel(code) {
    if (!code) return '';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code === 'ShiftLeft') return 'L-Shift';
    if (code === 'ShiftRight') return 'R-Shift';
    if (code === 'ControlLeft') return 'L-Ctrl';
    if (code === 'ControlRight') return 'R-Ctrl';
    if (code === 'Space') return 'Space';
    if (code === 'Tab') return 'Tab';
    if (code === 'Escape') return 'Esc';
    if (code === 'Enter') return 'Enter';
    if (code === 'Backspace') return 'Back';
    if (code.startsWith('Arrow')) {
      const d = code.slice(5);
      return 'Arrow' + d;
    }
    return code;
  }

  isEscapeKey(code) {
    return code === 'Escape';
  }
  isTabKey(code) {
    return code === 'Tab';
  }
}

export const Keybinds = new KeybindsClass();
