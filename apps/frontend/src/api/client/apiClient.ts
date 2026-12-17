import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse, Envelope } from '../types';
import { ApiError } from './errors';
import { getAccessToken, setAccessToken } from './tokenStore';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
let refreshPromise: Promise<AuthResponse | null> | null = null;
let onAuthLost: (() => void) | null = null;
let onTokenRefreshed: ((auth: AuthResponse) => void) | null = null;

export const api: AxiosInstance = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh');

    if (status === 401 && original && !original._retried && !isAuthEndpoint) {
      original._retried = true;
      const refreshed = await refreshOnce();
      if (refreshed?.accessToken) {
        original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
        return api(original);
      }
    }
    throw normalizeAxiosError(error);
  }
);

export function configureAuthCallbacks(callbacks: {
  onAuthLost: () => void;
  onTokenRefreshed: (auth: AuthResponse) => void;
}) {
  onAuthLost = callbacks.onAuthLost;
  onTokenRefreshed = callbacks.onTokenRefreshed;
}

export async function unwrap<T>(promise: Promise<{ data: Envelope<T> }>): Promise<T> {
  const response = await promise;
  return response.data.data;
}

export async function unwrapPage<T, M>(
  promise: Promise<{ data: Envelope<T, M> }>
): Promise<Envelope<T, M>> {
  const response = await promise;
  return response.data;
}

export async function refreshOnce(): Promise<AuthResponse | null> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<Envelope<AuthResponse>>('/auth/refresh', undefined, {
        headers: { Authorization: undefined }
      })
      .then((response) => {
        const auth = response.data.data;
        setAccessToken(auth.accessToken);
        onTokenRefreshed?.(auth);
        return auth;
      })
      .catch(() => {
        setAccessToken(null);
        onAuthLost?.();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function normalizeAxiosError(error: AxiosError): ApiError {
  const payload = error.response?.data as
    | {
        error?: {
          code?: string;
          message?: string;
          details?: Record<string, unknown>;
          requestId?: string;
        };
      }
    | undefined;
  return new ApiError(
    {
      code: payload?.error?.code ?? (error.code || 'NETWORK_ERROR'),
      message: payload?.error?.message ?? error.message,
      details: payload?.error?.details,
      requestId: payload?.error?.requestId
    },
    error.response?.status
  );
}
