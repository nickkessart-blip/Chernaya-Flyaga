export class UI {
  constructor() {
    this.toshnotaFill = document.getElementById('toshnota-fill');
    this.toshnotaText = document.getElementById('toshnota-text');
    this.infectionFill = document.getElementById('infection-fill');
    this.infectionLabel = document.getElementById('infection-label');
    this.subtitleEl = document.getElementById('subtitle');
    this.hintEl = document.getElementById('action-hint');
    this.crosshairEl = document.getElementById('crosshair');
    this.subtitleTimer = 0;
    this.infection = 0;
  }

  setToshnota(value) {
    const v = Math.max(0, Math.min(100, value));
    if (this.toshnotaFill) this.toshnotaFill.style.width = v + '%';
    if (this.toshnotaText) {
      if (v < 30) this.toshnotaText.textContent = 'ЯСНО';
      else if (v < 60) this.toshnotaText.textContent = 'МУТИТ';
      else if (v < 85) this.toshnotaText.textContent = 'ТОШНИТ';
      else this.toshnotaText.textContent = 'ВЫВОРАЧИВАЕТ';
    }
  }

  setInfection(value) {
    this.infection = value;
    if (this.infectionFill) this.infectionFill.style.width = value + '%';
    if (this.infectionLabel) {
      if (value < 1) this.infectionLabel.textContent = 'ЧИСТ';
      else if (value < 30) this.infectionLabel.textContent = 'СЛЕД';
      else if (value < 60) this.infectionLabel.textContent = 'МЕТКА';
      else if (value < 90) this.infectionLabel.textContent = 'ЗАРАЖЁН';
      else this.infectionLabel.textContent = 'КРИТИЧНО';
    }
  }

  showSubtitle(text, duration = 4.0) {
    this.subtitleEl.textContent = text;
    this.subtitleEl.classList.add('visible');
    this.subtitleTimer = duration;
  }

  update(dt) {
    if (this.subtitleTimer > 0) {
      this.subtitleTimer -= dt;
      if (this.subtitleTimer <= 0) {
        this.subtitleEl.classList.remove('visible');
        this.subtitleTimer = 0;
      }
    }
  }
}
