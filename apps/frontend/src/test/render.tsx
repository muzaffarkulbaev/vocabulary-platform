import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppProviders } from '../app/providers/AppProviders';

export function renderWithProviders(ui: React.ReactElement, route = '/') {
  window.history.pushState({}, 'Test', route);
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AppProviders>
  );
}
