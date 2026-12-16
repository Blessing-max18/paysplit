import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/stores/auth-store';
import { handleMockRequest } from './mock-api';

const API_BASE = typeof window !== 'undefined' ? '/api/v1' : `${process.env.NEXT_PUBLIC_API_URL}/api/v1`;
const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === 'true';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

if (USE_MOCKS) {
  api.interceptors.request.use(async (config) => {
    const mockResponse = await handleMockRequest(config);
    return Promise.reject({
      __MOCK__: true,
      response: mockResponse,
      config,
    });
  });

  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error?.__MOCK__) return Promise.resolve(error.response);
      return Promise.reject(error);
    },
  );
}

const AUTH_STORAGE_KEY = 'paysplit-auth';
const REFRESH_LOCK_KEY = 'paysplit-auth-refresh-lock';
const REFRESH_LOCK_TTL = 10_000;

/**
 * Read the tokens straight out of localStorage rather than this tab's in-memory
 * copy. Refresh tokens are single-use on the server and reusing a rotated one
 * trips its theft detection, which revokes every session the user has.
 */
function readPersistedTokens(): { accessToken?: string; refreshToken?: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw)?.state ?? null;
  } catch {
    return null;
  }
}

/** Best-effort cross-tab lock so only one tab performs the rotation. */
function takeRefreshLock(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const heldAt = Number(window.localStorage.getItem(REFRESH_LOCK_KEY) || 0);
    if (heldAt && Date.now() - heldAt < REFRESH_LOCK_TTL) return false;
    window.localStorage.setItem(REFRESH_LOCK_KEY, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

function releaseRefreshLock() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(REFRESH_LOCK_KEY);
  } catch {
    /* ignore */
  }
}

/** Wait for whichever tab holds the lock to publish a rotated token. */
async function waitForRotatedToken(
  previousRefresh: string | undefined,
  timeoutMs = REFRESH_LOCK_TTL,
): Promise<string | null> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const stored = readPersistedTokens();
    if (stored?.refreshToken && stored.refreshToken !== previousRefresh && stored.accessToken) {
      return stored.accessToken;
    }
  }
  return null;
}

/**
 * The only /auth endpoints that carry a session of their own.
 *
 * Everything else under /auth authenticates with what is in the request body —
 * a password, a code, a reset or refresh token — so a 401 from one of them
 * means *those credentials* are wrong, not that the stored session expired.
 * Running the refresh-and-sign-out path there would throw away a valid session
 * and navigate away from the form trying to report the error.
 *
 * Listed this way round on purpose: a new public endpoint is then covered
 * automatically, where a list of public paths would silently miss it.
 */
const SESSION_AUTH_PATHS = ['/auth/me', '/auth/change-password'];

function needsNoSession(url?: string) {
  if (!url) return false;
  const path = url.split('?')[0].replace(API_BASE, '');
  if (!path.startsWith('/auth/')) return false;
  return !SESSION_AUTH_PATHS.some((p) => path === p || path.endsWith(p));
}

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  failedQueue = [];
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (
      error.response?.status !== 401
      || originalRequest._retry
      || needsNoSession(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    let attemptedRefresh: string | undefined;

    const adoptToken = (accessToken: string) => {
      useAuthStore.persist.rehydrate();
      processQueue(null, accessToken);
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    };

    try {
      // Prefer the newest token any tab has stored over this tab's stale copy.
      const persisted = readPersistedTokens();
      attemptedRefresh =
        persisted?.refreshToken ?? useAuthStore.getState().refreshToken ?? undefined;
      if (!attemptedRefresh) throw new Error('No refresh token');

      // If another tab is already rotating, wait for its result instead of
      // sending our copy — a second use would revoke every session.
      if (!takeRefreshLock()) {
        const adopted = await waitForRotatedToken(attemptedRefresh);
        if (adopted) return adoptToken(adopted);
      }

      const { data } = await axios.post(`${API_BASE}/auth/refresh`, {
        refreshToken: attemptedRefresh,
      });
      const { accessToken, refreshToken: newRefreshToken } = data;

      useAuthStore.getState().setTokens(accessToken, newRefreshToken);
      processQueue(null, accessToken);

      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      // Another tab may have rotated while our call was in flight.
      const adopted = await waitForRotatedToken(attemptedRefresh, 1500);
      if (adopted) return adoptToken(adopted);

      processQueue(refreshError, null);
      useAuthStore.getState().logout();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      return Promise.reject(refreshError);
    } finally {
      releaseRefreshLock();
      isRefreshing = false;
    }
  }
);
