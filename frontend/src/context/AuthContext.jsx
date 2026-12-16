import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "../services/api.js";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const login = useCallback((account) => setUser(account), []);
  const logout = useCallback(() => {
    sessionStorage.removeItem("worklane_token");
    setUser(null);
  }, []);
  useEffect(() => {
    let active = true;
    window.addEventListener("session-expired", logout);
    if (sessionStorage.getItem("worklane_token")) {
      api("/auth/me")
        .then((account) => {
          if (active) setUser(account);
        })
        .catch(() => {
          if (active) logout();
        })
        .finally(() => {
          if (active) setChecking(false);
        });
    } else setChecking(false);
    return () => {
      active = false;
      window.removeEventListener("session-expired", logout);
    };
  }, [logout]);
  return (
    <AuthContext.Provider value={{ user, checking, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
