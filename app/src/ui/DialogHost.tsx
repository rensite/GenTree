import { useEffect } from 'react';
import { useDialogStore } from './dialog';

/**
 * Single mount point for app-wide confirm dialogs and toasts. Renders the
 * styled replacement for window.confirm / window.alert. Mounted once in App.
 */
export function DialogHost() {
  const confirm = useDialogStore((s) => s.confirm);
  const resolveConfirm = useDialogStore((s) => s.resolveConfirm);
  const toasts = useDialogStore((s) => s.toasts);
  const dismissToast = useDialogStore((s) => s.dismissToast);

  useEffect(() => {
    if (!confirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resolveConfirm(false);
      else if (e.key === 'Enter') resolveConfirm(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirm, resolveConfirm]);

  return (
    <>
      {confirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30"
          onClick={() => resolveConfirm(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={confirm.title ?? 'Подтверждение'}
            className="bg-white rounded-card shadow-panel border border-line w-[min(92vw,400px)] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            {confirm.title && (
              <div className="text-lg font-semibold mb-1.5">{confirm.title}</div>
            )}
            <div className="text-sm text-ink whitespace-pre-line">{confirm.message}</div>
            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => resolveConfirm(false)}
                className="border border-line rounded-card px-3.5 py-1.5 text-sm hover:bg-bg"
              >
                {confirm.cancelLabel ?? 'Отмена'}
              </button>
              <button
                autoFocus
                onClick={() => resolveConfirm(true)}
                className={`rounded-card px-3.5 py-1.5 text-sm text-white ${
                  confirm.danger ? 'bg-danger hover:opacity-90' : 'bg-accent hover:opacity-90'
                }`}
              >
                {confirm.confirmLabel ?? 'Подтвердить'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 items-center">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              onClick={() => dismissToast(t.id)}
              className={`cursor-pointer rounded-card shadow-soft px-4 py-2.5 text-sm border max-w-[90vw] ${
                t.tone === 'error'
                  ? 'bg-danger/10 border-danger/30 text-danger'
                  : t.tone === 'success'
                    ? 'bg-accent-soft border-accent/30 text-accent'
                    : 'bg-white border-line text-ink'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
