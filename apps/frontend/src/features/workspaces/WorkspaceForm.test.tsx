import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WorkspaceForm } from './WorkspaceForm';
import { languages } from '../../test/mocks/data';
import { renderWithProviders } from '../../test/render';

describe('WorkspaceForm', () => {
  it('blocks equal language pair on the client', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<WorkspaceForm languages={[...languages]} onSubmit={onSubmit} />);
    await userEvent.selectOptions(screen.getByLabelText(/я изучаю/i), 'en');
    await userEvent.selectOptions(screen.getByLabelText(/я знаю/i), 'en');
    await userEvent.click(screen.getByRole('button', { name: /создать/i }));
    expect(await screen.findByText(/не должны совпадать/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
