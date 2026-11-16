# Проверка Черной Фляги v8.0

Дата: 26 октября 2026.

## Результат

- 22 автоматических проверки состояния, сохранений, ресурсов, света и клавиш — PASS.
- 23 сценария в настоящем Chromium 153.0.8010.0 с WebGL/SwiftShader — PASS.
- 9 локаций, 16 переходов, 10 диалогов, 44 уникальных предмета, 8 записок: структура, ссылки, спавны и достижимость графа — PASS.
- Синтаксис всех 29 игровых JS-модулей и Python-инструментов проверен.
- В финальном браузерном прогоне нет ошибок JavaScript, ошибок шейдеров в консоли или HTTP-запросов с ответами 4xx/5xx.
- Просмотрены кадры меню, подворотни, таверны, деревни, мельницы, дома, болота, монастыря, катакомб, Сердца, осмотра, чтения письма и обоих эпилогов.

## Что проверял браузер

Настройки из меню и возврат через Esc; захват мыши без поворота; реальное движение с коллизиями; осмотр с задержкой второго нажатия; заморозка ломки в окнах; полная фляга и сохранение остатка бутылки; расход трубки и 30 секунд подавления инфекции; вложенные настройки/пауза; глоток у границы кризиса; весь цикл кризиса и пробуждение; продолжение с точным восстановлением состояния; сюжетные блокировки дверей; задание хозяина; шкатулка, заражение и выход к акту 3; чтение письма; чистые спавны поздних локаций; подбор всех восьми свидетельств; блокировка и разблокировка уничтожения; исцеление в эпилоге; повторное продолжение перед выбором и эпилог принятия.

Предметы и NPC проверялись лучом из доступной позиции без пересечения с коллайдерами. Для ускорения сценарий перемещал игрока отладочным API. Это проверка взаимодействий и условий, а не непрерывное ручное прохождение с замером длительности.

## Ограничения проверки

Firefox и Safari, настоящий Windows-лаунчер, видеокарты разных классов, долговременные игровые сессии, полный баланс и субъективное качество музыки не проверены на игроках. Измерений целевых FPS на аппаратной видеокарте нет. Открытые задачи перечислены в AUDIT_AND_CHANGES.md.

## Итоговый журнал браузера

```text
PASS Menu settings return to the menu
PASS Pointer lock does not rotate the view on entry
PASS Walking and walls use real collision resolution
PASS Inspection needs a second press and freezes withdrawal
PASS A full flask leaves the other bottle in the world
PASS Partial pickup keeps the remainder
PASS Pipe spends resources once and suppresses infection for 30 seconds
PASS Settings Escape returns to pause without closing both
PASS A sip at the crisis boundary takes effect before the crisis check
PASS Withdrawal crisis consumes the flask, wakes and allows recovery
PASS Load restores resources and effects before the first autosave
PASS Doors enforce story conditions
PASS Job is awarded through the keeper dialogue
PASS Chest uses the key, infection begins, and escape reaches act 3
PASS Reading the father letter unlocks the swamp
PASS swamp spawn is clear of all colliders
PASS monastery spawn is clear of all colliders
PASS catacombs spawn is clear of all colliders
PASS heart spawn is clear of all colliders
PASS Eight notes and all key dialogues unlock destruction
PASS Acceptance remains available when evidence is missing
PASS The destruction epilogue heals the player and keeps a pre-choice save
PASS Acceptance epilogue works after continuing the same save
PASS 23 browser scenarios; no JavaScript or HTTP errors
```
