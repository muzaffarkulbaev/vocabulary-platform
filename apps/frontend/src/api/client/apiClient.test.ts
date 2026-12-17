import { afterEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { api, configureAuthCallbacks } from './apiClient';
import { setAccessToken } from './tokenStore';
import { server } from '../../test/mocks/server';

describe('apiClient refresh coordination', () => {
  afterEach(() => {
    setAccessToken(null);
    vi.restoreAllMocks();
  });

  it('performs one refresh for parallel 401 responses', async () => {
    let refreshCount = 0;
    server.use(
      http.get('*/api/v1/protected-a', () => new HttpResponse(null, { status: 401 })),
      http.get('*/api/v1/protected-b', () => new HttpResponse(null, { status: 401 })),
      http.post('*/api/v1/auth/refresh', () => {
        refreshCount += 1;
        return HttpResponse.json({
          data: {
            user: {
              id: '1',
              fullName: 'Demo',
              email: 'demo@example.com',
              status: 'ACTIVE',
              timezone: 'UTC',
              permissions: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            },
            accessToken: 'new-token',
            accessTokenExpiresAt: new Date().toISOString()
          },
          meta: {}
        });
      })
    );
    configureAuthCallbacks({ onAuthLost: vi.fn(), onTokenRefreshed: vi.fn() });
    await Promise.allSettled([api.get('/protected-a'), api.get('/protected-b')]);
    expect(refreshCount).toBe(1);
  });
});
