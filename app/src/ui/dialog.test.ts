import { beforeEach, describe, expect, it, vi } from 'vitest';
import { confirmDialog, toast, useDialogStore } from './dialog';

beforeEach(() => {
  useDialogStore.setState({ confirm: null, toasts: [] });
});

describe('confirmDialog', () => {
  it('resolves true when the dialog is confirmed', async () => {
    const p = confirmDialog('Удалить?');
    expect(useDialogStore.getState().confirm?.message).toBe('Удалить?');
    useDialogStore.getState().resolveConfirm(true);
    await expect(p).resolves.toBe(true);
    expect(useDialogStore.getState().confirm).toBeNull();
  });

  it('resolves false when cancelled', async () => {
    const p = confirmDialog({ message: 'X', danger: true });
    useDialogStore.getState().resolveConfirm(false);
    await expect(p).resolves.toBe(false);
  });

  it('auto-cancels a previous pending confirm so no promise is lost', async () => {
    const first = confirmDialog('first');
    const second = confirmDialog('second');
    await expect(first).resolves.toBe(false); // superseded
    expect(useDialogStore.getState().confirm?.message).toBe('second');
    useDialogStore.getState().resolveConfirm(true);
    await expect(second).resolves.toBe(true);
  });
});

describe('toast', () => {
  it('pushes a toast and auto-dismisses it after the TTL', () => {
    vi.useFakeTimers();
    try {
      toast('Ошибка импорта', 'error');
      expect(useDialogStore.getState().toasts).toHaveLength(1);
      expect(useDialogStore.getState().toasts[0]).toMatchObject({ message: 'Ошибка импорта', tone: 'error' });
      vi.advanceTimersByTime(5000);
      expect(useDialogStore.getState().toasts).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('dismissToast removes a specific toast', () => {
    vi.useFakeTimers();
    try {
      toast('a');
      toast('b');
      const [first] = useDialogStore.getState().toasts;
      useDialogStore.getState().dismissToast(first.id);
      expect(useDialogStore.getState().toasts.map((t) => t.message)).toEqual(['b']);
    } finally {
      vi.useRealTimers();
    }
  });
});
