import { useEffect, useState } from 'react';
import { useTreeStore } from '../store/treeStore';
import type { Persona } from '../types';
import { MediaGallery } from './MediaGallery';
import { StoryList } from './StoryList';
import { RelationsList } from './RelationsList';
import { Timeline } from './Timeline';
import { PartialDateInput } from './PartialDateInput';
import { confirmDialog } from '../ui/dialog';

type Tab = 'profile' | 'media' | 'stories' | 'relations' | 'timeline';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'profile', label: 'Профиль' },
  { id: 'media', label: 'Медиа' },
  { id: 'stories', label: 'Истории' },
  { id: 'relations', label: 'Связи' },
  { id: 'timeline', label: 'Хронология' },
];

export function PersonPanel() {
  const panelId = useTreeStore((s) => s.panelPersonaId);
  const tree = useTreeStore((s) => s.tree);
  const close = useTreeStore((s) => s.openPanel);
  const update = useTreeStore((s) => s.updatePersona);
  const remove = useTreeStore((s) => s.deletePersona);

  const persona = panelId && tree ? tree.personas[panelId] : null;
  const [local, setLocal] = useState<Persona | null>(persona);
  const [tab, setTab] = useState<Tab>('profile');

  // Keep the editable buffer in sync with external changes to the persona
  // (undo/redo, edits elsewhere), and reset to the Profile tab when the panel
  // switches to a different persona. Both are intentional state syncs.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => setLocal(persona), [persona]);
  useEffect(() => setTab('profile'), [panelId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!persona || !local) {
    return (
      <aside className="absolute top-0 right-0 bottom-0 w-[380px] bg-white border-l border-line shadow-panel z-[9] translate-x-full transition-transform" />
    );
  }

  const commit = (patch: Partial<Persona>) => {
    setLocal({ ...local, ...patch });
    update(local.id, patch);
  };

  return (
    <aside className="absolute top-0 right-0 bottom-0 w-[380px] bg-white border-l border-line shadow-panel z-[9] flex flex-col">
      <header className="p-5 pb-3 border-b border-line flex justify-between items-start gap-2.5">
        <div>
          <div className="text-lg font-semibold leading-tight">
            {local.firstName} {local.lastName ?? ''}
          </div>
          <div className="text-muted text-[13px] mt-1">Профиль персоны</div>
        </div>
        <button
          onClick={() => close(null)}
          className="text-muted hover:text-ink px-2 py-1 rounded text-lg leading-none"
          aria-label="Закрыть"
        >
          ×
        </button>
      </header>

      <nav className="flex gap-1 px-3 border-b border-line overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-[13px] border-b-2 -mb-px whitespace-nowrap ${
              tab === t.id
                ? 'border-accent text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="p-5 overflow-y-auto flex-1">
        {tab === 'profile' && <ProfileTab persona={local} commit={commit} onDelete={async () => {
          if (await confirmDialog({ message: `Удалить ${local.firstName}?`, danger: true, confirmLabel: 'Удалить' }))
            remove(local.id);
        }} />}
        {tab === 'media' && <MediaTab personaId={local.id} />}
        {tab === 'stories' && <StoryList personaId={local.id} />}
        {tab === 'relations' && <RelationsList personaId={local.id} />}
        {tab === 'timeline' && <Timeline personaId={local.id} />}
      </div>

      <style>{`.field-input{width:100%;padding:8px 10px;border:1px solid #e5e2dc;border-radius:8px;font:inherit;font-size:14px;background:#fafafa;}
      .field-input:focus{outline:none;border-color:#2b6cb0;background:#fff;}`}</style>
    </aside>
  );
}

function ProfileTab({
  persona,
  commit,
  onDelete,
}: {
  persona: Persona;
  commit: (patch: Partial<Persona>) => void;
  onDelete: () => void;
}) {
  return (
    <>
      <Field label="Имя">
        <input
          value={persona.firstName}
          onChange={(e) => commit({ firstName: e.target.value })}
          className="field-input"
        />
      </Field>
      <Field label="Фамилия">
        <input
          value={persona.lastName ?? ''}
          onChange={(e) => commit({ lastName: e.target.value })}
          className="field-input"
        />
      </Field>
      <Field label="Девичья фамилия">
        <input
          value={persona.maidenName ?? ''}
          onChange={(e) => commit({ maidenName: e.target.value })}
          className="field-input"
        />
      </Field>
      <Field label="Пол">
        <select
          value={persona.gender ?? 'unknown'}
          onChange={(e) => commit({ gender: e.target.value as Persona['gender'] })}
          className="field-input"
        >
          <option value="unknown">не указан</option>
          <option value="male">мужской</option>
          <option value="female">женский</option>
          <option value="other">другой</option>
        </select>
      </Field>

      <Field label="Родился">
        <PartialDateInput
          value={persona.birthDate}
          onChange={(d) => commit({ birthDate: d })}
        />
      </Field>
      <Field label="Умер">
        <PartialDateInput
          value={persona.deathDate}
          onChange={(d) => commit({ deathDate: d })}
        />
      </Field>

      <Field label="Место рождения">
        <input
          value={persona.birthPlace ?? ''}
          onChange={(e) => commit({ birthPlace: e.target.value })}
          className="field-input"
        />
      </Field>
      <Field label="Место смерти">
        <input
          value={persona.deathPlace ?? ''}
          onChange={(e) => commit({ deathPlace: e.target.value })}
          className="field-input"
        />
      </Field>
      <Field label="Род занятий">
        <input
          value={persona.occupation ?? ''}
          onChange={(e) => commit({ occupation: e.target.value })}
          className="field-input"
        />
      </Field>
      <Field label="Биография">
        <textarea
          value={persona.bio ?? ''}
          onChange={(e) => commit({ bio: e.target.value })}
          rows={4}
          className="field-input"
        />
      </Field>
      <Field label="Теги (через запятую)">
        <input
          value={(persona.tags ?? []).join(', ')}
          onChange={(e) =>
            commit({
              tags: e.target.value
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }
          className="field-input"
        />
      </Field>

      <div className="flex gap-2 pt-4 mt-4 border-t border-line">
        <button
          onClick={onDelete}
          className="text-danger text-sm border border-line rounded-card px-3 py-1.5 hover:bg-bg"
        >
          Удалить персону
        </button>
      </div>
    </>
  );
}

function MediaTab({ personaId }: { personaId: string }) {
  return <MediaGallery personaId={personaId} />;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3.5">
      <span className="block text-[11px] text-muted uppercase tracking-wider mb-1">{label}</span>
      {children}
    </label>
  );
}
