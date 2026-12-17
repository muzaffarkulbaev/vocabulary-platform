import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { useLocation } from 'react-router-dom';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { renderWithProviders } from '../../test/render';
import { server } from '../../test/mocks/server';
import { demoUser } from '../../test/mocks/data';

describe('auth forms', () => {
  it('validates login fields before submit', async () => {
    renderWithProviders(<LoginPage />);
    await userEvent.click(screen.getByRole('button', { name: /войти/i }));
    expect(await screen.findByText(/корректный email/i)).toBeInTheDocument();
  });

  it('validates confirm password on register', async () => {
    renderWithProviders(<RegisterPage />);
    await userEvent.type(screen.getByLabelText(/имя/i), 'Demo');
    await userEvent.type(screen.getByLabelText(/email/i), 'demo@example.com');
    await userEvent.type(screen.getByLabelText(/^пароль$/i), 'StrongPass123!');
    await userEvent.type(screen.getByLabelText(/повторите/i), 'OtherPass123!');
    await userEvent.click(screen.getByRole('button', { name: /создать аккаунт/i }));
    expect(await screen.findByText(/пароли не совпадают/i)).toBeInTheDocument();
  });

  it('authenticates and navigates after direct registration without OTP', async () => {
    server.use(
      http.post('*/api/v1/auth/register', () =>
        HttpResponse.json({
          data: {
            user: { ...demoUser, email: 'direct@example.com' },
            accessToken: 'direct-access-token',
            accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString()
          },
          meta: {}
        })
      )
    );
    renderWithProviders(
      <>
        <RegisterPage />
        <LocationProbe />
      </>,
      '/register'
    );

    await userEvent.type(screen.getByLabelText(/имя/i), 'Direct User');
    await userEvent.type(screen.getByLabelText(/email/i), 'direct@example.com');
    await userEvent.type(screen.getByLabelText(/^пароль$/i), 'StrongPass123!');
    await userEvent.type(screen.getByLabelText(/повторите/i), 'StrongPass123!');
    await userEvent.click(screen.getByRole('button', { name: /создать аккаунт/i }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/workspaces');
    expect(screen.queryByLabelText(/код подтверждения/i)).not.toBeInTheDocument();
  });
});

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
}
