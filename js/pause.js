export class Pause {
  constructor(player, settings) {
    this.player = player;
    this.settings = settings;
    this.open = false;
    this.fromSettings = false;

    this.el = document.getElementById('pause');
    this.resumeBtn = document.getElementById('pause-resume');
    this.settingsBtn = document.getElementById('pause-settings');
    this.saveBtn = document.getElementById('pause-save');
    this.menuBtn = document.getElementById('pause-menu');

    this.onSave = null;
    this.onMenu = null;

    this.resumeBtn.addEventListener('click', () => this.close());
    this.settingsBtn.addEventListener('click', () => this.openSettings());
    this.saveBtn.addEventListener('click', () => {
      if (this.onSave) this.onSave();
    });
    this.menuBtn.addEventListener('click', () => {
      if (this.onMenu) this.onMenu();
    });
  }

  openPanel(force = false) {
    if (this.open) return;
    if (this.player.frozen && !force) return;
    this.open = true;
    this.player.freeze();
    this.el.classList.add('visible');
    document.body.classList.add('overlay-open');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.player.resume();
    this.el.classList.remove('visible');
    if (!this.settings.open) {
      document.body.classList.remove('overlay-open');
    }
  }

  openSettings() {
    this.fromSettings = true;
    this.open = false;
    this.el.classList.remove('visible');
    this.settings.openPanel();
    this.settings.onClose = () => {
      this.settings.onClose = null;
      if (this.fromSettings) {
        this.fromSettings = false;
        this.open = true;
        this.player.freeze();
        this.el.classList.add('visible');
        document.body.classList.add('overlay-open');
      }
    };
  }

  flashSave(msg) {
    const label = this.saveBtn.textContent;
    this.saveBtn.textContent = msg;
    this.saveBtn.classList.add('disabled');
    setTimeout(() => {
      this.saveBtn.textContent = label;
      this.saveBtn.classList.remove('disabled');
    }, 1200);
  }
}
