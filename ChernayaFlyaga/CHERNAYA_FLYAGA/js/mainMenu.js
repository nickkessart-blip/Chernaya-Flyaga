import { SaveManager } from './save.js';

export class MainMenu {
  constructor() {
    this.el = document.getElementById('main-menu');
    this.newBtn = document.getElementById('menu-new');
    this.continueBtn = document.getElementById('menu-continue');
    this.settingsBtn = document.getElementById('menu-settings');
    this.exitBtn = document.getElementById('menu-exit');
    this.active = true;

    this.onNew = null;
    this.onContinue = null;
    this.onSettings = null;

    this.newBtn.addEventListener('click', () => {
      if (this.onNew) this.onNew();
    });
    this.continueBtn.addEventListener('click', () => {
      if (!SaveManager.has()) return;
      if (this.onContinue) this.onContinue();
    });
    this.settingsBtn.addEventListener('click', () => {
      if (this.onSettings) this.onSettings();
    });
    this.exitBtn.addEventListener('click', () => {
      this.exitBtn.textContent = 'ЗАКРОЙ ВКЛАДКУ';
      setTimeout(() => {
        this.exitBtn.textContent = 'Выход';
      }, 1500);
    });

    this.refresh();
  }

  refresh() {
    const save = SaveManager.read();
    const summary = document.getElementById('save-summary');
    if (summary)
      summary.textContent = save
        ? 'Сохранено · ' +
          new Date(save.timestamp).toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Новая ночь. Чужие воспоминания.';
    this.continueBtn.disabled = !save;
    if (SaveManager.has()) this.continueBtn.classList.remove('disabled');
    else this.continueBtn.classList.add('disabled');
  }

  show() {
    this.active = true;
    document.body.classList.add('in-menu');
    this.refresh();
  }

  hide() {
    this.active = false;
    document.body.classList.remove('in-menu');
  }
}
