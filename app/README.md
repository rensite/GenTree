# GenTree — приложение

Vite + React + TypeScript. Это каталог самого приложения; обзор проекта — в
[корневом README](../README.md), архитектура — в [`ARCHITECTURE.md`](../ARCHITECTURE.md).

## Требования

Node ≥ 20 (см. `.nvmrc`). С nvm: `nvm use`.

## Команды

```bash
npm install
npm run dev      # дев-сервер Vite с HMR
npm test         # Vitest (юнит + интеграция)
npm run build    # tsc -b && vite build
npm run lint     # ESLint
```

## Структура `src/`

| Каталог | Что внутри |
|---|---|
| `types.ts` | zod-схемы и выведённые из них типы (`Persona`, `Relationship`, `MediaAsset`, `Story`, `Tree`) + валидаторы границ. |
| `store/` | Zustand-стор (`treeStore.ts`) — единая точка мутаций через `applyMutation`, история undo/redo. |
| `db/` | Dexie/IndexedDB (`dexie.ts`) и хранилище Blob (`media.ts`). |
| `canvas/` | Канвас React Flow, карточка персоны, рёбра, авто-раскладка (`dagre`), поиск. |
| `panel/` | Правая панель: профиль, медиа-галерея, лайтбокс, истории, связи, хронология. |
| `modals/` | Модалки выбора типа связи и отчёта об импорте. |
| `import/` | Парсер и мэппер GEDCOM, разбор дат. |
| `export/` | Экспорт/импорт `.gentree` (zip). |
| `lib/` | Утилиты: даты, markdown, `@mentions`, превью, хук медиа-Blob. |
| `welcome/` | Демо-древо и генерация портретов для него. |
