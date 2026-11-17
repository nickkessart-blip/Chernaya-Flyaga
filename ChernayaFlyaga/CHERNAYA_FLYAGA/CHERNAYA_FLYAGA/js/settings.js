import { Keybinds } from './keybinds.js';

const QUALITY_KEY = 'black_flask_quality';
const QUALITY_LEVELS = {
  low: 0.6,
  medium: 1.0,
  high: 1.5,
};

export class Settings {
  constructor(player, audio) {
    this.player = player;
    this.audio = audio;
    this.open = false;
    this.onClose = null;
    this.capturingAction = null;

    this.el = document.getElementById('settings');
    this.tabs = this.el.querySelectorAll('.settings-tab');
    this.contents = this.el.querySelectorAll('.settings-content');
    this.masterEl = document.getElementById('set-master');
    this.masterValEl = document.getElementById('set-master-val');
    this.musicEl = document.getElementById('set-music');
    this.musicValEl = document.getElementById('set-music-val');
    this.sfxEl = document.getElementById('set-sfx');
    this.sfxValEl = document.getElementById('set-sfx-val');
    this.voiceEl = document.getElementById('set-voice');
    this.voiceValEl = document.getElementById('set-voice-val');
    this.sensEl = document.getElementById('set-sens');
    this.sensValEl = document.getElementById('set-sens-val');
    this.invertEl = document.getElementById('set-invert');
    this.qualityBtns = this.el.querySelectorAll('.quality-btn');
    this.keybindsList = document.getElementById('keybinds-list');
    this.resetBtn = document.getElementById('settings-reset');
    this.closeBtn = document.getElementById('settings-close');
    this.testMusicBtn = document.getElementById('test-music');
    this.testSfxBtn = document.getElementById('test-sfx');
    this.fpsVal = document.getElementById('fps-val');
    this.fpsBar = document.getElementById('fps-bar');

    this.masterEl.value = audio.masterVolume;
    this.musicEl.value = audio.musicVolume;
    this.sfxEl.value = audio.sfxVolume;
    this.voiceEl.value = audio.voiceVolume;
    this.sensEl.value = (this.player.mouseSensitivity || 0.0022) / 0.0022;
    this.invertEl.checked = !!this.player.invertY;
    this.refreshLabels();
    this.refreshQuality();
    this.buildKeybindsList();

    for (let i = 0; i < this.tabs.length; i++) {
      const tab = this.tabs[i];
      tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
    }

    this.masterEl.addEventListener('input', () => {
      this.audio.setMasterVolume(parseFloat(this.masterEl.value));
      this.refreshLabels();
    });
    this.musicEl.addEventListener('input', () => {
      this.audio.setCategoryVolume('music', parseFloat(this.musicEl.value));
      this.refreshLabels();
    });
    this.sfxEl.addEventListener('input', () => {
      this.audio.setCategoryVolume('sfx', parseFloat(this.sfxEl.value));
      this.refreshLabels();
    });
    this.voiceEl.addEventListener('input', () => {
      this.audio.setCategoryVolume('voice', parseFloat(this.voiceEl.value));
      this.refreshLabels();
    });
    this.sensEl.addEventListener('input', () => {
      this.applySensitivity();
      this.refreshLabels();
    });
    this.invertEl.addEventListener('change', () => {
      this.player.invertY = this.invertEl.checked;
    });

    if (this.testMusicBtn) {
      this.testMusicBtn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playSFX('match_light');
        if (!this.audio.currentMusicKey) this.audio.playMusic('tavern_music');
      });
    }
    if (this.testSfxBtn) {
      this.testSfxBtn.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playSFX('match_light');
        setTimeout(() => this.audio.playSFX('door_open'), 300);
      });
    }

    for (let i = 0; i < this.qualityBtns.length; i++) {
      const b = this.qualityBtns[i];
      b.addEventListener('click', () => {
        this.setQuality(b.dataset.q);
      });
    }

    this.resetBtn.addEventListener('click', () => {
      Keybinds.reset();
      this.buildKeybindsList();
    });

    this.closeBtn.addEventListener('click', () => this.close());
  }

  updateFps(fps) {
    if (this.fpsVal) this.fpsVal.textContent = String(Math.round(fps));
    if (this.fpsBar) {
      const pct = Math.min(100, (fps / 120) * 100);
      this.fpsBar.style.width = pct + '%';
    }
  }

  switchTab(name) {
    for (let i = 0; i < this.tabs.length; i++) {
      if (this.tabs[i].dataset.tab === name) this.tabs[i].classList.add('active');
      else this.tabs[i].classList.remove('active');
    }
    for (let i = 0; i < this.contents.length; i++) {
      if (this.contents[i].dataset.content === name) this.contents[i].classList.add('active');
      else this.contents[i].classList.remove('active');
    }
  }

  buildKeybindsList() {
    this.keybindsList.innerHTML = '';
    const actions = Keybinds.actions();
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      const row = document.createElement('div');
      row.className = 'keybind-row';
      const label = document.createElement('div');
      label.className = 'keybind-label';
      label.textContent = Keybinds.label(action);
      const key = document.createElement('div');
      key.className = 'keybind-key';
      key.textContent = Keybinds.codeToLabel(Keybinds.get(action));
      key.dataset.action = action;
      key.addEventListener('click', () => this.startCapture(action, key));
      row.appendChild(label);
      row.appendChild(key);
      this.keybindsList.appendChild(row);
    }
  }

  startCapture(action, el) {
    if (this.capturingAction) return;
    this.capturingAction = action;
    el.classList.add('capturing');
    el.textContent = '...';
    this._captureEl = el;
    this._captureHandler = (e) => this.onCaptureKey(e);
    document.addEventListener('keydown', this._captureHandler, true);
  }

  onCaptureKey(e) {
    if (!this.capturingAction) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    if (e.code === 'Escape') {
      this.endCapture();
      return;
    }

    const accepted = Keybinds.set(this.capturingAction, e.code);
    this.endCapture();
    this.buildKeybindsList();
    if (!accepted) {
      const label = this.resetBtn.textContent;
      this.resetBtn.textContent = 'Клавиша занята';
      setTimeout(() => {
        this.resetBtn.textContent = label;
      }, 1500);
    }
  }

  endCapture() {
    if (this._captureHandler) {
      document.removeEventListener('keydown', this._captureHandler, true);
      this._captureHandler = null;
    }
    if (this._captureEl) {
      this._captureEl.classList.remove('capturing');
      this._captureEl = null;
    }
    this.capturingAction = null;
  }

  applySensitivity() {
    const mul = parseFloat(this.sensEl.value);
    this.player.mouseSensitivity = 0.0022 * mul;
  }

  refreshLabels() {
    this.masterValEl.textContent = Math.round(parseFloat(this.masterEl.value) * 100) + '%';
    this.musicValEl.textContent = Math.round(parseFloat(this.musicEl.value) * 100) + '%';
    this.sfxValEl.textContent = Math.round(parseFloat(this.sfxEl.value) * 100) + '%';
    this.voiceValEl.textContent = Math.round(parseFloat(this.voiceEl.value) * 100) + '%';
    const mul = parseFloat(this.sensEl.value);
    this.sensValEl.textContent = mul.toFixed(2) + '×';
  }

  getQuality() {
    try {
      const raw = localStorage.getItem(QUALITY_KEY);
      if (raw && QUALITY_LEVELS[raw] !== undefined) return raw;
    } catch (e) {}
    return 'medium';
  }

  setQuality(level) {
    if (QUALITY_LEVELS[level] === undefined) return;
    try {
      localStorage.setItem(QUALITY_KEY, level);
    } catch (e) {}
    this.refreshQuality();
    const ratio = QUALITY_LEVELS[level];
    if (this.onQualityChange) this.onQualityChange(ratio);
  }

  getQualityRatio() {
    return QUALITY_LEVELS[this.getQuality()] || 1.0;
  }

  refreshQuality() {
    const current = this.getQuality();
    for (let i = 0; i < this.qualityBtns.length; i++) {
      if (this.qualityBtns[i].dataset.q === current) this.qualityBtns[i].classList.add('active');
      else this.qualityBtns[i].classList.remove('active');
    }
  }

  toggle() {
    if (this.open) this.close();
    else this.openPanel();
  }

  openPanel() {
    if (this.open) return;
    this.open = true;
    this.player.freeze();
    this.el.classList.add('visible');
    document.body.classList.add('overlay-open');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  close() {
    if (!this.open) return;
    if (this.capturingAction) this.endCapture();
    this.open = false;
    this.el.classList.remove('visible');
    document.body.classList.remove('overlay-open');
    if (this.onClose) {
      const cb = this.onClose;
      this.onClose = null;
      cb();
      return;
    }
    this.player.resume();
  }

  onKey(e) {
    if (this.capturingAction) return;
    if (!this.open) return;
    if (e.code === Keybinds.get('settings')) {
      e.preventDefault();
      this.close();
    }
  }
}
