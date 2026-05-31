// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PartialDateInput } from './PartialDateInput';
import type { PartialDate } from '../types';

afterEach(cleanup);

// Controlled harness so typing accumulates (the component derives its fields
// from `value`, exactly as the real panels drive it).
function Harness({ onChange }: { onChange: (d: PartialDate | undefined) => void }) {
  const [v, setV] = useState<PartialDate | undefined>(undefined);
  return (
    <PartialDateInput
      value={v}
      onChange={(d) => {
        setV(d);
        onChange(d);
      }}
    />
  );
}

describe('PartialDateInput', () => {
  it('captures a year-only approximate date instead of inventing month/day', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.type(screen.getByLabelText('Год'), '1850');
    expect(onChange).toHaveBeenLastCalledWith({ year: 1850 });

    await user.selectOptions(screen.getByLabelText('Точность даты'), 'about');
    expect(onChange).toHaveBeenLastCalledWith({ year: 1850, qualifier: 'about' });

    // The rendered preview reflects the qualifier.
    expect(screen.getByText('ок. 1850')).toBeInTheDocument();
  });

  it('disables the day field until a month is chosen', async () => {
    const user = userEvent.setup();
    render(<Harness onChange={vi.fn()} />);

    expect(screen.getByLabelText('День')).toBeDisabled();
    await user.type(screen.getByLabelText('Год'), '1900');
    await user.selectOptions(screen.getByLabelText('Месяц'), '6');
    expect(screen.getByLabelText('День')).toBeEnabled();
  });

  it('shows the endYear field only for the "between" qualifier', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.type(screen.getByLabelText('Год'), '1850');
    expect(screen.queryByLabelText('Конечный год диапазона')).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Точность даты'), 'between');
    await user.type(screen.getByLabelText('Конечный год диапазона'), '1855');
    expect(onChange).toHaveBeenLastCalledWith({ year: 1850, qualifier: 'between', endYear: 1855 });
  });
});
