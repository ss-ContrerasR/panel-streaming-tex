"use client";

/**
 * Sesión del usuario.
 *
 * Guarda el JWT en localStorage y expone el usuario actual, `login` y `logout`
 * a toda la app mediante el hook `useAuth()`.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, SESSION_EXPIRED_EVENT, TOKEN_KEY } from "@/lib/api";
import type { SessionUser } from "@/lib/types";

interface AuthContextValue {
  user: SessionUser | null;
  /** `true` mientras se verifica si hay una sesión guardada. */
  loading: boolean;
  login: (identifier: string, password: string) => Promise<SessionUser>;
  logout: () => void;
  isSuperadmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Al cargar la app, si hay token guardado comprobamos que siga siendo válido.
  useEffect(() => {
    const check = localStorage.getItem(TOKEN_KEY)
      ? api.auth
          .me()
          .then(setUser)
          .catch(() => localStorage.removeItem(TOKEN_KEY))
      : Promise.resolve();
    void check.finally(() => setLoading(false));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    router.replace("/login");
  }, [router]);

  // Si la API responde 401 (token vencido), cerramos la sesión automáticamente.
  useEffect(() => {
    const onExpired = () => {
      toast.error("Tu sesión expiró, vuelve a iniciar sesión");
      logout();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [logout]);

  const login = useCallback(async (identifier: string, password: string) => {
    const { token, user } = await api.auth.login(identifier, password);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
    return user;
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, isSuperadmin: user?.role === "superadmin" }),
    [user, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return context;
}
