import { useMemo, useRef, useState } from 'react';
import { useTreeStore } from './store/treeStore';
import { ImportReportModal } from './modals/ImportReportModal';
import { confirmDialog, toast } from './ui/dialog';
import { THEMES } from './theme';
import type { Tree } from './types';
// `ImportReport` is only used for typing local state — `import type` keeps the
// mapper module out of the initial bundle (it's loaded on demand below).
import type { ImportReport } from './import/gedcom-mapper';

export function Toolbar() {
  const tree = useTreeStore((s) => s.tree);
  const isDemoMode = useTreeStore((s) => s.isDemoMode);
  const selectedId = useTreeStore((s) => s.selectedPersonaId);
  const addPersona = useTreeStore((s) => s.addPersona);
  const deletePersona = useTreeStore((s) => s.deletePersona);
  const exportJson = useTreeStore((s) => s.exportJson);
  const startFresh = useTreeStore((s) => s.startFresh);
  const resetToDemo = useTreeStore((s) => s.resetToDemo);
  const openPanel = useTreeStore((s) => s.openPanel);
  const setSelected = useTreeStore((s) => s.setSelected);
  const focusPersona = useTreeStore((s) => s.focusPersona);
  const runAutoLayout = useTreeStore((s) => s.runAutoLayout);
  const setSearchOpen = useTreeStore((s) => s.setSearchOpen);
  const filters = useTreeStore((s) => s.filters);
  const setFilters = useTreeStore((s) => s.setFilters);
  const theme = useTreeStore((s) => s.theme);
  const setTheme = useTreeStore((s) => s.setTheme);
  const replaceTree = useTreeStore((s) => s.replaceTree);
  const runAutoLayoutAction = useTreeStore((s) => s.runAutoLayout);
  const undo = useTreeStore((s) => s.undo);
  const redo = useTreeStore((s) => s.redo);
  const canUndo = useTreeStore((s) => s.past.length > 0);
  const canRedo = useTreeStore((s) => s.future.length > 0);
  const treeList = useTreeStore((s) => s.treeList);
  const switchTree = useTreeStore((s) => s.switchTree);
  const renameTree = useTreeStore((s) => s.renameTree);
  const deleteTree = useTreeStore((s) => s.deleteTree);
  const panelOpen = useTreeStore(
    (s) => Boolean(s.panelPersonaId) || Boolean(s.panelEdgeId)
  );

  const importInputRef = useRef<HTMLInputElement>(null);
  const [openMenu, setOpenMenu] = useState<'filters' | 'export' | 'trees' | 'theme' | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [pendingImport, setPendingImport] = useState<{ tree: Tree; report: ImportReport } | null>(
    null
  );

  const allTags = useMemo(() => {
    if (!tree) return [] as string[];
    const s = new Set<string>();
    for (const p of Object.values(tree.personas)) {
      for (const t of p.tags ?? []) s.add(t);
    }
    return [...s].sort();
  }, [tree]);

  const onAdd = () => {
    const id = addPersona({ firstName: 'Новая персона' });
    setSelected(id);
    focusPersona(id);
    openPanel(id);
  };

  const onDelete = async () => {
    if (!selectedId) return;
    if (await confirmDialog({ message: 'Удалить выбранную персону?', danger: true, confirmLabel: 'Удалить' }))
      deletePersona(selectedId);
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onExportJson = () => {
    const json = exportJson();
    downloadBlob(new Blob([json], { type: 'application/json' }), `${tree?.name ?? 'tree'}.json`);
    setOpenMenu(null);
  };

  const onExportGentree = async () => {
    if (!tree) return;
    // Lazy: jszip (~95 kB) is only fetched when the user actually exports.
    const { exportGentree } = await import('./export/gentree');
    const blob = await exportGentree(tree);
    downloadBlob(blob, `${tree.name || 'tree'}.gentree`);
    setOpenMenu(null);
  };

  const onImportFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const file = files[0];
    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.ged') || file.type === 'text/x-gedcom') {
        const text = await file.text();
        // Lazy: parse-gedcom + mapper only loaded for .ged files.
        const { mapGedcomToTree } = await import('./import/gedcom-mapper');
        const result = mapGedcomToTree(text);
        setPendingImport(result);
      } else {
        // Lazy: jszip only loaded for .gentree/.zip imports.
        const { importGentree } = await import('./export/gentree');
        const imported = await importGentree(file);
        await replaceTree(imported);
      }
    } catch (err) {
      toast(`Не удалось импортировать: ${(err as Error).message}`, 'error');
    }
  };

  const confirmGedcomImport = async () => {
    if (!pendingImport) return;
    await replaceTree(pendingImport.tree);
    runAutoLayoutAction();
    setPendingImport(null);
  };

  const onStartFresh = async () => {
    // Adds a new empty tree to the library and switches to it.
    await startFresh();
  };

  const onReset = async () => {
    // Switches to the demo tree (creates it on first call).
    await resetToDemo();
  };

  const activeFilters =
    (filters.tag ? 1 : 0) + (filters.livingOnly ? 1 : 0) + (filters.withMediaOnly ? 1 : 0);

  return (
    <div
      className={`absolute top-3 left-3 flex gap-2 items-center z-10 flex-wrap transition-[right] ${
        panelOpen ? 'right-[392px]' : 'right-3'
      }`}
    >
      <div className="bg-panel border border-line rounded-card px-3.5 py-2 font-semibold shadow-soft">
        GenTree <small className="text-muted font-normal ml-1.5">MVP</small>
      </div>

      {isDemoMode && (
        <div className="bg-accent-soft border border-accent/30 text-accent rounded-card px-3 py-1.5 text-xs">
          Демо-режим
        </div>
      )}

      <div className="relative">
        <Btn
          onClick={() => setOpenMenu(openMenu === 'trees' ? null : 'trees')}
          title="Древа в библиотеке"
        >
          🌳 {tree?.name ?? 'Древо'}{treeList.length > 1 && ` · ${treeList.length}`} ▾
        </Btn>
        {openMenu === 'trees' && (
          <div className="absolute left-0 mt-1 w-80 bg-panel border border-line rounded-card shadow-soft p-1 z-20 text-sm max-h-[60vh] overflow-y-auto">
            {treeList.length === 0 ? (
              <div className="text-muted text-xs px-3 py-2">Пусто</div>
            ) : (
              treeList.map((entry) => {
                const isActive = entry.id === tree?.id;
                const isRenaming = renamingId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center gap-1 px-2 py-1.5 rounded ${
                      isActive ? 'bg-accent-soft' : 'hover:bg-bg'
                    }`}
                  >
                    {isRenaming ? (
                      <input
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            void renameTree(entry.id, renameDraft);
                            setRenamingId(null);
                          } else if (e.key === 'Escape') {
                            setRenamingId(null);
                          }
                        }}
                        onBlur={() => {
                          void renameTree(entry.id, renameDraft);
                          setRenamingId(null);
                        }}
                        className="flex-1 border border-accent rounded px-1.5 py-0.5 text-sm"
                      />
                    ) : (
                      <button
                        onClick={() => {
                          if (!isActive) void switchTree(entry.id);
                          setOpenMenu(null);
                        }}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className={`truncate ${isActive ? 'font-semibold text-accent' : ''}`}>
                          {entry.name}
                        </div>
                        <div className="text-[11px] text-muted">
                          {entry.personaCount} персон ·{' '}
                          {new Date(entry.updatedAt).toLocaleDateString()}
                        </div>
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setRenamingId(entry.id);
                        setRenameDraft(entry.name);
                      }}
                      title="Переименовать"
                      className="text-muted hover:text-ink text-xs px-1"
                    >
                      ✎
                    </button>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (
                          await confirmDialog({
                            title: 'Удалить древо?',
                            message: `«${entry.name}» — будет удалено ${entry.personaCount} персон и все вложенные медиа. Действие не отменяется.`,
                            danger: true,
                            confirmLabel: 'Удалить',
                          })
                        ) {
                          void deleteTree(entry.id);
                        }
                      }}
                      title="Удалить древо"
                      className="text-danger hover:opacity-80 text-xs px-1"
                    >
                      🗑
                    </button>
                  </div>
                );
              })
            )}
            <div className="border-t border-line mt-1 pt-1 flex gap-1">
              <button
                onClick={() => {
                  void onStartFresh();
                  setOpenMenu(null);
                }}
                className="flex-1 text-left px-3 py-1.5 hover:bg-bg rounded text-xs"
              >
                + Новое пустое
              </button>
              <button
                onClick={() => {
                  void onReset();
                  setOpenMenu(null);
                }}
                className="flex-1 text-left px-3 py-1.5 hover:bg-bg rounded text-xs"
              >
                + Демо Романовых
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={() => setSearchOpen(true)}
        title="Поиск (⌘K)"
        className="bg-panel border border-line rounded-card px-3 py-2 text-[13px] shadow-soft hover:bg-panel flex items-center gap-1.5"
      >
        🔍 <span className="text-muted text-[11px]">⌘K</span>
      </button>

      <div className="flex-1" />

      <Btn onClick={undo} disabled={!canUndo} title="Отменить (⌘Z)">
        ↶
      </Btn>
      <Btn onClick={redo} disabled={!canRedo} title="Повторить (⌘⇧Z)">
        ↷
      </Btn>

      <Btn onClick={onAdd}>+ Персона</Btn>
      <Btn onClick={onDelete} disabled={!selectedId} danger>
        Удалить
      </Btn>
      <Btn onClick={runAutoLayout}>Авто-раскладка</Btn>

      <div className="relative">
        <Btn onClick={() => setOpenMenu(openMenu === 'filters' ? null : 'filters')}>
          Фильтры{activeFilters > 0 && ` · ${activeFilters}`}
        </Btn>
        {openMenu === 'filters' && (
          <div className="absolute right-0 mt-1 w-64 bg-panel border border-line rounded-card shadow-soft p-3 z-20 text-sm space-y-2">
            <label className="block">
              <span className="block text-[11px] text-muted uppercase mb-1">Тег</span>
              <select
                value={filters.tag ?? ''}
                onChange={(e) => setFilters({ tag: e.target.value || null })}
                className="w-full border border-line rounded-lg px-2 py-1"
              >
                <option value="">все теги</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={filters.livingOnly}
                onChange={(e) => setFilters({ livingOnly: e.target.checked })}
              />
              <span>только живущих</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={filters.withMediaOnly}
                onChange={(e) => setFilters({ withMediaOnly: e.target.checked })}
              />
              <span>с медиа</span>
            </label>
            <button
              onClick={() =>
                setFilters({ tag: null, livingOnly: false, withMediaOnly: false })
              }
              className="text-[11px] text-muted hover:text-ink"
            >
              сбросить
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        <Btn onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')}>
          Экспорт ▾
        </Btn>
        {openMenu === 'export' && (
          <div className="absolute right-0 mt-1 w-56 bg-panel border border-line rounded-card shadow-soft p-1 z-20 text-sm">
            <button
              onClick={onExportGentree}
              className="block w-full text-left px-3 py-1.5 hover:bg-bg rounded"
            >
              .gentree (zip с медиа)
            </button>
            <button
              onClick={onExportJson}
              className="block w-full text-left px-3 py-1.5 hover:bg-bg rounded"
            >
              JSON (только метаданные)
            </button>
          </div>
        )}
      </div>

      <Btn onClick={() => importInputRef.current?.click()}>Импорт</Btn>

      <div className="relative">
        <Btn
          onClick={() => setOpenMenu(openMenu === 'theme' ? null : 'theme')}
          title="Тема оформления"
        >
          🎨 ▾
        </Btn>
        {openMenu === 'theme' && (
          <div className="absolute right-0 mt-1 w-64 bg-panel border border-line rounded-card shadow-soft p-1 z-20 text-sm">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  setOpenMenu(null);
                }}
                className={`block w-full text-left px-3 py-1.5 hover:bg-bg rounded ${
                  theme === t.id ? 'font-semibold text-accent' : ''
                }`}
              >
                {theme === t.id ? '✓ ' : ''}
                {t.label}
                <span className="block text-[11px] text-muted font-normal">{t.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <input
        ref={importInputRef}
        type="file"
        accept=".gentree,.zip,.ged"
        className="hidden"
        onChange={(e) => {
          void onImportFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {pendingImport && (
        <ImportReportModal
          report={pendingImport.report}
          onConfirm={confirmGedcomImport}
          onCancel={() => setPendingImport(null)}
        />
      )}
    </div>
  );
}

function Btn({
  children,
  onClick,
  disabled,
  danger,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`bg-panel border border-line rounded-card px-3 py-2 text-[13px] shadow-soft hover:bg-panel active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed ${
        danger ? 'text-danger' : 'text-ink'
      }`}
    >
      {children}
    </button>
  );
}
