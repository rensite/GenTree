import { useEffect, useMemo, useRef, useState } from 'react';
import { useReactFlow } from '@xyflow/react';
import { useTreeStore } from '../store/treeStore';
import type { Persona } from '../types';

export function SearchPalette() {
  const open = useTreeStore((s) => s.searchOpen);
  const close = useTreeStore((s) => s.setSearchOpen);
  const tree = useTreeStore((s) => s.tree);
  const setSelected = useTreeStore((s) => s.setSelected);
  const { setCenter } = useReactFlow();

  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Reset the search buffer and focus the input each time the palette opens.
    if (open) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setQuery('');
      setActiveIdx(0);
      /* eslint-enable react-hooks/set-state-in-effect */
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const matches = useMemo<Persona[]>(() => {
    if (!tree) return [];
    const all = Object.values(tree.personas);
    if (!query.trim()) return all.slice(0, 12);
    const q = query.trim().toLowerCase();
    return all
      .map((p) => {
        const name = `${p.firstName} ${p.lastName ?? ''} ${p.maidenName ?? ''}`.toLowerCase();
        const tags = (p.tags ?? []).join(' ').toLowerCase();
        const place = `${p.birthPlace ?? ''} ${p.deathPlace ?? ''}`.toLowerCase();
        let score = 0;
        if (name.includes(q)) score += 3;
        if (name.startsWith(q)) score += 2;
        if (tags.includes(q)) score += 1;
        if (place.includes(q)) score += 1;
        return { p, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.p);
  }, [query, tree]);

  if (!open) return null;

  const pick = (p: Persona) => {
    setSelected(p.id);
    setCenter(p.position.x + 110, p.position.y + 55, { zoom: 1.1, duration: 400 });
    close(false);
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center pt-24 bg-ink/40"
      onClick={() => close(false)}
    >
      <div
        className="bg-white rounded-card w-[480px] max-w-[90vw] shadow-soft overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close(false);
            else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIdx((i) => Math.min(matches.length - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter') {
              const m = matches[activeIdx];
              if (m) pick(m);
            }
          }}
          placeholder="Поиск персон, тегов, мест…"
          className="w-full px-4 py-3 border-b border-line text-sm focus:outline-none"
        />
        <div className="max-h-[300px] overflow-y-auto">
          {matches.length === 0 ? (
            <div className="text-muted text-sm p-4 text-center">Ничего не найдено</div>
          ) : (
            matches.map((p, i) => (
              <button
                key={p.id}
                onMouseEnter={() => setActiveIdx(i)}
                onClick={() => pick(p)}
                className={`w-full text-left px-4 py-2 text-sm border-l-2 flex justify-between items-center ${
                  i === activeIdx
                    ? 'bg-accent-soft border-accent'
                    : 'border-transparent hover:bg-bg'
                }`}
              >
                <span className="truncate">
                  {p.firstName} {p.lastName ?? ''}
                  {p.maidenName && (
                    <span className="text-muted ml-1">({p.maidenName})</span>
                  )}
                </span>
                <span className="text-muted text-xs shrink-0 ml-2">
                  {p.birthDate?.year ?? ''}
                  {p.deathDate?.year ? `–${p.deathDate.year}` : ''}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="text-[10px] text-muted px-4 py-1.5 border-t border-line">
          ↑↓ — выбор · Enter — открыть · Esc — закрыть
        </div>
      </div>
    </div>
  );
}
