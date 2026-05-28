import { useEffect } from 'react';
import { Canvas } from './canvas/Canvas';
import { PersonPanel } from './panel/PersonPanel';
import { Toolbar } from './Toolbar';
import { useTreeStore } from './store/treeStore';

export default function App() {
  const init = useTreeStore((s) => s.init);
  const loaded = useTreeStore((s) => s.loaded);

  useEffect(() => {
    void init();
  }, [init]);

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
    </div>
  );
}
