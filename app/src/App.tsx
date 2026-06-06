import { useEffect } from 'react';
import { Canvas } from './canvas/Canvas';
import { PersonPanel } from './panel/PersonPanel';
import { EdgePanel } from './panel/EdgePanel';
import { Toolbar } from './Toolbar';
import { DialogHost } from './ui/DialogHost';
import { useTreeStore } from './store/treeStore';

if (typeof window !== 'undefined') {
  (window as unknown as { gentreeStore: typeof useTreeStore }).gentreeStore = useTreeStore;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export default function App() {
  const init = useTreeStore((s) => s.init);
  const loaded = useTreeStore((s) => s.loaded);
  const setSearchOpen = useTreeStore((s) => s.setSearchOpen);
  const searchOpen = useTreeStore((s) => s.searchOpen);
  const undo = useTreeStore((s) => s.undo);
  const redo = useTreeStore((s) => s.redo);
  const selectedPersonaId = useTreeStore((s) => s.selectedPersonaId);
  const panelPersonaId = useTreeStore((s) => s.panelPersonaId);
  const panelEdgeId = useTreeStore((s) => s.panelEdgeId);
  const openPanel = useTreeStore((s) => s.openPanel);
  const openEdgePanel = useTreeStore((s) => s.openEdgePanel);
  const setEditingEdge = useTreeStore((s) => s.setEditingEdge);
  const deletePersonaAction = useTreeStore((s) => s.deletePersona);
  const deleteRelationship = useTreeStore((s) => s.deleteRelationship);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      // Undo/redo — global, but never steal focus from inputs.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      // Windows-style redo: Ctrl+Y
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isEditableTarget(e.target)) return;
        e.preventDefault();
        redo();
        return;
      }
      // Esc — escape hatch. Order: inline-editing edge → side panel → search.
      // Modals (confirm/ConnectionType/ImportReport) handle their own Esc.
      if (e.key === 'Escape') {
        if (isEditableTarget(e.target)) return;
        if (searchOpen) {
          setSearchOpen(false);
          return;
        }
        if (panelPersonaId) {
          openPanel(null);
          return;
        }
        if (panelEdgeId) {
          setEditingEdge(null);
          openEdgePanel(null);
          return;
        }
        return;
      }
      // Delete / Backspace — drop the focused entity. Priority: open edge
      // panel → open persona panel → selected persona on canvas. Inputs are
      // exempt via isEditableTarget so editing names doesn't nuke the row.
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (isEditableTarget(e.target)) return;
        if (panelEdgeId) {
          e.preventDefault();
          deleteRelationship(panelEdgeId);
          openEdgePanel(null);
          return;
        }
        if (panelPersonaId) {
          e.preventDefault();
          deletePersonaAction(panelPersonaId);
          return;
        }
        if (selectedPersonaId) {
          e.preventDefault();
          deletePersonaAction(selectedPersonaId);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    setSearchOpen,
    undo,
    redo,
    searchOpen,
    panelPersonaId,
    panelEdgeId,
    openPanel,
    openEdgePanel,
    setEditingEdge,
    selectedPersonaId,
    deletePersonaAction,
    deleteRelationship,
  ]);

  if (!loaded) {
    return (
      <div className="h-full w-full flex items-center justify-center text-muted">
        Загрузка…
      </div>
    );
  }

  return (
    <div className="relative h-full w-full" role="application" aria-label="GenTree — редактор древа">
      <Toolbar />
      <Canvas />
      <PersonPanel />
      <EdgePanel />
      <DialogHost />
    </div>
  );
}
