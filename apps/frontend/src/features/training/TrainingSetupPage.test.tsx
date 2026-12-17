import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TrainingSetupPage } from './TrainingSetupPage';
import { renderWithProviders } from '../../test/render';

describe('TrainingSetupPage', () => {
  it('validates count boundaries', async () => {
    renderWithProviders(<TrainingSetupPage />, '/w/33333333-3333-4333-8333-333333333333/train');
    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '9');
    expect(await screen.findByText(/от 10 до 30/i)).toBeInTheDocument();
    await userEvent.clear(input);
    await userEvent.type(input, '31');
    expect(await screen.findByText(/от 10 до 30/i)).toBeInTheDocument();
  });
});
