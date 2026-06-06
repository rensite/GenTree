import { useEffect, useMemo, useState } from 'react';
import { useTreeStore } from '../store/treeStore';
import { renderMarkdown } from '../lib/markdown';
import { extractMentionedPersonaIds } from '../lib/mentions';
import { confirmDialog } from '../ui/dialog';
import type { Persona, Story } from '../types';

export function StoryList({ personaId }: { personaId: string }) {
  const tree = useTreeStore((s) => s.tree);
  const addStory = useTreeStore((s) => s.addStory);
  const updateStory = useTreeStore((s) => s.updateStory);
  const deleteStory = useTreeStore((s) => s.deleteStory);
  const setStoryPersonas = useTreeStore((s) => s.setStoryPersonas);
  const openPanel = useTreeStore((s) => s.openPanel);

  const [editingId, setEditingId] = useState<string | null>(null);

  const stories = useMemo<Story[]>(() => {
    if (!tree) return [];
    return Object.values(tree.stories)
      .filter((s) => s.personaIds.includes(personaId))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [tree, personaId]);

  if (!tree) return null;

  const onCreate = () => {
    const id = addStory([personaId], 'Без названия', '');
    setEditingId(id);
  };

  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={onCreate}
        className="self-start text-sm border border-line rounded-card px-3 py-1.5 hover:bg-bg"
      >
        + Новая история
      </button>

      {stories.length === 0 && (
        <div className="text-muted text-xs text-center py-6">
          Пока нет историй. @Имя в тексте — автоматически свяжет с другой персоной.
        </div>
      )}

      {stories.map((story) => (
        <StoryCard
          key={story.id}
          story={story}
          editing={editingId === story.id}
          onEdit={() => setEditingId(story.id)}
          onClose={() => setEditingId(null)}
          onChange={(patch) => {
            updateStory(story.id, patch);
            if (typeof patch.body === 'string') {
              const ids = extractMentionedPersonaIds(patch.body, tree.personas);
              const merged = Array.from(new Set([personaId, ...ids]));
              if (
                merged.length !== story.personaIds.length ||
                merged.some((id, i) => id !== story.personaIds[i])
              ) {
                setStoryPersonas(story.id, merged);
              }
            }
          }}
          onDelete={async () => {
            if (await confirmDialog({ message: `Удалить историю «${story.title}»?`, danger: true, confirmLabel: 'Удалить' })) {
              deleteStory(story.id);
              if (editingId === story.id) setEditingId(null);
            }
          }}
          onPersonaClick={(pid) => openPanel(pid)}
        />
      ))}
    </div>
  );
}

// Render markdown asynchronously so we can lazy-load `marked`. Returns the
// last successfully-rendered HTML so the UI doesn't flicker between renders.
function useRenderedMarkdown(body: string, personas: Record<string, Persona>): string {
  const [html, setHtml] = useState<string>('');
  useEffect(() => {
    let cancelled = false;
    renderMarkdown(body, personas).then((out) => {
      if (!cancelled) setHtml(out);
    });
    return () => {
      cancelled = true;
    };
  }, [body, personas]);
  return html;
}

// Intercept clicks on persona-link anchors and route them through the panel.
function handlePersonaLinkClick(
  e: React.MouseEvent<HTMLDivElement>,
  onPersonaClick: (id: string) => void
) {
  const target = e.target as HTMLElement;
  if (target.tagName !== 'A') return;
  const href = (target as HTMLAnchorElement).getAttribute('href') ?? '';
  const match = href.match(/^#persona-(.+)$/);
  if (match) {
    e.preventDefault();
    onPersonaClick(match[1]);
  }
}

function StoryCard({
  story,
  editing,
  onEdit,
  onClose,
  onChange,
  onDelete,
  onPersonaClick,
}: {
  story: Story;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onChange: (patch: Partial<Story>) => void;
  onDelete: () => void;
  onPersonaClick: (id: string) => void;
}) {
  const tree = useTreeStore((s) => s.tree);
  const html = useRenderedMarkdown(story.body || '_(пусто)_', tree?.personas ?? {});
  if (!tree) return null;

  return (
    <div className="border border-line rounded-card overflow-hidden">
      <header className="flex justify-between items-start px-3 py-2 bg-bg border-b border-line gap-2">
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              className="w-full bg-transparent text-sm font-semibold focus:outline-none"
              value={story.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Название истории"
            />
          ) : (
            <button
              onClick={onEdit}
              className="text-left text-sm font-semibold w-full truncate hover:text-accent"
            >
              {story.title || 'Без названия'}
            </button>
          )}
        </div>
        <div className="flex gap-1 shrink-0">
          {editing ? (
            <button
              onClick={onClose}
              className="text-[11px] text-muted hover:text-ink px-2 py-1"
            >
              готово
            </button>
          ) : (
            <button
              onClick={onEdit}
              className="text-[11px] text-muted hover:text-ink px-2 py-1"
            >
              ред.
            </button>
          )}
          <button
            onClick={onDelete}
            className="text-[11px] text-danger hover:underline px-1 py-1"
            aria-label="Удалить"
          >
            ×
          </button>
        </div>
      </header>

      {editing ? (
        <div className="p-3 space-y-2">
          <textarea
            value={story.body}
            onChange={(e) => onChange({ body: e.target.value })}
            rows={6}
            placeholder="Рассказ в markdown. Упомяните @Имя для связи."
            className="w-full text-sm border border-line rounded-lg p-2 bg-white focus:outline-none focus:border-accent font-mono"
          />
          <div
            className="text-sm prose-content border-t border-line pt-2"
            onClick={(e) => handlePersonaLinkClick(e, onPersonaClick)}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      ) : (
        <div
          className="p-3 text-sm prose-content"
          onClick={(e) => handlePersonaLinkClick(e, onPersonaClick)}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}

      {story.personaIds.length > 1 && (
        <footer className="px-3 py-1.5 text-[11px] text-muted border-t border-line bg-bg flex flex-wrap gap-1">
          <span>упомянуты:</span>
          {story.personaIds.map((pid) => {
            const p = tree.personas[pid];
            if (!p) return null;
            return (
              <button
                key={pid}
                onClick={() => onPersonaClick(pid)}
                className="text-accent hover:underline"
              >
                {p.firstName} {p.lastName ?? ''}
              </button>
            );
          })}
        </footer>
      )}
    </div>
  );
}
