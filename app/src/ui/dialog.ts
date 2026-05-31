import { create } from 'zustand';

export type ConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export type ToastTone = 'error' | 'info' | 'success';
export type Toast = { id: number; message: string; tone: ToastTone };

type ConfirmRequest = ConfirmOptions & { resolve: (ok: boolean) => void };

type DialogState = {
  confirm: ConfirmRequest | null;
  toasts: Toast[];
  /** Resolve the open confirm dialog and close it. */
  resolveConfirm: (ok: boolean) => void;
  pushToast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
};

let toastSeq = 0;
const TOAST_TTL_MS = 5000;

export const useDialogStore = create<DialogState>((set, get) => ({
  confirm: null,
  toasts: [],
  resolveConfirm: (ok) => {
    const req = get().confirm;
    if (!req) return;
    req.resolve(ok);
    set({ confirm: null });
  },
  pushToast: (message, tone = 'info') => {
    const id = (toastSeq += 1);
    set((s) => ({ toasts: [...s.toasts, { id, message, tone }] }));
    setTimeout(() => get().dismissToast(id), TOAST_TTL_MS);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/**
 * Imperative replacement for `window.confirm`. Resolves true/false when the user
 * answers the styled dialog. If a confirm is already open, the previous one is
 * auto-cancelled so we never lose a pending promise.
 */
export function confirmDialog(opts: ConfirmOptions | string): Promise<boolean> {
  const options: ConfirmOptions = typeof opts === 'string' ? { message: opts } : opts;
  return new Promise((resolve) => {
    const prev = useDialogStore.getState().confirm;
    if (prev) prev.resolve(false);
    useDialogStore.setState({ confirm: { ...options, resolve } });
  });
}

/** Imperative replacement for `window.alert`, as a transient toast. */
export function toast(message: string, tone: ToastTone = 'info'): void {
  useDialogStore.getState().pushToast(message, tone);
}
