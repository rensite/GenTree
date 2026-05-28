import { useMemo } from 'react';
import { useTreeStore } from '../store/treeStore';
import { formatPartial } from '../lib/date';
import type { PartialDate } from '../types';

type Event = {
  key: string;
  date?: PartialDate;
  title: string;
  detail?: string;
  kind: 'birth' | 'death' | 'marriage' | 'divorce' | 'child' | 'story';
};

const sortKey = (d?: PartialDate): number => {
  if (!d?.year) return Number.POSITIVE_INFINITY;
  return d.year * 10000 + (d.month ?? 0) * 100 + (d.day ?? 0);
};

const KIND_ICON: Record<Event['kind'], string> = {
  birth: '👶',
  death: '✝',
  marriage: '⚭',
  divorce: '✂',
  child: '🍼',
  story: '📖',
};

export function Timeline({ personaId }: { personaId: string }) {
  const tree = useTreeStore((s) => s.tree);
  const openPanel = useTreeStore((s) => s.openPanel);

  const events = useMemo<Event[]>(() => {
    if (!tree) return [];
    const persona = tree.personas[personaId];
    if (!persona) return [];
    const list: Event[] = [];

    if (persona.birthDate) {
      list.push({
        key: 'birth',
        date: persona.birthDate,
        title: 'Рождение',
        detail: persona.birthPlace,
        kind: 'birth',
      });
    }

    for (const rel of Object.values(tree.relationships)) {
      const involves =
        rel.fromPersonaId === personaId || rel.toPersonaId === personaId;
      if (!involves) continue;

      if (rel.type === 'partner') {
        const otherId = rel.fromPersonaId === personaId ? rel.toPersonaId : rel.fromPersonaId;
        const other = tree.personas[otherId];
        const otherName = other ? `${other.firstName} ${other.lastName ?? ''}`.trim() : 'партнёр';
        if (rel.startDate) {
          list.push({
            key: `marr-${rel.id}`,
            date: rel.startDate,
            title: rel.unionType === 'partnership' ? 'Начало партнёрства' : 'Брак',
            detail: `с ${otherName}`,
            kind: 'marriage',
          });
        }
        if (rel.endDate && rel.endReason === 'divorce') {
          list.push({
            key: `div-${rel.id}`,
            date: rel.endDate,
            title: 'Развод',
            detail: `с ${otherName}`,
            kind: 'divorce',
          });
        }
      } else if (rel.type === 'parent-child' && rel.fromPersonaId === personaId) {
        const child = tree.personas[rel.toPersonaId];
        if (child?.birthDate) {
          list.push({
            key: `child-${rel.id}`,
            date: child.birthDate,
            title: 'Рождение ребёнка',
            detail: `${child.firstName} ${child.lastName ?? ''}`.trim(),
            kind: 'child',
          });
        }
      }
    }

    if (persona.deathDate) {
      list.push({
        key: 'death',
        date: persona.deathDate,
        title: 'Смерть',
        detail: persona.deathPlace,
        kind: 'death',
      });
    }

    for (const sid of persona.storyIds) {
      const story = tree.stories[sid];
      if (!story) continue;
      list.push({
        key: `story-${sid}`,
        date: story.eventDate ?? story.recordedAt,
        title: story.title || 'История',
        kind: 'story',
      });
    }

    return list.sort((a, b) => sortKey(a.date) - sortKey(b.date));
  }, [tree, personaId]);

  if (!tree) return null;

  if (events.length === 0) {
    return (
      <div className="text-muted text-xs text-center py-6">
        Хронология пуста. Добавьте даты рождения, брака, детей.
      </div>
    );
  }

  return (
    <ol className="relative border-l border-line ml-2 pl-4 space-y-3">
      {events.map((e) => (
        <li key={e.key} className="relative">
          <span className="absolute -left-[26px] top-0 bg-white border border-line rounded-full w-5 h-5 flex items-center justify-center text-[10px]">
            {KIND_ICON[e.kind]}
          </span>
          <div className="text-[11px] text-muted">
            {e.date ? formatPartial(e.date) : 'без даты'}
          </div>
          <div className="text-sm">
            {e.kind === 'story' ? (
              <button onClick={() => openPanel(personaId)} className="hover:underline">
                {e.title}
              </button>
            ) : (
              e.title
            )}
            {e.detail && <span className="text-muted"> · {e.detail}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
