import { useTreeStore } from '../store/treeStore';
import type { PartialDate, Relationship, RelationshipType } from '../types';

const TYPE_LABEL: Record<RelationshipType, string> = {
  partner: 'Партнёрство / брак',
  'parent-child': 'Родитель → ребёнок',
  sibling: 'Брат / сестра',
  custom: 'Кастомная связь',
};

function dateToInput(d?: PartialDate): string {
  if (!d?.year) return '';
  const m = (d.month ?? 1).toString().padStart(2, '0');
  const day = (d.day ?? 1).toString().padStart(2, '0');
  return `${d.year}-${m}-${day}`;
}
function inputToDate(v: string): PartialDate | undefined {
  if (!v) return undefined;
  const [y, m, d] = v.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function EdgePanel() {
  const edgeId = useTreeStore((s) => s.panelEdgeId);
  const tree = useTreeStore((s) => s.tree);
  const close = useTreeStore((s) => s.openEdgePanel);
  const openPersona = useTreeStore((s) => s.openPanel);
  const updateRel = useTreeStore((s) => s.updateRelationship);
  const deleteRel = useTreeStore((s) => s.deleteRelationship);

  if (!edgeId || !tree) {
    return (
      <aside className="absolute top-0 right-0 bottom-0 w-[380px] bg-white border-l border-line shadow-panel z-[9] translate-x-full transition-transform" />
    );
  }
  const rel = tree.relationships[edgeId];
  if (!rel) return null;

  const from = tree.personas[rel.fromPersonaId];
  const to = tree.personas[rel.toPersonaId];

  const commit = (patch: Partial<Relationship>) => updateRel(rel.id, patch);

  return (
    <aside className="absolute top-0 right-0 bottom-0 w-[380px] bg-white border-l border-line shadow-panel z-[9] flex flex-col">
      <header className="p-5 pb-3 border-b border-line flex justify-between items-start gap-2.5">
        <div>
          <div className="text-[11px] text-muted uppercase tracking-wider">
            {TYPE_LABEL[rel.type]}
          </div>
          <div className="text-base font-semibold leading-tight mt-1 flex items-center gap-2 flex-wrap">
            {from ? (
              <button
                onClick={() => openPersona(from.id)}
                className="text-accent hover:underline"
              >
                {from.firstName} {from.lastName ?? ''}
              </button>
            ) : (
              <span className="text-muted">?</span>
            )}
            <span className="text-muted">→</span>
            {to ? (
              <button
                onClick={() => openPersona(to.id)}
                className="text-accent hover:underline"
              >
                {to.firstName} {to.lastName ?? ''}
              </button>
            ) : (
              <span className="text-muted">?</span>
            )}
          </div>
        </div>
        <button
          onClick={() => close(null)}
          className="text-muted hover:text-ink px-2 py-1 rounded text-lg leading-none"
          aria-label="Закрыть"
        >
          ×
        </button>
      </header>

      <div className="p-5 overflow-y-auto flex-1 space-y-3.5">
        <Field label="Подпись (название связи)">
          <input
            value={rel.customLabel ?? ''}
            onChange={(e) => commit({ customLabel: e.target.value || undefined })}
            className="field-input"
            placeholder={
              rel.type === 'partner'
                ? 'Например: венчание в Зимнем дворце'
                : 'Например: крёстный, опекун'
            }
          />
        </Field>

        {rel.type === 'partner' && (
          <>
            <Field label="Тип союза">
              <select
                value={rel.unionType ?? 'marriage'}
                onChange={(e) =>
                  commit({ unionType: e.target.value as Relationship['unionType'] })
                }
                className="field-input"
              >
                <option value="marriage">брак</option>
                <option value="partnership">партнёрство</option>
                <option value="engagement">помолвка</option>
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="Начало">
                <input
                  type="date"
                  value={dateToInput(rel.startDate)}
                  onChange={(e) => commit({ startDate: inputToDate(e.target.value) })}
                  className="field-input"
                />
              </Field>
              <Field label="Конец">
                <input
                  type="date"
                  value={dateToInput(rel.endDate)}
                  onChange={(e) => commit({ endDate: inputToDate(e.target.value) })}
                  className="field-input"
                />
              </Field>
            </div>
            <Field label="Причина окончания">
              <select
                value={rel.endReason ?? ''}
                onChange={(e) =>
                  commit({
                    endReason: (e.target.value || null) as Relationship['endReason'],
                  })
                }
                className="field-input"
              >
                <option value="">не указана</option>
                <option value="divorce">развод</option>
                <option value="death">смерть</option>
                <option value="separation">расставание</option>
              </select>
            </Field>
          </>
        )}

        {rel.type === 'parent-child' && (
          <Field label="Тип родительства">
            <select
              value={rel.parentRole ?? 'biological'}
              onChange={(e) =>
                commit({ parentRole: e.target.value as Relationship['parentRole'] })
              }
              className="field-input"
            >
              <option value="biological">биологический</option>
              <option value="adoptive">приёмный</option>
              <option value="step">отчим/мачеха</option>
              <option value="foster">воспитатель</option>
            </select>
          </Field>
        )}

        <Field label="Заметки">
          <textarea
            rows={3}
            value={rel.notes ?? ''}
            onChange={(e) => commit({ notes: e.target.value })}
            className="field-input"
          />
        </Field>

        <div className="pt-3 mt-3 border-t border-line">
          <button
            onClick={() => {
              if (confirm('Удалить связь?')) {
                deleteRel(rel.id);
                close(null);
              }
            }}
            className="text-danger text-sm border border-line rounded-card px-3 py-1.5 hover:bg-bg"
          >
            Удалить связь
          </button>
        </div>
      </div>

      <style>{`.field-input{width:100%;padding:8px 10px;border:1px solid #e5e2dc;border-radius:8px;font:inherit;font-size:14px;background:#fafafa;}
      .field-input:focus{outline:none;border-color:#2b6cb0;background:#fff;}`}</style>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11px] text-muted uppercase tracking-wider mb-1">
        {label}
      </span>
      {children}
    </label>
  );
}
