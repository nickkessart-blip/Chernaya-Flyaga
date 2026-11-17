# Chyornaya Flyaga — GitHub migration status, 2026-11-17

## Canonical root
- Repository: `nickkessart-blip/Chernaya-Flyaga`
- Branch: `main`
- Root runtime: v8.0.0.
- The root build includes `index.html`, `start.bat`, `start.sh`, `server.py`, `js/libs/three.module.js`, two music files, maps, code, tests, tools and QA documentation.
- Root tree currently includes the complete runtime required by the v8 README; the previously missing Three.js and two OGG files are present.

## Preserved history
- `archive/CHERNAYA_FLYAGA_v8.0.0.zip` — original ZIP.
- `archive/v8.0.0-duplicate/` — preserved duplicate source tree.
- `ChernayaFlyaga/CHERNAYA_FLYAGA.zip` — nested source ZIP retained as-is.
- Branch `archive/workspace-chernaya-flyaga-v8.0` — original workspace import and historical plan.

## v1.2.0 target
The file `docs/RELEASE_PLAN_v1.2.0.md` is copied from the earlier migration plan. It refers to a separate Library archive `CHERNAYA_FLYAGA_WORKING_CHECKPOINT.zip`. That archive/package is not present in this repository's branches or the current root tree. Do not infer that v1.2.0 is present merely because the release plan is present.

## QA boundary
`docs/QA_REPORT.md` documents 22 automated checks and 23 browser scenarios for v8.0.0. Some route movement was debug-assisted; no continuous human playthrough is proven. No target-device FPS test is documented.
