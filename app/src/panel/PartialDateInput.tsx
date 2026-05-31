import type { PartialDate } from '../types';
import { formatPartial } from '../lib/date';
import { fromFields, toFields, type PartialDateFields } from '../lib/partialDate';

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

const cls =
  'border border-line rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-accent';

/**
 * Editor for a {@link PartialDate}: supports year-only, month/day precision,
 * and the qualifiers the data model carries (about / before / after / between).
 * Replaces `<input type="date">`, which silently discarded everything but a full
 * Y-M-D and so corrupted imported "abt 1850"-style dates.
 */
export function PartialDateInput({
  value,
  onChange,
}: {
  value?: PartialDate;
  onChange: (d: PartialDate | undefined) => void;
}) {
  const f = toFields(value);
  const update = (patch: Partial<PartialDateFields>) => onChange(fromFields({ ...f, ...patch }));

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1.5 flex-wrap items-center">
        <select
          value={f.qualifier}
          onChange={(e) => update({ qualifier: e.target.value as PartialDateFields['qualifier'] })}
          className={cls}
          aria-label="Точность даты"
        >
          <option value="">точно</option>
          <option value="about">около</option>
          <option value="before">до</option>
          <option value="after">после</option>
          <option value="between">между</option>
        </select>
        <input
          type="number"
          inputMode="numeric"
          placeholder="год"
          value={f.year}
          onChange={(e) => update({ year: e.target.value })}
          className={`${cls} w-20`}
          aria-label="Год"
        />
        <select
          value={f.month}
          onChange={(e) => update({ month: e.target.value })}
          className={cls}
          aria-label="Месяц"
        >
          <option value="">— мес.</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <input
          type="number"
          inputMode="numeric"
          placeholder="день"
          value={f.day}
          onChange={(e) => update({ day: e.target.value })}
          disabled={!f.month}
          className={`${cls} w-16 disabled:opacity-50`}
          aria-label="День"
        />
      </div>

      {f.qualifier === 'between' && (
        <div className="flex gap-1.5 items-center">
          <span className="text-xs text-muted">по год</span>
          <input
            type="number"
            inputMode="numeric"
            placeholder="год"
            value={f.endYear}
            onChange={(e) => update({ endYear: e.target.value })}
            className={`${cls} w-20`}
            aria-label="Конечный год диапазона"
          />
        </div>
      )}

      {value && <div className="text-xs text-muted">{formatPartial(value)}</div>}
    </div>
  );
}
