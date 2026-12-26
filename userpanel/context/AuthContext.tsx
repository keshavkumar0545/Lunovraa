"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo } from "react";
import { api, User } from "@/lib/api";
import { parseJSON, useStorage, writeStorage } from "@/lib/storage";

type RegisterData = { name: string; email: string; phone: string; password: string };

type AuthContextType = {
  user: User | null;
  ready: boolean; // false while the page is still loading
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const raw = useStorage("user");
  const user = useMemo(() => parseJSON<User | null>(raw, null), [raw]);
  const ready = raw !== undefined;

  const save = (u: User) => {
    localStorage.setItem("token", u.token);
    writeStorage("user", JSON.stringify(u));
  };

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    writeStorage("user", null);
  }, []);

  // Log out automatically when the backend says the token expired
  useEffect(() => {
    window.addEventListener("auth:expired", logout);
    return () => window.removeEventListener("auth:expired", logout);
  }, [logout]);

  const login = async (email: string, password: string) => {
    save(await api<User>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }));
  };

  const register = async (data: RegisterData) => {
    save(await api<User>("/api/auth/register", { method: "POST", body: JSON.stringify(data) }));
  };

  return <AuthContext.Provider value={{ user, ready, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
