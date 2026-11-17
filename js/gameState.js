const fresh = () => ({
  dialogueDone: {},
  pickedItems: {},
  flags: {},
  lights: {},
  triggers: {},
  resourceLeft: {},
  infection: 0,
  act: 0,
  levelId: 'alley',
});
class GameStateClass {
  constructor() {
    this.data = fresh();
  }
  reset() {
    this.data = fresh();
  }
  isDialogueDone(id) {
    return !!this.data.dialogueDone[id];
  }
  markDialogueDone(id) {
    if (id) this.data.dialogueDone[id] = true;
  }
  hasItem(id) {
    return !!this.data.pickedItems[id];
  }
  markItemPicked(id) {
    if (id) this.data.pickedItems[id] = true;
  }
  flag(id) {
    return !!this.data.flags[id];
  }
  setFlag(id, value = true) {
    if (id) this.data.flags[id] = value;
  }
  setInfection(v) {
    this.data.infection = Math.max(0, Math.min(100, Number(v) || 0));
  }
  getInfection() {
    return this.data.infection;
  }
  setAct(v) {
    this.data.act = Math.max(this.data.act, Number(v) || 0);
  }
  getAct() {
    return this.data.act;
  }
  setLevel(id) {
    this.data.levelId = id;
  }
  getLevel() {
    return this.data.levelId;
  }
  exportAll() {
    return JSON.parse(JSON.stringify(this.data));
  }
  importAll(d) {
    this.data = fresh();
    if (!d || typeof d !== 'object') return;
    for (const key of [
      'dialogueDone',
      'pickedItems',
      'flags',
      'lights',
      'triggers',
      'resourceLeft',
    ]) {
      if (d[key] && typeof d[key] === 'object' && !Array.isArray(d[key]))
        this.data[key] = { ...d[key] };
    }
    this.setInfection(d.infection);
    this.setAct(d.act);
    if (typeof d.levelId === 'string') this.setLevel(d.levelId);
  }
}
export const GameState = new GameStateClass();
