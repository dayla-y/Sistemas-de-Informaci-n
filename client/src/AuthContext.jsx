import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

    useEffect(() => {
    api.me()
      .then(({ user }) => setUser(user))
      .catch(() => {
        // Si da error (ej. 401), significa que no hay sesión.
        // No hacemos nada, solo quitamos el "loading".
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { user } = await api.login({ email, password });
    setUser(user);
  };

  const register = async (name, email, password) => {
    const { user } = await api.register({ name, email, password });
    setUser(user);
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  const updateProfile = async (name) => {
    const { user } = await api.updateProfile({ name });
    setUser(user);
  };

  const changePassword = async (currentPassword, newPassword) => {
    await api.changePassword({ currentPassword, newPassword });
  };

  return (
    <AuthContext.Provider value={{
      user, loading, login, register, logout,
      updateProfile, changePassword,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);