import { getIcon } from './icons.js';
import { Keybinds } from './keybinds.js';

export class Inventory {
  constructor(player) {
    this.player = player;
    this.items = [];
    this.open = false;
    this.selectedIndex = -1;
    this.readerOpen = false;

    this.el = document.getElementById('inventory');
    this.gridEl = document.getElementById('inventory-grid');
    this.nameEl = document.getElementById('inventory-name');
    this.descEl = document.getElementById('inventory-desc');
    this.actionEl = document.getElementById('inventory-action');

    this.readerEl = document.getElementById('reader');
    this.readerTitleEl = document.getElementById('reader-title');
    this.readerTextEl = document.getElementById('reader-text');

    this.actionEl.addEventListener('click', () => this.doAction());

    this.readerEl.addEventListener('click', (e) => {
      if (e.target === this.readerEl) this.closeReader();
    });

    document.getElementById('inventory-close').addEventListener('click', () => this.close());
    document.getElementById('reader-close').addEventListener('click', () => this.closeReader());
  }

  add(item) {
    let found = null;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].id === item.id) {
        found = this.items[i];
        break;
      }
    }
    if (found) {
      return;
    } else {
      this.items.push({
        id: item.id,
        name: item.name,
        desc: item.desc,
        icon: item.icon || 'generic',
        readable: !!item.readable,
        readText: item.readText || '',
        noteIndex: item.noteIndex || null,
        count: 1,
      });
    }
    if (this.open) this.render();
  }

  openPanel() {
    if (this.open) return;
    if (this.player.frozen) return;
    this.open = true;
    this.player.freeze();
    this.selectedIndex = this.items.length > 0 ? 0 : -1;
    document.getElementById('inventory-hint').textContent =
      Keybinds.codeToLabel(Keybinds.get('inventory')) + ' — закрыть';
    this.render();
    this.el.classList.add('visible');
    document.body.classList.add('overlay-open');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  close() {
    if (!this.open) return;
    this.closeReader();
    this.open = false;
    this.player.resume();
    this.el.classList.remove('visible');
    document.body.classList.remove('overlay-open');
  }

  closeReader() {
    if (!this.readerOpen) return;
    this.readerOpen = false;
    this.readerEl.classList.remove('visible');
  }

  select(index) {
    if (index < 0 || index >= this.items.length) return;
    this.selectedIndex = index;
    this.renderDetails();
    this.renderGridSelection();
  }

  doAction() {
    if (this.selectedIndex < 0) return;
    const it = this.items[this.selectedIndex];
    if (!it) return;
    if (it.readable) {
      this.openReader(it);
    }
  }

  openReader(item) {
    this.readerTitleEl.textContent = item.name;
    this.readerTextEl.textContent = item.readText || item.desc || '';
    this.readerEl.classList.add('visible');
    this.readerOpen = true;
    this.onRead?.(item);
  }

  render() {
    this.renderGrid();
    this.renderDetails();
  }

  renderGrid() {
    this.gridEl.innerHTML = '';
    if (this.items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'inv-empty';
      empty.textContent = 'Пусто.';
      this.gridEl.appendChild(empty);
      return;
    }
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const slot = document.createElement('div');
      slot.className = 'inv-slot';
      if (i === this.selectedIndex) slot.classList.add('selected');
      const img = document.createElement('img');
      img.src = getIcon(it.icon);
      img.alt = it.name;
      slot.appendChild(img);
      if (it.count > 1) {
        const cnt = document.createElement('div');
        cnt.className = 'inv-count';
        cnt.textContent = '×' + it.count;
        slot.appendChild(cnt);
      }
      const idx = i;
      slot.addEventListener('click', () => this.select(idx));
      this.gridEl.appendChild(slot);
    }
  }

  renderGridSelection() {
    const slots = this.gridEl.querySelectorAll('.inv-slot');
    for (let i = 0; i < slots.length; i++) {
      if (i === this.selectedIndex) slots[i].classList.add('selected');
      else slots[i].classList.remove('selected');
    }
  }

  renderDetails() {
    if (this.selectedIndex < 0 || !this.items[this.selectedIndex]) {
      this.nameEl.textContent = '';
      this.descEl.textContent = '';
      this.actionEl.classList.remove('visible');
      return;
    }
    const it = this.items[this.selectedIndex];
    this.nameEl.textContent = it.name;
    this.descEl.textContent = it.desc || '';
    if (it.readable) this.actionEl.classList.add('visible');
    else this.actionEl.classList.remove('visible');
  }
}
