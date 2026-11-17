const KEY = 'black_flask_save_v1';
const BACKUP = 'black_flask_save_backup';
const LEVELS = new Set([
  'alley',
  'tavern',
  'village',
  'mill',
  'house',
  'swamp',
  'monastery',
  'catacombs',
  'heart',
]);
const clamp = (n, lo, hi, fallback = 0) =>
  Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
export class SaveManager {
  static validate(d) {
    if (!d || typeof d !== 'object' || !LEVELS.has(d.levelId) || !d.state || !d.playerPos)
      return null;
    if (d.version !== 1 && d.version !== 2) return null;
    const p = d.playerPos;
    if (![p.x, p.y, p.z, p.yaw].every(Number.isFinite)) return null;
    const result = {
      ...d,
      playerPos: {
        x: clamp(p.x, -50, 50),
        y: 1.7,
        z: clamp(p.z, -50, 50),
        yaw: p.yaw,
        pitch: clamp(p.pitch, -1.5, 1.5),
      },
    };
    for (const [key, hi] of [
      ['toshnota', 100],
      ['infection', 100],
      ['matches', 99],
      ['pipeCounter', 2],
      ['tobacco', 99],
      ['flaskGlotki', 3],
      ['fuel', 20],
    ])
      result[key] = ['toshnota', 'infection'].includes(key)
        ? clamp(d[key], 0, hi)
        : Math.floor(clamp(d[key], 0, hi));
    result.inventory = Array.isArray(d.inventory)
      ? d.inventory
          .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
          .slice(0, 100)
      : [];
    result.systems = d.systems && typeof d.systems === 'object' ? d.systems : {};
    return result;
  }
  static has() {
    return !!this.read();
  }
  static write(payload) {
    try {
      const data = this.validate({ ...payload, version: 2, timestamp: Date.now() });
      if (!data) return false;
      const raw = localStorage.getItem(KEY);
      if (raw) {
        try {
          if (this.validate(JSON.parse(raw))) localStorage.setItem(BACKUP, raw);
        } catch {}
      }
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }
  static read() {
    for (const key of [KEY, BACKUP]) {
      try {
        const d = this.validate(JSON.parse(localStorage.getItem(key)));
        if (d) return d;
      } catch {}
    }
    return null;
  }
  static delete() {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem(BACKUP);
    } catch {}
  }
}
