import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { onUnauthorized } from "../api/client";
import { getMe } from "../api/users";
import { clearToken, getToken, setToken } from "../utils/authStorage";
import { clearLegacyCart } from "../utils/cart";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  const isMountedRef = useRef(true);
  const didInitRef = useRef(false);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  useEffect(() => {
    isMountedRef.current = true;

    if (!didInitRef.current) {
      didInitRef.current = true;
      const token = getToken();

      if (token) {
        getMe()
          .then((data) => {
            if (isMountedRef.current) {
              setUser(data);
            }
          })
          .catch(() => {
            clearToken();
            if (isMountedRef.current) {
              setUser(null);
            }
          })
          .finally(() => {
            if (isMountedRef.current) {
              setLoading(false);
            }
          });
      }
    }

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onUnauthorized(() => {
      if (isMountedRef.current) {
        setUser(null);
        setLoading(false);
      }

      if (locationRef.current.pathname !== "/login") {
        navigate("/login", { replace: true });
      }
    });

    return unsubscribe;
  }, [navigate]);

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const data = await getMe();
      if (isMountedRef.current) {
        setUser(data);
      }
      return data;
    } catch {
      clearToken();
      if (isMountedRef.current) {
        setUser(null);
      }
      return null;
    }
  }, []);

  const login = useCallback(async (token) => {
    setToken(token);
    try {
      const data = await getMe();
      if (isMountedRef.current) {
        setUser(data);
        setLoading(false);
      }
      return data;
    } catch (error) {
      clearToken();
      if (isMountedRef.current) {
        setUser(null);
      }
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    clearToken();
    clearLegacyCart();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "admin",
      loading,
      login,
      logout,
      refreshUser,
    }),
    [user, loading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
