# Префабы v8.0

`js/models.js` содержит метаданные и исходные сборщики, `js/artModels.js` — новые модели, `js/environment.js` — окружение.

| Группа | Идентификаторы |
|---|---|
| Ресурсы | `bottle_alcohol`, `tobacco_pouch`, `matchbox`, `fuel` |
| Сюжетные вещи | `key`, `note`, `lighter`, `artifact` |
| Сюжетные объекты | `chest`, `heart` |
| Окружение | `barrel`, `crate`, `rock`, `tree`, `dead_tree`, `house`, `table`, `stool`, `rat` |
| Свет | `candle`, `torch`, `lantern`, `lamp`, `brazier` |
| NPC | `npc_keeper`, `npc_maid`, `npc_stranger`, `npc_healer`, `npc_villager` |
| Переход | `door` |

Каждому предмету задаётся уникальный `itemId`. Если его нет у массового ресурса, загрузчик формирует ID из локации, модели и индекса. Остаток алкоголя хранится в `state.resourceLeft[itemId]`. Свет сохраняется по `uid` локации и пропа.

Поля пропа: `model`, `pos`, `rotY`, `scale`, `id`, `itemId`, `itemName`, `itemDesc`, `readText`, `noteIndex`, `onCollect`, `goto`, `label`, `dialogueId`, `event`, `requires`, `lockedText`, `requiresFlag`, `hideFlag`, `lit`.

`requires` блокирует переход по сюжетному флагу. `hideFlag` и `requiresFlag` влияют на создание пропа при загрузке. `chest` вызывает `open_box` или `father_chest`; `heart` открывает финальный выбор.

Все модели создаются кодом; автоматическая замена на GLB не реализована. Класть GLB в assets/models недостаточно — для этого нужен отдельный загрузчик и контроль коллизий. Нет скрытой зависимости от внешних моделей или текстур.
