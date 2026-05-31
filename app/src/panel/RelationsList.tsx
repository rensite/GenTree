import { useMemo } from 'react';
import { useTreeStore } from '../store/treeStore';
import { confirmDialog } from '../ui/dialog';
import type { PartialDate, Relationship, RelationshipType } from '../types';

const TYPE_LABEL: Record<RelationshipType, string> = {
  partner: 'партнёр',
  'parent-child': 'родительская',
  sibling: 'брат/сестра',
  custom: 'кастомная',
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

export function RelationsList({ personaId }: { personaId: string }) {
  const tree = useTreeStore((s) => s.tree);
  const updateRelationship = useTreeStore((s) => s.updateRelationship);
  const deleteRelationship = useTreeStore((s) => s.deleteRelationship);
  const openPanel = useTreeStore((s) => s.openPanel);

  const rels = useMemo(() => {
    if (!tree) return [];
    return Object.values(tree.relationships).filter(
      (r) => r.fromPersonaId === personaId || r.toPersonaId === personaId
    );
  }, [tree, personaId]);

  if (!tree) return null;

  if (rels.length === 0) {
    return (
      <div className="text-muted text-xs text-center py-6">
        Нет связей. Перетащите от точки одной карточки к другой на канвасе.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {rels.map((r) => {
        const otherId = r.fromPersonaId === personaId ? r.toPersonaId : r.fromPersonaId;
        const other = tree.personas[otherId];
        if (!other) return null;
        const role =
          r.type === 'parent-child'
            ? r.fromPersonaId === personaId
              ? 'ребёнок'
              : 'родитель'
            : null;
        return (
          <RelationCard
            key={r.id}
            rel={r}
            otherName={`${other.firstName} ${other.lastName ?? ''}`}
            roleHint={role}
            onOpenOther={() => openPanel(otherId)}
            onUpdate={(patch) => updateRelationship(r.id, patch)}
            onDelete={async () => {
              if (await confirmDialog({ message: 'Удалить связь?', danger: true, confirmLabel: 'Удалить' }))
                deleteRelationship(r.id);
            }}
          />
        );
      })}
    </div>
  );
}

function RelationCard({
  rel,
  otherName,
  roleHint,
  onOpenOther,
  onUpdate,
  onDelete,
}: {
  rel: Relationship;
  otherName: string;
  roleHint: string | null;
  onOpenOther: () => void;
  onUpdate: (patch: Partial<Relationship>) => void;
  onDelete: () => void;
}) {
  return (
    <div className="border border-line rounded-card p-3 space-y-2">
      <div className="flex justify-between items-start gap-2">
        <div className="text-sm">
          <div className="text-[11px] text-muted uppercase tracking-wider">
            {TYPE_LABEL[rel.type]}
            {roleHint && ` · ${roleHint}`}
            {rel.unionType && rel.type === 'partner' && ` · ${rel.unionType}`}
          </div>
          <button onClick={onOpenOther} className="text-accent hover:underline">
            {otherName.trim()}
          </button>
        </div>
        <button onClick={onDelete} className="text-danger text-sm">
          ×
        </button>
      </div>

      {rel.type === 'partner' && (
        <>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Field label="Начало">
              <input
                type="date"
                value={dateToInput(rel.startDate)}
                onChange={(e) => onUpdate({ startDate: inputToDate(e.target.value) })}
                className="field-input"
              />
            </Field>
            <Field label="Конец">
              <input
                type="date"
                value={dateToInput(rel.endDate)}
                onChange={(e) => onUpdate({ endDate: inputToDate(e.target.value) })}
                className="field-input"
              />
            </Field>
          </div>
          <Field label="Причина окончания">
            <select
              value={rel.endReason ?? ''}
              onChange={(e) =>
                onUpdate({ endReason: (e.target.value || null) as Relationship['endReason'] })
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
              onUpdate({ parentRole: e.target.value as Relationship['parentRole'] })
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

      {rel.type === 'custom' && (
        <Field label="Метка">
          <input
            value={rel.customLabel ?? ''}
            onChange={(e) => onUpdate({ customLabel: e.target.value })}
            className="field-input"
            placeholder="Крёстный, опекун…"
          />
        </Field>
      )}

      <Field label="Заметки">
        <textarea
          rows={2}
          value={rel.notes ?? ''}
          onChange={(e) => onUpdate({ notes: e.target.value })}
          className="field-input"
        />
      </Field>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[10px] text-muted uppercase tracking-wider mb-1">{label}</span>
      {children}
    </label>
  );
}
