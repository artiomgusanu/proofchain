import { useCallback, useEffect, useState } from 'react';
import { fetchCurrentUser, login, logout, register } from '../api/auth.js';
import { getAuthToken, onUnauthorized } from '../api/client.js';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (getAuthToken() ? 'loading' : 'unauthenticated'));
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const unsubscribe = onUnauthorized((detail) => {
      setUser(null);
      setStatus('unauthenticated');
      setNotice(detail || 'A sua sessão expirou. Volte a iniciar sessão.');
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      return undefined;
    }

    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setStatus('authenticated');
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus('unauthenticated');
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (credentials) => {
    const data = await login(credentials);
    setNotice('');
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const signUp = useCallback(async (payload) => {
    const data = await register(payload);
    setNotice('');
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const signOut = useCallback(() => {
    logout();
    setUser(null);
    setStatus('unauthenticated');
    setNotice('Sessão terminada.');
  }, []);

  return {
    user,
    status,
    notice,
    signIn,
    signUp,
    signOut,
  };
}
