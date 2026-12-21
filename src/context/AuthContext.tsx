import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/client";

export type AuthUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role?: string;
  permissions?: string[];
};

type Ctx = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<Ctx>(null as unknown as Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("nb_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/api/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem("nb_token"))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      async login(email: string, password: string) {
        const { data } = await api.post("/api/auth/login", { email, password });
        localStorage.setItem("nb_token", data.token);
        setUser(data.user);
      },
      async logout() {
        try {
          await api.post("/api/auth/logout");
        } catch {
          /* ignore */
        }
        localStorage.removeItem("nb_token");
        setUser(null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
