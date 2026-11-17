import { GameState } from './gameState.js';
export class DialogueManager {
  constructor(player, audio) {
    Object.assign(this, { player, audio });
    this.active = false;
    this.token = 0;
    this.el = document.getElementById('dialogue');
    this.speakerEl = document.getElementById('dialogue-speaker');
    this.textEl = document.getElementById('dialogue-text');
    this.optionsEl = document.getElementById('dialogue-options');
    document.addEventListener('keydown', (e) => {
      if (!this.active || e.repeat || !this.currentOptions) return;
      const m = e.code.match(/^Digit([1-5])$/);
      if (m) {
        e.preventDefault();
        this.choose(Number(m[1]) - 1);
      }
    });
    document.getElementById('dialogue-close').addEventListener('click', () => this.end());
  }
  async start(id, target, startNode) {
    if (this.active || this.player.frozen) return;
    this.active = true;
    this.dialogueId = id;
    this.target = target;
    this.currentOptions = null;
    this.player.freeze();
    const token = ++this.token;
    try {
      const res = await fetch('./assets/maps/dialogues/' + id + '.json');
      if (!res.ok) throw new Error('Диалог не найден');
      const data = await res.json();
      if (token !== this.token) return;
      this.data = data;
      this.nodeId = startNode && data.nodes[startNode] ? startNode : data.start;
      this.el.classList.add('visible');
      document.body.classList.add('overlay-open');
      this.showNode();
    } catch (e) {
      if (token === this.token) {
        this.end();
        this.onError?.(e.message);
      }
    }
  }
  showNode() {
    const node = this.data?.nodes[this.nodeId];
    if (!node) {
      this.end();
      return;
    }
    this.speakerEl.textContent = node.speaker;
    this.textEl.textContent = node.text;
    this.optionsEl.replaceChildren();
    this.currentOptions = (node.options || []).filter(
      (o) => !o.requires || GameState.flag(o.requires),
    );
    this.currentOptions.slice(0, 5).forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'dialogue-option';
      const k = document.createElement('span');
      k.className = 'key';
      k.textContent = i + 1;
      b.append(k, document.createTextNode(o.text));
      b.addEventListener('click', () => this.choose(i));
      this.optionsEl.append(b);
    });
    if (node.effects?.flag) GameState.setFlag(node.effects.flag);
    this.onNode?.(this.dialogueId, this.nodeId, node);
  }
  choose(i) {
    const o = this.currentOptions?.[i];
    if (!o) return;
    if (o.effects?.flag) GameState.setFlag(o.effects.flag);
    if (!o.next) {
      this.end();
      return;
    }
    this.nodeId = o.next;
    this.showNode();
  }
  end() {
    if (!this.active) return;
    this.token++;
    if (this.data) GameState.markDialogueDone(this.dialogueId);
    this.active = false;
    this.data = null;
    this.currentOptions = null;
    this.el.classList.remove('visible');
    document.body.classList.remove('overlay-open');
    this.player.resume();
    this.onEnd?.();
  }
}
