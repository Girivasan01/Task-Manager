import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as api from '../services/api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [accessToken, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
useEffect(() => {
  let cancelled = false;

  (async () => {
    try {
      const res = await api.refresh();
      if (!cancelled && res.data.accessToken) {
        setToken(res.data.accessToken);
        setUser(res.data.user);
      }
    } catch (err) {
      if (!cancelled) {
        setToken(null);
        setUser(null);
      }
    } finally {
      if (!cancelled) setLoading(false);
    }
  })();

  return () => {
    cancelled = true;
  };
}, []);


  useEffect(() => {
    api.setAccessToken(accessToken);
    api.setOnTokenChange((t) => {
      setToken(t);
      if (!t) setUser(null);
    });
  }, [accessToken]);

  

  const login = async (email, password) => {
    const res = await api.login({ email, password });
    setToken(res.data.accessToken);
    setUser(res.data.user);
  };

  const register = async (name, email, password) => {
    const res = await api.register({ name, email, password });
    setToken(res.data.accessToken);
    setUser(res.data.user);
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {}
    setUser(null);
    setToken(null);
  };

 const value = useMemo(() => ({
  user,
  accessToken,
  isAuthenticated: !!accessToken,
  loading,
  login,
  register,
  logout,
}), [user, accessToken, loading]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuthContext() {
  return useContext(AuthCtx);
}
