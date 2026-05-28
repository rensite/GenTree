import { useTreeStore } from './store/treeStore';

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

  const onAdd = () => {
    const id = addPersona({
      firstName: 'Новая персона',
      position: { x: 200 + Math.random() * 200, y: 200 + Math.random() * 200 },
    });
    openPanel(id);
  };

  const onDelete = () => {
    if (!selectedId) return;
    if (confirm('Удалить выбранную персону?')) deletePersona(selectedId);
  };

  const onExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tree?.name ?? 'tree'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onStartFresh = async () => {
    if (confirm('Создать пустое древо? Текущее демо будет заменено.')) {
      await startFresh();
    }
  };

  const onReset = async () => {
    if (confirm('Сбросить и загрузить демо Романовых? Все ваши изменения будут удалены.')) {
      await resetToDemo();
    }
  };

  return (
    <div className="absolute top-3 left-3 right-3 flex gap-2 items-center z-10">
      <div className="bg-panel border border-line rounded-card px-3.5 py-2 font-semibold shadow-soft">
        GenTree <small className="text-muted font-normal ml-1.5">MVP · этап 1</small>
      </div>

      {isDemoMode && (
        <div className="bg-accent-soft border border-accent/30 text-accent rounded-card px-3 py-1.5 text-xs">
          Демо-режим — любое изменение создаст ваше древо
        </div>
      )}

      <div className="flex-1" />

      <Btn onClick={onAdd}>+ Персона</Btn>
      <Btn onClick={onDelete} disabled={!selectedId} danger>
        Удалить выбранную
      </Btn>
      <Btn onClick={onExport}>Экспорт JSON</Btn>
      <Btn onClick={onStartFresh}>Пустое древо</Btn>
      <Btn onClick={onReset}>Сбросить к демо</Btn>
    </div>
  );
}

function Btn({
  children,
  onClick,
  disabled,
  danger,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`bg-panel border border-line rounded-card px-3 py-2 text-[13px] shadow-soft hover:bg-white active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed ${
        danger ? 'text-danger' : 'text-ink'
      }`}
    >
      {children}
    </button>
  );
}
