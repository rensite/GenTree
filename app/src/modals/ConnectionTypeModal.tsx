import type { RelationshipType, Relationship } from '../types';

export type ConnectionDraft = {
  from: string;
  to: string;
};

type Choice = {
  type: RelationshipType;
  title: string;
  desc: string;
  color: string;
  extra?: Partial<Relationship>;
};

const CHOICES: Choice[] = [
  {
    type: 'parent-child',
    title: 'Родитель → ребёнок',
    desc: 'Биологическая родительская связь',
    color: 'var(--edge-parent)',
    extra: { parentRole: 'biological' },
  },
  {
    type: 'parent-child',
    title: 'Приёмный родитель',
    desc: 'Усыновление / приёмная семья',
    color: 'var(--edge-parent)',
    extra: { parentRole: 'adoptive' },
  },
  {
    type: 'partner',
    title: 'Брак',
    desc: 'Зарегистрированный союз',
    color: 'rgb(var(--c-marriage))',
    extra: { unionType: 'marriage' },
  },
  {
    type: 'partner',
    title: 'Партнёрство',
    desc: 'Гражданский брак, партнёры',
    color: 'rgb(var(--c-marriage))',
    extra: { unionType: 'partnership' },
  },
  {
    type: 'custom',
    title: 'Кастомная',
    desc: 'Крёстный, опекун, наставник…',
    color: 'rgb(var(--c-accent))',
    extra: { customLabel: 'связь' },
  },
];

type Props = {
  draft: ConnectionDraft;
  onCancel: () => void;
  onPick: (type: RelationshipType, extra?: Partial<Relationship>) => void;
};

export function ConnectionTypeModal({ draft: _draft, onCancel, onPick }: Props) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/30"
      onClick={onCancel}
    >
      <div
        className="bg-panel rounded-card w-[360px] p-5 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="m-0 mb-3.5 text-base font-semibold">Тип связи</h3>
        <div className="flex flex-col gap-2 mb-3.5">
          {CHOICES.map((c, i) => (
            <button
              key={i}
              className="text-left border border-line rounded-lg px-3 py-2.5 flex items-center gap-2.5 hover:border-accent hover:bg-accent-soft transition"
              onClick={() => onPick(c.type, c.extra)}
            >
              <span
                className="w-7 h-1 rounded-sm shrink-0"
                style={{ background: c.color }}
              />
              <div>
                <div className="text-sm font-medium">{c.title}</div>
                <div className="text-[11px] text-muted">{c.desc}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="flex justify-end">
          <button
            className="text-sm text-muted px-3 py-1.5 rounded hover:bg-bg"
            onClick={onCancel}
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  );
}
