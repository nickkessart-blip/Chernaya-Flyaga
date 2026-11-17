import { GameState as S } from './gameState.js';
const KEYS = ['job_accepted', 'healer_truth', 'father_truth', 'stranger_truth', 'monk_truth'];
const INNER = {
  clear: [
    'Ну и дыра. Даже крысы ушли.',
    'Если это утро, я предпочёл бы ночь.',
    'Ноги пока мои. Уже неплохо.',
  ],
  mild: [
    'Не смотри вниз. Там тоже всё качается.',
    'Надо бы найти, что осталось в бутылках.',
    'Чуть-чуть. До следующей двери хватит.',
  ],
  bad: [
    'Здесь кто-то есть. Или это опять я.',
    'Руки не слушаются. Найди глоток.',
    'Тише. Слишком громко думаешь.',
  ],
  panic: ['Я не могу. Я не могу.', 'Только не сейчас. Где фляга?', 'Дыши. Дыши, чёрт тебя дери.'],
};
export class Story {
  constructor(ui, systems) {
    this.ui = ui;
    this.systems = systems;
    this.voiceTime = 22;
    this.voiceIndex = 0;
    this.serial = 0;
  }
  reset() {
    this.serial++;
    this.voiceTime = 22;
    this.voiceIndex = 0;
  }
  noteCount() {
    return Array.from({ length: 8 }, (_, i) =>
      S.hasItem('note_' + String(i + 1).padStart(2, '0')),
    ).filter(Boolean).length;
  }
  canDestroy() {
    return this.noteCount() === 8 && KEYS.every((x) => S.flag(x));
  }
  objective() {
    if (!S.flag('job_accepted')) return 'Найти хозяина таверны и узнать о работе';
    if (!S.hasItem('well_key')) return 'Найти ключ возле деревенского колодца';
    if (!S.flag('box_opened')) return 'Открыть шкатулку на мельнице';
    if (!S.flag('mill_escaped')) return 'Выбраться из мельницы';
    if (!S.flag('healer_truth')) return 'Показать метку знахарке в деревне';
    if (!S.flag('father_truth')) return 'Найти и прочесть письмо в доме отца';
    if (!S.flag('stranger_truth')) return 'Выслушать Странника на болоте';
    if (!S.flag('monk_truth')) return 'Найти монаха в монастыре';
    return this.canDestroy()
      ? 'Добраться до Сердца. Вспомнить всё.'
      : 'Найти свидетельства памяти · ' + this.noteCount() + ' / 8';
  }
  refresh() {
    document.getElementById('objective-text').textContent = this.objective();
    document.getElementById('notes-count').textContent = this.noteCount() + ' / 8';
  }
  dialogueStart(id) {
    if (S.flag('box_opened')) {
      if (id === 'village_healer') return S.flag('healer_truth') ? 'marked_again' : 'marked';
      if (id === 'tavern_keeper') return S.flag('keeper_saw_drink') ? 'witness' : 'after_mark';
      if (id === 'tavern_maid') return 'after_mark';
    }
    return S.isDialogueDone(id) ? 'greet_again' : null;
  }
  read(item) {
    if (item.id === 'note_04') {
      S.setFlag('father_truth');
      this.systems.setInfection(Math.max(50, this.systems.infection));
    }
    S.setFlag('read_' + item.id);
    this.refresh();
    this.onSave?.();
  }
  collected(id, complete) {
    this.refresh();
    if (complete && id === 'well_key')
      this.ui.showSubtitle('Похмелье: Не мой ключ. Но чужие двери иногда полезнее своих.', 5);
    this.onSave?.();
  }
  entered(id) {
    if (id === 'swamp') {
      this.systems.setInfection(Math.max(70, this.systems.infection));
      S.setFlag('stranger_gone');
    }
    if (id === 'catacombs') this.systems.setInfection(Math.max(90, this.systems.infection));
    if (id === 'heart') this.systems.setInfection(100);
    this.refresh();
  }
  destination(id, source) {
    if (source === 'mill' && S.flag('box_opened') && !S.flag('mill_escaped')) {
      S.setFlag('mill_escaped');
      S.setAct(3);
      this.systems.toshnota = 60;
      this.systems.setInfection(Math.max(30, this.systems.infection));
      return 'tavern';
    }
    return id;
  }
  event(id, obj) {
    if (id === 'open_box') {
      if (S.flag('box_opened')) {
        this.ui.showSubtitle('Внутри пусто. Пыль уже у меня в лёгких.', 4);
        return;
      }
      if (!S.hasItem('well_key')) {
        this.ui.showSubtitle('Замок держится. Ключ остался у колодца в деревне.', 4);
        return;
      }
      S.setFlag('box_opened');
      S.setAct(2);
      this.systems.setInfection(Math.max(30, this.systems.infection));
      this.ui.showSubtitle(
        'Чёрная пыль вырывается из шкатулки.\nДед: Наконец-то.\nИз щелей бегут крысы. Нужно наружу.',
        9,
      );
      this.onBox?.();
      this.onSave?.();
      this.refresh();
      return;
    }
    if (id === 'father_chest') {
      this.ui.showSubtitle('Письма уже на столе. Почерк отца. Надо прочесть их в инвентаре.', 5);
      return;
    }
    if (id === 'heart') this.onHeart?.();
  }
  drink() {
    this.voiceTime = 25;
    if (S.getLevel() === 'tavern' && S.flag('box_opened')) S.setFlag('keeper_saw_drink');
    this.ui.showSubtitle('Похмелье: Отпустило. Ненадолго. Но хоть тишина.', 4);
  }
  update(dt) {
    this.voiceTime -= dt;
    if (this.voiceTime > 0 || this.systems.inCrisis || this.ui.subtitleTimer > 0) return;
    this.voiceTime = 26 + (this.voiceIndex % 4) * 4;
    const inf = this.systems.infection,
      calm = this.systems.calmRemaining > 0 || this.systems.pipeHolding,
      n = this.systems.toshnota;
    let text;
    if (inf >= 30 && !calm && (inf >= 75 || this.voiceIndex % 3 === 2)) {
      const v =
        inf >= 75
          ? ['Ты — это я. Ты всегда это знал.', 'Не слушай бумагу. Я ведь рядом.']
          : inf >= 50
            ? ['Я помню тебя маленьким. А ты помнишь меня?', 'Ещё чуть-чуть. Сердце ждёт.']
            : ['Ты пьёшь. Я тоже пил. Помнишь?'];
      text = 'Дед: ' + v[this.voiceIndex % v.length];
    } else {
      const bank = INNER[n < 30 ? 'clear' : n < 60 ? 'mild' : n < 85 ? 'bad' : 'panic'];
      text = 'Похмелье: ' + bank[this.voiceIndex % bank.length];
    }
    this.voiceIndex++;
    this.ui.showSubtitle(text, 5);
  }
}
