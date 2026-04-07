import { useState, useEffect, createContext, useContext } from 'react';
import { getMe, UserInfo } from '../api/authApi.js';

interface AuthContextValue {
  user: UserInfo | null;
  loading: boolean;
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  setTokens: async () => {},
  logout: () => {},
});

export function useAuthState(): AuthContextValue {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoading(false);
      return;
    }
    getMe()
      .then(({ user: u }) => setUser(u))
      .catch(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      })
      .finally(() => setLoading(false));
  }, []);

  async function setTokens(accessToken: string, refreshToken: string) {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    const { user: u } = await getMe();
    setUser(u);
  }

  function logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
  }

  return { user, loading, setTokens, logout };
}

export function useAuth() {
  return useContext(AuthContext);
}
