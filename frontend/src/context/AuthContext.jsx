
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import API from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check whether a user is already logged in.
  useEffect(() => {
    const loadUser = async () => {
      const accessToken = sessionStorage.getItem("accessToken");
      const refreshToken = sessionStorage.getItem("refreshToken");

      if (!accessToken && !refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await API.get("/accounts/me/");
        setUser(response.data);
      } catch (error) {
        console.error("Unable to restore user session:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();

    const handleLogout = () => {
      setUser(null);
    };

    window.addEventListener("auth:logout", handleLogout);

    return () => {
      window.removeEventListener("auth:logout", handleLogout);
    };
  }, []);

  // Login user.
  const login = async (email, password) => {
    const response = await API.post("/accounts/login/", {
      email,
      password,
    });

    const { access, refresh, user } = response.data;

    sessionStorage.setItem("accessToken", access);
    sessionStorage.setItem("refreshToken", refresh);

    setUser(user);

    return user;
  };

  // Register a new user and automatically log them in.
  const register = async (userData) => {
    const response = await API.post(
      "/accounts/register/",
      userData
    );

    const { access, refresh } = response.data.tokens;

    sessionStorage.setItem("accessToken", access);
    sessionStorage.setItem("refreshToken", refresh);

    setUser(response.data.user);

    return response.data.user;
  };

  // Logout user.
  const logout = () => {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("refreshToken");
    setUser(null);
  };

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook for accessing authentication.
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
