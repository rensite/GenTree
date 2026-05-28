import type { ImportReport } from '../import/gedcom-mapper';

type Props = {
  report: ImportReport;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ImportReportModal({ report, onConfirm, onCancel }: Props) {
  const lines: Array<[string, string | number]> = [
    ['Персон', report.personasImported],
    ['Семейных связей', report.relationshipsImported],
    ['Заметок → историй', report.notesAsStories],
    ['Не распознанных дат', report.datesUnparsed],
  ];

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-ink/40"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-card w-[420px] p-5 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-semibold mb-3">Импорт GEDCOM</h3>
        <div className="text-sm text-muted mb-3">
          Файл разобран. Подтвердите импорт — текущее древо будет заменено.
        </div>
        <table className="w-full text-sm mb-4">
          <tbody>
            {lines.map(([k, v]) => (
              <tr key={k} className="border-b border-line last:border-0">
                <td className="py-1.5 text-muted">{k}</td>
                <td className="py-1.5 text-right font-semibold">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {report.datesUnparsed > 0 && (
          <div className="text-xs text-muted bg-bg p-2 rounded mb-3">
            Некоторые даты не удалось распознать — будут отмечены пустыми, проверьте после импорта.
          </div>
        )}
        {report.warnings.length > 0 && (
          <ul className="text-xs text-danger bg-bg p-2 rounded mb-3 space-y-1">
            {report.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        )}
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="text-sm text-muted px-3 py-1.5 rounded hover:bg-bg"
          >
            Отмена
          </button>
          <button
            onClick={onConfirm}
            className="text-sm bg-accent text-white px-3 py-1.5 rounded hover:bg-accent/90"
          >
            Импортировать
          </button>
        </div>
      </div>
    </div>
  );
}
