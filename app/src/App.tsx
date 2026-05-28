import { useEffect } from 'react';
import { Canvas } from './canvas/Canvas';
import { PersonPanel } from './panel/PersonPanel';
import { EdgePanel } from './panel/EdgePanel';
import { Toolbar } from './Toolbar';
import { useTreeStore } from './store/treeStore';

if (typeof window !== 'undefined') {
  (window as unknown as { gentreeStore: typeof useTreeStore }).gentreeStore = useTreeStore;
}

export default function App() {
  const init = useTreeStore((s) => s.init);
  const loaded = useTreeStore((s) => s.loaded);
  const setSearchOpen = useTreeStore((s) => s.setSearchOpen);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearchOpen]);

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
    </div>
  );
}
