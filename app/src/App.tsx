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
  const undo = useTreeStore((s) => s.undo);
  const redo = useTreeStore((s) => s.redo);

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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen, undo, redo]);

  if (!loaded) {
    return (
      <div className="h-full w-full flex items-center justify-center text-muted">
        Загрузка…
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <Toolbar />
      <Canvas />
      <PersonPanel />
      <EdgePanel />
      <DialogHost />
    </div>
  );
}
