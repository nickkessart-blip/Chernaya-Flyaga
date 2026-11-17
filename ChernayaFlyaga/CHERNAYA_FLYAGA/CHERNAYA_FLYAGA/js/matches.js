import { MATCHES, FLASK } from './data.js';
export class Matches {
  constructor() {
    this.reset();
  }
  reset() {
    this.count = MATCHES.START_COUNT;
    this.pipeCounter = 0;
    this.tobaccoCount = 0;
    this.flaskGlotki = 0;
    this.hasLighter = false;
    this.fuel = 0;
    this.updateHud();
  }
  restore(d) {
    this.count = d.matches;
    this.pipeCounter = d.pipeCounter;
    this.tobaccoCount = d.tobacco;
    this.flaskGlotki = d.flaskGlotki;
    this.hasLighter = !!d.inventory?.some((x) => x.id === 'lighter');
    this.fuel = d.fuel || 0;
    this.updateHud();
  }
  spendMatch() {
    if (this.hasLighter && this.fuel > 0) {
      this.fuel--;
      this.updateHud();
      return true;
    }
    if (this.count <= 0) return false;
    this.count--;
    this.updateHud();
    return true;
  }
  canUsePipe() {
    return (this.hasLighter && this.fuel > 0) || this.pipeCounter > 0 || this.count > 0;
  }
  trySpendForPipe() {
    if (this.hasLighter && this.fuel > 0) {
      this.fuel--;
      this.updateHud();
      return true;
    }
    if (this.pipeCounter <= 0) {
      if (!this.count) return false;
      this.count--;
      this.pipeCounter = 3;
    }
    this.pipeCounter--;
    this.updateHud();
    return true;
  }
  addMatch(n = 1) {
    this.count = Math.min(99, this.count + n);
    this.updateHud();
  }
  addTobacco(n) {
    this.tobaccoCount = Math.min(99, this.tobaccoCount + n);
    this.updateHud();
  }
  addFuel(n) {
    this.fuel = Math.min(20, this.fuel + n);
    this.updateHud();
  }
  consumeTobacco() {
    if (!this.tobaccoCount) return false;
    this.tobaccoCount--;
    this.updateHud();
    return true;
  }
  addAlcohol(n) {
    const before = this.flaskGlotki;
    this.flaskGlotki = Math.min(FLASK.MAX_GLOTOK, before + n);
    this.updateHud();
    return this.flaskGlotki - before;
  }
  drinkGlotok() {
    if (!this.flaskGlotki) return false;
    this.flaskGlotki--;
    this.updateHud();
    return true;
  }
  updateHud() {
    const el = (id) => document.getElementById(id);
    if (el('matches-count')) el('matches-count').textContent = this.count;
    if (el('tobacco-count')) el('tobacco-count').textContent = this.tobaccoCount;
    if (el('flask-fill')) el('flask-fill').style.height = (this.flaskGlotki / 3) * 100 + '%';
    el('flask-hud')?.classList.toggle('empty', !this.flaskGlotki);
    if (el('flask-count')) el('flask-count').textContent = this.flaskGlotki + ' / 3';
    if (el('fuel-count')) {
      el('fuel-count').textContent = this.fuel;
      el('fuel-hud').hidden = !this.hasLighter;
    }
  }
}
