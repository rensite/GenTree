# GenTree

Веб-приложение для построения генеалогического древа с богатым медиа-контентом (фото, видео, аудио, тексты), визуализацией отношений на канвасе и сохранением семейных историй.

> **Статус:** MVP, фаза прототипа. Один пользователь, локальное хранение в IndexedDB, без бэкенда.

---

## Что в репозитории

| Файл | Назначение |
|---|---|
| `ARCHITECTURE.md` | **Основной документ.** Стек, модель данных, архитектура канваса, медиа и историй, GEDCOM, этапы разработки, стартовый экран, риски |
| `prototype.html` | Рабочий прототип канваса — один HTML-файл, открывается в браузере |
| `app.js` | Скомпилированный JS прототипа (загружается из `prototype.html`) |
| `README.md` | Этот файл — как запустить, что дальше |

---

## Как запустить прототип

Прототип нужно открывать **через локальный HTTP-сервер**, а не двойным кликом по файлу. `file://` блокирует загрузку скриптов с CDN в современных браузерах.

### Вариант 1 — Python (встроен в macOS)

```bash
cd "/Users/renattogalini/WWW/LABS/GENTREE (1)"
python3 -m http.server 8765
```

Открыть в браузере: <http://localhost:8765/prototype.html>

### Вариант 2 — Node.js

```bash
cd "/Users/renattogalini/WWW/LABS/GENTREE (1)"
npx serve .
```

### Вариант 3 — VS Code Live Server

Установить расширение «Live Server», правый клик по `prototype.html` → «Open with Live Server».

---

## Что есть в прототипе

- **Демо-древо** из 6 персон (Петровы, 3 поколения, два брака, четверо детей) — загружается автоматически при первом запуске.
- **Кастомные карточки персон** с аватаром-инициалами, годами жизни, местом и тегами.
- **Разные стили связей**: брак — двойная красная линия с символом ⚭ и годом, родительская биологическая — серая сплошная, приёмная — пунктир, кастомные («крёстный», «опекун») — синяя пунктирная.
- **Создание связи перетаскиванием** — потяни от точки на одной карточке к другой → попап с выбором типа связи.
- **Боковая панель** редактирования персоны: имя, фамилия, даты, место, биография, теги.
- **Автосохранение в IndexedDB** — обновляешь страницу, всё на месте.
- **Тулбар**: добавить персону, удалить выбранную, экспорт в JSON, сброс к демо.
- **React Flow из коробки**: зум колесом, перемещение, мини-карта, контролы.

### Чего ещё нет (по плану в `ARCHITECTURE.md`)

- Загрузка медиа (этап 2)
- Истории, markdown-редактор, @mentions (этап 3)
- Авто-раскладка `dagre`, Cmd+K поиск, фильтры, экспорт `.gentree` (этап 4)
- Импорт GEDCOM (этап 5)

---

## От прототипа к настоящему проекту

Прототип — это «пощупать концепцию». Полная версия должна быть на нормальном стеке. Что делать в Claude Code:

### Шаг 1. Завести Vite-проект

```bash
cd "/Users/renattogalini/WWW/LABS/GENTREE (1)"
npm create vite@latest app -- --template react-ts
cd app
npm install
```

### Шаг 2. Установить зависимости

```bash
npm install @xyflow/react zustand dexie jszip
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

Опционально позже:
- `dagre` или `elkjs` — для автоматической раскладки
- `@uiw/react-md-editor` или `tiptap` — для редактора историй
- `exifr` — для извлечения метаданных фото
- `parse-gedcom` — для импорта GEDCOM (этап 5)

### Шаг 3. Скопировать модели данных

`Persona`, `Relationship`, `MediaAsset`, `Story`, `Tree` уже расписаны в `ARCHITECTURE.md` разделах 2.1–2.5. Скопировать их как `src/types.ts`.

### Шаг 4. Структура папок (рекомендация)

```
app/
├── src/
│   ├── types.ts                 # Persona, Relationship, MediaAsset, Story, Tree
│   ├── store/
│   │   └── treeStore.ts         # Zustand
│   ├── db/
│   │   ├── dexie.ts             # IndexedDB через Dexie
│   │   ├── media.ts             # CRUD для Blob
│   │   └── backup.ts            # авто-бэкап
│   ├── canvas/
│   │   ├── Canvas.tsx           # ReactFlow + Provider
│   │   ├── PersonNode.tsx       # карточка
│   │   ├── RelationshipEdge.tsx # стили связей
│   │   └── layout.ts            # dagre wrapper
│   ├── panel/
│   │   ├── PersonPanel.tsx      # правая панель
│   │   ├── MediaGallery.tsx
│   │   ├── StoryList.tsx
│   │   └── Timeline.tsx
│   ├── modals/
│   │   ├── ConnectionTypeModal.tsx
│   │   └── ImportModal.tsx
│   ├── import/                  # этап 5
│   │   ├── gedcom-parser.ts
│   │   ├── gedcom-mapper.ts
│   │   └── gedcom-date.ts
│   ├── export/
│   │   └── gentree.ts           # zip
│   ├── welcome/
│   │   ├── Welcome.tsx          # стартовый экран
│   │   └── demo-tree.json
│   └── App.tsx
├── public/
│   └── demo/                    # медиа для демо-древа
└── ARCHITECTURE.md              # симлинк/копия на уровне выше
```

### Шаг 5. Что переносить из прототипа

Прототип — справочник по UX-решениям, а не код для копирования. Из него возьми:

- Визуальный язык (палитра, скругления, тени) — в `tailwind.config.js`
- Стили рёбер из `RelationshipEdge` — это рабочий референс
- Логику попапа выбора типа связи на `onConnect`
- Демо-древо Петровых в `welcome/demo-tree.json`
- Логику автосохранения в IndexedDB с debounce

Не переноси:
- Inline-стили — перевести на Tailwind
- `compiled.js` — будет Vite + TS
- IndexedDB напрямую — заменить на Dexie

---

## Этапы разработки

Полный план — в `ARCHITECTURE.md` разделе 7.

1. **Канвас и модель** (1–2 нед.) — Vite + React Flow + Dexie, карточки, связи, боковая панель
2. **Медиа** (1 нед.) — загрузка фото в IndexedDB, thumbnail-генерация, галерея, аватары
3. **Истории и связи** (1 нед.) — markdown-редактор, @mentions, метаданные связей
4. **Полировка** (1 нед.) — авто-раскладка, поиск, фильтры, экспорт `.gentree`
5. **Импорт GEDCOM** (1–1.5 нед.) — парсер, мэппер, UI импорта, отчёт
6. **За пределами MVP** — тегирование лиц, хронологическая шкала, Tauri, multi-user

---

## Ключевые решения (зафиксированы)

- **Стек:** Vite + React + TypeScript + React Flow + Zustand + Tailwind + Dexie/IndexedDB
- **Платформа:** веб (Tauri — позже, если веба перестанет хватать)
- **Хранилище:** локально через IndexedDB, медиа как Blob, экспорт `.gentree` (zip с `tree.json` + `media/`)
- **Стартовый экран:** интерактивное демо-древо + кнопка «Начать работу»
- **GEDCOM:** импорт включён в этап 5
- **Модель:** четыре сущности — Persona, Relationship (отдельно, не поле в Persona), MediaAsset, Story

## Открытые вопросы

Подробно в `ARCHITECTURE.md` разделе 10:

1. Имя проекта (сейчас GenTree — рабочее)
2. Демо-семья: известная (Романовы) или вымышленная (Петровы из прототипа)
3. Дизайн-направление: тёплый «семейный альбом» vs строгий современный (Notion/Linear)
4. Шкала приоритетов в первом релизе

---

## Полезные ссылки

- React Flow / XYFlow: <https://reactflow.dev>
- Dexie (IndexedDB обёртка): <https://dexie.org>
- Zustand: <https://github.com/pmndrs/zustand>
- GEDCOM spec 7.0: <https://gedcom.io>
- parse-gedcom: <https://www.npmjs.com/package/parse-gedcom>
- Образцы `.ged` файлов: <https://www.familytreemaker.com/users/h/u/g/Geoff-Huggins-Sjr/FAMI1-0001/PEDI/index.html> (`royal92.ged` — классика для тестов)
