import { GameState } from './gameState.js';
export class LightManager {
  constructor(scene, matches) {
    this.scene = scene;
    this.matches = matches;
    this.lights = [];
    this.time = 0;
  }
  register(obj) {
    const ud = obj.userData;
    this.lights.push(obj);
    ud.lit = GameState.data.lights[ud.uid] ?? ud.lit ?? true;
    ud.targetIntensity = ud.lit ? ud.lightIntensity || 12 : 0;
    if (ud.light) ud.light.intensity = ud.targetIntensity;
    if (ud.flame) ud.flame.visible = ud.lit;
    if (ud.glow) ud.glow.visible = ud.lit;
  }
  clear() {
    this.lights = [];
  }
  toggle(obj) {
    const ud = obj.userData;
    if (!ud.lit && !this.matches.spendMatch()) return 'no_matches';
    ud.lit = !ud.lit;
    GameState.data.lights[ud.uid] = ud.lit;
    this.onChange?.();
    return ud.lit ? 'on' : 'off';
  }
  update(dt) {
    this.time += dt;
    for (let i = 0; i < this.lights.length; i++) {
      const u = this.lights[i].userData;
      const target = u.lit
        ? (u.lightIntensity || 12) *
          (1 + Math.sin(this.time * 8.7 + i * 3.3) * 0.05 + Math.sin(this.time * 17 + i) * 0.025)
        : 0;
      if (u.light) u.light.intensity += (target - u.light.intensity) * Math.min(1, dt * 10);
      if (u.flame) {
        u.flame.visible = u.lit;
        u.flame.scale.y =
          (u.flame.userData.baseHeight || 1) * (1 + Math.sin(this.time * 12 + i) * 0.1);
      }
      if (u.glow) u.glow.visible = u.lit;
    }
  }
}
