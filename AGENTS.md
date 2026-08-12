# AGENTS.md — LifeGPU

Один файл `index.html` (~1100 строк): vanilla JS + WebGL2 (GLSL ES 3.0). Без сборки, без npm, без зависимостей.

## Запуск

`start index.html` или `python -m http.server` в корне. Нужен WebGL2.

## Структура index.html

- CSS/HTML — панель управления, статус, подсказки.
- `<script>`:
  - чистые функции: `parseRLE`, `ruleToMasks`, `rotCW`, `PATTERNS`, `RULES`, `PALETTES`;
  - GL-бутстрап и 7 программ: sim (эволюция), mod (кисть/штамп), copy (resize сетки), render (сцена), bright/blur/comp (bloom);
  - состояние в объекте `S`; ping-pong `simA/simB` (RGBA8: R=alive, G=возраст, B=heat);
  - ввод (pointer/wheel/keyboard), UI-биндинги, rAF-цикл;
  - `window.__life` — API для тестов и консольных экспериментов: `stats`, `probe`, `step`, `clear`, `randomize`, `setGrid`, `setRule`, `setPaused`, `countPop`, `cells`, `paint`, `stampAt`.

## Верификация

```bash
node tests/verify.cjs
```

Нужен `puppeteer-core` (есть в `D:\GitHub\node_modules`, скрипт сам находит). Тесты:
1. RLE-данные (размеры/число клеток всех паттернов);
2. CPU-эталон правил (блок still life, глайдер период 4 со сдвигом (1,1), diehard вымирает на 130, пушка 36→41→46, LWSS);
3. GPU-эволюция через `__life`: те же факты на GPU + кисть в центр + смена сетки/правила;
4. отсутствие ошибок консоли; скриншот в `docs/screenshot.png`.

Синтаксис JS: `node --check` по извлечённому скрипту.

## Грабли (не повторять)

- Fullscreen-треугольник через `gl_VertexID`: varying `vUv = p`, где `p ∈ {(0,0),(2,0),(0,2)}`. **Не** `p * 0.5` — видимая область соответствует vUv∈[0,1] только так (баг v1: удвоение координат штампа/кисти).
- Симуляция читает состояние через `texelFetch(gl_FragCoord)`, а не через vUv — поэтому кривой vUv не ломал эволюцию, но ломал ввод.
- RLE-данные из памяти ненадёжны: diehard = `6bo$2o$bo3b3o!` (7 клеток, 130 поколений), глайдер = `bo$2bo$3o!`. Проверено перебором и LifeWiki.
- `preserveDrawingBuffer: true` — нужен для кнопки PNG и `probe()`.

## Конвенции

- Комментарии в коде — только если пользователь попросит.
- Документация: `docs/CONTEXT.md` (обновлять в конце сессии), `docs/DECISIONS.md` (append-only).
- Коммиты прямо в main, заголовок ≤ 72 символов, повелительное наклонение.
