import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/api';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken, isAuthenticated: true }),
      setUser: (user) => set({ user }),
      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'paysplit-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

/**
 * True once the persisted state has been read back out of localStorage.
 *
 * A new tab starts from the store's defaults — signed out — and only becomes
 * signed in when `persist` has rehydrated. Anything that redirects on
 * `isAuthenticated` must wait for this, or it will bounce an already signed-in
 * user to the login page in the gap.
 */
export function useAuthHydrated() {
  // `persist` is not attached when the storage is unavailable, which is the case
  // while rendering on the server — so never reach for it without checking.
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist?.hasHydrated() ?? false);

  useEffect(() => {
    const store = useAuthStore.persist;
    if (!store) {
      setHydrated(true);
      return;
    }
    const unsubscribe = store.onFinishHydration(() => setHydrated(true));
    // Hydration can finish before this effect runs; don't wait on an event that has been and gone.
    if (store.hasHydrated()) setHydrated(true);
    return unsubscribe;
  }, []);

  return hydrated;
}

// Keep tabs in step. Refresh tokens are single-use on the server, and reusing a
// rotated one makes it revoke every session — so a tab must never keep running
// on a stale copy after another tab signs in, signs out, or rotates tokens.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'paysplit-auth') {
      useAuthStore.persist.rehydrate();
    }
  });
}
