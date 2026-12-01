import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";
import type { ReactNode } from "react";
import { API_BASE_URL } from "../../config/api";

const AUTH_BASE = `${API_BASE_URL}/api/auth`;

interface User {
  id: string;
  email: string;
  full_name?: string | null;
  is_admin?: boolean;
  is_active?: boolean;
  created_at: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User | null>;
  loginWithGoogle: (accessToken: string) => Promise<User | null>;
  register: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<void>;
  logout: () => void;
  // Use this instead of raw fetch() for any authenticated request —
  // it automatically attaches the Bearer token.
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

const TOKEN_STORAGE_KEY = "reality_check_token";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const authFetch = async (
    url: string,
    options: RequestInit = {}
  ): Promise<Response> => {
    const headers = new Headers(options.headers || {});
    const activeToken = token ?? localStorage.getItem(TOKEN_STORAGE_KEY);

    if (activeToken) {
      headers.set("Authorization", `Bearer ${activeToken}`);
    }

    return fetch(url, { ...options, headers });
  };

  const fetchMe = async (activeToken: string): Promise<User | null> => {
    try {
      const res = await fetch(`${AUTH_BASE}/me`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });

      if (!res.ok) {
        // Token expired/invalid
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
        return null;
      }

      const data = await res.json();
      setUser(data);
      return data as User;
    } catch {
      // Network error — leave token as-is, just couldn't verify
      // right now.
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMe(token);
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<User | null> => {
    const res = await fetch(`${AUTH_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.detail || "Login failed.");
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    setToken(data.access_token);
    return await fetchMe(data.access_token);
  };

  const loginWithGoogle = async (
    accessToken: string
  ): Promise<User | null> => {
    const res = await fetch(`${AUTH_BASE}/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: accessToken }),
    });

    const text = await res.text();
    let data: any = null;

    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      /* not JSON */
    }

    if (!res.ok) {
      throw new Error(data?.detail || "Google sign-in failed.");
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    setToken(data.access_token);

    return await fetchMe(data.access_token);
  };

  const register = async (
    email: string,
    password: string,
    fullName?: string
  ) => {
    const res = await fetch(`${AUTH_BASE}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        full_name: fullName || null,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.detail || "Registration failed.");
    }

    // Registration succeeded — log them in right after.
    await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        loginWithGoogle,
        register,
        logout,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return ctx;
};