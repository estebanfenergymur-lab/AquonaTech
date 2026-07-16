import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { storage } from "@/src/utils/storage";
import { api, TOKEN_KEY } from "@/src/api";

export type User = { id: string; email: string; name: string; role: "MASTER" | "TECNICO" };

type AuthState = {
  user: User | null;
  loading: boolean;
  isMaster: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState>({} as AuthState);

export const useAuth = () => useContext(AuthContext);

const USER_KEY = "aquona_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const token = await storage.secureGet<string>(TOKEN_KEY, "");
      const cached = await storage.getItem<User | null>(USER_KEY, null);
      if (token && cached) {
        setUser(cached);
        // validate silently
        try {
          const me = await api.me();
          setUser(me);
          await storage.setItem(USER_KEY, me);
        } catch {
          await storage.secureRemove(TOKEN_KEY);
          await storage.removeItem(USER_KEY);
          setUser(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.login(email, password);
    await storage.secureSet(TOKEN_KEY, data.access_token);
    await storage.setItem(USER_KEY, data.user);
    setUser(data.user);
  }, []);

  const logout = useCallback(async () => {
    await storage.secureRemove(TOKEN_KEY);
    await storage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, isMaster: user?.role === "MASTER", login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
