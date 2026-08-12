<p align="center">
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white"> <img alt="WebGL2" src="https://img.shields.io/badge/WebGL2-990000?logo=webgl&logoColor=white"> <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black"> <img alt="License" src="https://img.shields.io/badge/License-MIT-yellow.svg">
</p>

<h1 align="center">LifeGPU</h1>
<p align="center">Клеточный автомат Конвея «Жизнь» на WebGL2 — 4K-сетка, тысячи поколений в секунду, bloom и heatmap.</p>

---

Вся симуляция считается на GPU (ping-pong текстуры, фрагментный шейдер), CPU не участвует в эволюции. Один файл, ноль зависимостей: открыл `index.html` — работает.

- **Симуляция на GPU** — сетка до 4096², скорость 1–60 поколений/кадр, тор-топология.
- **Гибкие правила** — 9 пресетов (Конвей, HighLife, День/Ночь, Seeds, 2×2, Лабиринт, Коралл, Отжиг, Жизнь без смерти) + ручной редактор B0–B8/S0–S8 на лету.
- **Визуальные эффекты** — heatmap возраста клеток, хвосты (затухающие следы), bloom, 6 палитр, виньетка.
- **Библиотека объектов** — RLE-паттерны: глайдер, LWSS, пушка Госпера, R-пентино, жёлудь, diehard, пульсар, пентадекатлон; ghost-превью, поворот, штамп по клику.
- **Интерактив** — кисть/ластик, zoom колесом, панорама средней кнопкой, размер кисти, экспорт кадра в PNG.
- **Zoom/pan** — рендер-трансформация UV, симуляция не трогается.

## Быстрый старт

```bash
git clone https://github.com/AlexanderKuzikov/LifeGPU.git
cd LifeGPU
# просто открыть в браузере:
start index.html
# или раздать по HTTP:
python -m http.server 8000
```

Нужен WebGL2 (любой современный Chrome/Edge/Firefox).

## Управление

| Действие | Как |
|---|---|
| Кисть / ластик | ЛКМ / ПКМ |
| Zoom / панорама | колесо / СКМ |
| Пауза / шаг | Space / S |
| Очистить / шум | C / G |
| Панель / весь экран | H / F |
| Поворот фигуры / отмена | R / Esc |
| Размер кисти | [ и ] |

## Документация

- [`docs/CONTEXT.md`](docs/CONTEXT.md) — состояние проекта
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — архитектурные решения

## Статус

**v1.0.0** — работает, верифицировано headless-тестами (24/24): GPU-эволюция совпадает с CPU-эталоном (блок, глайдер, diehard, пушка Госпера), RLE-данные проверены перебором.

## Лицензия

[Apache-2.0](LICENSE) © Alexander Kuzikov
