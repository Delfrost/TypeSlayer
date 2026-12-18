import { createContext, useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { accountError } from '../components/Auth/accountError.js';

const AuthContext = createContext(null);

axios.defaults.baseURL = import.meta.env.VITE_API_URL || '/api';
axios.defaults.timeout = 10000;
axios.defaults.withCredentials = true;

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const revision = useRef(0);

  useEffect(() => {
    try { localStorage.removeItem('token'); } catch { /* Some browsers restrict access to browser storage. */ }
    const controller = new AbortController();
    const initialRevision = revision.current;
    axios.get('/auth/profile', { signal: controller.signal })
      .then(({ data }) => { if (initialRevision === revision.current) setUser(data.user); })
      .catch(() => { /* Guests have no session cookie. */ })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  async function authenticate(endpoint, form) {
    try {
      const { data } = await axios.post('/auth/' + endpoint, form);
      revision.current++;
      setUser(data.user);
      return { success: true };
    } catch (error) {
      const fallback = endpoint === 'register' ? 'Could not create your account. Try again.' : 'Could not sign in. Try again.';
      return { success: false, error: accountError(error, fallback) };
    }
  }

  function invalidate() {
    revision.current++;
    setUser(null);
  }

  async function refreshProfile() {
    const currentRevision = revision.current;
    try {
      const { data } = await axios.get('/auth/profile');
      if (currentRevision === revision.current) setUser(data.user);
    } catch { /* The verification link can be opened while signed out. */ }
  }

  async function logout() {
    try {
      await axios.post('/auth/logout');
      invalidate();
      return { success: true };
    } catch (error) {
      return { success: false, error: accountError(error, 'Could not sign out. Check your connection and try again.') };
    }
  }

  return <AuthContext.Provider value={{
    user,
    loading,
    isAuthenticated: !!user,
    login: (email, password) => authenticate('login', { email, password }),
    register: (username, email, password) => authenticate('register', { username, email, password }),
    logout,
    invalidate,
    refreshProfile,
    updateUserStats: stats => setUser(current => current ? { ...current, stats } : null)
  }}>{children}</AuthContext.Provider>;
}
