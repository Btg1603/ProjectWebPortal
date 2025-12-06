import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type {
  RegisterPayload,
  UpdateProfilePayload,
  UserProfile,
} from "../types/user";

interface AuthContextValue {
  user: UserProfile | null;
  isHydrating: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  updateProfile: (updates: UpdateProfilePayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";
const STORAGE_KEY = "naukri:user";

// ================================================
// PROVIDER
// ================================================
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  // Load user từ localStorage khi mở app
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setUser(JSON.parse(raw));
    } catch (err) {
      console.error("Không thể lấy dữ liệu user từ localStorage");
    } finally {
      setIsHydrating(false);
    }
  }, []);

  // Lưu user vào localStorage
  const persistUser = useCallback((data: UserProfile | null) => {
    if (data) localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    else localStorage.removeItem(STORAGE_KEY);
  }, []);

  // ================================================
  // LOGIN – POST /auth/login
  // ================================================
  const login = useCallback(
    async (username: string, password: string) => {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || "Tên đăng nhập hoặc mật khẩu không đúng");
      }

      const currentUser: UserProfile = await response.json();
      setUser(currentUser);
      persistUser(currentUser);
    },
    [persistUser]
  );

  // ================================================
  // REGISTER – POST /auth/register
  // ================================================
  const register = useCallback(
    async ({ username, email, password }: RegisterPayload) => {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || "Không thể đăng ký");
      }
    },
    []
  );

  // ================================================
  // UPDATE PROFILE – PUT /user/:id
  // ================================================
  const updateProfile = useCallback(
    async (updates: UpdateProfilePayload) => {
      if (!user) throw new Error("Bạn chưa đăng nhập");

      const response = await fetch(`${API_URL}/user/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        const msg = await response.text();
        throw new Error(msg || "Không thể cập nhật thông tin");
      }

      const updated = await response.json();
      setUser(updated);
      persistUser(updated);
    },
    [user, persistUser]
  );

  // ================================================
  // LOGOUT
  // ================================================
  const logout = useCallback(() => {
    setUser(null);
    persistUser(null);
  }, [persistUser]);

  // ================================================
  // VALUES
  // ================================================
  const value = useMemo(
    () => ({
      user,
      isHydrating,
      login,
      register,
      updateProfile,
      logout,
    }),
    [user, isHydrating, login, register, updateProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ================================================
// HOOK
// ================================================
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải nằm trong AuthProvider");
  return ctx;
}
