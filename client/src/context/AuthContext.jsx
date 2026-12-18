import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { onUnauthorized, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True until we know whether a stored token is still valid, so protected
  // pages don't flash the login screen on refresh.
  const [checking, setChecking] = useState(() => Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    onUnauthorized(logout);
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(({ user: me }) => setUser(me))
      .catch(() => logout())
      .finally(() => setChecking(false));
  }, [logout]);

  const handleAuth = useCallback(({ user: authed, token }) => {
    tokenStore.set(token);
    setUser(authed);
    return authed;
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      login: (credentials) => authApi.login(credentials).then(handleAuth),
      register: (details) => authApi.register(details).then(handleAuth),
      logout,
    }),
    [user, checking, handleAuth, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
